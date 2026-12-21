import {useEffect,useState,useSyncExternalStore} from 'react';
import {UiIcon} from './icons/UiIcon';
import {useI18n} from './i18n';

const subscribe=(listener:()=>void)=>{addEventListener('online',listener);addEventListener('offline',listener);return()=>{removeEventListener('online',listener);removeEventListener('offline',listener)}};

/** Toolbar notice while the PC has no network connection. Closing it hides it until the connection drops again. */
export function OfflineNotice(){
 const {tx}=useI18n(),online=useSyncExternalStore(subscribe,()=>navigator.onLine,()=>true),[dismissed,setDismissed]=useState(false);
 useEffect(()=>{if(online)setDismissed(false)},[online]);
 if(online||dismissed)return null;
 return <span className="offline-notice" role="status">
  <UiIcon name="wifi_off" aria-hidden="true"/>
  <span>{tx('Keine Internetverbindung')}</span>
  <button type="button" aria-label={tx('Hinweis schließen')} title={tx('Hinweis schließen')} onClick={()=>setDismissed(true)}><UiIcon name="close" aria-hidden="true"/></button>
 </span>;
}

/** Level of the PC output volume warning: hint below 90 %, warning below 10 %, critical below 5 %, at 0 % or muted. */
export type SystemVolumeLevel='critical'|'warning'|'hint'|null;
export function systemVolumeLevel(state:{muted:boolean;volume:number|null;supported:boolean}|null):SystemVolumeLevel{
 if(!state?.supported)return null;
 if(state.muted||state.volume===0)return 'critical';
 if(state.volume===null)return null;
 if(state.volume<5)return 'critical';
 if(state.volume<10)return 'warning';
 if(state.volume<90)return 'hint';
 return null;
}
/** Toolbar notice while the PC output is muted or too quiet for the hall. */
export function SystemMuteNotice(){
 const {tx}=useI18n(),[state,setState]=useState<{muted:boolean;volume:number|null;supported:boolean}|null>(null),[dismissed,setDismissed]=useState('');
 useEffect(()=>{const bridge=window.desktop?.systemAudio;if(!bridge)return;let alive=true;void bridge.state().then(value=>{if(alive)setState(value)}).catch(()=>{});const off=bridge.onState(value=>setState(value));return()=>{alive=false;off()}},[]);
 const level=systemVolumeLevel(state),volume=state?.volume??0,key=state?.muted?'muted':`${level}:${level==='hint'?'':volume}`;
 useEffect(()=>{if(!level)setDismissed('')},[level]);
 if(!level||dismissed===key)return null;
 const text=state?.muted?tx('PC ist stummgeschaltet'):volume===0?tx('PC-Lautstärke ist auf 0'):level==='critical'?tx('PC-Lautstärke nur {value1} % – im Saal kaum hörbar',{value1:volume}):level==='warning'?tx('PC-Lautstärke sehr niedrig: {value1} %',{value1:volume}):tx('PC-Lautstärke {value1} % – empfohlen sind 90–100 %',{value1:volume});
 return <span className="offline-notice system-volume-notice" data-level={level} role={level==='hint'?'status':'alert'}>
  <UiIcon name={level==='hint'?'volume_up':'volume_off'} aria-hidden="true"/>
  <span>{text}</span>
  <button type="button" aria-label={tx('Hinweis schließen')} title={tx('Hinweis schließen')} onClick={()=>setDismissed(key)}><UiIcon name="close" aria-hidden="true"/></button>
 </span>;
}
