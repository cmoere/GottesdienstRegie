import {getCommunityRuntimeSnapshot,startCommunityRuntime,subscribeCommunityRuntime} from '../community/communityRuntime';
import {AppClock} from '../community/AppClock';
import type {SaalscreenData} from './engine';

export const SAALSCREEN_PAGE_MS=35_000;
type Extras={settings:Record<string,unknown>|null;holiday:SaalscreenData['holiday']};
let extras:Extras={settings:null,holiday:null},extrasTimer:ReturnType<typeof setInterval>|undefined,lastPages=1;
const listeners=new Set<()=>void>();

/** Pages measured by the last running Saalscreen (control window); used for the slide duration. */
export function setSaalscreenPages(pages:number){if(Number.isInteger(pages)&&pages>=1&&pages<=50&&pages!==lastPages){lastPages=pages;listeners.forEach(listener=>listener())}}
export function saalscreenPages(){return lastPages}

const dayKey=(date:Date)=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
async function refreshExtras(){
 const api=(window.desktop as unknown as {community?:{saalscreenExtras?:(day:string)=>Promise<Extras|null>}}|undefined)?.community;
 if(!api?.saalscreenExtras)return;
 try{const next=await api.saalscreenExtras(dayKey(AppClock.now()));if(next&&JSON.stringify(next)!==JSON.stringify(extras)){extras=next;listeners.forEach(listener=>listener())}}catch{/* keep the last known values */}
}
/** Settings (settings.saalEvents) and today's NRW holiday, refreshed every five minutes. */
export function subscribeSaalscreenData(listener:()=>void){
 startCommunityRuntime();listeners.add(listener);
 if(!extrasTimer){void refreshExtras();extrasTimer=setInterval(()=>void refreshExtras(),5*60_000)}
 const off=subscribeCommunityRuntime(listener);
 return()=>{listeners.delete(listener);off();if(!listeners.size&&extrasTimer){clearInterval(extrasTimer);extrasTimer=undefined}};
}

const text=(value:unknown)=>typeof value==='string'?value.trim():'';
/** Latest date string a record mentions (end, delays, multi-day days, programme points); '' when none. */
function latestDay(event:Record<string,unknown>){
 const days:string[]=[];const visit=(value:unknown,depth:number)=>{if(depth>4||value==null)return;if(typeof value==='string'){const iso=/^(\d{4}-\d{2}-\d{2})/.exec(value)?.[1]??(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(value)?.slice(1).reverse().map((part,index)=>index?part.padStart(2,'0'):part).join('-'));if(iso)days.push(iso);return}if(typeof value==='object')for(const entry of Object.values(value as Record<string,unknown>))visit(entry,depth+1)};
 visit(event,0);return days.sort().at(-1)??'';
}
/**
 * Raw Firebase records for the Saalscreen: everything still upcoming, plus the other members of
 * their groups (base event for the Lord's Supper rhythm and row colours). Old history stays out
 * so the slide data sent to the outputs stays small.
 */
