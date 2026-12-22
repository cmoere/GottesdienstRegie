import {useLayoutEffect,useMemo,useRef,useState,type CSSProperties} from 'react';
import type {PostProgramRoomNoticeSnapshot} from './community/PostProgramRoomNoticeService';
import {useEventPresentationClock} from './EventScrollViewport';
import {formatEventDate,soonLabel} from './dynamicEventSlide';
import {AppClock} from './community/AppClock';
import {SaalscreenSlide} from './saalscreen/SaalscreenSlide';
import {noticeSaalscreenData} from './saalscreen/data';
const date=(value:string)=>formatEventDate(value);
const time=(value:string)=>new Date(value).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});
function ScrollCell({children,className=''}:{children:string;className?:string}){
 const outer=useRef<HTMLSpanElement>(null),inner=useRef<HTMLSpanElement>(null),[overflow,setOverflow]=useState(0);
 useLayoutEffect(()=>{const measure=()=>setOverflow(Math.max(0,(inner.current?.scrollWidth??0)-(outer.current?.clientWidth??0)));measure();const observer=typeof ResizeObserver==='undefined'?undefined:new ResizeObserver(measure);if(outer.current)observer?.observe(outer.current);let active=true;void document.fonts?.ready.then(()=>{if(active)measure()});return()=>{active=false;observer?.disconnect()}},[children]);
 const scale=(outer.current?.closest('.post-program-room-notice')?.getBoundingClientRect().width??1920)/1920||1;
 return <span ref={outer} data-overflow={overflow>1} className={`post-program-cell ${className}`}><span ref={inner} className={overflow>1?'post-program-scroll':''} style={{'--scroll-distance':`-${overflow}px`,'--scroll-duration':`${Math.max(10,overflow/scale/35+10)}s`} as CSSProperties}>{children}</span></span>;
}
/** Rows per page; the notice turns pages like the event slide instead of scrolling. */
export const POST_PROGRAM_ROWS_PER_PAGE=6,POST_PROGRAM_PAGE_MS=30000;
function NoticeClock({elapsed}:{elapsed:number}){
 void elapsed;
 return <time className="post-program-clock">{new Date().toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})} Uhr</time>;
}
export function PostProgramRoomNoticeView({snapshot}:{snapshot:PostProgramRoomNoticeSnapshot}){
 return snapshot.notice.type==='next-events'?<NextEventsNotice snapshot={snapshot} notice={snapshot.notice}/>:<RoomNoticeView snapshot={snapshot}/>;
}
/** „Raum verlassen“ (and the former table view). */
function RoomNoticeView({snapshot}:{snapshot:PostProgramRoomNoticeSnapshot}){
 const notice=snapshot.notice;
 const [fallbackStart]=useState(Date.now);
 const animationDelay=useMemo(()=>`-${Math.max(0,Date.now()-(snapshot.startedAtMs??fallbackStart))}ms`,[snapshot.startedAtMs,fallbackStart]);
 const {elapsed,reduced}=useEventPresentationClock(snapshot.startedAtMs??fallbackStart,false,true);
 const events=notice.type==='next-events'?notice.events:[];
 const pageCount=Math.max(1,Math.ceil(events.length/POST_PROGRAM_ROWS_PER_PAGE)),page=Math.floor(elapsed/POST_PROGRAM_PAGE_MS)%pageCount;
 const rows=events.slice(page*POST_PROGRAM_ROWS_PER_PAGE,(page+1)*POST_PROGRAM_ROWS_PER_PAGE);
 const seconds=Math.ceil((POST_PROGRAM_PAGE_MS-elapsed%POST_PROGRAM_PAGE_MS)/1000);
 return <section data-output-layout="fluid" data-notice={notice.type} className="post-program-room-notice" aria-label="Nachprogramm-Raumhinweis" style={{'--event-animation-delay':animationDelay} as CSSProperties}>
  <header style={{background:snapshot.headerColor}}>{notice.type==='next-events'?<><span>Ihre nächsten Veranstaltungen</span><NoticeClock elapsed={elapsed}/></>:<span>{notice.text}</span>}</header>
  <div className="post-program-body" data-reduced-motion={reduced}>{notice.type==='leave-room'?null:<><div className="post-program-columns">{['Datum','Uhrzeit','Veranstaltung','Raum'].map(label=><span key={label}>{label}</span>)}</div><div className="post-program-page" key={page} style={{'--post-rows':POST_PROGRAM_ROWS_PER_PAGE} as CSSProperties}>{rows.map((event,index)=>{const range=`${time(event.start)}${event.end?`–${time(event.end)}`:''}`,previous=event.plannedStart&&(time(event.plannedStart)!==time(event.start)||(event.plannedEnd&&event.end&&time(event.plannedEnd)!==time(event.end)))?`${time(event.plannedStart)}${event.plannedEnd?`–${time(event.plannedEnd)}`:''}`:'';return <div className="post-program-row" data-cancelled={(event.cancelled||event.status==='cancelled')===true} key={`${event.id}:${index}`}><ScrollCell>{soonLabel({startMs:new Date(event.start).getTime(),cancelled:(event.cancelled||event.status==='cancelled')===true||event.status==='cancelled',changed:Boolean(previous)||event.status==='delayed'},AppClock.now().getTime())||date(event.start)}</ScrollCell>{previous&&previous!==range&&!(event.cancelled||event.status==='cancelled')?<span className="post-program-cell post-program-change"><s>{previous}</s><b>{range}</b></span>:<ScrollCell>{range}</ScrollCell>}<span className="post-program-cell post-program-title-cell"><span className="post-program-title-line">{(event.cancelled||event.status==='cancelled')?<span className="event-cancel-swap"><span className="event-cancel-swap-title"><ScrollCell className="post-program-title">{event.title}</ScrollCell></span><span className="event-cancel-swap-note post-program-title" aria-hidden="true">entfällt</span></span>:<ScrollCell className="post-program-title">{event.title}</ScrollCell>}</span>{event.reason&&<small className="post-program-reason">{event.reason}</small>}</span>{event.plannedRoom&&!(event.cancelled||event.status==='cancelled')?<span className="post-program-cell post-program-change"><s>{event.plannedRoom}</s><b>{event.room}</b></span>:<ScrollCell>{event.room}</ScrollCell>}</div>})}</div><footer className="post-program-footer"><span>Seite {page+1}/{pageCount}</span>{pageCount>1&&<span>Nächste Seite in: {String(seconds).padStart(2,'0')} Sek.</span>}</footer></>}</div>
 </section>;
}

/**
 * „Ihre nächsten Veranstaltungen“: the rows work like the Saalscreen (struck-through changes, new room in
 * red, „entfällt“, Lord's Supper and accessibility symbols, reasons, info texts, measured pages), while the
 * notice keeps its own look: black background, white text and the coloured header bar.
 */
function NextEventsNotice({snapshot,notice}:{snapshot:PostProgramRoomNoticeSnapshot;notice:Extract<PostProgramRoomNoticeSnapshot['notice'],{type:'next-events'}>}){
 const [fallbackStart]=useState(Date.now);
 const data=useMemo(()=>noticeSaalscreenData(notice),[notice]);
 const reduced=typeof window!=='undefined'&&(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false);
 return <section data-output-layout="fluid" data-notice="next-events" className="post-program-room-notice post-program-room-notice--saalscreen" aria-label="Nachprogramm-Raumhinweis">
  <SaalscreenSlide properties={{eventStartedAtMs:snapshot.startedAtMs??fallbackStart}} live staticPreview={false} reduced={reduced} variant={{kind:'room-notice',headerColor:snapshot.headerColor}} fixedData={data}/>
 </section>;
}
