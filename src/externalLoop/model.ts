import {losungSettings,losungMinimumDuration} from '../../shared/losung';
import type {ExternalPayload,ExternalRequest,ExternalSettings,ExternalSnapshot,NewsSource} from '../../shared/externalLoop';
import type {ServiceItem,Slide} from '../store';
import {prepareEventScrollPlan} from '../eventScroll';
import {eventTextWidth,paginateReducedMotionEvents} from '../eventPagination';
import {prepareNewsPresentation} from './newsPresentation';
import {currentNewsSources,isCurrentNewsEntry} from '../../shared/newsSourcePolicy';

import {transitSettings,visibleTransit,transitMinimumDuration} from '../../shared/transit';
import {deviceLocation} from '../deviceLocation';
import {validSportLeague} from '../../shared/sportLeagues';
export const EXTERNAL_VIEWPORT_HEIGHT=760;
export function isExternalLoop(item:Pick<ServiceItem,'type'>|null|undefined):boolean{return item?.type==='losung'||item?.type==='news'||item?.type==='football'||item?.type==='weather'||item?.type==='transit'}
export function normalizeExternalSettings(metadata:Record<string,unknown>):ExternalSettings{
 if(metadata.externalKind==='losung')return losungSettings(metadata);
 if(metadata.externalKind==='transit')return transitSettings(metadata);
 const seconds=Number(metadata.durationSeconds??15),durationSeconds=Number.isFinite(seconds)?Math.min(86400,Math.max(1,seconds)):15;
 if(metadata.externalKind==='weather'){
  // The PC location is the default; a place chosen in the weather element (mode "manual") overrides it.
  const device=metadata.weatherLocationMode!=='manual'?deviceLocation():null;
  const lat=Number(device?.latitude??metadata.weatherLatitude??52.0302),lon=Number(device?.longitude??metadata.weatherLongitude??8.5325),name=String(device?.name??metadata.weatherName??'Bielefeld').trim();
  return{kind:'weather',name:name&&name.length<=160?name:'Bielefeld',latitude:Number.isFinite(lat)&&Math.abs(lat)<=90?Math.round(lat*10000)/10000:52.0302,longitude:Number.isFinite(lon)&&Math.abs(lon)<=180?Math.round(lon*10000)/10000:8.5325,durationSeconds:metadata.durationSeconds===undefined?Math.max(1,Math.min(86400,Number(metadata.weatherDurationMs)/1000||20)):durationSeconds};
 }
 if(metadata.externalKind==='football')return{kind:'football',league:validSportLeague(metadata.footballLeague)?metadata.footballLeague:'bl1',mode:['matchday','upcoming','table'].includes(String(metadata.footballMode))?metadata.footballMode as 'matchday'|'upcoming'|'table':'matchday',teamId:Number.isSafeInteger(Number(metadata.footballTeamId))&&Number(metadata.footballTeamId)>0?Number(metadata.footballTeamId):null,durationSeconds};
 const raw=metadata.newsSources===undefined?['westfalen-blatt']:Array.isArray(metadata.newsSources)?metadata.newsSources:String(metadata.newsSources).split(','),sources=currentNewsSources(raw);
 const limit=Number(metadata.newsLimit??10);
 return{kind:'news',sources,limit:Number.isFinite(limit)?Math.max(1,Math.min(10,Math.floor(limit))):10,durationSeconds,newsRotation:metadata.newsRotation==='interval'?'interval':'per-take',newsIntervalSeconds:Math.max(1,Math.min(86400,Number(metadata.newsIntervalSeconds)||20))};
}
export function externalSettingsForItem(item:Pick<ServiceItem,'type'|'metadata'>):ExternalSettings{return normalizeExternalSettings({...item.metadata,externalKind:item.type})}
export function requestForExternalItem(item:Pick<ServiceItem,'type'|'metadata'>):ExternalRequest|null{
 if(!isExternalLoop(item))return null;const settings=externalSettingsForItem(item);
 return externalRequestForSettings(settings);
}
export function externalRequestForSettings(settings:ExternalSettings):ExternalRequest{return settings.kind==='losung'?{kind:'losung',mode:settings.mode,year:settings.year,excludeTag:settings.excludeTag}:settings.kind==='transit'?(settings.stopId?{kind:'transit',stopId:settings.stopId,stopName:settings.stopName,walkMinutes:settings.walkMinutes}:{kind:'transit'}):settings.kind==='weather'?{kind:'weather',name:settings.name,latitude:settings.latitude,longitude:settings.longitude}:settings.kind==='news'?{kind:'news',sources:settings.sources}:{kind:'football',league:settings.league,mode:settings.mode}}
export function visibleExternalPayload(snapshot:ExternalSnapshot,settings:ExternalSettings):ExternalPayload{
 const payload=structuredClone(snapshot.payload);
 if(payload.kind==='transit'&&settings.kind==='transit')return visibleTransit(payload,settings);
 if(payload.kind==='news'&&settings.kind==='news')payload.entries=payload.entries.filter(entry=>isCurrentNewsEntry(entry)&&currentNewsSources(settings.sources).includes(entry.source)).slice(0,settings.limit);
 if(payload.kind==='football'&&settings.kind==='football'&&settings.teamId!==null)payload.matches=payload.matches.filter(match=>match.home.id===settings.teamId||match.away.id===settings.teamId);
 return payload;
}
export function externalHasContent(snapshot:ExternalSnapshot,settings:ExternalSettings):boolean{
 const payload=visibleExternalPayload(snapshot,settings);return payload.kind==='losung'?payload.entries.length>0:payload.kind==='transit'?settings.kind==='transit'&&(settings.lines.length>0||Boolean(settings.stopId)):payload.kind==='weather'?payload.days.length===3:payload.kind==='news'?payload.entries.length>0:payload.mode==='table'?payload.table.length>0:payload.matches.length>0;
}
export function prepareExternalPresentation(snapshot:ExternalSnapshot,settings:ExternalSettings){
 const payload=visibleExternalPayload(snapshot,settings),table=payload.kind==='football'&&payload.mode==='table';
 if(payload.kind==='losung')return{payload,plan:prepareEventScrollPlan({contentHeight:0,viewportHeight:760}),rowHeight:0,titleWidth:0,fontSize:0,titleStartsAfterMs:[],minDurationMs:losungMinimumDuration(payload,settings.durationSeconds)};
 if(payload.kind==='transit')return{payload,plan:prepareEventScrollPlan({contentHeight:0,viewportHeight:760}),rowHeight:0,titleWidth:0,fontSize:0,titleStartsAfterMs:[],minDurationMs:settings.kind==='transit'?transitMinimumDuration(payload,settings):30000};
 if(payload.kind==='weather')return{payload,plan:prepareEventScrollPlan({contentHeight:0,viewportHeight:760}),rowHeight:0,titleWidth:0,fontSize:0,titleStartsAfterMs:[],minDurationMs:Math.max(20000,settings.durationSeconds*1000)};
 const titles=payload.kind==='news'?payload.entries.map(entry=>entry.title):table?payload.table.map(row=>row.team.name):payload.matches.map(match=>`${match.home.name} – ${match.away.name}`);
 const rowHeight=payload.kind==='news'?120:table?76:108,titleWidth=table?760:1480,fontSize=table?34:42;
 const overflows=titles.map(title=>Math.max(0,eventTextWidth(title,fontSize,500)-titleWidth)),horizontalOverflow=Math.max(0,...overflows);
 const plan=prepareEventScrollPlan({contentHeight:titles.length*rowHeight,viewportHeight:EXTERNAL_VIEWPORT_HEIGHT,horizontalOverflow,roundTrip:true});
 if(horizontalOverflow>0){
  const visibleRows=Math.max(1,Math.floor(EXTERNAL_VIEWPORT_HEIGHT/rowHeight)),initial=Math.max(0,...overflows.slice(0,visibleRows));
  plan.startPauseMs=Math.max(5000,initial>0?initial/35*1000+10000:5000);
  if(plan.distance>0)plan.travelMs=Math.max(plan.travelMs,plan.distance/Math.max(1,EXTERNAL_VIEWPORT_HEIGHT-rowHeight)*plan.endPauseMs);
  plan.minDurationMs=plan.startPauseMs+plan.travelMs*2+plan.endPauseMs;
 }
 const titleStartsAfterMs=titles.map((_title,index)=>{const distance=Math.max(0,(index+1)*rowHeight-EXTERNAL_VIEWPORT_HEIGHT);return distance>0&&plan.distance>0?plan.startPauseMs+distance/plan.distance*plan.travelMs:0});
 return{payload,plan,rowHeight,titleWidth,fontSize,titleStartsAfterMs,minDurationMs:Math.max(settings.durationSeconds*1000,plan.minDurationMs,Math.ceil(titles.length/2)*10000)};
}
export function externalReducedPages(snapshot:ExternalSnapshot,settings:ExternalSettings){
 const payload=visibleExternalPayload(snapshot,settings),table=payload.kind==='football'&&payload.mode==='table';
 if(payload.kind==='losung'||payload.kind==='weather'||payload.kind==='transit')return[];
 const titles=payload.kind==='news'?payload.entries.map(entry=>entry.title):table?payload.table.map(row=>row.team.name):payload.matches.map(match=>match.home.name+' – '+match.away.name);
 return paginateReducedMotionEvents(titles.map((title,index)=>({title,index})),table?840:1650);
}
export function externalLoopMinimumDuration(snapshot:ExternalSnapshot,settings:ExternalSettings):number{const payload=visibleExternalPayload(snapshot,settings);return payload.kind==='losung'?losungMinimumDuration(payload,settings.durationSeconds):payload.kind==='transit'&&settings.kind==='transit'?transitMinimumDuration(payload,settings):payload.kind==='news'?prepareNewsPresentation(settings.kind==='news'&&settings.newsRotation==='interval'?payload.entries:payload.entries.slice(0,1),settings.kind==='news'&&settings.newsRotation==='interval'?settings.newsIntervalSeconds??20:settings.durationSeconds,settings.kind==='news'&&settings.newsRotation==='interval').minDurationMs:prepareExternalPresentation(snapshot,settings).minDurationMs}
export function hydrateExternalLoopData(slide:Slide,snapshot:ExternalSnapshot,startedAt:number,settings?:ExternalSettings):Slide{
 return{...structuredClone(slide),elements:slide.elements.map(element=>element.type==='loop'&&element.properties.loopType===snapshot.payload.kind?{...structuredClone(element),properties:{...element.properties,externalSnapshotJson:JSON.stringify(snapshot),externalRevision:snapshot.revision,externalStartedAtMs:startedAt,...(settings?{externalSettingsJson:JSON.stringify(settings)}:{})}}:structuredClone(element))};
}
