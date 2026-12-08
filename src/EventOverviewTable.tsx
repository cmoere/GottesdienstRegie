import {useLayoutEffect,useRef,type CSSProperties} from 'react';
import {soonLabel,type eventSlideItems} from './dynamicEventSlide';
import {AppClock} from './community/AppClock';
import {EVENT_TABLE_TITLE_WIDTH} from './autoSlideLayout';
import {EVENT_TABLE_ROWS_PER_PAGE} from './eventOverviewPresentation';

type EventRow=Omit<ReturnType<typeof eventSlideItems>[number],'startMs'|'changed'>&{startMs?:number;changed?:boolean};

function TableEventTitle({title,elapsed,reduced,startsAfterMs}:{title:string;elapsed:number;reduced:boolean;startsAfterMs:number}){
 const viewport=useRef<HTMLDivElement>(null),text=useRef<HTMLSpanElement>(null),clock=useRef(elapsed),activeMotion=useRef<Animation|undefined>(undefined);
 clock.current=elapsed;
 useLayoutEffect(()=>{
  const container=viewport.current,node=text.current;
  if(!container||!node)return;
  let animation:Animation|undefined,disposed=false;
  const measure=()=>{
   if(disposed)return;
   animation?.cancel();animation=undefined;activeMotion.current=undefined;
   const distance=Math.max(0,node.scrollWidth-container.clientWidth);
   if(reduced||distance<=1||!node.animate)return;
   const scale=container.clientWidth/EVENT_TABLE_TITLE_WIDTH;
   const travelMs=distance/scale/35*1000,duration=travelMs+10000;
   animation=node.animate([{transform:'translateX(0)',offset:0},{transform:'translateX(0)',offset:5000/duration},{transform:`translateX(-${distance}px)`,offset:(5000+travelMs)/duration},{transform:`translateX(-${distance}px)`,offset:1}],{duration,delay:startsAfterMs,easing:'linear',fill:'forwards'});
   animation.currentTime=clock.current;
   activeMotion.current=animation;
  };
  measure();
  const observer=typeof ResizeObserver==='undefined'?undefined:new ResizeObserver(measure);
  observer?.observe(container);
  void document.fonts?.ready.then(measure);document.fonts?.addEventListener('loadingdone',measure);window.addEventListener('resize',measure);
  return()=>{disposed=true;animation?.cancel();activeMotion.current=undefined;observer?.disconnect();document.fonts?.removeEventListener('loadingdone',measure);window.removeEventListener('resize',measure)};
 },[title,reduced,startsAfterMs]);
 useLayoutEffect(()=>{if(activeMotion.current)activeMotion.current.currentTime=elapsed},[elapsed]);
 return <div ref={viewport} className="event-table-title-viewport" style={{overflowX:reduced?'auto':'hidden'}}><span ref={text} className="event-table-title" style={{whiteSpace:'nowrap'}}>{title}</span></div>;
}

export function EventOverviewTable({items,elapsed,reduced=false}:{items:EventRow[];elapsed:number;reduced?:boolean}){
 const now=AppClock.now().getTime();
 return <div role="table" aria-label="Nächste Veranstaltungen" className="event-overview-table">
  <div role="rowgroup" className="event-table-heading"><div role="row" className="event-table-row">{['Datum','Uhrzeit','Veranstaltung','Ort/Raum'].map(label=><div key={label} role="columnheader">{label}</div>)}</div></div>
  <div className="event-table-viewport event-table-page" style={{"--event-rows":EVENT_TABLE_ROWS_PER_PAGE} as CSSProperties}>
   <div role="rowgroup">{items.map((event,index)=><div role="row" className="event-table-row" key={`${event.title}:${event.details}:${index}`}>
    <div role="cell" className="event-table-date" data-soon={Boolean(soonLabel(event,now))}>{soonLabel(event,now)||event.date}</div>
    <div role="cell" className="event-table-time" data-cancelled={event.cancelled}>{event.previousTime&&!event.cancelled?<><s className="event-table-previous">{event.previousTime}</s><span className="event-table-changed">{event.time}</span></>:event.time}</div>
    <div role="cell" className="event-table-event" data-cancelled={event.cancelled}><div className="event-table-title-line">{event.cancelled&&<span className="event-table-cancelled-badge">Fällt aus</span>}{event.cancelled?<span className="event-cancel-swap"><span className="event-cancel-swap-title"><TableEventTitle title={event.title} elapsed={elapsed} reduced={reduced} startsAfterMs={0}/></span><span className="event-cancel-swap-note" aria-hidden="true">Fällt aus</span></span>:<TableEventTitle title={event.title} elapsed={elapsed} reduced={reduced} startsAfterMs={0}/>}</div>{!event.cancelled&&event.reason&&<div className="event-table-status event-table-reason"><span className="event-table-info" aria-hidden="true">i</span><TableEventTitle title={event.reason} elapsed={elapsed} reduced={reduced} startsAfterMs={0}/></div>}</div>
    <div role="cell" className="event-table-room" data-cancelled={event.cancelled}>{event.previousLocation&&!event.cancelled?<><s className="event-table-previous">{event.previousLocation}</s><span className="event-table-changed">{event.location}</span></>:event.location}</div>
   </div>)}</div>
  </div>
 </div>;
}