export function buildSaalscreenData(snapshot:{events:unknown[];rooms:unknown;announcements?:unknown[]},extra:Extras=extras,now=AppClock.now()):SaalscreenData{
 const records=snapshot.events.filter((event):event is Record<string,unknown>=>Boolean(event)&&typeof event==='object');
 const yesterday=dayKey(new Date(now.getTime()-86_400_000));
 const upcoming=records.filter(event=>latestDay(event)>=yesterday);
 const groups=new Set(upcoming.map(event=>text(event.groupID)||text(event.groupId)).filter(Boolean));
 const events=records.filter(event=>upcoming.includes(event)||groups.has(text(event.groupID)||text(event.groupId)));
 const rooms:Record<string,unknown>={};
 if(Array.isArray(snapshot.rooms))for(const room of snapshot.rooms){const value=room as Record<string,unknown>;const id=text(value?.roomId);if(id)rooms[id]=value}
 else if(snapshot.rooms&&typeof snapshot.rooms==='object')Object.assign(rooms,snapshot.rooms);
 // Message lines: only records that ask for the banner travel to the outputs.
 const messages=(Array.isArray((snapshot as {announcements?:unknown[]}).announcements)?(snapshot as {announcements:unknown[]}).announcements:[]).filter((message):message is Record<string,unknown>=>Boolean(message)&&typeof message==='object'&&[true,1,'true','1','yes','ja'].includes((message as Record<string,unknown>).showMeldungBanner as never));
 return{events,rooms,settings:extra.settings,holiday:extra.holiday,messages};
}
export function currentSaalscreenData(){return buildSaalscreenData(getCommunityRuntimeSnapshot())}
export function readSaalscreenData(value:unknown):SaalscreenData|null{
 try{const data=typeof value==='string'?JSON.parse(value):value;if(!data||typeof data!=='object'||!Array.isArray(data.events))return null;return{events:data.events,rooms:data.rooms&&typeof data.rooms==='object'?data.rooms:{},settings:data.settings??null,holiday:data.holiday??null,messages:Array.isArray(data.messages)?data.messages:[]}}catch{return null}
}

type NoticeRow={id:string;title:string;start:string;end?:string;room:string;status?:string;plannedStart?:string;plannedEnd?:string;plannedRoom?:string;cancelled?:boolean;reason?:string};
const localDay=(value:Date)=>dayKey(value),localTime=(value:Date)=>`${String(value.getHours()).padStart(2,'0')}:${String(value.getMinutes()).padStart(2,'0')}`;
/**
 * Room notice rows (test data, or older snapshots without raw records) as Saalscreen records, so the
 * notice always shows the Saalscreen rows: changed times struck through, new room in red, „entfällt“.
 */
export function noticeRowsAsRecords(rows:NoticeRow[]):SaalscreenData{
 const rooms:Record<string,unknown>={};const roomId=(name:string)=>{const id='room:'+name;if(name)rooms[id]={raumname:name};return id};
 const events=rows.map(row=>{
  const start=new Date(row.start),end=row.end?new Date(row.end):start,planned=row.plannedStart?new Date(row.plannedStart):null,plannedEnd=row.plannedEnd?new Date(row.plannedEnd):planned?new Date(planned.getTime()+(end.getTime()-start.getTime())):null;
  const cancelled=row.cancelled===true||row.status==='cancelled',shifted=Boolean(planned&&plannedEnd&&!cancelled);
  const base=shifted?{start:planned!,end:plannedEnd!}:{start,end};
  return{eventKey:row.id,titel:row.title,start_datum:localDay(base.start),start_uhrzeit:localTime(base.start),ende_datum:localDay(base.end),ende_uhrzeit:localTime(base.end),veranstaltungsort:'raum',raum:roomId(row.plannedRoom||row.room),
   ...(cancelled?{cancel:{enabled:true}}:{}),
   ...(shifted?{delay:{enabled:true,start:{date:localDay(start),time:localTime(start)},end:{date:localDay(end),time:localTime(end)},...(row.reason?{reason_de:row.reason}:{})}}:{}),
   ...(row.plannedRoom&&row.plannedRoom!==row.room&&!cancelled?{ersatzort:{typ:'raum',raum:roomId(row.room)}}:{})};
 });
 return{events,rooms,settings:{},holiday:null};
}
/** Saalscreen data for the room notice: the raw records the notice selected, else its rows. */
export function noticeSaalscreenData(notice:{events:NoticeRow[];records?:unknown[];rooms?:Record<string,unknown>}):SaalscreenData{
 // Cancelled events never appear on the room notice.
 return Array.isArray(notice.records)&&notice.records.length?{events:notice.records,rooms:notice.rooms??{},settings:{},holiday:null}:noticeRowsAsRecords(notice.events.filter(row=>row.cancelled!==true&&row.status!=='cancelled'));
}
