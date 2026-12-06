import {delayReasonPatch,type DelayReasonFields} from '../shared/delayReasons';
import {EventCommandService} from './community/EventCommandService';
import {EventService,type ChurchEvent} from './community/EventService';
import {RoomService,type RawRoom} from './community/RoomService';
export type {ChurchEvent} from './community/EventService';

const service=new EventService();
let events:ChurchEvent[]=[],started:Promise<void>|null=null;
const bridge=()=>((window.desktop as any)?.community as undefined|{start:()=>Promise<unknown>;onEvents:(callback:(value:unknown)=>void)=>()=>void;onRooms?:(callback:(value:unknown)=>void)=>()=>void;updateEvent:(eventKey:string,patch:Record<string,unknown>)=>Promise<unknown>});

function ensureStarted(){
  if(started)return started;
  started=new Promise(resolve=>{const api=bridge();if(!api){resolve();return}let resolved=false;api.onEvents(value=>{events=Array.isArray(value)?value as ChurchEvent[]:[];service.setEvents(events);if(!resolved){resolved=true;resolve()}});api.onRooms?.(value=>service.setRooms(new RoomService(Array.isArray(value)?value as RawRoom[]:[])));void api.start().catch(()=>resolve());setTimeout(()=>{if(!resolved){resolved=true;resolve()}},2500)});
  return started;
}

export function isCancelled(event:ChurchEvent|null|undefined){return event?service.isCancelled(event):false}
export function currentChurchEvents(records:ChurchEvent[],now=new Date()){return service.getUpcomingEvents(records,now)}
export async function listChurchEvents(now=new Date()){await ensureStarted();return currentChurchEvents(events,now)}
export async function listPublicChurchEvents(){await ensureStarted();return service.getUpcomingEvents(events,new Date(0)).map(event=>service.toPublicEvent(event))}
export async function getChurchEvent(eventKey:string){await ensureStarted();return service.getByKey(eventKey)}

const localDateTime=(date:string,time:string)=>new Date(`${date}T${time||'00:00'}:00`);
export async function updateEventDelay(eventKey:string,newServiceTime:string,reason?:DelayReasonFields|null){
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(newServiceTime))throw new Error('EVENT_TIME_INVALID');
  const event=await getChurchEvent(eventKey);if(!event)throw new Error('Die verknüpfte Veranstaltung wurde nicht gefunden.');
  const plannedStart=localDateTime(String(event.start_datum??''),String(event.start_uhrzeit??'')),plannedEnd=localDateTime(String(event.ende_datum??event.start_datum??''),String(event.ende_uhrzeit??event.start_uhrzeit??''));
  const actualStart=localDateTime(String(event.start_datum??''),newServiceTime);let delta=actualStart.getTime()-plannedStart.getTime();if(delta>43200000){actualStart.setDate(actualStart.getDate()-1);delta=actualStart.getTime()-plannedStart.getTime()}else if(delta< -43200000){actualStart.setDate(actualStart.getDate()+1);delta=actualStart.getTime()-plannedStart.getTime()}
  if(delta>0){delta=Math.ceil(delta/300000)*300000;actualStart.setTime(plannedStart.getTime()+delta)}
  const actualEnd=new Date(plannedEnd.getTime()+delta),api=bridge();if(!api)throw new Error('Veranstaltungsdienst ist nicht verfügbar.');
  if(newServiceTime===event.start_uhrzeit){const legacy=event.delay&&typeof event.delay==='object'?event.delay:{},legacyReset=Object.fromEntries(['start','end','reason','reason_de','reason_en'].filter(key=>Object.hasOwn(legacy,key)).map(key=>['delay/'+key,null]));await api.updateEvent(eventKey,{Verspaetungsanfangsdatum:null,Verspaetungsanfangsuhrzeit:null,Verspaetungsenddatum:null,Verspaetungsenduhrzeit:null,...delayReasonPatch(reason??null),...legacyReset});return{event,delayMinutes:0,actualEnd:plannedEnd}}
  const legacyReasons=reason!==undefined&&event.delay&&typeof event.delay==='object'?Object.fromEntries(['reason','reason_de','reason_en'].filter(key=>Object.hasOwn(event.delay,key)).map(key=>['delay/'+key,null])):{};
  await new EventCommandService((key,patch)=>api.updateEvent(key,{...patch,...legacyReasons})).updateEffectiveServiceTime(eventKey,{start:actualStart,end:actualEnd,reason});
  return{event,delayMinutes:Math.round(delta/60000),actualEnd};
}

