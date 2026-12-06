import {useEffect,useRef} from 'react';
import {create} from 'zustand';
import {usePresentation} from './store';
import {AppClock} from './community/AppClock';
import {getCommunityRuntimeSnapshot} from './community/communityRuntime';
import {SERMON_TOTAL_ITEM,SERMON_TOTAL_KEY,estimateServiceSlides,expectedSermonSeconds,isSermonItem,slideTimingKey,timingHistoryKeys} from '../shared/slideTiming';
import {passedSermonMarkers,useSermonSession} from './sermonRecording';
import {useSlideTiming} from './slideTimingStore';
import {serviceTimingContext} from './serviceTimingContext';
import {sermonPreacherFor} from './sermonPreacher';
import type {QuickScreenConfig} from './preferences';

type State=ReturnType<typeof usePresentation.getState>;
export type TimingReportRow={itemId:string;title:string;plannedMs:number;actualMs:number;kind?:'sermon';startedAtMs?:number;endedAtMs?:number};
/** Planned against actual time per service item of the last ON AIR session, for the operator's review afterwards. */
export const useTimingReport=create<{rows:TimingReportRow[];finishedAtMs?:number;dismissed:boolean;dismiss:()=>void}>(set=>({rows:[],dismissed:true,dismiss:()=>set({dismissed:true})}));
type Take={signature:string;keys:string[];itemId:string;startedAtMs:number;pausedMs:number;pauseStartedAtMs?:number;learn:boolean;service:boolean};

/**
 * Learns how long service slides actually stay live and collects the session review. It only observes the live
 * take and writes local advisory data; it never changes the selection. Time under a quick screen is left out.
 * Only authorised real ON AIR counts as experience, so rehearsals do not distort it.
 */
export function SlideTimingRecorder({canSync,quick=null}:{canSync:boolean;quick?:QuickScreenConfig|null}){
 const sync=useRef(canSync),covered=useRef(Boolean(quick)),pause=useRef<(active:boolean)=>void>(()=>{});
 sync.current=canSync;
 useEffect(()=>{covered.current=Boolean(quick);pause.current(Boolean(quick))},[quick]);
 useEffect(()=>{
  const report=new Map<string,TimingReportRow>();let sessionActive=false;
  const take=(state:State):Take|null=>{
   if(!state.onAir||!state.liveItemId||!state.liveSlideId)return null;
   const item=state.items.find(entry=>entry.id===state.liveItemId),slide=item?.slides.find(entry=>entry.id===state.liveSlideId),startedAtMs=state.liveTakenAtMs??AppClock.now().getTime();
   const signature=[state.liveItemId,state.liveSlideId,startedAtMs].join('|'),service=item?.sectionId==='service';
   if(!item||!slide)return {signature,keys:[],itemId:'',startedAtMs,pausedMs:0,learn:false,service:false};
   const events=getCommunityRuntimeSnapshot().events,context=serviceTimingContext(state.eventLink?.eventKey,events,sermonPreacherFor(state.date));
   if(service&&!report.has(item.id)){const {history,ai}=useSlideTiming.getState(),planned=estimateServiceSlides([item],{history,ai,context}).reduce((sum,entry)=>sum+entry.seconds*1000,0);report.set(item.id,{itemId:item.id,title:item.title,plannedMs:planned,actualMs:0})}
   return {signature,keys:timingHistoryKeys(slideTimingKey(item,slide),item,context),itemId:item.id,startedAtMs,pausedMs:0,pauseStartedAtMs:covered.current?startedAtMs:undefined,learn:sync.current&&service&&!state.testPostProgramScenario,service};
  };
  const elapsed=(value:Take,now:number)=>Math.max(0,now-value.startedAtMs-value.pausedMs-(value.pauseStartedAtMs!==undefined?now-Math.max(value.startedAtMs,value.pauseStartedAtMs):0));
  let current=take(usePresentation.getState());if(current)sessionActive=true;
  const finish=()=>{
   if(!current)return;const ms=elapsed(current,AppClock.now().getTime());
   if(current.learn)useSlideTiming.getState().record(current.keys,ms/1000);
   const row=report.get(current.itemId);if(current.service&&row)row.actualMs+=ms;
  };
  pause.current=active=>{if(!current)return;const now=AppClock.now().getTime();if(active&&current.pauseStartedAtMs===undefined)current.pauseStartedAtMs=now;else if(!active&&current.pauseStartedAtMs!==undefined){current.pausedMs+=Math.max(0,now-Math.max(current.startedAtMs,current.pauseStartedAtMs));current.pauseStartedAtMs=undefined}};
  let learnSession=false,sessionContext:ReturnType<typeof serviceTimingContext>={},sermonPlannedMs=0;
  const off=usePresentation.subscribe(state=>{
   const next=take(state);if(next?.signature===current?.signature)return;
   const now=AppClock.now().getTime(),sermon=useSermonSession.getState(),previousItemId=current?.itemId;finish();current=next;
   if(next&&!sessionActive){sermon.reset();learnSession=false}
   if(next){
    sessionActive=true;learnSession=learnSession||next.learn;sessionContext=serviceTimingContext(state.eventLink?.eventKey,getCommunityRuntimeSnapshot().events,sermonPreacherFor(state.date));
    const item=state.items.find(entry=>entry.id===next.itemId);
    if(item?.sectionId==='service'){const passed=passedSermonMarkers(state.items,state.sections,previousItemId,item.id);if(passed.start&&!passed.end)useSermonSession.getState().start(now);else if(passed.end&&!passed.start)useSermonSession.getState().end(now)}
    else if(item?.sectionId==='post')useSermonSession.getState().end(now);
    if(useSermonSession.getState().session.startedAtMs!==undefined&&!sermonPlannedMs){const {history,ai}=useSlideTiming.getState();sermonPlannedMs=(expectedSermonSeconds(history,sessionContext)??0)*1000||estimateServiceSlides(state.items.filter(entry=>isSermonItem(entry)),{history,ai,context:sessionContext}).reduce((sum,entry)=>sum+entry.seconds*1000,0)}
   }
   else if(sessionActive&&!state.onAir){
    sessionActive=false;useSermonSession.getState().end(now);
    const rows=[...report.values()].filter(row=>row.actualMs>0),session=useSermonSession.getState().session;report.clear();
    if(session.startedAtMs!==undefined&&session.endedAtMs!==undefined&&session.endedAtMs>session.startedAtMs){
     const actualMs=session.endedAtMs-session.startedAtMs;
     if(learnSession)useSlideTiming.getState().record(timingHistoryKeys(SERMON_TOTAL_KEY,SERMON_TOTAL_ITEM,sessionContext),actualMs/1000);
     rows.push({itemId:'sermon',title:'',kind:'sermon',plannedMs:sermonPlannedMs,actualMs,startedAtMs:session.startedAtMs,endedAtMs:session.endedAtMs});
    }
    useSermonSession.getState().reset();sermonPlannedMs=0;learnSession=false;
    if(rows.length)useTimingReport.setState({rows,finishedAtMs:now,dismissed:false});
   }
  });
  return()=>{off();pause.current=()=>{}};
 },[]);
 return null;
}
