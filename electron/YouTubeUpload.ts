import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';

/** OAuth client of the Google Cloud project ("Desktop app"), as Google's downloaded client JSON provides it. */
export type GoogleClient={clientId:string;clientSecret:string};
export type SecretBox={available:()=>boolean;encrypt:(value:string)=>Buffer;decrypt:(value:Buffer)=>string};
export type YouTubeStatus={client:boolean;connected:boolean;lastError?:string};
export type YouTubeVideo={file:string;date:string;size:number;session?:string;sermonId?:string};
type Fetch=typeof fetch;
type PutResult={status:number;headers:Record<string,string|string[]|undefined>;body:string};
type Put=(input:{url:string;token:string;file:string;start:number;size:number})=>Promise<PutResult>;

/** Only uploading is requested: the app can neither read, change nor delete anything else on the channel. */
export const YOUTUBE_SCOPE='https://www.googleapis.com/auth/youtube.upload';
const CLIENT_FILE=/^client_secret_.+\.apps\.googleusercontent\.com\.json$/;

export function readGoogleClient(value:unknown):GoogleClient|null{
 const data=value&&typeof value==='object'?value as Record<string,unknown>:{},section=(data.installed??data.web??data) as Record<string,unknown>|undefined;
 const clientId=typeof section?.client_id==='string'?section.client_id.trim():'',clientSecret=typeof section?.client_secret==='string'?section.client_secret.trim():'';
 return /^[\w.-]{10,200}\.apps\.googleusercontent\.com$/.test(clientId)&&/^[\w-]{10,200}$/.test(clientSecret)?{clientId,clientSecret}:null;
}

/** German date in the title; the title never contains the sermon topic or preacher. */
/** Long German description of the private sermon video. It names the church and the service date and explains
 * how the recording came about; it contains no internal planning details. */
export function youtubeDescription(date:string,sermonId?:string){
 const [year,month,day]=date.split('-').map(Number),when=new Date(Date.UTC(year,month-1,day,12));
 const label=sermonDateLabel(date);void when;
 return [
  `Predigt aus dem Gottesdienst der Philippus Gemeinde Bielefeld (Ev. Freikirche) vom ${label}.`,
  '',
  'Herzlich willkommen! In diesem Video hörst du die Predigt aus unserem Gottesdienst. Wir laden dich ein, die Gedanken in Ruhe nachzuhören, über den Bibeltext nachzudenken und das Gehörte mit in deine Woche zu nehmen. Vielleicht warst du selbst vor Ort und möchtest einzelne Gedanken noch einmal hören – oder du konntest diesmal nicht dabei sein und holst die Predigt jetzt nach.',
  '',
  'Über uns',
  'Die Philippus Gemeinde ist eine evangelische Freikirche in Bielefeld. Wir feiern gemeinsam Gottesdienst, hören auf Gottes Wort, beten, singen und teilen das Leben miteinander. Jeder ist herzlich eingeladen – ganz gleich, ob du schon lange mit dem Glauben unterwegs bist oder einfach neugierig bist.',
  '',
  'Zur Aufnahme',
  'Die Aufnahme beginnt mit der Predigt und endet mit ihrem Schluss. Lieder, Ankündigungen und andere Teile des Gottesdienstes sind nicht enthalten. Das Video wurde automatisch aus der Regie unseres Gottesdienstes aufgezeichnet; kleine Unterschiede in Bild und Ton gegenüber dem Erleben im Saal sind daher möglich.',
  '',
  'Bitte beachte',
  'Dieses Video ist zunächst privat und wird vor einer Veröffentlichung von uns geprüft. Bitte teile den Link nur, wenn er dir von der Gemeinde weitergegeben wurde.',
  '',
  'Wir freuen uns, wenn du beim nächsten Gottesdienst vorbeikommst. Gott segne dich!',
  '',
  '#Predigt #Gottesdienst #PhilippusGemeinde #Bielefeld #Freikirche',
  ...(sermonId?['',`Predigt-ID: ${sermonId}`]:[]),
 ].join('\n');
}
/** Service date as "Do., 01.01.2026" everywhere in YouTube. */
export function sermonDateLabel(date:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return date;
 const [year,month,day]=date.split('-').map(Number),weekday=['So.','Mo.','Di.','Mi.','Do.','Fr.','Sa.'][new Date(Date.UTC(year,month-1,day)).getUTCDay()];
 return `${weekday}, ${date.slice(8,10)}.${date.slice(5,7)}.${date.slice(0,4)}`;
}
/** Unique, stable id of one sermon recording: date plus a random part (kept with the upload queue for retries). */
export function createSermonId(date:string,random:()=>string=()=>Math.random().toString(36).slice(2,8)){
 const part=(random()+'000000').replace(/[^a-z0-9]/gi,'').slice(0,6).toUpperCase();
 return `P-${date.replace(/-/g,'')}-${part}`;
}
export function youtubeTitle(date:string){return `Predigt vom ${sermonDateLabel(date)}`}

