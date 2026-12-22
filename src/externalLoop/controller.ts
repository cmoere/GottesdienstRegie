import {losungPayloadCurrent,nextBerlinLosungBoundary} from '../../shared/losung';
import {formatRegionalTemplate as sourceCopy} from '../../shared/regional/validation';
import type {ExternalReply,ExternalRequest,ExternalSnapshot} from '../../shared/externalLoop';
import type {ServiceItem,Slide} from '../store';
import {externalRequestKey} from '../../shared/externalLoopRequest';
import {readExternalSnapshot} from '../../shared/externalLoopValidation';
import {externalHasContent,externalLoopMinimumDuration,externalSettingsForItem,hydrateExternalLoopData,requestForExternalItem,visibleExternalPayload} from './model';
import {TRANSIT_MAX_AGE_MS,visibleTransit} from '../../shared/transit';
const unavailable=():ExternalReply=>({snapshot:null,status:'unavailable'});
export class ExternalLoopController{
 private readonly prepared=new Map<string,ExternalReply>();
 private readonly generations=new Map<string,number>();
 private readonly listeners=new Set<()=>void>();
 private disposed=false;
 private version=0;
 private takeKey='';
 private newsCursor=new Map<string,string>();
 private output:Slide|null=null;
 private outputExpiresAt=Infinity;
 constructor(private readonly read:(request:ExternalRequest)=>Promise<ExternalReply>,private readonly now:()=>number=Date.now){}
 async prepare(request:ExternalRequest):Promise<ExternalReply>{
  if(this.disposed)return unavailable();const key=externalRequestKey(request),generation=(this.generations.get(key)??0)+1;this.generations.set(key,generation);
  let reply:ExternalReply;try{reply=await this.read(structuredClone(request))}catch{reply=unavailable()}
  if(this.disposed||this.generations.get(key)!==generation)return this.peek(request);
  if(!reply||!['ready','stale','empty','unavailable'].includes(reply.status))reply=unavailable();
  if(reply.snapshot!==null){const snapshot=readExternalSnapshot(reply.snapshot,key,this.now());if(!snapshot||snapshot.payload.kind!==request.kind||(snapshot.payload.kind==='football'&&request.kind==='football'&&(snapshot.payload.league!==request.league||snapshot.payload.mode!==request.mode)))reply=unavailable()}
  this.prepared.set(key,structuredClone(reply));this.version++;for(const listener of this.listeners)listener();return structuredClone(reply);
 }
 peek(request:ExternalRequest):ExternalReply{
  const value=this.prepared.get(externalRequestKey(request));if(!value)return unavailable();
  if(value.snapshot&&(this.now()-value.snapshot.fetchedAt>(request.kind==='transit'?TRANSIT_MAX_AGE_MS:request.kind==='news'?86400000:21600000)||value.snapshot.fetchedAt>this.now()+60000))return unavailable();
  if(value.snapshot?.payload.kind==='losung'&&!losungPayloadCurrent(value.snapshot.payload,this.now()))return unavailable();
  return structuredClone(value);
 }
 freeze(request:ExternalRequest,_startedAt:number):ExternalSnapshot|null{return this.peek(request).snapshot}
 outputForTake(item:ServiceItem,slide:Slide,revision:number,now:number):Slide|null{
  const key=`${item.id}:${slide.id}:${revision}`;if(key===this.takeKey)return this.output&&now<this.outputExpiresAt?structuredClone(this.output):null;
  this.takeKey=key;this.output=null;this.outputExpiresAt=Infinity;
  const request=requestForExternalItem(item),settings=externalSettingsForItem(item);let snapshot=request?this.freeze(request,now):null;
  if(!snapshot||!externalHasContent(snapshot,settings))return null;
  if(snapshot.payload.kind==='losung'){if(!losungPayloadCurrent(snapshot.payload,now))return null;this.outputExpiresAt=Math.min(...snapshot.payload.entries.map(e=>e.validUntil))}
  if(snapshot.payload.kind==='transit'&&settings.kind==='transit')snapshot={...snapshot,payload:visibleTransit(snapshot.payload,settings,now)};
  if(snapshot.payload.kind==='news'&&settings.kind==='news'&&settings.newsRotation!=='interval'){
   const payload=visibleExternalPayload(snapshot,settings);if(payload.kind!=='news'||!payload.entries.length)return null;
   const previous=payload.entries.findIndex(entry=>entry.id===this.newsCursor.get(item.id)),entry=payload.entries[(previous+1)%payload.entries.length];
   snapshot={...snapshot,payload:{...payload,entries:[entry]}};this.newsCursor.set(item.id,entry.id);
  }
  const output=hydrateExternalLoopData(slide,snapshot,now,settings);
  output.timing={...output.timing,durationSeconds:Math.ceil(externalLoopMinimumDuration(snapshot,settings)/1000)};
  this.output=structuredClone(output);return output;
 }
 hasEligible(item:ServiceItem):boolean{const request=requestForExternalItem(item),snapshot=request?this.peek(request).snapshot:null;return Boolean(snapshot&&externalHasContent(snapshot,externalSettingsForItem(item)))}
 forkPreview(){const copy=new ExternalLoopController(this.read,this.now);for(const [key,reply]of this.prepared)copy.prepared.set(key,structuredClone(reply));copy.newsCursor=new Map(this.newsCursor);return copy}
 /** Prepares every external item before the preflight looks at them (waits at most `timeoutMs`). */
 async prepareForPreflight(items:ServiceItem[],timeoutMs=6000){
  const requests=new Map<string,ExternalRequest>();for(const item of items){if(item.enabled===false||item.disabled===true)continue;const request=requestForExternalItem(item);if(request)requests.set(externalRequestKey(request),request)}
  if(!requests.size)return;
  await Promise.race([Promise.allSettled([...requests.values()].map(request=>this.prepare(request))),new Promise(resolve=>setTimeout(resolve,timeoutMs))]);
 }
 preflightWarnings(items:ServiceItem[],copy=sourceCopy):string[]{
  return [...new Set(this.preflightWarningList(items,copy))];
 }
 private preflightWarningList(items:ServiceItem[],copy=sourceCopy):string[]{
  return items.flatMap(item=>{if(item.type==='losung')return[];if(item.enabled===false||item.disabled===true)return[];const request=requestForExternalItem(item);if(!request)return[];const reply=this.peek(request),label=item.title|| (request.kind==='news'?copy('Nachrichten'):copy('Fußball'));if(!reply.snapshot||!this.hasEligible(item))return[copy("{value1}: derzeit keine gültigen Inhalte vorbereitet; dieses optionale Loop-Element wird übersprungen.",{value1:label})];if(reply.status==='stale')return[copy("{value1}: Offline-Ausfallreserve · letzter Stand {value2} Uhr.",{value1:label,value2:new Date(reply.snapshot.fetchedAt).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})})];return[]});
 }
 invalidate(request:ExternalRequest){this.prepared.delete(externalRequestKey(request));this.version++;for(const listener of this.listeners)listener()}
 subscribe=(listener:()=>void)=>{this.listeners.add(listener);return()=>this.listeners.delete(listener)};
 getVersion=()=>this.version;
 dispose(){this.disposed=true;this.prepared.clear();this.newsCursor.clear();this.generations.clear();this.listeners.clear();this.output=null;this.takeKey=''}
}
export function startExternalLoopDemand(controller:ExternalLoopController,items:ServiceItem[]):()=>void{
 const requests=new Map<string,ExternalRequest>();for(const item of items){if(item.enabled===false||item.disabled===true)continue;const request=requestForExternalItem(item);if(request)requests.set(externalRequestKey(request),request)}
 if(!requests.size)return()=>{};
 const stops=[...requests.values()].map(request=>{
  void controller.prepare(request);const interval=setInterval(()=>void controller.prepare(request),request.kind==='transit'?20000:60000);
  let boundary:ReturnType<typeof setTimeout>|undefined,active=true;
  const schedule=()=>{boundary=setTimeout(()=>{if(!active)return;controller.invalidate(request);void controller.prepare(request);schedule()},Math.max(1,nextBerlinLosungBoundary(Date.now())-Date.now()))};
  if(request.kind==='losung')schedule();
  return()=>{active=false;clearInterval(interval);clearTimeout(boundary)};
 });return()=>stops.forEach(stop=>stop());
}
