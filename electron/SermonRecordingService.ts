import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import https from 'node:https';
import type {YouTubeStatus,YouTubeVideo} from './YouTubeUpload';
import {createSermonId} from './YouTubeUpload';
import crypto from 'node:crypto';

export type SermonCloudTarget='youtube'|'github';
/** Where a finished recording goes: only the folder on the PC, only the cloud (local file removed after the upload is confirmed) or both. */
export type SermonDestination='local'|'cloud'|'both';
export type SermonRecordingSettings={enabled:boolean;folder:string;destination:SermonDestination;target:SermonCloudTarget;repository:string;audioDeviceId:string;/** Picture quality of the recording; 4K unless Full HD was chosen. */quality?:SermonRecordingQuality};
export type SermonRecordingQuality='4k'|'fullhd';
export type SermonUpload={file:string;date:string;attempts:number;nextAtMs:number;lastError?:string;session?:string;keepLocal?:boolean;sermonId?:string};
export type SermonRecordingStatus={settings:SermonRecordingSettings;recording:boolean;pending:number;lastError?:string;lastFile?:string;youtube?:YouTubeStatus};
/** YouTube side of the upload; see YouTubeAccount. */
export type YouTubeTarget={status:()=>YouTubeStatus;upload:(video:YouTubeVideo,saveSession:(session:string|undefined)=>Promise<void>)=>Promise<string>};
type Fetch=typeof fetch;
type Uploader=(input:{url:string;token:string;file:string;size:number})=>Promise<void>;

/** GitHub release assets must stay below 2 GiB; recordings stop growing well before that. */
/** GitHub release assets are limited to 2 GB; local files and YouTube uploads may be larger (4K). */
export const MAX_RECORDING_BYTES=1900*1024*1024,MAX_LARGE_RECORDING_BYTES=24*1024*1024*1024;
export const recordingLimit=(settings:Pick<SermonRecordingSettings,'destination'|'target'>)=>settings.destination!=='local'&&settings.target==='github'?MAX_RECORDING_BYTES:MAX_LARGE_RECORDING_BYTES;
const REPOSITORY=/^[A-Za-z0-9_.-]{1,100}\/[A-Za-z0-9_.-]{1,100}$/;
const DATE=/^\d{4}-\d{2}-\d{2}$/;
/** Keeps letters of any language, digits, spaces and , . _ - &; drops characters that are invalid in file names. */
const fileText=(value:string)=>value.normalize('NFC').replace(/[^\p{L}\p{N} ,._&-]+/gu,' ').replace(/\s+/g,' ').replace(/^[ .]+|[ .]+$/g,'').slice(0,90);
/** "2026-12-07 Titel - by Nachname, Vorname" */
export function sermonRecordingBaseName(input:{date:string;title?:string;preacher?:string}){
 const title=fileText(input.title??'')||'Predigt',preacher=fileText(input.preacher??'');
 return `${input.date} ${title}${preacher?` - by ${preacher}`:''}`;
}

export function readSermonRecordingSettings(value:unknown,fallback:SermonRecordingSettings):SermonRecordingSettings{
 const data=value&&typeof value==='object'?value as Record<string,unknown>:{};
 return {enabled:typeof data.enabled==='boolean'?data.enabled:fallback.enabled,
  folder:typeof data.folder==='string'&&path.isAbsolute(data.folder)&&data.folder.length<1000?data.folder:fallback.folder,
  destination:data.destination==='local'||data.destination==='cloud'||data.destination==='both'?data.destination:fallback.destination,
  target:data.target==='youtube'||data.target==='github'?data.target:fallback.target,
  repository:typeof data.repository==='string'&&REPOSITORY.test(data.repository)?data.repository:fallback.repository,
  audioDeviceId:typeof data.audioDeviceId==='string'&&data.audioDeviceId.length<300?data.audioDeviceId:fallback.audioDeviceId,
  quality:data.quality==='fullhd'||data.quality==='4k'?data.quality:fallback.quality??'4k'};
}