/**
 * Keeps the YouTube connection of the operator PC: Google client and refresh token are stored encrypted
 * by the operating system, so after the one-time sign-in every upload runs without anybody's help.
 */
export class YouTubeAccount{
 private client?:GoogleClient;private refreshToken?:string;private access?:{token:string;expiresAtMs:number};private lastError?:string;private connecting?:Promise<void>;
 constructor(private readonly file:string,private readonly box:SecretBox,private readonly openExternal:(url:string)=>Promise<void>,private readonly request:Fetch=fetch,private readonly put:Put=putFile){}
 async initialize(importFolders:string[]=[]){
  try{const stored=JSON.parse(this.box.decrypt(await fsp.readFile(this.file))) as {client?:unknown;refreshToken?:unknown};this.client=readGoogleClient(stored.client)??undefined;this.refreshToken=typeof stored.refreshToken==='string'?stored.refreshToken:undefined}catch{}
  if(!this.client)for(const folder of importFolders){if(await this.importFromFolder(folder))break}
 }
 /** Client and sign-in for the other control PCs (sealed before it leaves this PC, see YouTubeShareService). */
 exportShared(){return this.client&&this.refreshToken?JSON.stringify({client:{client_id:this.client.clientId,client_secret:this.client.clientSecret},refreshToken:this.refreshToken}):null}
 async importShared(value:string){
  const parsed=JSON.parse(value) as {client?:unknown;refreshToken?:unknown},client=readGoogleClient(parsed.client);
  if(!client||typeof parsed.refreshToken!=='string'||!parsed.refreshToken)throw Error('YOUTUBE_SHARED_INVALID');
  const previous={client:this.client,refreshToken:this.refreshToken};this.client=client;this.refreshToken=parsed.refreshToken;this.access=undefined;
  try{await this.accessToken()}catch(error){this.client=previous.client;this.refreshToken=previous.refreshToken;throw error}
  this.lastError=undefined;await this.save();
 }
 status():YouTubeStatus{return {client:Boolean(this.client),connected:Boolean(this.client&&this.refreshToken),...(this.lastError?{lastError:this.lastError}:{})}}
 /** Picks up the client JSON Google offers for download, so nobody has to copy keys by hand. */
 async importFromFolder(folder:string){
  const names=await fsp.readdir(folder).catch(()=>[] as string[]);
  for(const name of names.filter(entry=>CLIENT_FILE.test(entry)).sort().reverse()){try{if(await this.importClient(JSON.parse(await fsp.readFile(path.join(folder,name),'utf8'))))return true}catch{}}
  return false;
 }
 async importClient(value:unknown){
  const client=readGoogleClient(value);if(!client)return false;
  if(client.clientId!==this.client?.clientId){this.refreshToken=undefined;this.access=undefined}
  this.client=client;await this.save();return true;
 }
 /** One-time sign-in in the system browser (loopback redirect with PKCE); the refresh token stays valid until revoked. */
 connect(timeoutMs=10*60000){
  if(this.connecting)return this.connecting;
  const client=this.client;if(!client)return Promise.reject(Error('YOUTUBE_CLIENT_MISSING'));
  const verifier=base64url(crypto.randomBytes(48)),challenge=base64url(crypto.createHash('sha256').update(verifier).digest()),state=base64url(crypto.randomBytes(24));
  this.connecting=new Promise<void>((resolve,reject)=>{
   let redirect='';const finish=(error?:Error)=>{clearTimeout(timer);server.close();this.connecting=undefined;if(error){this.lastError=error.message;reject(error)}else{this.lastError=undefined;resolve()}};
   const server=http.createServer((req,res)=>{
    const url=new URL(req.url??'/',redirect);if(url.pathname!=='/'){res.writeHead(404).end();return}
    const code=url.searchParams.get('code'),ok=Boolean(code)&&url.searchParams.get('state')===state;
    res.writeHead(ok?200:400,{'content-type':'text/html; charset=utf-8'}).end(`<!doctype html><meta charset="utf-8"><title>GottesdienstRegie</title><body style="font:16px system-ui;background:#1c1c1e;color:#f2f2f7;display:grid;place-items:center;height:90vh"><p>${ok?'&#10003;':'&#10007;'} GottesdienstRegie</p>`);
    if(!ok){finish(Error(url.searchParams.get('error')?'YOUTUBE_CONSENT_DENIED':'YOUTUBE_CONNECT_FAILED'));return}
    void this.tokenRequest({grant_type:'authorization_code',code:code!,redirect_uri:redirect,code_verifier:verifier}).then(async token=>{
     if(typeof token.refresh_token!=='string')throw Error('YOUTUBE_NO_REFRESH_TOKEN');
     this.refreshToken=token.refresh_token;this.access={token:String(token.access_token),expiresAtMs:Date.now()+(Number(token.expires_in)||3600)*1000-60000};await this.save();
    }).then(()=>finish(),error=>finish(error instanceof Error?error:Error(String(error))));
   });
   const timer=setTimeout(()=>finish(Error('YOUTUBE_CONNECT_TIMEOUT')),timeoutMs);timer.unref?.();
   server.on('error',error=>finish(error));
   server.listen(0,'127.0.0.1',()=>{
    const address=server.address();redirect=`http://127.0.0.1:${typeof address==='object'&&address?address.port:0}`;
    const url=new URL('https://accounts.google.com/o/oauth2/v2/auth');
    for(const [key,value] of Object.entries({client_id:client.clientId,redirect_uri:redirect,response_type:'code',scope:YOUTUBE_SCOPE,access_type:'offline',prompt:'consent',code_challenge:challenge,code_challenge_method:'S256',state}))url.searchParams.set(key,value);
    this.openExternal(url.toString()).catch(error=>finish(error instanceof Error?error:Error(String(error))));
   });
  });
  return this.connecting;
 }
 async accessToken(now=Date.now()){
  if(this.access&&this.access.expiresAtMs>now)return this.access.token;
  if(!this.client||!this.refreshToken)throw Error('YOUTUBE_LOGIN_REQUIRED');
  try{const token=await this.tokenRequest({grant_type:'refresh_token',refresh_token:this.refreshToken});this.access={token:String(token.access_token),expiresAtMs:now+(Number(token.expires_in)||3600)*1000-60000};return this.access.token}
  catch(error){if(error instanceof Error&&error.message==='YOUTUBE_TOKEN_invalid_grant'){this.refreshToken=undefined;this.access=undefined;await this.save();throw Error('YOUTUBE_LOGIN_REQUIRED')}throw error}
 }
 /**
  * Resumable upload as a private video. The session URL is handed back before any byte is sent,
  * so an interrupted upload continues where it stopped instead of starting over or creating a duplicate.
  */
 async upload(video:YouTubeVideo,saveSession:(session:string|undefined)=>Promise<void>){
  let token=await this.accessToken(),session=video.session,start=0;
  if(session){
   const probe=await this.put({url:session,token,file:video.file,start:video.size,size:video.size});
   if(probe.status===200||probe.status===201)return videoId(probe.body);
   if(probe.status===308)start=nextByte(probe.headers.range);else session=undefined;
  }
  if(!session){
   const response=await this.request('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',{method:'POST',signal:AbortSignal.timeout(30000),headers:{authorization:`Bearer ${token}`,'content-type':'application/json; charset=UTF-8','x-upload-content-length':String(video.size),'x-upload-content-type':videoContentType(video.file)},body:JSON.stringify({snippet:{title:youtubeTitle(video.date),description:youtubeDescription(video.date,video.sermonId),categoryId:'29'},status:{privacyStatus:'private',selfDeclaredMadeForKids:false}})});
   const location=response.headers.get('location');if(!response.ok||!location)throw Error(`YOUTUBE_HTTP_${response.status}`);
   session=location;start=0;await saveSession(session);
  }
  token=await this.accessToken();
  const result=await this.put({url:session,token,file:video.file,start,size:video.size});
  if(result.status===200||result.status===201){await saveSession(undefined);return videoId(result.body)}
  if(result.status===404||result.status===410)await saveSession(undefined);
  throw Error(`YOUTUBE_UPLOAD_HTTP_${result.status}`);
 }
 private async tokenRequest(fields:Record<string,string>){
  const client=this.client;if(!client)throw Error('YOUTUBE_CLIENT_MISSING');
  const response=await this.request('https://oauth2.googleapis.com/token',{method:'POST',signal:AbortSignal.timeout(20000),headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({...fields,client_id:client.clientId,client_secret:client.clientSecret}).toString()});
  const body=await response.json().catch(()=>({})) as Record<string,unknown>;
  if(!response.ok)throw Error(`YOUTUBE_TOKEN_${typeof body.error==='string'?body.error.replace(/\W/g,''):response.status}`);
  return body;
 }
 private async save(){
  if(!this.box.available())throw Error('SECURE_STORAGE_UNAVAILABLE');
  const temporary=`${this.file}.${process.pid}.tmp`;await fsp.writeFile(temporary,this.box.encrypt(JSON.stringify({client:this.client?{installed:{client_id:this.client.clientId,client_secret:this.client.clientSecret}}:undefined,refreshToken:this.refreshToken})));await fsp.rename(temporary,this.file);
 }
}

