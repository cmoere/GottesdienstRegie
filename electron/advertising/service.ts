import path from 'node:path';
import fs from 'node:fs/promises';
import {createHash,randomUUID} from 'node:crypto';
import {readAdSource,advertisingUrl,youtubeEmbedUrl,AD_MAX_VIDEO_SECONDS,AD_IMAGE_SECONDS,type AdCreative,type AdSource,type AdCampaign,type AdLogEntry,type AdTracking} from '../../shared/advertising';
import {parseVast,mergeTracking,emptyTracking,type VastCreative} from './vast';
import {parseYoutubeFeed,channelIdFromPage,knownChannelId,type BrandVideo} from './brands';
import {fetchAdBytes} from './http';
const hash=(bytes:Buffer|string)=>createHash('sha256').update(bytes).digest('hex');
/** Common ad-server macros in tag and tracking addresses (VAST 4 and older ad servers). */
export function expandAdMacros(url:string,now:number,errorCode=''){const cache=String(Math.floor(Math.random()*1e8)).padStart(8,'0'),iso=encodeURIComponent(new Date(now).toISOString());return url.replace(/\[TIMESTAMP\]|%5BTIMESTAMP%5D/gi,iso).replace(/\[CACHEBUSTING\]|%5BCACHEBUSTING%5D|%%CACHEBUSTER%%|\{cachebuster\}/gi,cache).replace(/\[ERRORCODE\]|%5BERRORCODE%5D/gi,errorCode)}
const LOG_LIMIT=500;
function mediaType(bytes:Buffer){
 if(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return{extension:'png',kind:'image' as const};
 if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return{extension:'jpg',kind:'image' as const};
 if(bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP')return{extension:'webp',kind:'image' as const};
 if(bytes.toString('ascii',4,8)==='ftyp')return{extension:'mp4',kind:'video' as const};
 if(bytes.subarray(0,4).equals(Buffer.from([26,69,223,163])))return{extension:'webm',kind:'video' as const};
 throw Error('Nur PNG, JPEG, WebP, MP4 und WebM werden als Werbemedien unterstützt.');
}
export class AdvertisingService{
 private pending=new Map<string,Promise<AdCampaign>>();private channelIds=new Map<string,string>();private embeddable=new Map<string,boolean>();private cache=new Map<string,AdCampaign>();
 private writes:Promise<unknown>=Promise.resolve();
 constructor(private mediaDirectory:string,private fetchBytes=fetchAdBytes,private now=Date.now){}
 /** fresh=true asks the ad server for a new spot (programmatic leases are used once). */
 async read(value:unknown,fresh=false){const source=readAdSource(value),key=JSON.stringify(source),cached=this.cache.get(key);if(!fresh&&cached&&this.now()-cached.fetchedAt<(source.kind==='brands'?3600000:300000))return structuredClone(cached);let request=this.pending.get(key);if(!request){if(this.pending.size>=3)throw Error('Werbequellen werden bereits vorbereitet. Bitte kurz warten.');request=this.load(source).then(result=>{this.cache.set(key,result);if(this.cache.size>20)this.cache.delete(this.cache.keys().next().value!);return result}).finally(()=>this.pending.delete(key));this.pending.set(key,request)}return structuredClone(await request)}
 private store(file:string,bytes:Buffer){
  const write=this.writes.then(async()=>{const indexFile=path.join(path.dirname(this.mediaDirectory),'advertising-assets.json');let entries:Record<string,number>={};try{const raw=JSON.parse(await fs.readFile(indexFile,'utf8'));for(const [key,size]of Object.entries(raw))if(/^[a-f0-9]{64}\.(png|jpg|webp|mp4|webm)$/.test(key)&&typeof size==='number'&&Number.isFinite(size)&&size>=0)entries[key]=size}catch{}
   if(!entries[file]&&Object.values(entries).reduce((sum,size)=>sum+size,0)+bytes.length>2*1024*1024*1024)throw Error('Der Werbemedien-Cache ist voll. Weitere Kampagnen können derzeit nicht vorbereitet werden. Bereits vorbereitete Inhalte bleiben verfügbar.');
   try{await fs.writeFile(path.join(this.mediaDirectory,file),bytes,{flag:'wx'})}catch(error:any){if(error?.code!=='EEXIST')throw error;const existing=await fs.readFile(path.join(this.mediaDirectory,file));if(hash(existing)!==hash(bytes))throw Error('Ein gespeichertes Werbemedium ist beschädigt.')}
   entries[file]=bytes.length;await fs.writeFile(indexFile,JSON.stringify(entries));
  });this.writes=write.catch(()=>{});return write;
 }
 private async channelId(channel:string){
  const known=knownChannelId(channel)??this.channelIds.get(channel);if(known)return known;
  const page=await this.fetchBytes(`https://www.youtube.com/${encodeURIComponent(channel).replace('%40','@')}`,4*1024*1024),id=channelIdFromPage(page.bytes.toString('utf8'));
  if(!id)throw Error('Kanal nicht gefunden.');this.channelIds.set(channel,id);return id;
 }
 private async isEmbeddable(videoId:string){
  const cached=this.embeddable.get(videoId);if(cached!==undefined)return cached;
  // The official oEmbed endpoint refuses (401/404) videos whose owner disabled embedding.
  let ok=false;try{const reply=await this.fetchBytes(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v='+videoId)}`,64*1024);ok=Boolean(JSON.parse(reply.bytes.toString('utf8'))?.html)}catch{ok=false}
  this.embeddable.set(videoId,ok);return ok;
 }
 /** Free brand spots: newest uploads of official YouTube channels, each as silent embedded video and as still image
  *  (the video's title image). Videos are only shown when the player reports at most 35 seconds. */
 private async loadBrands(source:AdSource):Promise<AdCampaign>{
  const perChannel=await Promise.all((source.channels??[]).slice(0,30).map(async channel=>{try{const id=await this.channelId(channel),feed=await this.fetchBytes(`https://www.youtube.com/feeds/videos.xml?channel_id=${id}`,2*1024*1024);return parseYoutubeFeed(feed.bytes.toString('utf8')).slice(0,6)}catch{return [] as BrandVideo[]}}));
  const videos:BrandVideo[]=[];for(let round=0;round<6;round++)for(const list of perChannel)if(list[round])videos.push(list[round]);
  const result:AdCampaign={source,fetchedAt:this.now(),creatives:[]};await fs.mkdir(this.mediaDirectory,{recursive:true});
  for(const video of videos){
   if(result.creatives.length>=60)break;if(!await this.isEmbeddable(video.videoId))continue;
   const advertiser=video.brand||undefined,title=video.title||advertiser||'Werbung';
   result.creatives.push({id:'yt-'+video.videoId,title,url:youtubeEmbedUrl(video.videoId),kind:'youtube',durationSeconds:AD_MAX_VIDEO_SECONDS,...(advertiser?{advertiser}:{})} as AdCreative);
   for(const name of ['maxresdefault.jpg','hqdefault.jpg']){try{const reply=await this.fetchBytes(`https://i.ytimg.com/vi/${video.videoId}/${name}`,4*1024*1024),media=mediaType(reply.bytes);if(media.kind!=='image')continue;const checksum=hash(reply.bytes),file=checksum+'.'+media.extension;await this.store(file,reply.bytes);result.creatives.push({id:checksum,title,url:`gottesdienst-media://media/${file}`,kind:'image',durationSeconds:AD_IMAGE_SECONDS,...(advertiser?{advertiser}:{})});break}catch{/* try the smaller title image */}}
  }
  if(!result.creatives.length)throw Error('Von den gewählten Kanälen konnten derzeit keine Werbespots geladen werden.');
  return result;
 }
 private async load(source:AdSource):Promise<AdCampaign>{
  if(source.kind==='brands')return this.loadBrands(source);
  const creatives:VastCreative[]=[];
  if(source.kind==='direct')creatives.push({title:'Externe Werbung',url:source.url,kind:'image',durationSeconds:AD_IMAGE_SECONDS,tracking:emptyTracking()});
  else{
   const visited=new Set<string>();
   // Wrapper impressions belong to the final spot as well (VAST): they are merged into every inline creative below them.
   const read=async(url:string,depth:number,inherited:AdTracking)=>{if(depth>3||visited.has(url))return;visited.add(url);const reply=await this.fetchBytes(expandAdMacros(url,this.now()),1024*1024),result=parseVast(reply.bytes.toString('utf8'));
    for(const creative of result.creatives)creatives.push({...creative,tracking:mergeTracking(structuredClone(creative.tracking),inherited)});
    for(const wrapper of result.wrappers)if(creatives.length<20)await read(wrapper.url,depth+1,mergeTracking(structuredClone(inherited),wrapper.tracking))};
   await read(source.url,0,emptyTracking());
  }
  if(!creatives.length)throw Error('Die VAST-Kampagne enthält derzeit keine unterstützten Bild- oder Videowerbemittel.');
  let total=0;const result:AdCampaign={source,fetchedAt:this.now(),creatives:[]};await fs.mkdir(this.mediaDirectory,{recursive:true});
  for(const creative of creatives.slice(0,20)){
   const reply=await this.fetchBytes(creative.url,80*1024*1024);total+=reply.bytes.length;if(total>256*1024*1024)throw Error('Die Werbekampagne ist zu groß.');
   const media=mediaType(reply.bytes),checksum=hash(reply.bytes),file=checksum+'.'+media.extension;await this.store(file,reply.bytes);
   const tracked=creative.tracking.impression.length+creative.tracking.start.length+creative.tracking.complete.length>0;
   result.creatives.push({id:checksum,title:creative.title,url:`gottesdienst-media://media/${file}`,kind:media.kind,durationSeconds:media.kind==='image'&&creative.kind==='video'?AD_IMAGE_SECONDS:creative.durationSeconds,...(creative.advertiser?{advertiser:creative.advertiser}:{}),...(creative.categories?.length?{categories:creative.categories}:{}),...(tracked||creative.tracking.error.length?{tracking:creative.tracking,lease:randomUUID()}:{})});
  }return result;
 }
 /** Proof of play: calls the ad server's tracking addresses once. Only public HTTPS addresses, small replies. */
 async track(value:unknown,errorCode=''){
  if(!Array.isArray(value)||value.length>40)throw Error('Ungültige Tracking-Adressen.');
  const urls=[...new Set(value.map(entry=>advertisingUrl(entry)))];let ok=0;
  await Promise.all(urls.map(async url=>{try{await this.fetchBytes(expandAdMacros(url,this.now(),errorCode),64*1024);ok++}catch{/* tracking is best effort */}}));return ok;
 }
 private get logFile(){return path.join(path.dirname(this.mediaDirectory),'advertising-log.json')}
 async readLog():Promise<AdLogEntry[]>{try{const raw=JSON.parse(await fs.readFile(this.logFile,'utf8'));return Array.isArray(raw)?raw.filter(entry=>entry&&typeof entry.at==='number'&&typeof entry.title==='string').slice(-LOG_LIMIT):[]}catch{return []}}
 log(value:unknown){
  const raw=value as Partial<AdLogEntry>|null;
  if(!raw||typeof raw.title!=='string'||!['image','video'].includes(String(raw.kind))||!['vast','direct','file'].includes(String(raw.source))||!Number.isFinite(raw.durationSeconds))throw Error('Ungültiger Protokolleintrag.');
  const entry:AdLogEntry={at:this.now(),title:raw.title.slice(0,300),...(typeof raw.advertiser==='string'&&raw.advertiser?{advertiser:raw.advertiser.slice(0,300)}:{}),kind:raw.kind as AdLogEntry['kind'],durationSeconds:Math.max(0,Math.min(600,Number(raw.durationSeconds))),source:raw.source as AdLogEntry['source'],tracked:raw.tracked===true};
  const write=this.writes.then(async()=>{const list=await this.readLog();list.push(entry);await fs.mkdir(path.dirname(this.logFile),{recursive:true});await fs.writeFile(this.logFile,JSON.stringify(list.slice(-LOG_LIMIT)))});this.writes=write.catch(()=>{});return write;
 }
}
