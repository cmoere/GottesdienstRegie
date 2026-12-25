import {createHash} from 'node:crypto';
import type {ExternalReply,ExternalSnapshot} from '../../shared/externalLoop';
import {TRANSIT_KEY,TRANSIT_LINES,TRANSIT_MAX_AGE_MS,TRANSIT_STOP_ID,TRANSIT_STOP_NAME,TRANSIT_SEARCH_HOST,TRANSIT_STOP_ID_PATTERN,transitKeyForStop,transitModeFrom,type TransitPayload,type TransitMessage,type TransitStop} from '../../shared/transit';
import {readExternalSnapshot} from '../../shared/externalLoopValidation';
import type {NewsDependencies} from './news';

const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
function plain(value:unknown,max:number):string{
 if(typeof value!=='string'||value.length>max*3)return '';
 const text=value.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'').replace(/<\/?(?:br|p|div|li)\b[^>]*>/gi,'\n').replace(/<[^>]*>/g,'').replace(/&(?:amp|lt|gt|quot|apos|nbsp|#\d+|#x[\da-f]+);/gi,entity=>{
  const fixed:Record<string,string>={'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&nbsp;':' '};if(fixed[entity.toLowerCase()])return fixed[entity.toLowerCase()];
  const n=entity.toLowerCase().startsWith('&#x')?parseInt(entity.slice(3,-1),16):parseInt(entity.slice(2,-1),10);return n>0&&n<=0x10ffff?String.fromCodePoint(n):'';
 }).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[ \t]+/g,' ').replace(/\n\s*\n/g,'\n').trim();
 return text.length<=max?text:'';
}
function epoch(value:unknown){return typeof value==='number'&&Number.isFinite(value)&&value>1000000000&&value<10000000000?Math.round(value*1000):null}
function forecast(plannedAt:number,planned:unknown,real:unknown){
 const minutes=(value:unknown)=>typeof value==='string'&&/^\d{2}:\d{2}$/.test(value)&&Number(value.slice(0,2))<24&&Number(value.slice(3))<60?Number(value.slice(0,2))*60+Number(value.slice(3)):null;
 const p=minutes(planned),r=minutes(real);if(p===null||r===null)return plannedAt;let difference=r-p;if(difference>720)difference-=1440;if(difference< -720)difference+=1440;return plannedAt+difference*60000;
}
export function parseTransitPayload(raw:unknown,now:number,previous:TransitPayload|null=null):{payload:TransitPayload;fetchedAt:number;stale:boolean}{
 if(!record(raw)||raw.ok!==true||raw.stopId!==TRANSIT_STOP_ID||!Array.isArray(raw.departures)||raw.departures.length>200)throw Error('invalid-transit');
 const updated=typeof raw.updatedAt==='number'&&Number.isFinite(raw.updatedAt)?raw.updatedAt:NaN;
 const staleAge=raw.stale===true&&typeof raw.staleAgeMs==='number'&&Number.isFinite(raw.staleAgeMs)?Math.max(0,raw.staleAgeMs):0;
 const fetchedAt=Math.min(updated,now-staleAge);if(!Number.isFinite(fetchedAt)||fetchedAt<now-TRANSIT_MAX_AGE_MS||fetchedAt>now+60000)throw Error('expired-transit');
 const departures:TransitPayload['departures']=[];
 for(const row of raw.departures){
  if(!record(row)||row.adminHidden===true)continue;
  const line=plain(row.line,20),destination=plain(row.destination||row.direction,2000),plannedAt=epoch(row.plannedEpoch);
  if(!TRANSIT_LINES.includes(line as typeof TRANSIT_LINES[number])||!destination||plannedAt===null)continue;
  const effectiveAt=epoch(row.effectiveDepartureEpoch)??forecast(plannedAt,row.planned??row.departure,row.real),cancelled=row.isCancelled===true;
  if((cancelled?plannedAt:effectiveAt)<=now||effectiveAt>now+2*86400000||Math.abs(effectiveAt-plannedAt)>86400000)continue;
  departures.push({line,mode:transitModeFrom(row.mode??row.product??row.productName,line),destination,platform:plain(row.platform,300),plannedAt,effectiveAt,delayMinutes:Math.round((effectiveAt-plannedAt)/60000),cancelled,status:plain(row.status,3000),via:Array.isArray(row.viaStops)?row.viaStops.slice(0,40).map(stop=>plain(stop,1000)).filter(Boolean):[]});
 }
 departures.sort((a,b)=>(a.cancelled?a.plannedAt:a.effectiveAt)-(b.cancelled?b.plannedAt:b.effectiveAt));
 let messages:TransitMessage[]=[];
 const messagesUpdatedAt=raw.messageSourceAvailable===false?(previous?.messagesUpdatedAt??0):fetchedAt;
 if(raw.messageSourceAvailable===false)messages=previous&&now-previous.messagesUpdatedAt<=TRANSIT_MAX_AGE_MS?previous.messages:[];
 else if(Array.isArray(raw.messages)){
  const seen=new Set<string>();
  for(const row of raw.messages.slice(0,100)){
   if(!record(row)||row.adminHidden===true)continue;
   const sourceLines=Array.isArray(row.lines)?row.lines:row.line?[row.line]:[],lines=TRANSIT_LINES.filter(line=>sourceLines.some(rawLine=>String(rawLine).trim()===line));
   if(sourceLines.length&&!lines.length)continue;
   const title=plain(row.title||row.heading,3000),text=plain(row.description||row.displayText||row.descriptionHtml||row.text,12000);
   if(!title&&!text)continue;
   // EFA also supplies unassigned notices from distant cities. Only locally
   // identifiable or deliberately operator-curated general notices belong here.
   if(!lines.length&&row.custom!==true&&row.source!=='manual'&&!/Bielefeld|Beckhausstra(?:ß|ss)e|moBiel/i.test(title+' '+text))continue;
   const id=createHash('sha256').update(JSON.stringify([title,text,lines])).digest('hex').slice(0,24);if(seen.has(id))continue;seen.add(id);messages.push({id,title,text:text===title?'':text,lines});if(messages.length===25)break;
  }
 }
 return{payload:{kind:'transit',stopId:TRANSIT_STOP_ID,stopName:TRANSIT_STOP_NAME,walkMinutes:6,messagesUpdatedAt,departures:departures.slice(0,24),messages},fetchedAt,stale:raw.stale===true||raw.messageSourceAvailable===false};
}
export class TransitAdapter{
 private pending:Promise<ExternalReply>|null=null;
 private controller:AbortController|null=null;
 private attempted=-Infinity;
 private lastFailed=false;
 private disposed=false;
 constructor(private readonly dependencies:NewsDependencies){}
 private now(){return this.dependencies.now?.()??Date.now()}
 load():Promise<ExternalReply>{if(this.pending)return this.pending;const work=this.prepare().finally(()=>{this.pending=null});this.pending=work;return work}
 private async prepare():Promise<ExternalReply>{
  const empty:ExternalReply={snapshot:null,status:'unavailable'};if(this.disposed)return empty;
  const cached=await this.dependencies.cache.read(TRANSIT_KEY,TRANSIT_MAX_AGE_MS).catch(()=>null);if(this.disposed)return empty;
  const fallback=():ExternalReply=>cached&&this.now()-cached.fetchedAt<=TRANSIT_MAX_AGE_MS?{snapshot:{...cached,stale:true},status:'stale'}:empty;
  if(this.now()-this.attempted<20000)return this.lastFailed?fallback():cached?{snapshot:cached,status:cached.stale?'stale':'ready'}:empty;
  this.attempted=this.now();this.controller=new AbortController();
  try{
   const query=new URLSearchParams({stopId:TRANSIT_STOP_ID,limit:'24',min:'6',lines:TRANSIT_LINES.join(','),onlyRealtime:'0',toleranceSec:'15',includeNextDay:'1',forceNextDay:'0',realtimeTime:'0',status:'1',includeMessages:'1',currentMessagesOnly:'1',messageLimit:'25',liveVia:'1',client:'gottesdienstregie'});
   const raw=JSON.parse(await this.dependencies.fetchText('https://vrr-proxy.crbnm06.workers.dev/api/bottom-departures?'+query,this.controller.signal));
   const parsed=parseTransitPayload(raw,this.now(),cached?.payload.kind==='transit'?cached.payload:null);
   const snapshot:ExternalSnapshot={version:1,key:TRANSIT_KEY,revision:createHash('sha256').update(JSON.stringify(parsed.payload)).digest('hex'),fetchedAt:parsed.fetchedAt,stale:parsed.stale,payload:parsed.payload};
   if(!readExternalSnapshot(snapshot,TRANSIT_KEY,this.now()))throw Error('invalid-transit');
   if(this.disposed||this.controller.signal.aborted)return empty;
   await this.dependencies.cache.write(snapshot).catch(()=>{});this.lastFailed=false;return{snapshot,status:parsed.stale?'stale':'ready'};
  }catch{this.lastFailed=true;return this.disposed?empty:fallback()}finally{this.controller=null}
 }
 dispose(){this.disposed=true;this.controller?.abort()}
}

