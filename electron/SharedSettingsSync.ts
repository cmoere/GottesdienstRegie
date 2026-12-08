import {promises as fs} from 'node:fs';

/** Areas shared by all control PCs. Device-bound settings (outputs, audio devices, sign-ins of a PC) are never shared. */
export const sharedSettingSections=['announcements','quickScreens','sermonRecording','slideDefaults','midiMappings','youtubeAccount'] as const;
export type SharedSettingSection=typeof sharedSettingSections[number];
export type SharedSection={value:unknown;updatedAt:string;updatedBy:string};
export type SharedSettingsDocument={version:1;sections:Partial<Record<SharedSettingSection,SharedSection>>};
export type SharedSyncState={status:'synced'|'pending'|'offline'|'login-required'|'no-access'|'error';lastSyncAt?:string;repository:string};
export const SHARED_SETTINGS_REPOSITORY='cmoere/GottesdienstRegie-Media',SHARED_SETTINGS_PATH='einstellungen/regie.json';
const MAX_BYTES=512*1024;

export function readSharedDocument(value:unknown):SharedSettingsDocument{
 const sections:SharedSettingsDocument['sections']={};const raw=value&&typeof value==='object'?(value as {sections?:unknown}).sections:undefined;
 if(raw&&typeof raw==='object')for(const name of sharedSettingSections){const entry=(raw as Record<string,unknown>)[name] as Record<string,unknown>|undefined;if(entry&&typeof entry==='object'&&typeof entry.updatedAt==='string'&&!Number.isNaN(Date.parse(entry.updatedAt))&&'value' in entry)sections[name]={value:entry.value,updatedAt:entry.updatedAt,updatedBy:typeof entry.updatedBy==='string'?entry.updatedBy.slice(0,120):''}}
 return {version:1,sections};
}
/** Newer section wins, area by area, so two PCs changing different areas never overwrite each other. */
export function mergeSharedDocuments(base:SharedSettingsDocument,incoming:SharedSettingsDocument):SharedSettingsDocument{
 const sections={...base.sections};for(const name of sharedSettingSections){const next=incoming.sections[name];if(next&&(!sections[name]||Date.parse(next.updatedAt)>Date.parse(sections[name]!.updatedAt)))sections[name]=next}
 return {version:1,sections};
}

/**
 * Keeps the shared areas identical on all control PCs through one JSON file in a private GitHub repository. Reads at
 * start and every two minutes; local changes are written back after a short pause (newest change per area wins).
 * Each change is a commit, so the history shows which PC changed what. Without internet the last known state applies.
 */
