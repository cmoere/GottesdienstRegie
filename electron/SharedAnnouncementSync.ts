import {promises as fs} from 'node:fs';
import {isExtraAnnouncementLanguage,type ExtraAnnouncementLanguage} from '../src/announcements/languages';

/** Settings that apply to every control PC; everything else stays per device. */
export type SharedAnnouncementSettings={musicRemainingPercent:number;extraLanguages:ExtraAnnouncementLanguage[];updatedAt:string;updatedBy:string};
export type SharedSyncState={status:'synced'|'pending'|'offline'|'login-required'|'no-access'|'error';lastSyncAt?:string;repository:string};
export const SHARED_SETTINGS_REPOSITORY='cmoere/GottesdienstRegie-Media',SHARED_SETTINGS_PATH='einstellungen/ansagen.json';

export function readSharedAnnouncementSettings(value:unknown):SharedAnnouncementSettings|null{
 if(!value||typeof value!=='object')return null;const raw=value as Record<string,unknown>;
 const percent=Number(raw.musicRemainingPercent),languages=Array.isArray(raw.extraLanguages)?raw.extraLanguages.filter(isExtraAnnouncementLanguage):null,updatedAt=typeof raw.updatedAt==='string'&&!Number.isNaN(Date.parse(raw.updatedAt))?raw.updatedAt:'';
 if(!Number.isFinite(percent)||percent<0||percent>100||!languages||!updatedAt)return null;
 return {musicRemainingPercent:Math.round(percent),extraLanguages:[...new Set(languages)],updatedAt,updatedBy:typeof raw.updatedBy==='string'?raw.updatedBy.slice(0,120):''};
}

type Fetcher=typeof fetch;
/**
 * Keeps music level and further announcement languages identical on all PCs through one small JSON file in a private
 * GitHub repository. Reads at start and every two minutes; local changes are written back (last change wins). Each
 * change is a commit, so the history shows who changed what. Without internet the last known state applies.
 */
export class SharedAnnouncementSync{
 private timer?:ReturnType<typeof setInterval>;private sha='';private pushTimer?:ReturnType<typeof setTimeout>;private queued:SharedAnnouncementSettings|null=null;
 private state:SharedSyncState;
 constructor(private readonly options:{token:(owner:string)=>Promise<string|null>;cacheFile:string;deviceName:string;apply:(settings:SharedAnnouncementSettings)=>Promise<void>;onState?:(state:SharedSyncState)=>void;fetcher?:Fetcher;repository?:string;path?:string;intervalMs?:number}){this.state={status:'pending',repository:this.repository}}
 get repository(){return this.options.repository??SHARED_SETTINGS_REPOSITORY}
 private get url(){return `https://api.github.com/repos/${this.repository}/contents/${this.options.path??SHARED_SETTINGS_PATH}`}
 current(){return this.state}
 private setState(status:SharedSyncState['status'],synced=false){this.state={status,repository:this.repository,lastSyncAt:synced?new Date().toISOString():this.state.lastSyncAt};this.options.onState?.(this.state)}
 private async headers(){const token=await this.options.token(this.repository.split('/')[0]!);if(!token)return null;return {accept:'application/vnd.github+json',authorization:`Bearer ${token}`,'user-agent':'GottesdienstRegie','x-github-api-version':'2022-11-28'}}
 async start(){await this.applyCache();await this.pull();this.timer=setInterval(()=>void this.pull(),this.options.intervalMs??120_000);this.timer.unref?.()}
 stop(){if(this.timer)clearInterval(this.timer);if(this.pushTimer)clearTimeout(this.pushTimer)}
 private async applyCache(){try{const cached=readSharedAnnouncementSettings(JSON.parse(await fs.readFile(this.options.cacheFile,'utf8')));if(cached)await this.options.apply(cached)}catch{/* no cache yet */}}
 private lastApplied='';
 async pull(){
  if(this.queued){await this.push();return}
  try{
   const headers=await this.headers();if(!headers){this.setState('login-required');return}
   const response=await (this.options.fetcher??fetch)(`${this.url}?t=${Date.now()}`,{headers,signal:AbortSignal.timeout(15000)});
   if(response.status===404){this.sha='';this.setState('synced',true);return}
   if(response.status===401||response.status===403){this.setState('no-access');return}
   if(!response.ok){this.setState('error');return}
   const body=await response.json() as {sha?:string;content?:string};this.sha=String(body.sha??'');
   const settings=readSharedAnnouncementSettings(JSON.parse(Buffer.from(String(body.content??''),'base64').toString('utf8')));
   if(settings&&settings.updatedAt!==this.lastApplied&&!this.queued){this.lastApplied=settings.updatedAt;await fs.writeFile(this.options.cacheFile,JSON.stringify(settings,null,2));await this.options.apply(settings)}
   this.setState('synced',true);
  }catch{this.setState('offline')}
 }
 /** A local change of the shared fields; written to GitHub after a short pause so slider moves become one commit. */
 publish(values:{musicRemainingPercent:number;extraLanguages:ExtraAnnouncementLanguage[]}){
  const settings:SharedAnnouncementSettings={...values,updatedAt:new Date().toISOString(),updatedBy:this.options.deviceName.slice(0,120)};
  this.queued=settings;this.lastApplied=settings.updatedAt;void fs.writeFile(this.options.cacheFile,JSON.stringify(settings,null,2)).catch(()=>{});
  if(this.pushTimer)clearTimeout(this.pushTimer);this.setState('pending');
  this.pushTimer=setTimeout(()=>void this.push(),3000);this.pushTimer.unref?.();
 }
 private async push(attempt=0):Promise<void>{
  const settings=this.queued;if(!settings)return;
  try{
   const headers=await this.headers();if(!headers){this.setState('login-required');return}
   const body=JSON.stringify({message:`Ansageeinstellungen von ${settings.updatedBy||'einem Regie-PC'}`,content:Buffer.from(JSON.stringify(settings,null,2)+'\n').toString('base64'),...(this.sha?{sha:this.sha}:{})});
   const response=await (this.options.fetcher??fetch)(this.url,{method:'PUT',headers:{...headers,'content-type':'application/json'},body,signal:AbortSignal.timeout(15000)});
   if((response.status===409||response.status===422)&&attempt<2){const latest=await (this.options.fetcher??fetch)(`${this.url}?t=${Date.now()}`,{headers,signal:AbortSignal.timeout(15000)});if(latest.ok)this.sha=String(((await latest.json()) as {sha?:string}).sha??'');else if(latest.status===404)this.sha='';return this.push(attempt+1)}
   if(response.status===401||response.status===403||response.status===404){this.setState('no-access');return}
   if(!response.ok){this.setState('error');return}
   this.sha=String(((await response.json()) as {content?:{sha?:string}}).content?.sha??this.sha);if(this.queued===settings)this.queued=null;this.setState('synced',true);
  }catch{this.setState('offline')}
 }
}
