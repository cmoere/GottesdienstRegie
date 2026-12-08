import fs from 'node:fs/promises';
import path from 'node:path';
import {extraVoiceUrls,isExtraAnnouncementLanguage,type ExtraAnnouncementLanguage} from '../../src/announcements/languages';

type Fetch=(url:string,init:{signal?:AbortSignal})=>Promise<{ok:boolean;status:number;arrayBuffer():Promise<ArrayBuffer>}>;
const maximumModelBytes=200*1024*1024,maximumConfigBytes=256*1024;

/** Longest time one optional voice may take to download before it is given up. */
export const extraVoiceDownloadTimeoutMs=180_000;

/** Optional voices are downloaded once from a pinned revision into the device profile. */
export class ExtraVoiceStore{
 private pending=new Map<ExtraAnnouncementLanguage,Promise<string>>();
 constructor(private root:string,private download:Fetch=(url,init)=>fetch(url,init)){}
 folder(code:ExtraAnnouncementLanguage){if(!path.isAbsolute(this.root))throw Error('Sprachspeicher fehlt.');return path.join(this.root,`extra_${code}`)}
 async installed(code:unknown){
  if(!isExtraAnnouncementLanguage(code))return false;
  const {file}=extraVoiceUrls(code),folder=this.folder(code);
  try{const [model,config]=await Promise.all([fs.stat(path.join(folder,file)),fs.stat(path.join(folder,`${file}.json`))]);return model.isFile()&&model.size>1024&&config.isFile()&&config.size>2}catch{return false}
 }
 /** Returns the voice folder, downloading it first if needed. Concurrent requests share one download. */
 ensure(code:unknown,signal?:AbortSignal):Promise<string>{
  if(!isExtraAnnouncementLanguage(code))return Promise.reject(Error('Ungültige Ansagesprache.'));
  const running=this.pending.get(code);if(running)return running;
  // A stalled download must not block later announcements forever.
  const bounded=signal?AbortSignal.any([signal,AbortSignal.timeout(extraVoiceDownloadTimeoutMs)]):AbortSignal.timeout(extraVoiceDownloadTimeoutMs);
  const task=this.install(code,bounded).finally(()=>this.pending.delete(code));this.pending.set(code,task);return task;
 }
 private async install(code:ExtraAnnouncementLanguage,signal?:AbortSignal){
  const folder=this.folder(code);if(await this.installed(code))return folder;
  const {model,config,file}=extraVoiceUrls(code),temporary=`${folder}.download-${process.pid}-${Date.now()}`;
  await fs.mkdir(temporary,{recursive:true});
  try{
   const get=async(url:string,limit:number)=>{const response=await this.download(url,{signal});if(!response.ok)throw Error(`Stimme konnte nicht geladen werden (${response.status}).`);const bytes=Buffer.from(await response.arrayBuffer());if(!bytes.length||bytes.length>limit)throw Error('Stimmendatei hat eine unerwartete Größe.');return bytes};
   const configBytes=await get(config,maximumConfigBytes);const parsed=JSON.parse(configBytes.toString('utf8'));if(!parsed||typeof parsed!=='object'||typeof parsed.audio?.sample_rate!=='number')throw Error('Stimmenkonfiguration ist ungültig.');
   const modelBytes=await get(model,maximumModelBytes);
   await fs.writeFile(path.join(temporary,`${file}.json`),configBytes);await fs.writeFile(path.join(temporary,file),modelBytes);
   await fs.rm(folder,{recursive:true,force:true});await fs.rename(temporary,folder);return folder;
  }catch(error){await fs.rm(temporary,{recursive:true,force:true}).catch(()=>{});throw error}
 }
}