const DB_BASE='https://'+TRANSIT_SEARCH_HOST;
/** Departures for any German stop from the public DB timetable interface (transport.rest). No messages: those come
 *  only from the curated Beckhausstraße worker. */
export function parseDbDepartures(raw:unknown,stop:{stopId:string;stopName:string;walkMinutes:number},now:number):{payload:TransitPayload;fetchedAt:number}{
 const list=record(raw)&&Array.isArray(raw.departures)?raw.departures:Array.isArray(raw)?raw:null;
 if(!list||list.length>500)throw Error('invalid-transit');
 const departures:TransitPayload['departures']=[];
 for(const row of list){
  if(!record(row))continue;
  const line=record(row.line)?row.line:{},name=(plain(line.name,20)||plain(line.fahrtNr,20)).replace(/^(STR|Str|Tram|Bus|BUS)\s+/,''),destination=plain(row.direction,2000)||plain(record(row.destination)?row.destination.name:'',2000);
  const plannedAt=Date.parse(String(row.plannedWhen??row.when??'')),when=Date.parse(String(row.when??row.plannedWhen??'')),cancelled=row.cancelled===true;
  if(!name||!destination||!Number.isFinite(plannedAt))continue;
  const effectiveAt=Number.isFinite(when)?when:plannedAt;
  if((cancelled?plannedAt:effectiveAt)<=now||effectiveAt>now+2*86400000||Math.abs(effectiveAt-plannedAt)>86400000)continue;
  const remarks=Array.isArray(row.remarks)?row.remarks.filter(record).filter(remark=>remark.type==='warning'||remark.type==='status').map(remark=>plain(remark.summary??remark.text,300)).filter(Boolean).slice(0,2):[];
  departures.push({line:name,mode:transitModeFrom(line.product??line.mode??line.productName,name),destination,platform:plain(row.platform??row.plannedPlatform,300),plannedAt,effectiveAt,delayMinutes:Math.round((effectiveAt-plannedAt)/60000),cancelled,status:remarks.join(' · ').slice(0,3000),via:[]});
 }
 departures.sort((a,b)=>(a.cancelled?a.plannedAt:a.effectiveAt)-(b.cancelled?b.plannedAt:b.effectiveAt));
 const updated=record(raw)&&typeof raw.realtimeDataUpdatedAt==='number'?raw.realtimeDataUpdatedAt*1000:now,fetchedAt=Math.min(now,Number.isFinite(updated)&&updated>now-TRANSIT_MAX_AGE_MS?updated:now);
 return{payload:{kind:'transit',stopId:stop.stopId,stopName:stop.stopName.slice(0,120),walkMinutes:stop.walkMinutes,messagesUpdatedAt:fetchedAt,departures:departures.slice(0,24),messages:[]},fetchedAt};
}
const EFA_BASE='https://efa.vrr.de/standard/';
/** VRR/NWL stop ids such as de:05711:5272 come from the public EFA interface, which also serves OWL (moBiel). */
export const isEfaStopId=(stopId:string)=>/^de:\d{5}:\d{1,8}$/.test(stopId);
/** Departures from the public EFA departure monitor (rapidJSON). Line notes and cancellations are kept; no messages. */
export function parseEfaDepartures(raw:unknown,stop:{stopId:string;stopName:string;walkMinutes:number},now:number):{payload:TransitPayload;fetchedAt:number}{
 if(!record(raw)||(raw.stopEvents!==undefined&&!Array.isArray(raw.stopEvents)))throw Error('invalid-transit');
 const list=Array.isArray(raw.stopEvents)?raw.stopEvents:[];if(list.length>500)throw Error('invalid-transit');
 const departures:TransitPayload['departures']=[];
 for(const row of list){
  if(!record(row))continue;
  const transport=record(row.transportation)?row.transportation:{},product=record(transport.product)?transport.product:{},location=record(row.location)?row.location:{},properties=record(location.properties)?location.properties:{};
  const name=plain(transport.disassembledName??transport.number,20),destination=plain(record(transport.destination)?transport.destination.name:'',2000);
  const plannedAt=Date.parse(String(row.departureTimePlanned??'')),estimated=Date.parse(String(row.departureTimeEstimated??'')),cancelled=row.isCancelled===true;
  if(!name||!destination||!Number.isFinite(plannedAt))continue;
  const effectiveAt=Number.isFinite(estimated)?estimated:plannedAt;
  if((cancelled?plannedAt:effectiveAt)<=now||effectiveAt>now+2*86400000||Math.abs(effectiveAt-plannedAt)>86400000)continue;
  const notes=Array.isArray(row.infos)?row.infos.filter(record).map(info=>plain(info.subtitle??info.title??info.urlText,300)).filter(Boolean).slice(0,2):[];
  departures.push({line:name,mode:transitModeFrom(product.name,name),destination,platform:plain(properties.platformName??location.disassembledName,300),plannedAt,effectiveAt,delayMinutes:Math.round((effectiveAt-plannedAt)/60000),cancelled,status:notes.join(' · ').slice(0,3000),via:[]});
 }
 departures.sort((a,b)=>(a.cancelled?a.plannedAt:a.effectiveAt)-(b.cancelled?b.plannedAt:b.effectiveAt));
 return{payload:{kind:'transit',stopId:stop.stopId,stopName:stop.stopName.slice(0,120),walkMinutes:stop.walkMinutes,messagesUpdatedAt:now,departures:departures.slice(0,24),messages:[]},fetchedAt:now};
}
/** Stops from the public EFA stop finder, best matches first (no addresses or points of interest). */
export function parseEfaStops(raw:unknown):TransitStop[]{
 if(!record(raw)||!Array.isArray(raw.locations))return [];
 const rows=raw.locations.slice(0,60).filter(record).filter(row=>row.type==='stop').sort((a,b)=>(b.isBest===true?1:0)-(a.isBest===true?1:0)||(Number(b.matchQuality)||0)-(Number(a.matchQuality)||0));
 const seen=new Set<string>();
 return rows.flatMap(row=>{const id=String(row.id??''),name=plain(row.name,120);if(!isEfaStopId(id)||!TRANSIT_STOP_ID_PATTERN.test(id)||!name||seen.has(id))return [];seen.add(id);return [{id,name}]}).slice(0,10);
}
export function parseDbStops(raw:unknown):TransitStop[]{
 if(!Array.isArray(raw))return [];
 const seen=new Set<string>();
 return raw.flatMap(row=>{if(!record(row)||(row.type!=='stop'&&row.type!=='station'))return [];const id=String(row.id??''),name=plain(row.name,120);if(!TRANSIT_STOP_ID_PATTERN.test(id)||!name||seen.has(id))return [];seen.add(id);return [{id,name}]}).slice(0,10);
}
export class DbTransitAdapter{
 private pending=new Map<string,Promise<ExternalReply>>();private attempted=new Map<string,{at:number;failed:boolean}>();private disposed=false;private controllers=new Set<AbortController>();
 constructor(private readonly dependencies:NewsDependencies){}
 private now(){return this.dependencies.now?.()??Date.now()}
 load(stop:{stopId:string;stopName:string;walkMinutes:number}):Promise<ExternalReply>{
  const key=transitKeyForStop(stop.stopId),running=this.pending.get(key);if(running)return running;
  const work=this.prepare(stop,key).finally(()=>this.pending.delete(key));this.pending.set(key,work);return work;
 }
 private async prepare(stop:{stopId:string;stopName:string;walkMinutes:number},key:string):Promise<ExternalReply>{
  const empty:ExternalReply={snapshot:null,status:'unavailable'};if(this.disposed)return empty;
  const cached=await this.dependencies.cache.read(key,TRANSIT_MAX_AGE_MS).catch(()=>null);if(this.disposed)return empty;
  const fallback=():ExternalReply=>cached&&this.now()-cached.fetchedAt<=TRANSIT_MAX_AGE_MS?{snapshot:{...cached,stale:true},status:'stale'}:empty;
  const last=this.attempted.get(key);
  if(last&&this.now()-last.at<30000)return last.failed?fallback():cached?{snapshot:cached,status:cached.stale?'stale':'ready'}:empty;
  this.attempted.set(key,{at:this.now(),failed:false});const controller=new AbortController();this.controllers.add(controller);
  try{
   // VRR/NWL stops (the stop finder's results) come from EFA; older saved DB stop numbers keep using transport.rest.
   let parsed:{payload:TransitPayload;fetchedAt:number};
   if(isEfaStopId(stop.stopId)){
    const query=new URLSearchParams({outputFormat:'rapidJSON',type_dm:'any',name_dm:stop.stopId,mode:'direct',useRealtime:'1',limit:'40',depType:'stopEvents',includeCompleteStopSeq:'0'});
    parsed=parseEfaDepartures(JSON.parse(await this.dependencies.fetchText(`${EFA_BASE}XML_DM_REQUEST?${query}`,controller.signal)),stop,this.now());
   }else{
    const query=new URLSearchParams({duration:'120',results:'40',remarks:'true',language:'de'});
    parsed=parseDbDepartures(JSON.parse(await this.dependencies.fetchText(`${DB_BASE}/stops/${encodeURIComponent(stop.stopId)}/departures?${query}`,controller.signal)),stop,this.now());
   }
   const snapshot:ExternalSnapshot={version:1,key,revision:createHash('sha256').update(JSON.stringify(parsed.payload)).digest('hex'),fetchedAt:parsed.fetchedAt,stale:false,payload:parsed.payload};
   if(!readExternalSnapshot(snapshot,key,this.now()))throw Error('invalid-transit');
   if(this.disposed||controller.signal.aborted)return empty;
   await this.dependencies.cache.write(snapshot).catch(()=>{});return{snapshot,status:'ready'};
  }catch{this.attempted.set(key,{at:this.now(),failed:true});return this.disposed?empty:fallback()}finally{this.controllers.delete(controller)}
 }
 async search(query:string):Promise<TransitStop[]>{
  const params=new URLSearchParams({outputFormat:'rapidJSON',type_sf:'any',name_sf:query.trim().slice(0,100),anyObjFilter_sf:'2',anyMaxSizeHitList:'20',SpEncId:'0'});
  return parseEfaStops(JSON.parse(await this.dependencies.fetchText(`${EFA_BASE}XML_STOPFINDER_REQUEST?${params}`,AbortSignal.timeout(10000))));
 }
 dispose(){this.disposed=true;for(const controller of this.controllers)controller.abort()}
}
