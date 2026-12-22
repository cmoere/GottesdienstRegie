import {AiThinking,useAiProgress} from './localSlides/AiThinking';
import {useEffect,useMemo,useRef,useState} from 'react';
import {usePresentation} from './store';
import {AppClock} from './community/AppClock';
import {getCommunityRuntimeSnapshot,subscribeCommunityRuntime} from './community/communityRuntime';
import {bufferTone,estimateServiceSlides,planServiceTiming,slideContent,timingText,type SlideTimingEntry} from '../shared/slideTiming';
import {TIMING_ESTIMATE_BATCH} from '../shared/localTimingEstimate';
import {useSlideTiming} from './slideTimingStore';
import {serviceTimingContext,serviceTimingEndAtMs} from './serviceTimingContext';
import {sermonPreacherFor,useSermonPreacher} from './sermonPreacher';
export {serviceTimingEndAtMs} from './serviceTimingContext';
import {useI18n} from './i18n';

/** Request payload for slides that still only have a rule-of-thumb estimate, without duplicates. */
function estimateRequestSlides(pending:SlideTimingEntry[]){
 const items=usePresentation.getState().items;
 const slides=pending.map(entry=>{const item=items.find(candidate=>candidate.id===entry.itemId),slide=item?.slides.find(candidate=>candidate.id===entry.slideId);if(!item||!slide)return null;const content=slideContent(item,slide);return {key:entry.aiKey,type:/^[A-Za-z]{1,32}$/.test(item.type)?item.type:'content',title:item.title.slice(0,200),text:content.text.slice(0,1200),...(content.notes?{notes:content.notes.slice(0,1500)}:{}),facts:{words:content.words,lines:content.lines,noteWords:content.noteWords,images:content.images,videos:content.videos,qrCodes:content.qrCodes,songParts:content.songParts,repeats:content.repeats,hasChorus:content.hasChorus,bibleReference:content.bibleReference}}}).filter((slide):slide is NonNullable<typeof slide>=>Boolean(slide));
 return [...new Map(slides.map(slide=>[slide.key,slide])).values()];
}
export const LIVE_ESTIMATE_BATCH=8,LIVE_ESTIMATE_RETRY_MS=600000,EDIT_SETTLE_MS=4000;
/**
 * Slides without an AI check (rule of thumb or unchecked experience) are estimated automatically in the background, without any button.
 * Outside ON AIR it waits until editing has settled and sends larger batches; during ON AIR it uses small batches with the live model,
 * starting at the live slide. A failure waits ten minutes. It never touches the live take.
 */
function useAutomaticTimingEstimates(onAir:boolean,entries:SlideTimingEntry[],liveSlideId:string){
 const running=useRef(false),retryAt=useRef(0),[tick,setTick]=useState(0),[busy,setBusy]=useState(false);
 const start=Math.max(0,entries.findIndex(entry=>entry.slideId===liveSlideId));
 // Rule-of-thumb slides first, then experience that the AI has not checked yet, each starting at the live slide.
 const ordered=[...entries.slice(start),...entries.slice(0,start)].filter(entry=>entry.needsAi),pending=[...ordered.filter(entry=>entry.source==='estimate'),...ordered.filter(entry=>entry.source!=='estimate')];
 const signature=pending.map(entry=>entry.key).join(',');
 useEffect(()=>{
  const api=window.desktop?.localTiming;
  if(!api||!pending.length||running.current)return;
  const wait=Math.max(retryAt.current-AppClock.now().getTime(),onAir?0:EDIT_SETTLE_MS);
  const send=()=>{
   const slides=estimateRequestSlides(pending).slice(0,onAir?LIVE_ESTIMATE_BATCH:TIMING_ESTIMATE_BATCH);if(!slides.length)return;
   running.current=true;setBusy(true);
   void api.estimate({timingEstimate:true,slides}).then(result=>{useSlideTiming.getState().mergeAi(result)}).catch(()=>{retryAt.current=AppClock.now().getTime()+LIVE_ESTIMATE_RETRY_MS}).finally(()=>{running.current=false;setBusy(false);setTick(value=>value+1)});
  };
  if(wait>0){const timer=setTimeout(()=>{if(retryAt.current>AppClock.now().getTime())setTick(value=>value+1);else send()},Math.min(wait,LIVE_ESTIMATE_RETRY_MS));return()=>clearTimeout(timer)}
  send();
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[onAir,signature,tick]);
 return busy;
}
/** The community snapshot is a fresh copy on every read, so it must not be used as a useSyncExternalStore snapshot (endless re-render). */
function useCommunityEvents(){
 const [events,setEvents]=useState(()=>getCommunityRuntimeSnapshot().events);
 useEffect(()=>{const refresh=()=>setEvents(getCommunityRuntimeSnapshot().events);refresh();return subscribeCommunityRuntime(refresh)},[]);
 return events;
}

/** Thinking line while the AI estimates slide durations in the background. */
function TimingThinking(){const progress=useAiProgress(true);return <AiThinking compact situation={{task:'timing',progress}}/>}

/** Advisory timing for the operator only. It reads the live take and never changes it. */
export function ServiceTimingAdvice(){
 const {tx}=useI18n();
 const onAir=usePresentation(s=>s.onAir),items=usePresentation(s=>s.items),liveItemId=usePresentation(s=>s.liveItemId),liveSlideId=usePresentation(s=>s.liveSlideId),liveTakenAtMs=usePresentation(s=>s.liveTakenAtMs),serviceSession=usePresentation(s=>s.serviceSession),eventLink=usePresentation(s=>s.eventLink);
 const history=useSlideTiming(s=>s.history),ai=useSlideTiming(s=>s.ai),events=useCommunityEvents();
 const date=usePresentation(s=>s.date),knownPreacher=useSermonPreacher(s=>s.byDate[date]);
 const eventKey=eventLink?.eventKey,context=useMemo(()=>serviceTimingContext(eventKey,events,knownPreacher??sermonPreacherFor(date)),[eventKey,events,knownPreacher,date]);
 const entries=useMemo(()=>estimateServiceSlides(items,{history,ai,context}),[items,history,ai,context]);
 const [now,setNow]=useState(()=>AppClock.now().getTime());
 const inService=onAir&&items.find(item=>item.id===liveItemId)?.sectionId==='service';
 const estimating=useAutomaticTimingEstimates(onAir,entries,liveSlideId);
 useEffect(()=>{if(!inService)return;setNow(AppClock.now().getTime());const timer=setInterval(()=>setNow(AppClock.now().getTime()),1000);return()=>clearInterval(timer)},[inService]);
 if(!onAir)return estimating?<span className="service-timing-status"><TimingThinking/></span>:null;
 if(!inService)return null;
 const plan=planServiceTiming(entries,{currentSlideId:liveSlideId,slideStartedAtMs:liveTakenAtMs??now,nowMs:now,endAtMs:serviceTimingEndAtMs({eventLink,serviceSession},events)});
 if(!plan)return null;
 return <div className="service-timing-advice" role="status">
  <span className="service-timing-pill" data-tone="estimate">{tx('Folie')} {timingText(plan.slideRemainingMs)}</span>
  {plan.bufferMs!==undefined&&<span className="service-timing-pill" data-tone={bufferTone(plan.bufferMs)}>{tx('Puffer bis Ende')} {timingText(plan.bufferMs)}</span>}
 </div>;
}
