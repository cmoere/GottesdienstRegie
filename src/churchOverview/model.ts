import {EventService,type ChurchEvent} from '../community/EventService';
import {RoomService} from '../community/RoomService';
import {communionByEvent,germanWeekdayDate,type CommunionInfo} from '../../shared/communion';

/** One line of the communion or service overview, prepared in the control window and sent with the slide. */
export type OverviewRow={id:string;title:string;day:string;dateLabel:string;time:string;plannedTime?:string;admission?:string;location:string;plannedLocation?:string;cancelled:boolean;delayed:boolean;delayReason?:string;note?:string;communion?:CommunionInfo;movedToLabel?:string;makeupFromLabel?:string};
export type OverviewKind='communion'|'services';
export type OverviewSettings={days:number;limit:number};
export const overviewDefaults:Record<OverviewKind,OverviewSettings>={communion:{days:15,limit:6},services:{days:21,limit:6}};

export function normalizeOverviewSettings(kind:OverviewKind,properties:Record<string,unknown>):OverviewSettings{
 const days=Number(properties.overviewDays),limit=Number(properties.overviewLimit);
 return {days:Number.isInteger(days)&&days>=1&&days<=365?days:overviewDefaults[kind].days,limit:Number.isInteger(limit)&&limit>=1&&limit<=12?limit:overviewDefaults[kind].limit};
}

const berlinParts=(iso:string)=>{
 const date=new Date(iso);if(Number.isNaN(date.getTime()))return null;
 const parts=Object.fromEntries(new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date).map(part=>[part.type,part.value]));
 return {day:`${parts.year}-${parts.month}-${parts.day}`,clock:`${parts.hour}:${parts.minute}`};
};
const span=(start:string,end:string)=>{const a=berlinParts(start),b=end?berlinParts(end):null;return a?(b&&b.day===a.day&&b.clock!==a.clock?`${a.clock}–${b.clock}`:a.clock):''};
const clock=(value:unknown)=>typeof value==='string'&&/^([01]?\d|2[0-3]):[0-5]\d$/.test(value.trim())?value.trim().padStart(5,'0'):'';
const visible=(service:EventService,event:ChurchEvent)=>!service.isTrashed(event)&&event.sichtbar!==false&&Boolean(service.getPlannedStart(event));
const plainNote=(event:ChurchEvent)=>{const status=event.zeitangabe&&typeof event.zeitangabe==='object'?String((event.zeitangabe as Record<string,unknown>).text??'').trim():'';const info=typeof event.infotext==='string'?event.infotext.trim():'';return (status||info).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().slice(0,160)};

/**
 * Upcoming services (`gottesdienst: true`) or Lord's Supper dates, sorted by time, without past entries and duplicates.
 * Cancelled future dates stay in the list and are marked. Never writes anything.
 */
export function overviewRows(kind:OverviewKind,events:readonly Record<string,unknown>[],rooms:unknown,rules:Record<string,unknown>|null|undefined,settings:OverviewSettings,nowMs:number):OverviewRow[]{
 const service=new EventService(events as ChurchEvent[],new RoomService(rooms)),all=service.getAllEvents();
 const communion=communionByEvent(all as unknown as Record<string,unknown>[],rules,event=>service.isCancelled(event as ChurchEvent));
 const untilMs=nowMs+settings.days*86_400_000,seen=new Set<string>();
 const rows=all.flatMap(event=>{
  if(!visible(service,event)||seen.has(event.eventKey))return [];
  const info=communion.get(event.eventKey);
  if(kind==='services'?event.gottesdienst!==true&&event.gottesdienst!=='true':!info)return [];
  const start=service.getEffectiveStart(event)??service.getPlannedStart(event),end=service.getEffectiveEnd(event)??service.getPlannedEnd(event);
  if(!start)return [];
  const finished=(end?.getTime()??start.getTime()+90*60_000)<nowMs;if(finished||start.getTime()>untilMs)return [];
  seen.add(event.eventKey);
  const view=service.toPublicEvent(event),parts=berlinParts(view.effectiveStart||view.plannedStart);if(!parts)return [];
  const time=span(view.effectiveStart,view.effectiveEnd),plannedTime=span(view.plannedStart,view.plannedEnd);
  const row:OverviewRow={id:event.eventKey,title:view.title,day:parts.day,dateLabel:germanWeekdayDate(parts.day),time,location:view.effectiveLocation,cancelled:view.cancelled,delayed:view.delayed&&plannedTime!==time};
  if(row.delayed)row.plannedTime=plannedTime;
  if(view.delayReason)row.delayReason=view.delayReason;
  if(view.locationChanged&&view.plannedLocation)row.plannedLocation=view.plannedLocation;
  const admission=clock(event.einlassUhrzeit);if(admission)row.admission=admission;
  const note=plainNote(event);if(note)row.note=note;
  if(info){row.communion=info;if(info.movedTo)row.movedToLabel=germanWeekdayDate(info.movedTo);if(info.makeupFrom)row.makeupFromLabel=germanWeekdayDate(info.makeupFrom)}
  return [{row,at:start.getTime()}];
 });
 return rows.sort((a,b)=>a.at-b.at||a.row.title.localeCompare(b.row.title,'de')).slice(0,settings.limit).map(entry=>entry.row);
}
