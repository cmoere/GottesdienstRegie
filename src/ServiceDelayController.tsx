import {useEffect,useRef} from 'react';
import {create} from 'zustand';
import {usePresentation} from './store';
import {useLiveOutputPreview} from './liveOutputPreview';
import {getCommunityRuntimeSnapshot,subscribeCommunityRuntime} from './community/communityRuntime';
import {AppClock} from './community/AppClock';
import {localServiceTime,serviceDelayTimes,serviceEventEndAtMs} from './serviceDelayModel';
import {formatDelayShort,serviceDelayMinutes,serviceDelayText,serviceEarlyMinutes,serviceStartsEarly,type ServiceDelaySnapshot} from '../shared/serviceDelay';
import {updateEventDelayAt,updateEventEndAt} from './events';
import {useI18n} from './i18n';
import type {QuickScreenConfig} from './preferences';
import {forecastServiceEndAtMs} from './serviceTimingContext';
import {useSlideTiming} from './slideTimingStore';
import {sermonPreacherFor} from './sermonPreacher';
import './serviceDelayOperator.css';
/** The forecast end must exceed the event end by this much, and stay so for a while, before the event is extended. */
export const END_FORECAST_THRESHOLD_MS=5*60_000,END_FORECAST_STABLE_MS=2*60_000;
export type EndForecast={forecastAtMs:number;endAtMs:number;lateMinutes:number;extendedTo?:number};
type OperatorDelay={minutes:number;early?:boolean;reason:string;syncError:string;syncing:boolean};
export const useServiceDelay=create<{state:ServiceDelaySnapshot|null;operator:OperatorDelay|null;endSyncError?:string;endForecast?:EndForecast|null}>(()=>({state:null,operator:null,endSyncError:'',endForecast:null}));
/** The shared clock observes lateness even when neither the slide nor the event changes. */
export function ServiceDelayController({quick=null,canSync=false,showOperatorNotice=true}:{quick?:QuickScreenConfig|null;canSync?:boolean;showOperatorNotice?:boolean}){
 const props=useRef({quick,canSync}),refresh=useRef(()=>{});props.current={quick,canSync};
 useEffect(()=>refresh.current(),[quick,canSync]);
 useEffect(()=>{
  const initial=getCommunityRuntimeSnapshot();let events=initial.events,connectionMode=initial.mode;let rawKey='',rawEvents=events,rawCache:ReturnType<typeof serviceDelayTimes>=null;
  let busy=false,disposed=false,key='',localPlan:number|undefined,lastLocal='',override:number|undefined,overrideEventTime:number|undefined,revision=0,signature='';
  let held:{key:string;times:NonNullable<ReturnType<typeof serviceDelayTimes>>}|undefined;let cycleStartedAtMs:number|undefined,syncing=false,syncError='',retryAt=0,lastWritten='',operatorSignature='';let committedAtMs:number|undefined,announcedAtMs:number|undefined,announceKey='',lastQuickCountdown=false,endSyncing=false,endRetryAt=0,lastEndWritten='';let forecastSince:number|undefined,forecastSignature='',extendedTo:number|undefined;
  const publish=(next:Omit<ServiceDelaySnapshot,'revision'>|null)=>{const value=JSON.stringify(next);if(value===signature)return;signature=value;const state=next?{...next,revision:++revision}:null;useServiceDelay.setState({state});void window.desktop?.sendServiceDelay?.(state)?.catch(()=>{})};
  const tick=()=>{
   if(busy||disposed)return;busy=true;
   try{
    const state=usePresentation.getState(),output=useLiveOutputPreview.getState().slide,context=output?.bannerContext,now=AppClock.now().getTime(),quick=props.current.quick;
    const nextKey=JSON.stringify([state.presentationId,state.eventLink?.eventKey,state.date,state.liveSessionStartedAtMs,state.serviceSession?.delayEpoch]);
    if(nextKey!==key){key=nextKey;localPlan=localServiceTime(state.date,state.serviceTime);lastLocal=state.serviceTime;override=undefined;overrideEventTime=undefined;cycleStartedAtMs=undefined;lastWritten='';retryAt=0;syncError='';committedAtMs=undefined;lastEndWritten='';endRetryAt=0;forecastSince=undefined;extendedTo=undefined;useServiceDelay.setState({endSyncError:''})}
    if(localPlan===undefined)localPlan=localServiceTime(state.date,state.serviceTime);
    const inputKey=JSON.stringify([key,state.serviceTime]);if(inputKey!==rawKey||events!==rawEvents){rawKey=inputKey;rawEvents=events;rawCache=serviceDelayTimes({date:state.date,serviceTime:state.serviceTime,eventKey:state.eventLink?.eventKey,linkedTime:state.eventLink?.timeSnapshot},events,localPlan)}
    // Community events can be briefly unavailable (reconnect, refresh). Forgetting the later start would let the schedule fall back to the
    // planned time and jump into the service; keep the last known times of the same linked event instead.
    if(rawCache&&state.eventLink?.eventKey)held={key:inputKey,times:rawCache};const linkedKey=state.eventLink?.eventKey,missing=Boolean(linkedKey)&&!events.some(event=>(event as {eventKey?:string})?.eventKey===linkedKey);const raw=rawCache??(held?.key===inputKey&&missing?held.times:null);
    if(state.serviceTime!==lastLocal){lastLocal=state.serviceTime;override=localServiceTime(state.date,state.serviceTime);overrideEventTime=raw?.effectiveAtMs}
    if(override!==undefined&&raw&&(raw.effectiveAtMs===override||raw.effectiveAtMs!==overrideEventTime))override=undefined;
    const times=raw&&override!==undefined?{...raw,effectiveAtMs:override}:raw;
    const quickCountdown=quick?.type==='countdown',returnedFromQuick=lastQuickCountdown&&!quickCountdown&&state.items.find(i=>i.id===state.liveItemId)?.sectionId==='pre';lastQuickCountdown=quickCountdown;
    const started=state.serviceSession?.started===true||(state.onAir&&!quick&&context?.liveSection==='service'&&!context.countdownActive&&!['pre','warmup'].includes(state.items.find(i=>i.id===state.liveItemId)?.sectionId??''));
    if(started&&state.onAir&&committedAtMs===undefined)committedAtMs=now;
    const scheduledAtMs=times?.effectiveAtMs,plannedAtMs=times?.plannedAtMs,old=state.serviceSession;
    const nextAnnounceKey=JSON.stringify([state.presentationId,state.eventLink?.eventKey,state.date,state.liveSessionStartedAtMs]);if(nextAnnounceKey!==announceKey){announceKey=nextAnnounceKey;announcedAtMs=undefined}
    // The announced start is the later start confirmed before the planned start was reached, or a later manual change in
    // the control room. Five-minute steps written automatically after the planned start never move it.
    if(times){const confirmed=serviceStartsEarly(times)?times.effectiveAtMs:Math.max(times.plannedAtMs,times.effectiveAtMs);if(override!==undefined)announcedAtMs=Math.max(times.plannedAtMs,override);else if(now<times.plannedAtMs||announcedAtMs===undefined)announcedAtMs=confirmed}else announcedAtMs=undefined;
    if(state.onAir){
     const deferred=old?.deferred===true||returnedFromQuick&&!started&&plannedAtMs!==undefined&&now>=plannedAtMs;
     const startedAtMs=started?(old?.started&&old.startedAtMs!==undefined?old.startedAtMs:committedAtMs??now):undefined;
     if(old?.started!==started||old?.startedAtMs!==startedAtMs||old?.announcedAtMs!==announcedAtMs||old?.scheduledAtMs!==scheduledAtMs||old?.plannedAtMs!==plannedAtMs||old?.deferred!==deferred)usePresentation.setState({serviceSession:{...old,started,startedAtMs,announcedAtMs,scheduledAtMs,plannedAtMs,deferred,...(old?.scheduledAtMs!==scheduledAtMs?{countdownComplete:false}:{})}});
    }
    const preService=!started&&context?.liveSection!=='post',visible=times&&serviceDelayText({...times,revision:0},now);
    const operator=preService&&visible?{...(serviceStartsEarly(times!)?{minutes:serviceEarlyMinutes(times!),early:true}:{minutes:serviceDelayMinutes(times!,now)}),reason:times!.reason,syncError,syncing}:null;
    const op=JSON.stringify(operator);if(op!==operatorSignature){operatorSignature=op;useServiceDelay.setState({operator})}
    const allowed=state.onAir&&Boolean(output)&&preService&&(!quick||quickCountdown)&&(context?.liveSection==='pre'||context?.liveSection==='warmup'||context?.countdownActive===true||quickCountdown);
    if(visible&&cycleStartedAtMs===undefined)cycleStartedAtMs=now;
    publish(allowed&&times?{...times,...(cycleStartedAtMs!==undefined?{cycleStartedAtMs}:{})}:null);
    const eligible=props.current.canSync&&state.onAir&&!state.testPostProgramScenario&&(preService||committedAtMs!==undefined)&&times&&(now>times.plannedAtMs||override!==undefined&&override>times.plannedAtMs)&&(override!==undefined||now>=times.effectiveAtMs)&&state.eventLink?.eventKey&&connectionMode==='online';
    const observed=override!==undefined?Math.max(now,override):committedAtMs??now,minute=Math.floor(observed/60000)*60000,writeKey=key+':'+minute;
    if(eligible&&!syncing&&minute>times!.plannedAtMs&&minute>=times!.effectiveAtMs&&lastWritten!==writeKey&&now>=retryAt){
     const sourceKey=key,eventKey=state.eventLink!.eventKey,serviceTime=state.serviceTime;
     const current=()=>{const s=usePresentation.getState();return !disposed&&props.current.canSync&&s.onAir&&!s.testPostProgramScenario&&s.serviceTime===serviceTime&&(!s.serviceSession?.started||committedAtMs!==undefined)&&JSON.stringify([s.presentationId,s.eventLink?.eventKey,s.date,s.liveSessionStartedAtMs,s.serviceSession?.delayEpoch])===sourceKey};
     syncing=true;syncError='';
     void updateEventDelayAt(eventKey,minute,current).then(()=>{if(current()){lastWritten=writeKey;syncError=''}}).catch(error=>{if(current()){retryAt=AppClock.now().getTime()+15000;syncError=String(error instanceof Error?error.message:error)}}).finally(()=>{syncing=false;if(!disposed)tick()});
    }
    // A service that overruns its saved end keeps the event current: extend the effective end while service content is live.
    const serviceRunning=(s:ReturnType<typeof usePresentation.getState>,section:string|undefined)=>s.onAir&&!s.testPostProgramScenario&&section==='service'&&s.items.find(i=>i.id===s.liveItemId)?.sectionId==='service';
    const endAtMs=serviceEventEndAtMs(state.eventLink?.eventKey,events),endKey=key+':end:'+endAtMs;
    if(props.current.canSync&&!quick&&started&&serviceRunning(state,context?.liveSection)&&state.eventLink?.eventKey&&connectionMode==='online'&&endAtMs!==undefined&&now>=endAtMs&&!endSyncing&&lastEndWritten!==endKey&&now>=endRetryAt){
     const sourceKey=key,eventKey=state.eventLink.eventKey;
     const current=()=>{const s=usePresentation.getState();return !disposed&&props.current.canSync&&!props.current.quick&&serviceRunning(s,useLiveOutputPreview.getState().slide?.bannerContext?.liveSection)&&JSON.stringify([s.presentationId,s.eventLink?.eventKey,s.date,s.liveSessionStartedAtMs,s.serviceSession?.delayEpoch])===sourceKey};
     endSyncing=true;
     void updateEventEndAt(eventKey,now,current).then(()=>{if(current()){lastEndWritten=endKey;useServiceDelay.setState({endSyncError:''})}}).catch(error=>{if(current()){endRetryAt=AppClock.now().getTime()+15000;useServiceDelay.setState({endSyncError:String(error instanceof Error?error.message:error)})}}).finally(()=>{endSyncing=false;if(!disposed)tick()});
    }
    // During the service: if the rest of the service will probably end clearly after the event end, extend it in advance.
    const running=!quick&&started&&serviceRunning(state,context?.liveSection);
    const timing=useSlideTiming.getState(),forecast=running?forecastServiceEndAtMs(state,events,{history:timing.history,ai:timing.ai,sermonPreacher:sermonPreacherFor(state.date)},now):undefined;
    const lateBy=forecast!==undefined&&endAtMs!==undefined?forecast-endAtMs:0;
    if(lateBy>=END_FORECAST_THRESHOLD_MS)forecastSince??=now;else forecastSince=undefined;
    const nextForecast=forecast!==undefined&&endAtMs!==undefined?{forecastAtMs:Math.round(forecast/60000)*60000,endAtMs,lateMinutes:Math.round(lateBy/60000),...(extendedTo!==undefined?{extendedTo}:{})}:null;
    const nextSignature=JSON.stringify(nextForecast);if(nextSignature!==forecastSignature){forecastSignature=nextSignature;useServiceDelay.setState({endForecast:nextForecast})}
    if(props.current.canSync&&forecast!==undefined&&forecastSince!==undefined&&now-forecastSince>=END_FORECAST_STABLE_MS&&state.eventLink?.eventKey&&connectionMode==='online'&&endAtMs!==undefined&&!endSyncing&&lastEndWritten!==endKey&&now>=endRetryAt){
     const sourceKey=key,eventKey=state.eventLink.eventKey,target=forecast;
     const current=()=>{const s=usePresentation.getState();return !disposed&&props.current.canSync&&!props.current.quick&&serviceRunning(s,useLiveOutputPreview.getState().slide?.bannerContext?.liveSection)&&JSON.stringify([s.presentationId,s.eventLink?.eventKey,s.date,s.liveSessionStartedAtMs,s.serviceSession?.delayEpoch])===sourceKey};
     endSyncing=true;
     void updateEventEndAt(eventKey,target,current).then(written=>{if(current()){lastEndWritten=endKey;forecastSince=undefined;if(written)extendedTo=endAtMs+(Math.floor((target-endAtMs)/300000)+1)*300000;useServiceDelay.setState({endSyncError:''})}}).catch(error=>{if(current()){endRetryAt=AppClock.now().getTime()+15000;useServiceDelay.setState({endSyncError:String(error instanceof Error?error.message:error)})}}).finally(()=>{endSyncing=false;if(!disposed)tick()});
    }
   }finally{busy=false}
  };
  refresh.current=tick;
  const offState=usePresentation.subscribe((state,previous)=>{if(state.onAir!==previous.onAir||state.presentationId!==previous.presentationId||state.eventLink?.eventKey!==previous.eventLink?.eventKey||state.serviceTime!==previous.serviceTime||state.date!==previous.date||state.testPostProgramScenario!==previous.testPostProgramScenario||state.serviceSession!==previous.serviceSession)tick()}),offOutput=useLiveOutputPreview.subscribe(tick),offCommunity=subscribeCommunityRuntime(()=>{const snapshot=getCommunityRuntimeSnapshot();events=snapshot.events;connectionMode=snapshot.mode;tick()});tick();const timer=setInterval(tick,1000);
  return()=>{disposed=true;clearInterval(timer);refresh.current=()=>{};offState();offOutput();offCommunity();useServiceDelay.setState({state:null,operator:null,endSyncError:'',endForecast:null});void window.desktop?.sendServiceDelay?.(null)?.catch(()=>{})};
 },[]);
 return showOperatorNotice?<OperatorServiceDelayNotice/>:null;
}
export function OperatorServiceDelayNotice(){
 const value=useServiceDelay(s=>s.operator),endSyncError=useServiceDelay(s=>s.endSyncError),forecast=useServiceDelay(s=>s.endForecast),{tx,locale,language}=useI18n();
 const clock=(at:number)=>new Date(at).toLocaleTimeString(locale,{hour:'2-digit',minute:'2-digit'});
 const end=forecast&&(forecast.extendedTo!==undefined||forecast.lateMinutes>=2)?<aside className="operator-service-delay operator-service-end" data-extended={forecast.extendedTo!==undefined} role="status" title={tx('Prognose aus den geschätzten Foliendauern bis zum Ende des Gottesdienstes')}><strong>{forecast.extendedTo!==undefined?tx('Ende verlängert bis {time}').replace('{time}',clock(forecast.extendedTo)):tx('Ende voraussichtlich {time}').replace('{time}',clock(forecast.forecastAtMs))+' · +'+forecast.lateMinutes+' '+tx('Min.')}</strong>{forecast.extendedTo===undefined&&forecast.lateMinutes>=5?<span>{tx('Die Veranstaltung wird verlängert, wenn das so bleibt.')}</span>:null}</aside>:null;
 if(!value)return endSyncError?<aside className="operator-service-delay" role="status"><span role="alert">{tx('Die Veranstaltung konnte nicht synchronisiert werden.\n\n{value1}',{value1:endSyncError})}</span></aside>:end;
 return <><aside className="operator-service-delay" data-early={value.early===true} role="status"><strong>{value.early?<>{tx('Gottesdienst beginnt früher')} · −{value.minutes>=60?formatDelayShort(value.minutes,language==='en'?'en':'de'):<>{value.minutes} {tx('Min.')}</>}</>:<>{tx('Gottesdienst verspätet')} · +{value.minutes>=60?formatDelayShort(value.minutes,language==='en'?'en':'de'):<>{value.minutes} {tx('Min.')}</>}</>}</strong><span>{value.reason}</span>{value.syncError&&<span role="alert">{tx('Die Veranstaltung konnte nicht synchronisiert werden.\n\n{value1}',{value1:value.syncError})}</span>}</aside>{end}</>;
}
