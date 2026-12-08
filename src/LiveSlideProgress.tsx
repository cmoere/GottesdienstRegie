import {useEffect,useState} from 'react';
import {create} from 'zustand';
import {usePresentation} from './store';
import {AppClock} from './community/AppClock';
import {useI18n} from './i18n';
import './live-slide-progress.css';
type Schedule={itemId:string;slideId:string;revision:number;startedAtMs:number;dueAtMs:number;totalMs:number;pausedRemainingMs?:number};
const useLiveSchedule=create<{schedule:Schedule|null}>(()=>({schedule:null}));
export function publishLiveSlideSchedule(schedule:Schedule){useLiveSchedule.setState({schedule})}
export function clearLiveSlideSchedule(){useLiveSchedule.setState({schedule:null})}
export function pauseLiveSlideSchedule(){const schedule=useLiveSchedule.getState().schedule;if(schedule&&schedule.pausedRemainingMs===undefined)useLiveSchedule.setState({schedule:{...schedule,pausedRemainingMs:Math.max(0,schedule.dueAtMs-AppClock.now().getTime())}})}
/** Exact progress of the live auto-advance timer (the same schedule App uses to switch slides). */
export function useLiveSlideProgress(){
 const schedule=useLiveSchedule(state=>state.schedule),onAir=usePresentation(state=>state.onAir),slideId=usePresentation(state=>state.liveSlideId),revision=usePresentation(state=>state.liveTransitionRevision),[now,setNow]=useState(()=>AppClock.now().getTime());
 const active=onAir&&schedule?.slideId===slideId&&schedule?.revision===revision&&(schedule?.totalMs??0)>0;
 useEffect(()=>{if(!active||schedule?.pausedRemainingMs!==undefined)return;setNow(AppClock.now().getTime());const timer=setInterval(()=>setNow(AppClock.now().getTime()),200);return()=>clearInterval(timer)},[active,schedule]);
 if(!active||!schedule)return null;
 const remainingMs=schedule.pausedRemainingMs??Math.max(0,schedule.dueAtMs-now);
 return {remainingMs,totalMs:schedule.totalMs,fraction:Math.max(0,Math.min(1,remainingMs/schedule.totalMs)),paused:schedule.pausedRemainingMs!==undefined};
}
export function LiveSlideProgress({hidden=false}:{hidden?:boolean}){
 const schedule=useLiveSchedule(state=>state.schedule),onAir=usePresentation(state=>state.onAir),slideId=usePresentation(state=>state.liveSlideId),revision=usePresentation(state=>state.liveTransitionRevision),{tx}=useI18n(),[now,setNow]=useState(()=>AppClock.now().getTime());
 const active=!hidden&&onAir&&schedule?.slideId===slideId&&schedule?.revision===revision&&schedule.totalMs>0;
 useEffect(()=>{if(!active||schedule?.pausedRemainingMs!==undefined)return;setNow(AppClock.now().getTime());const timer=setInterval(()=>setNow(AppClock.now().getTime()),200);return()=>clearInterval(timer)},[active,schedule]);
 if(!active||!schedule)return null;
 const remaining=schedule.pausedRemainingMs??Math.max(0,schedule.dueAtMs-now),fraction=Math.max(0,Math.min(1,remaining/schedule.totalMs)),seconds=Math.ceil(remaining/1000);
 const paused=schedule.pausedRemainingMs!==undefined,toggle=()=>usePresentation.getState().setLiveTimerPaused(paused?undefined:slideId);
 // A click stops the automatic advance of this slide; a second click lets it run again.
 return <button type="button" className="live-slide-progress" onClick={toggle} aria-pressed={paused} aria-label={paused?tx('Automatischen Folienwechsel fortsetzen'):tx('Automatischen Folienwechsel abbrechen')} data-paused={paused} title={`${tx('Verbleibende Folienzeit')}: ${seconds} s · ${paused?tx('Klicken zum Fortsetzen'):tx('Klicken zum Abbrechen')}`}><span role="progressbar" aria-label={tx('Verbleibende Folienzeit')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(fraction*100)} aria-valuetext={`${seconds} s`} style={{display:'contents'}}><svg viewBox="0 0 32 32" aria-hidden="true"><circle className="track" cx="16" cy="16" r="12"/><circle className="progress" cx="16" cy="16" r="12" pathLength="1" strokeDasharray="1" strokeDashoffset={1-fraction}/></svg></span></button>;
}
