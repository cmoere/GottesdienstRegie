import {useEffect,useMemo,useRef,useState} from 'react';
import {usePresentation} from './store';
import {useI18n} from './i18n';
import {AppClock} from './community/AppClock';
import {EventService,type ChurchEvent} from './community/EventService';
import {getCommunityRuntimeSnapshot,startCommunityRuntime,subscribeCommunityRuntime} from './community/communityRuntime';
import './service-on-air-reminder.css';

const ON_AIR_SEEN='gottesdienstregie.onAirSeen';
/** Events that already went ON AIR on this PC; leaving ON AIR (or restarting the app) must not bring the reminder back. */
function readSeen():string[]{try{const value=JSON.parse(localStorage.getItem(ON_AIR_SEEN)??'[]');return Array.isArray(value)?value.filter((key):key is string=>typeof key==='string').slice(-50):[]}catch{return[]}}
export function markOnAirSeen(eventKey:string){try{const seen=readSeen().filter(key=>key!==eventKey);localStorage.setItem(ON_AIR_SEEN,JSON.stringify([...seen,eventKey].slice(-50)))}catch{}}
export function wasOnAir(eventKey:string){return readSeen().includes(eventKey)}
/** Operator-only reminder; the explicit action enters the regular ON-AIR preflight. */
export function ServiceOnAirReminder({onGoOnAir}:{onGoOnAir?:()=>void}={}){
 const {t,tx}=useI18n(),onAir=usePresentation(state=>state.onAir),eventKey=usePresentation(state=>state.eventLink?.eventKey);
 const [events,setEvents]=useState(()=>getCommunityRuntimeSnapshot().events);
 const [now,setNow]=useState(()=>AppClock.now().getTime()),[visibleKey,setVisibleKey]=useState('');
 const delivered=useRef(new Set<string>()),goLive=useRef(onGoOnAir),activeKey=useRef('');goLive.current=onGoOnAir;
 useEffect(()=>{if(onAir&&eventKey)markOnAirSeen(eventKey)},[onAir,eventKey]);
 useEffect(()=>{startCommunityRuntime();const refresh=()=>setEvents(getCommunityRuntimeSnapshot().events);refresh();return subscribeCommunityRuntime(refresh)},[]);
 useEffect(()=>{if(onAir||!eventKey)return;const tick=()=>setNow(AppClock.now().getTime());tick();const timer=setInterval(tick,1000);return()=>clearInterval(timer)},[eventKey,onAir]);
 const service=useMemo(()=>new EventService(events as ChurchEvent[]),[events]);
 const event=eventKey?service.getByKey(eventKey):null;
 const startsAt=event&&!service.isCancelled(event)&&!service.isTrashed(event)?service.getEffectiveStart(event)?.getTime():undefined;
 const remaining=typeof startsAt==='number'?startsAt-now:NaN;
 const due=!onAir&&remaining>0&&remaining<=20*60*1000&&!(eventKey&&wasOnAir(eventKey));
 const key=due?JSON.stringify([eventKey,startsAt]):'';
 activeKey.current=key;
 useEffect(()=>{
  if(!key){setVisibleKey('');return;}
  if(!delivered.current.has(key)){
   delivered.current.add(key);
   const api=window.desktop?.serviceReminder;
   if(!api){setVisibleKey(key);return}
   let cancelled=false,settled=false;
   void api.show({title:t('onAirReminderTitle'),body:t('onAirReminderBody',{minutes:Math.ceil(remaining/60000)}),dismiss:tx('Bestätigen und schließen'),onAir:tx('Bestätigen und ON AIR gehen')}).then(action=>{settled=true;if(!cancelled&&activeKey.current===key&&!usePresentation.getState().onAir&&action==='on-air')goLive.current?.()}).catch(error=>{console.error('ON_AIR_REMINDER',error);if(!cancelled&&activeKey.current===key)setVisibleKey(key)});
   return()=>{cancelled=true;if(!settled)delivered.current.delete(key);void api.close().catch(()=>{})};
  }
 },[key]);
 if(!due||visibleKey!==key)return null;
 return <aside className="service-on-air-reminder" role="alertdialog" aria-modal="true" aria-label={t('onAirReminderTitle')}><strong>{t('onAirReminderTitle')}</strong><p>{t('onAirReminderBody',{minutes:Math.ceil(remaining/60000)})}</p><button type="button" onClick={()=>setVisibleKey('')}>{tx('Bestätigen und schließen')}</button><button type="button" onClick={()=>{setVisibleKey('');if(!usePresentation.getState().onAir)goLive.current?.()}}>{tx('Bestätigen und ON AIR gehen')}</button></aside>;
}