/** Save only the chosen reason; this operation must never change scheduling. */
export async function updateEventDelayReason(eventKey:string,reason:DelayReasonFields|null,isCurrent:()=>boolean=()=>true){
 const event=await getChurchEvent(eventKey);if(!isCurrent())return false;
 if(!event||service.isCancelled(event)||service.isTrashed(event))throw Error('EVENT_UPDATE_UNAVAILABLE');
 const api=bridge();if(!api)throw Error('EVENT_UPDATE_UNAVAILABLE');
 const legacy=event.delay&&typeof event.delay==='object'?Object.fromEntries(['reason','reason_de','reason_en'].filter(key=>Object.hasOwn(event.delay,key)).map(key=>['delay/'+key,null])):{};
 if(!isCurrent())return false;
 await api.updateEvent(eventKey,{...delayReasonPatch(reason),...legacy});return true;
}
/** Persist delay in five-minute increments relative to the unchanged planned start. */
export async function updateEventDelayAt(eventKey:string,observedAtMs:number,isCurrent:()=>boolean=()=>true,reason?:DelayReasonFields){
 const event=await getChurchEvent(eventKey);if(!isCurrent())return false;
 if(!event||service.isCancelled(event)||service.isTrashed(event))throw Error('EVENT_UPDATE_UNAVAILABLE');
 const start=new Date(Math.floor(observedAtMs/60000)*60000),planned=service.getPlannedStart(event),end=service.getPlannedEnd(event),effective=service.getEffectiveStart(event);
 if(!Number.isFinite(start.getTime())||!planned||!end)throw Error('EVENT_TIME_INVALID');
 if(start.getTime()<=planned.getTime()||effective&&(effective.getTime()>start.getTime()||effective.getTime()===start.getTime()&&reason===undefined))return false;
 start.setTime(planned.getTime()+Math.ceil((start.getTime()-planned.getTime())/300000)*300000);
 if(effective&&effective.getTime()>=start.getTime()&&reason===undefined)return false;
 const api=bridge();if(!api)throw Error('EVENT_UPDATE_UNAVAILABLE');
 if(!isCurrent())return false;
 await new EventCommandService((key,patch)=>api.updateEvent(key,patch)).updateEffectiveServiceTime(eventKey,{start,end:new Date(Math.max(end.getTime()+start.getTime()-planned.getTime(),service.getEffectiveEnd(event)?.getTime()??0)),reason});return true;
}
/** While service content is still running at the saved end, move only the effective end to the next five-minute step after now. */
export async function updateEventEndAt(eventKey:string,observedAtMs:number,isCurrent:()=>boolean=()=>true){
 const event=await getChurchEvent(eventKey);if(!isCurrent())return false;
 if(!event||service.isCancelled(event)||service.isTrashed(event))throw Error('EVENT_UPDATE_UNAVAILABLE');
 const end=service.getEffectiveEnd(event)?.getTime();
 if(!Number.isFinite(observedAtMs)||end===undefined||!Number.isFinite(end))throw Error('EVENT_TIME_INVALID');
 if(observedAtMs<end)return false;
 const next=new Date(end+(Math.floor((observedAtMs-end)/300000)+1)*300000),api=bridge();if(!api)throw Error('EVENT_UPDATE_UNAVAILABLE');
 if(!isCurrent())return false;
 await new EventCommandService((key,patch)=>api.updateEvent(key,patch)).updateEffectiveServiceEnd(eventKey,next);return true;
}
