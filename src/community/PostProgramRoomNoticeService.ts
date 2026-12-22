import {formatDelayShort} from '../../shared/serviceDelay';
import {roomNameOnly} from '../../shared/roomName';
import {paginatePostEvents,eventTextWidth,wrapEventText,type PreparedPostRow} from '../eventPagination';
import {prepareEventScrollPlan,type EventScrollPlan} from '../eventScroll';
import {EventService} from './EventService';
import {createTestEvents,type TestEventScenario} from './postProgramTestData';
import {currentSaalscreenData} from '../saalscreen/data';

/** The notice also lists non-public room bookings: the Saalscreen rows must not hide them as private. */
function noticeRecord(event:Record<string,unknown>){const copy=structuredClone(event);for(const key of ['sichtbar','Sichtbar','visibility','Visibility','visible','Visible'])delete copy[key];return copy}
/** Time window of „Ihre nächsten Veranstaltungen“. */
export const NEXT_EVENTS_AHEAD_MS=120*60_000,NEXT_EVENTS_STARTED_MS=15*60_000,NEXT_EVENTS_ENDING_MS=5*60_000;
/** Starts within the next 120 minutes or began at most 15 minutes ago, and does not end within five minutes. */
export function isNextEventInWindow(startMs:number,endMs:number|undefined,nowMs:number){
 if(!Number.isFinite(startMs)||startMs>nowMs+NEXT_EVENTS_AHEAD_MS||startMs<nowMs-NEXT_EVENTS_STARTED_MS)return false;
 return !(Number.isFinite(endMs)&&(endMs as number)-nowMs<=NEXT_EVENTS_ENDING_MS);
}
export const LEAVE_ROOM_TEXT='Wir bitten alle Besucher, den Raum zu verlassen.';
export type PostProgramEventRow={id:string;title:string;start:string;end?:string;room:string;status?:'normal'|'delayed'|'cancelled'|'room-changed';plannedStart?:string;plannedEnd?:string;plannedRoom?:string;cancelled?:boolean;reason?:string};
export type PostProgramRoomNotice=
  |{type:'next-events';events:PostProgramEventRow[];/** Raw Firebase records and rooms for the Saalscreen rows. */records?:Record<string,unknown>[];rooms?:Record<string,unknown>}
  |{type:'leave-room';text:typeof LEAVE_ROOM_TEXT};