export class SharedSettingsSync{
 private timer?:ReturnType<typeof setInterval>;private pushTimer?:ReturnType<typeof setTimeout>;private sha='';private dirty=false;
 private document:SharedSettingsDocument={version:1,sections:{}};private applied:Partial<Record<SharedSettingSection,string>>={};private state:SharedSyncState;
 constructor(private readonly options:{token:(owner:string)=>Promise<string|null>;cacheFile:string;deviceName:string;apply:(section:SharedSettingSection,value:unknown)=>Promise<void>;onState?:(state:SharedSyncState)=>void;fetcher?:typeof fetch;repository?:string;path?:string;intervalMs?:number}){this.state={status:'pending',repository:this.repository}}
 get repository(){return this.options.repository??SHARED_SETTINGS_REPOSITORY}
 private get url(){return `https://api.github.com/repos/${this.repository}/contents/${this.options.path??SHARED_SETTINGS_PATH}`}
 private get fetcher(){return this.options.fetcher??fetch}
 current(){return this.state}
 section(name:SharedSettingSection){return this.document.sections[name]}
 private setState(status:SharedSyncState['status'],synced=false){this.state={status,repository:this.repository,lastSyncAt:synced?new Date().toISOString():this.state.lastSyncAt};this.options.onState?.(this.state)}
 private async headers(){const token=await this.options.token(this.repository.split('/')[0]!);return token?{accept:'application/vnd.github+json',authorization:`Bearer ${token}`,'user-agent':'GottesdienstRegie','x-github-api-version':'2022-11-28'}:null}
 async start(){try{this.document=readSharedDocument(JSON.parse(await fs.readFile(this.options.cacheFile,'utf8')));await this.applyNew()}catch{/* no cache yet */}await this.pull();this.timer=setInterval(()=>void this.pull(),this.options.intervalMs??120_000);this.timer.unref?.()}
 stop(){if(this.timer)clearInterval(this.timer);if(this.pushTimer)clearTimeout(this.pushTimer)}
 private async applyNew(){for(const name of sharedSettingSections){const entry=this.document.sections[name];if(entry&&this.applied[name]!==entry.updatedAt){this.applied[name]=entry.updatedAt;try{await this.options.apply(name,entry.value)}catch{/* an invalid area never blocks the others */}}}}
 private async saveCache(){await fs.writeFile(this.options.cacheFile,JSON.stringify(this.document,null,2)).catch(()=>{})}
 private async fetchRemote(headers:Record<string,string>):Promise<SharedSettingsDocument|'missing'|number>{
  const response=await this.fetcher(`${this.url}?t=${Date.now()}`,{headers,signal:AbortSignal.timeout(15000)});
  if(response.status===404)return 'missing';if(!response.ok)return response.status;
  const body=await response.json() as {sha?:string;content?:string};this.sha=String(body.sha??'');
  return readSharedDocument(JSON.parse(Buffer.from(String(body.content??''),'base64').toString('utf8')));
 }
 async pull(){
  if(this.dirty){await this.push();return}
  try{
   const headers=await this.headers();if(!headers){this.setState('login-required');return}
   const remote=await this.fetchRemote(headers);
   if(remote===401||remote===403){this.setState('no-access');return}
   if(typeof remote==='number'){this.setState('error');return}
   if(remote==='missing')this.sha='';else{this.document=mergeSharedDocuments(this.document,remote);await this.saveCache();await this.applyNew()}
   this.setState('synced',true);
  }catch{this.setState('offline')}
 }
 /** A local change of one area; written to GitHub after a short pause so several quick changes become one commit. */
 publish(section:SharedSettingSection,value:unknown){
  if(JSON.stringify(value).length>MAX_BYTES)return;
  const updatedAt=new Date().toISOString();this.document={version:1,sections:{...this.document.sections,[section]:{value,updatedAt,updatedBy:this.options.deviceName.slice(0,120)}}};this.applied[section]=updatedAt;this.dirty=true;void this.saveCache();
  if(this.pushTimer)clearTimeout(this.pushTimer);this.setState('pending');
  this.pushTimer=setTimeout(()=>void this.push(),3000);this.pushTimer.unref?.();
 }
 private async push(attempt=0):Promise<void>{
  try{
   const headers=await this.headers();if(!headers){this.setState('login-required');return}
   const remote=await this.fetchRemote(headers);
   if(remote===401||remote===403){this.setState('no-access');return}
   if(typeof remote==='number'){this.setState('error');return}
   if(remote==='missing')this.sha='';else this.document=mergeSharedDocuments(remote,this.document);
   const changed=Object.entries(this.document.sections).filter(([,entry])=>entry?.updatedBy===this.options.deviceName.slice(0,120)).map(([name])=>name).join(', ');
   const body=JSON.stringify({message:`Regie-Einstellungen (${changed||'Abgleich'}) von ${this.options.deviceName.slice(0,120)||'einem Regie-PC'}`,content:Buffer.from(JSON.stringify(this.document,null,2)+'\n').toString('base64'),...(this.sha?{sha:this.sha}:{})});
   const response=await this.fetcher(this.url,{method:'PUT',headers:{...headers,'content-type':'application/json'},body,signal:AbortSignal.timeout(15000)});
   if((response.status===409||response.status===422)&&attempt<2)return this.push(attempt+1);
   if(response.status===401||response.status===403||response.status===404){this.setState('no-access');return}
   if(!response.ok){this.setState('error');return}
   this.sha=String(((await response.json()) as {content?:{sha?:string}}).content?.sha??this.sha);this.dirty=false;await this.saveCache();await this.applyNew();this.setState('synced',true);
  }catch{this.setState('offline')}
 }
}