/** MP4 recordings are sent as MP4; older or fallback recordings stay WebM. */
export const videoContentType=(file:string)=>/\.mp4$/i.test(file)?'video/mp4':'video/webm';
function base64url(value:Buffer){return value.toString('base64url')}
function videoId(body:string){try{const id=(JSON.parse(body) as {id?:unknown}).id;if(typeof id==='string')return id}catch{}throw Error('YOUTUBE_NO_VIDEO_ID')}
function nextByte(range:string|string[]|undefined){const match=/bytes=0-(\d+)/.exec(Array.isArray(range)?range[0]:range??'');return match?Number(match[1])+1:0}
/** Sends the file from `start` on; with start===size it only asks Google how much already arrived. */
function putFile({url,token,file,start,size}:{url:string;token:string;file:string;start:number;size:number}){
 return new Promise<PutResult>((resolve,reject)=>{
  const remaining=size-start,headers:Record<string,string|number>={authorization:`Bearer ${token}`,'content-length':remaining,'content-type':videoContentType(file)};
  if(remaining<=0)headers['content-range']=`bytes */${size}`;else if(start>0)headers['content-range']=`bytes ${start}-${size-1}/${size}`;
  const request=https.request(url,{method:'PUT',headers,timeout:3600000},response=>{let body='';response.setEncoding('utf8');response.on('data',chunk=>{if(body.length<65536)body+=chunk});response.on('end',()=>resolve({status:response.statusCode??0,headers:response.headers,body}))});
  request.on('error',reject);request.on('timeout',()=>request.destroy(Error('YOUTUBE_UPLOAD_TIMEOUT')));
  if(remaining<=0)request.end();else fs.createReadStream(file,{start}).on('error',reject).pipe(request);
 });
}
