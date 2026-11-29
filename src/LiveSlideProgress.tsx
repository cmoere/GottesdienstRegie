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
export function LiveSlideProgress({hidden=false}:{hidden?:boolean}){
 const schedule=useLiveSchedule(state=>state.schedule),onAir=usePresentation(state=>state.onAir),slideId=usePresentation(state=>state.liveSlideId),revision=usePresentation(state=>state.liveTransitionRevision),{tx}=useI18n(),[now,setNow]=useState(()=>AppClock.now().getTime());
 const active=!hidden&&onAir&&schedule?.slideId===slideId&&schedule?.revision===revision&&schedule.totalMs>0;
 useEffect(()=>{if(!active||schedule?.pausedRemainingMs!==undefined)return;setNow(AppClock.now().getTime());const timer=setInterval(()=>setNow(AppClock.now().getTime()),200);return()=>clearInterval(timer)},[active,schedule]);
 if(!active||!schedule)return null;
 const remaining=schedule.pausedRemainingMs??Math.max(0,schedule.dueAtMs-now),fraction=Math.max(0,Math.min(1,remaining/schedule.totalMs)),seconds=Math.ceil(remaining/1000);
 return <span className="live-slide-progress" data-paused={schedule.pausedRemainingMs!==undefined} role="progressbar" aria-label={tx('Verbleibende Folienzeit')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(fraction*100)} aria-valuetext={`${seconds} s`} title={`${tx('Verbleibende Folienzeit')}: ${seconds} s`}><svg viewBox="0 0 32 32" aria-hidden="true"><circle className="track" cx="16" cy="16" r="12"/><circle className="progress" cx="16" cy="16" r="12" pathLength="1" strokeDasharray="1" strokeDashoffset={1-fraction}/></svg></span>;
}
