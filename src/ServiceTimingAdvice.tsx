import {useEffect,useMemo,useRef,useState,useSyncExternalStore} from 'react';
import {usePresentation} from './store';
import {AppClock} from './community/AppClock';
import {EventService,type ChurchEvent} from './community/EventService';
import {getCommunityRuntimeSnapshot,subscribeCommunityRuntime} from './community/communityRuntime';
import {bufferTone,estimateServiceSlides,planServiceTiming,slideContent,timingText,type SlideTimingEntry} from '../shared/slideTiming';
import {TIMING_ESTIMATE_BATCH} from '../shared/localTimingEstimate';
import {useSlideTiming} from './slideTimingStore';
import {useI18n} from './i18n';

type State=ReturnType<typeof usePresentation.getState>;
/** Planned end shifted by an announced later start; automatic end extensions are deliberately ignored. */
export function serviceTimingEndAtMs(state:Pick<State,'eventLink'|'serviceSession'>,events:Array<Record<string,unknown>>){
 const key=state.eventLink?.eventKey;if(!key)return undefined;
 const service=new EventService(events as ChurchEvent[]),event=service.getByKey(key);if(!event||service.isCancelled(event))return undefined;
 const end=service.getPlannedEnd(event)?.getTime();if(end===undefined||!Number.isFinite(end))return undefined;
 const planned=state.serviceSession?.plannedAtMs,announced=state.serviceSession?.announcedAtMs;
 return planned!==undefined&&announced!==undefined&&announced>planned?end+announced-planned:end;
}
/** Request payload for slides that still only have a rule-of-thumb estimate, without duplicates. */
function estimateRequestSlides(pending:SlideTimingEntry[]){
 const items=usePresentation.getState().items;
 const slides=pending.map(entry=>{const item=items.find(candidate=>candidate.id===entry.itemId),slide=item?.slides.find(candidate=>candidate.id===entry.slideId);if(!item||!slide)return null;const content=slideContent(item,slide);return {key:entry.aiKey,type:/^[A-Za-z]{1,32}$/.test(item.type)?item.type:'content',title:item.title.slice(0,200),text:content.text.slice(0,1200),...(content.notes?{notes:content.notes.slice(0,1500)}:{}),facts:{words:content.words,lines:content.lines,noteWords:content.noteWords,images:content.images,videos:content.videos,qrCodes:content.qrCodes,songParts:content.songParts,hasChorus:content.hasChorus,bibleReference:content.bibleReference}}}).filter((slide):slide is NonNullable<typeof slide>=>Boolean(slide));
 return [...new Map(slides.map(slide=>[slide.key,slide])).values()];
}
export const LIVE_ESTIMATE_BATCH=8,LIVE_ESTIMATE_RETRY_MS=600000;
/**
 * During ON AIR, slides without an AI check (rule of thumb or unchecked experience) are estimated in the background with the live model, starting at the
 * live slide. One small batch at a time; a failure waits ten minutes. It never touches the live take.
 */