/** Streams the sermon recording to disk and uploads finished files privately to YouTube or as release assets of a private GitHub repository. */
export class SermonRecordingService{
 private settings:SermonRecordingSettings;private queue:SermonUpload[]=[];private current?:{stream:fs.WriteStream;part:string;target:string;date:string;bytes:number};
 private uploading=false;private lastError?:string;private lastFile?:string;private timer?:ReturnType<typeof setTimeout>;
 constructor(private readonly files:{settings:string;queue:string},defaults:SermonRecordingSettings,private readonly token:(owner:string)=>Promise<string|null>,private readonly onAir:()=>boolean,private readonly request:Fetch=fetch,private readonly upload:Uploader=uploadAsset,private readonly youtube?:YouTubeTarget){this.settings=defaults}
 async initialize(){
  this.settings=readSermonRecordingSettings(await readJson(this.files.settings),this.settings);
  const queue=await readJson(this.files.queue);this.queue=Array.isArray(queue)?queue.filter((entry):entry is SermonUpload=>Boolean(entry)&&typeof entry.file==='string'&&path.isAbsolute(entry.file)&&typeof entry.date==='string'&&DATE.test(entry.date)).map(entry=>({file:entry.file,date:entry.date,attempts:Number(entry.attempts)||0,nextAtMs:Number(entry.nextAtMs)||0,...(typeof entry.session==='string'&&entry.session.startsWith('https://www.googleapis.com/')?{session:entry.session}:{}),...(entry.keepLocal===false?{keepLocal:false}:{}),...(typeof entry.sermonId==='string'&&/^P-\d{8}-[A-Z0-9]{6}$/.test(entry.sermonId)?{sermonId:entry.sermonId}:{})})):[];
  this.schedule(5000);
 }
 status():SermonRecordingStatus{return {settings:{...this.settings},recording:Boolean(this.current),pending:this.queue.length,...(this.lastError?{lastError:this.lastError}:{}),...(this.lastFile?{lastFile:this.lastFile}:{}),...(this.youtube?{youtube:this.youtube.status()}:{})}}
 async configure(value:unknown){this.settings=readSermonRecordingSettings(value,this.settings);await writeJson(this.files.settings,this.settings);this.schedule(1000);return this.status()}
 /** Uploads still to do for this PC (recordings kept only locally never count). */
 hasPendingWork(){return Boolean(this.current)||this.uploading||this.queue.length>0}
 /** Closes a recording that is still open (the app quits while it runs): the file so far is kept and queued like a finished one. */
 async finalizeActive(){if(this.current)await this.finish()}
 /** Resolves once nothing is recording or waiting for upload. */
 whenIdle(signal?:AbortSignal){return new Promise<void>(resolve=>{const check=()=>{if(signal?.aborted||!this.hasPendingWork()){clearInterval(timer);resolve()}};const timer=setInterval(check,500);check()})}
 /** Called after a new YouTube sign-in so waiting recordings go up right away. */
 retryNow(){for(const entry of this.queue)entry.nextAtMs=0;this.schedule(1000)}
 /** A sermon id that no queued recording uses yet. */
 private uniqueSermonId(date:string){const used=new Set(this.queue.map(entry=>entry.sermonId));let id=createSermonId(date,()=>crypto.randomBytes(6).toString('base64url'));while(used.has(id))id=createSermonId(date,()=>crypto.randomBytes(6).toString('base64url'));return id}
 async begin(input:{date:string;title?:string;preacher?:string;container?:'mp4'|'webm';startedAtMs:number}){
  if(this.current)throw Error('SERMON_RECORDING_BUSY');if(!this.settings.enabled)throw Error('SERMON_RECORDING_DISABLED');if(!DATE.test(input.date))throw Error('SERMON_RECORDING_INVALID');
  await fsp.mkdir(this.settings.folder,{recursive:true});
  const base=sermonRecordingBaseName(input),extension=input.container==='mp4'?'mp4':'webm';
  let target=path.join(this.settings.folder,`${base}.${extension}`),index=2;
  while(await exists(target)||await exists(target+'.part'))target=path.join(this.settings.folder,`${base} (${index++}).${extension}`);
  const part=target+'.part';this.current={stream:fs.createWriteStream(part,{flags:'wx'}),part,target,date:input.date,bytes:0};return {file:target};
 }
 async append(chunk:Uint8Array){
  const current=this.current;if(!current)throw Error('SERMON_RECORDING_NOT_STARTED');
  if(current.bytes+chunk.byteLength>recordingLimit(this.settings))return {full:true};
  current.bytes+=chunk.byteLength;await new Promise<void>((resolve,reject)=>current.stream.write(Buffer.from(chunk),error=>error?reject(error):resolve()));return {full:false};
 }
 async finish(){
  const current=this.current;if(!current)return null;this.current=undefined;
  await new Promise<void>(resolve=>current.stream.end(()=>resolve()));
  if(current.bytes===0){await fsp.rm(current.part,{force:true});return null}
  await fsp.rename(current.part,current.target);this.lastFile=current.target;
  // The destination is fixed when the recording ends, so later setting changes never delete a file the operator meant to keep.
  if(this.settings.destination!=='local'){this.queue.push({file:current.target,date:current.date,attempts:0,nextAtMs:0,sermonId:this.uniqueSermonId(current.date),...(this.settings.destination==='cloud'?{keepLocal:false}:{})});await writeJson(this.files.queue,this.queue);this.schedule(1000)}
  return {file:current.target};
 }
 /** Uploads run only outside ON AIR so the service keeps its bandwidth. */
 private schedule(delay:number){clearTimeout(this.timer);this.timer=setTimeout(()=>void this.processQueue(),delay);this.timer.unref?.()}
 async processQueue(now=Date.now()){
  if(this.uploading)return;if(this.onAir()){this.schedule(60000);return}
  const next=this.queue.find(entry=>entry.nextAtMs<=now);if(!next){if(this.queue.length)this.schedule(Math.max(1000,Math.min(...this.queue.map(entry=>entry.nextAtMs))-now));return}
  this.uploading=true;
  try{await this.uploadOne(next);this.queue=this.queue.filter(entry=>entry!==next);this.lastError=undefined;if(next.keepLocal===false)await fsp.rm(next.file,{force:true}).catch(()=>{})}
  catch(error){next.attempts++;next.lastError=error instanceof Error?error.message:String(error);next.nextAtMs=now+Math.min(6*3600000,60000*2**Math.min(8,next.attempts));this.lastError=next.lastError}
  finally{this.uploading=false;await writeJson(this.files.queue,this.queue).catch(()=>{});if(this.queue.length)this.schedule(1000)}
 }
 private async uploadOne(entry:SermonUpload){
  if(this.settings.target==='youtube')return this.uploadToYouTube(entry);
  const [owner]=this.settings.repository.split('/'),token=await this.token(owner);if(!token)throw Error('GITHUB_LOGIN_REQUIRED');
  const api=`https://api.github.com/repos/${this.settings.repository}`,headers={accept:'application/vnd.github+json',authorization:`Bearer ${token}`,'user-agent':'GottesdienstRegie-SermonRecording','x-github-api-version':'2022-11-28'};
  const repository=await this.request(api,{headers,signal:AbortSignal.timeout(15000)});if(!repository.ok)throw Error(`REPOSITORY_HTTP_${repository.status}`);
  // Recordings may contain unpublished sermons: never upload to a public repository.
  if((await repository.json() as {private?:boolean}).private!==true)throw Error('REPOSITORY_NOT_PRIVATE');
  const stat=await fsp.stat(entry.file).catch(()=>null);if(!stat){return}
  if(stat.size>=2*1024**3)throw Error('RECORDING_TOO_LARGE');
  const tag=`predigt-${entry.date}`;let release=await this.request(`${api}/releases/tags/${tag}`,{headers,signal:AbortSignal.timeout(15000)});
  if(release.status===404)release=await this.request(`${api}/releases`,{method:'POST',headers:{...headers,'content-type':'application/json'},body:JSON.stringify({tag_name:tag,name:`Predigt ${entry.date}`,body:'Predigtaufnahme aus GottesdienstRegie.',draft:false,prerelease:false}),signal:AbortSignal.timeout(15000)});
  if(!release.ok)throw Error(`RELEASE_HTTP_${release.status}`);
  const {id,assets}=await release.json() as {id:number;assets?:Array<{name:string}>},name=path.basename(entry.file).replace(/[^A-Za-z0-9._-]+/g,'-');
  if(assets?.some(asset=>asset.name===name))return;
  await this.upload({url:`https://uploads.github.com/repos/${this.settings.repository}/releases/${id}/assets?name=${encodeURIComponent(name)}`,token,file:entry.file,size:stat.size});
 }
 private async uploadToYouTube(entry:SermonUpload){
  if(!this.youtube)throw Error('YOUTUBE_UNAVAILABLE');
  const stat=await fsp.stat(entry.file).catch(()=>null);if(!stat)return;
  if(!entry.sermonId){entry.sermonId=this.uniqueSermonId(entry.date);await writeJson(this.files.queue,this.queue)}
  await this.youtube.upload({file:entry.file,date:entry.date,size:stat.size,sermonId:entry.sermonId,...(entry.session?{session:entry.session}:{})},async session=>{if(session)entry.session=session;else delete entry.session;await writeJson(this.files.queue,this.queue)});
 }
 dispose(){clearTimeout(this.timer);const current=this.current;this.current=undefined;current?.stream.end()}
}

