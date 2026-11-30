import {useEffect} from 'react';
import {create} from 'zustand';
import {usePresentation} from './store';
import {useLiveOutputPreview} from './liveOutputPreview';
import {getCommunityRuntimeSnapshot,subscribeCommunityRuntime} from './community/communityRuntime';
import {AppClock} from './community/AppClock';
import {localServiceTime,serviceDelayTimes} from './serviceDelayModel';
import type {ServiceDelaySnapshot} from '../shared/serviceDelay';
export const useServiceDelay=create<{state:ServiceDelaySnapshot|null}>(()=>({state:null}));
/** Independent from slide delivery: changing a reason/time must never restart media. */
export function ServiceDelayController(){
 useEffect(()=>{
  let events=getCommunityRuntimeSnapshot().events;
  let busy=false,disposed=false,key='',localPlan:number|undefined,lastLocal='',override:number|undefined,overrideEventTime:number|undefined,revision=0,signature='';
  const publish=(next:Omit<ServiceDelaySnapshot,'revision'>|null)=>{const value=JSON.stringify(next);if(value===signature)return;signature=value;const state=next?{...next,revision:++revision}:null;useServiceDelay.setState({state});void window.desktop?.sendServiceDelay?.(state)?.catch(()=>{})};
  const tick=()=>{
   if(busy||disposed)return;busy=true;
   try{
    const state=usePresentation.getState(),output=useLiveOutputPreview.getState().slide,context=output?.bannerContext,now=AppClock.now().getTime();
    const nextKey=JSON.stringify([state.presentationId,state.eventLink?.eventKey,state.date]);
    if(nextKey!==key){key=nextKey;localPlan=localServiceTime(state.date,state.serviceTime);lastLocal=state.serviceTime;override=undefined;overrideEventTime=undefined}
    if(localPlan===undefined)localPlan=localServiceTime(state.date,state.serviceTime);
    if(!state.onAir||state.testPostProgramScenario){lastLocal=state.serviceTime;override=undefined;publish(null);return}
    const raw=serviceDelayTimes({date:state.date,serviceTime:state.serviceTime,eventKey:state.eventLink?.eventKey},events,localPlan);
    if(state.serviceTime!==lastLocal){lastLocal=state.serviceTime;override=localServiceTime(state.date,state.serviceTime);overrideEventTime=raw?.effectiveAtMs}
    if(override!==undefined&&raw&&(raw.effectiveAtMs===override||raw.effectiveAtMs!==overrideEventTime))override=undefined;
    const times=raw&&override!==undefined?{...raw,effectiveAtMs:override}:raw;
    const started=state.serviceSession?.started===true||(context?.liveSection==='service'&&!context.countdownActive),scheduledAtMs=times?.effectiveAtMs,plannedAtMs=times?.plannedAtMs;
    const deferred=state.serviceSession?.deferred===true&&!(scheduledAtMs!==undefined&&scheduledAtMs>now);
    const old=state.serviceSession;
    if(old?.started!==started||old?.scheduledAtMs!==scheduledAtMs||old?.plannedAtMs!==plannedAtMs||old?.deferred!==deferred)usePresentation.setState({serviceSession:{...old,started,scheduledAtMs,plannedAtMs,deferred,...(old?.scheduledAtMs!==scheduledAtMs?{countdownComplete:false}:{})}});
    const allowed=Boolean(output)&&!started&&(context?.liveSection==='pre'||context?.liveSection==='warmup'||context?.countdownActive===true&&context.liveSection!=='post');
    publish(allowed?times:null);
   }finally{busy=false}
  };
  const offState=usePresentation.subscribe((state,previous)=>{if(state.onAir!==previous.onAir||state.presentationId!==previous.presentationId||state.eventLink?.eventKey!==previous.eventLink?.eventKey||state.serviceTime!==previous.serviceTime||state.date!==previous.date||state.testPostProgramScenario!==previous.testPostProgramScenario||state.serviceSession!==previous.serviceSession)tick()}),offOutput=useLiveOutputPreview.subscribe(tick),offCommunity=subscribeCommunityRuntime(()=>{events=getCommunityRuntimeSnapshot().events;tick()});tick();
  return()=>{disposed=true;offState();offOutput();offCommunity();useServiceDelay.setState({state:null});void window.desktop?.sendServiceDelay?.(null)?.catch(()=>{})};
 },[]);return null;
}