function useLiveTimingEstimates(onAir:boolean,entries:SlideTimingEntry[],liveSlideId:string){
 const running=useRef(false),retryAt=useRef(0),[tick,setTick]=useState(0);
 const start=Math.max(0,entries.findIndex(entry=>entry.slideId===liveSlideId));
 // Rule-of-thumb slides first, then experience that the AI has not checked yet, each starting at the live slide.
 const ordered=[...entries.slice(start),...entries.slice(0,start)].filter(entry=>entry.needsAi),pending=[...ordered.filter(entry=>entry.source==='estimate'),...ordered.filter(entry=>entry.source!=='estimate')];
 const signature=pending.map(entry=>entry.key).join(',');
 useEffect(()=>{
  const api=window.desktop?.localTiming;
  if(!onAir||!api||!pending.length||running.current)return;
  const wait=retryAt.current-AppClock.now().getTime();
  if(wait>0){const timer=setTimeout(()=>setTick(value=>value+1),Math.min(wait,LIVE_ESTIMATE_RETRY_MS));return()=>clearTimeout(timer)}
  const slides=estimateRequestSlides(pending).slice(0,LIVE_ESTIMATE_BATCH);if(!slides.length)return;
  running.current=true;
  void api.estimate({timingEstimate:true,slides}).then(result=>{useSlideTiming.getState().mergeAi(result)}).catch(()=>{retryAt.current=AppClock.now().getTime()+LIVE_ESTIMATE_RETRY_MS}).finally(()=>{running.current=false;setTick(value=>value+1)});
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[onAir,signature,tick]);
}
const subscribeEvents=(callback:()=>void)=>subscribeCommunityRuntime(callback);
const eventsSnapshot=()=>getCommunityRuntimeSnapshot().events;

/** Advisory timing for the operator only. It reads the live take and never changes it. */
export function ServiceTimingAdvice(){
 const {tx}=useI18n();
 const onAir=usePresentation(s=>s.onAir),items=usePresentation(s=>s.items),liveItemId=usePresentation(s=>s.liveItemId),liveSlideId=usePresentation(s=>s.liveSlideId),liveTakenAtMs=usePresentation(s=>s.liveTakenAtMs),serviceSession=usePresentation(s=>s.serviceSession),eventLink=usePresentation(s=>s.eventLink);
 const history=useSlideTiming(s=>s.history),ai=useSlideTiming(s=>s.ai),events=useSyncExternalStore(subscribeEvents,eventsSnapshot);
 const entries=useMemo(()=>estimateServiceSlides(items,{history,ai}),[items,history,ai]);
 const [now,setNow]=useState(()=>AppClock.now().getTime());
 const inService=onAir&&items.find(item=>item.id===liveItemId)?.sectionId==='service';
 useLiveTimingEstimates(onAir,entries,liveSlideId);
 useEffect(()=>{if(!inService)return;setNow(AppClock.now().getTime());const timer=setInterval(()=>setNow(AppClock.now().getTime()),1000);return()=>clearInterval(timer)},[inService]);
 if(!onAir)return <TimingEstimateButton entries={entries}/>;
 if(!inService)return null;
 const plan=planServiceTiming(entries,{currentSlideId:liveSlideId,slideStartedAtMs:liveTakenAtMs??now,nowMs:now,endAtMs:serviceTimingEndAtMs({eventLink,serviceSession},events)});
 if(!plan)return null;
 return <div className="service-timing-advice" role="status">
  <span className="service-timing-pill" data-tone="estimate">{tx('Folie')} {timingText(plan.slideRemainingMs)}</span>
  {plan.bufferMs!==undefined&&<span className="service-timing-pill" data-tone={bufferTone(plan.bufferMs)}>{tx('Puffer bis Ende')} {timingText(plan.bufferMs)}</span>}
 </div>;
}

/** Estimates every slide without experience or a manual duration, in batches, before going ON AIR. */
function TimingEstimateButton({entries}:{entries:SlideTimingEntry[]}){
 const {tx}=useI18n(),[state,setState]=useState<'idle'|'busy'|'done'|'error'>('idle');
 const api=window.desktop?.localTiming,pending=entries.filter(entry=>entry.needsAi);
 if(!api||!entries.length)return null;
 const run=async()=>{
  setState('busy');
  try{
   const unique=estimateRequestSlides(pending);
   for(let index=0;index<unique.length;index+=TIMING_ESTIMATE_BATCH){
    if(usePresentation.getState().onAir)break;
    useSlideTiming.getState().mergeAi(await api.estimate({timingEstimate:true,slides:unique.slice(index,index+TIMING_ESTIMATE_BATCH)}));
   }
   setState('done');
  }catch{setState('error')}
 };
 if(state==='busy')return <span className="service-timing-status" role="status">{tx('Foliendauern werden geschätzt …')}</span>;
 return <span className="service-timing-actions">
  {pending.length>0&&<button type="button" className="service-timing-estimate" onClick={()=>void run()}>{tx('Foliendauer mit KI schätzen')}</button>}
  {state==='done'&&pending.length===0&&<span className="service-timing-status" role="status">{tx('Foliendauern geschätzt')}</span>}
  {state==='error'&&<span className="service-timing-status" role="alert">{tx('Nicht verfügbar')}</span>}
 </span>;
}