async function exists(file:string){return fsp.access(file).then(()=>true,()=>false)}
async function readJson(file:string){try{return JSON.parse(await fsp.readFile(file,'utf8'))}catch{return undefined}}
async function writeJson(file:string,value:unknown){const temporary=`${file}.${process.pid}.tmp`;await fsp.writeFile(temporary,JSON.stringify(value,null,2),'utf8');await fsp.rename(temporary,file)}
/** Streams the file to GitHub's upload endpoint without loading it into memory. */
function uploadAsset({url,token,file,size}:{url:string;token:string;file:string;size:number}){
 return new Promise<void>((resolve,reject)=>{
  const request=https.request(url,{method:'POST',headers:{authorization:`Bearer ${token}`,'content-type':/\.mp4$/i.test(file)?'video/mp4':'video/webm','content-length':size,'user-agent':'GottesdienstRegie-SermonRecording',accept:'application/vnd.github+json'},timeout:3600000},response=>{response.resume();response.on('end',()=>response.statusCode&&response.statusCode<300?resolve():reject(Error(`UPLOAD_HTTP_${response.statusCode}`)))});
  request.on('error',reject);request.on('timeout',()=>request.destroy(Error('UPLOAD_TIMEOUT')));
  fs.createReadStream(file).on('error',reject).pipe(request);
 });
}