export type PostProgramRoomNoticeSnapshot={sessionId:number;headerColor:'#608F9A'|'#699F3E';notice:PostProgramRoomNotice;page:number;pageCount:number;pages?:PreparedPostRow[][];scrollPlan?:EventScrollPlan;minDurationMs?:number;startedAtMs?:number;reducedMotionPages?:PreparedPostRow[][]};
/** Shift between planned and effective start, e.g. " (+1 Std. 30 Min.)"; empty when unknown. */
function delayLabel(event:PostProgramEventRow){const shift=event.plannedStart?Math.round((Date.parse(event.start)-Date.parse(event.plannedStart))/60000):NaN;return Number.isFinite(shift)&&shift>0?` (+${formatDelayShort(shift)})`:''}
export function postEventTitle(event:PostProgramEventRow){return `${event.title}${event.status==='cancelled'?' · Fällt aus':event.status==='delayed'?` · Verspätung${delayLabel(event)}`:event.status==='room-changed'?' · Raum geändert':''}`}
export function preparePostEventPresentation(events:PostProgramEventRow[]){
 const widths=[411.36,355.2,710.88,336.96];
 const horizontalOverflow=Math.max(0,...events.flatMap(event=>[new Date(event.start).toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',year:'numeric'}),`${new Date(event.start).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})}${event.end?`–${new Date(event.end).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})}`:''}`,postEventTitle(event),event.room].map((text,index)=>eventTextWidth(text,46.08)-widths[index])));
 const scrollPlan=prepareEventScrollPlan({contentHeight:events.length*103.68,viewportHeight:808.176,horizontalOverflow});
 const reducedMotionPages:PreparedPostRow[][]=[];let page:PreparedPostRow[]=[],usedHeight=0;
 for(const event of events){const titleLines=wrapEventText(postEventTitle(event),widths[2],46.08),roomLines=wrapEventText(event.room,widths[3],46.08);for(let offset=0;offset<Math.max(titleLines.length,roomLines.length);offset+=6){const title=titleLines.slice(offset,offset+6),room=roomLines.slice(offset,offset+6),lines=Math.max(1,title.length,room.length),height=Math.max(103.68,lines*64.512+39.4);if(usedHeight+height>808.176&&page.length){reducedMotionPages.push(page);page=[];usedHeight=0}page.push({...event,status:event.status??'normal',title:title.join('\n'),room:room.join('\n'),lines});usedHeight+=height}}
 if(page.length)reducedMotionPages.push(page);
 // The notice turns pages of six rows every thirty seconds; every page must be shown once.
 // „Ihre nächsten Veranstaltungen“ shows one page (as many rows as fit) and never turns pages: one minute.
 void scrollPlan;
 return {scrollPlan,reducedMotionPages,minDurationMs:60000};
}
export type PresentationEventLink={presentationId?:string;linkedEventKey?:string;eventLink?:{eventKey?:string}};
export type PostProgramTestScenario=TestEventScenario;
export type PostProgramTestOptions={mode:'normal'|'test';scenario:PostProgramTestScenario};

const roomLabel=(location:{name:string;floor?:string})=>roomNameOnly(location.name);
const clock=(date:Date)=>new Intl.DateTimeFormat('de-DE',{hour:'2-digit',minute:'2-digit'}).format(date)+' Uhr';

export class PostProgramRoomNoticeService{
  constructor(private readonly events:EventService){}
  compute(presentation:PresentationEventLink,now:Date):PostProgramRoomNotice|null{
    const linkedEventKey=presentation.linkedEventKey??presentation.eventLink?.eventKey,current=this.events.getByKey(linkedEventKey??''),currentLocation=current&&this.events.getEffectiveLocation(current);
    if(!current||currentLocation?.type!=='room'||!currentLocation.roomId)return{type:'leave-room',text:LEAVE_ROOM_TEXT};
    const nowMs=now.getTime();
    // Events in this room starting within the next 120 minutes or begun at most 15 minutes ago; never cancelled
    // ones and never ones ending within the next five minutes. Changed times and rooms are marked like on the Saalscreen.
    const candidates=this.events.getAllEvents().flatMap(event=>{
      if(event.eventKey===current.eventKey||this.events.isCancelled(event)||this.events.isTrashed(event))return[];
      const start=this.events.getEffectiveStart(event),location=this.events.getEffectiveLocation(event),end=this.events.getEffectiveEnd(event);
      if(!start||location?.type!=='room'||location.roomId!==currentLocation.roomId||!isNextEventInWindow(start.getTime(),end?.getTime(),nowMs))return[];
      return[{event,start,location}];
    }).sort((a,b)=>a.start.getTime()-b.start.getTime());
    if(!candidates.length)return{type:'leave-room',text:LEAVE_ROOM_TEXT};
    let rooms:Record<string,unknown>={};try{rooms=currentSaalscreenData().rooms}catch{/* rooms unknown: names come from the records */}
    return{type:'next-events',records:candidates.map(({event})=>noticeRecord(event)),rooms,events:candidates.map(({event,start,location})=>{
      const plannedStart=this.events.getPlannedStart(event),plannedEnd=this.events.getPlannedEnd(event),planned=this.events.getPlannedLocation(event),cancelled=this.events.isCancelled(event);
      const room=location?roomLabel(location):'',plannedRoom=planned?roomLabel(planned):'',moved=Boolean(plannedRoom&&plannedRoom!==room),shifted=Boolean(plannedStart&&plannedStart.getTime()!==start.getTime());
      const reason=this.events.getDelayReason(event)?.trim();
      return{id:event.eventKey,title:String(event.titel??'').trim(),start:start.toISOString(),end:this.events.getEffectiveEnd(event)?.toISOString(),room,
        status:cancelled?'cancelled':shifted?'delayed':moved?'room-changed':'normal',
        ...(shifted&&plannedStart?{plannedStart:plannedStart.toISOString(),...(plannedEnd?{plannedEnd:plannedEnd.toISOString()}:{})}:{}),
        ...(moved?{plannedRoom}:{}),...(cancelled?{cancelled:true}:{}),...(reason&&!cancelled?{reason:reason.slice(0,300)}:{})} as PostProgramEventRow;
    })};
  }
}

export function postProgramNoticeText(notice:PostProgramRoomNotice){return notice.type==='next-events'?['Ihre nächsten Veranstaltungen',...notice.events.map(event=>[event.title,clock(new Date(event.start)),event.room].join(' · '))].join('\n'):notice.text}

/** The presentation UUID supplies a stable, automatic two-color draw; no setting controls it. */
export function postProgramHeaderColor(presentationId:string):'#608F9A'|'#699F3E'{let hash=2166136261;for(const char of presentationId){hash^=char.charCodeAt(0);hash=Math.imul(hash,16777619)}return(hash>>>0)%2?'#608F9A':'#699F3E'}
export class PostProgramRoomNoticeController{
  private active:PostProgramRoomNoticeSnapshot|null=null;
  private pending:PostProgramRoomNotice|null=null;
  private session:{id:number;headerColor:'#608F9A'|'#699F3E'}|null=null;
  private presentationId='';
  private serial=0;private page=-1;private lastTake:number|undefined;
  constructor(private readonly service:PostProgramRoomNoticeService,private readonly random:()=>number=Math.random){}
  enterPostProgram(){if(!this.session){this.session={id:++this.serial,headerColor:this.presentationId?postProgramHeaderColor(this.presentationId):this.random()<.5?'#608F9A':'#699F3E'};this.page=-1}}
  prepare(presentation:PresentationEventLink,now:Date,test?:PostProgramTestOptions){
    if(presentation.presentationId){this.presentationId=presentation.presentationId;if(this.session)this.session.headerColor=postProgramHeaderColor(this.presentationId)}
    if(test?.mode==='test'&&test.scenario==='leave-room')this.pending={type:'leave-room',text:LEAVE_ROOM_TEXT};
    else if(test?.mode==='test'&&test.scenario.startsWith('next-events')){const events=createTestEvents(test.scenario,now).filter(event=>!event.cancelled&&event.status!=='cancelled');this.pending=events.length?{type:'next-events',events}:{type:'leave-room',text:LEAVE_ROOM_TEXT}}
    else this.pending=this.service.compute(presentation,now);
    return this.pending;
  }
  current(){return this.active}
  forkPreview(){const copy=new PostProgramRoomNoticeController(this.service,this.random);copy.active=structuredClone(this.active);copy.pending=structuredClone(this.pending);copy.session=this.session?{...this.session}:null;copy.serial=this.serial;copy.presentationId=this.presentationId;copy.page=this.page;return copy}
  beginTransition(){this.enterPostProgram();if(!this.pending){this.active=null;return null}const pages=this.pending.type==='next-events'?paginatePostEvents(this.pending.events):undefined;const prepared=this.pending.type==='next-events'?preparePostEventPresentation(this.pending.events):undefined;const pageCount=pages?.length||1;this.page=(this.page+1)%pageCount;this.active={sessionId:this.session!.id,headerColor:this.session!.headerColor,notice:structuredClone(this.pending),page:this.page,pageCount,pages,...prepared,startedAtMs:Date.now()};return this.active}
  outputForTake<T extends object>(output:T,take:number):T&{postProgramRoomNotice?:PostProgramRoomNoticeSnapshot}{if(this.lastTake!==take){this.lastTake=take;this.beginTransition()}return this.active?withPostProgramRoomNotice(output,this.active):output}
  leavePostProgram(){this.lastTake=undefined;this.session=null;this.active=null;this.pending=null;this.page=-1}
}

export function withPostProgramRoomNotice<T extends object>(output:T,notice:PostProgramRoomNoticeSnapshot):T&{postProgramRoomNotice:PostProgramRoomNoticeSnapshot}{return{...output,postProgramRoomNotice:notice}}
