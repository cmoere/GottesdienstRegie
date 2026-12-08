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

/** Toolbar notice while the PC output is muted or at zero volume; no sound would reach the hall. */
export function SystemMuteNotice(){
 const {tx}=useI18n(),[state,setState]=useState<{muted:boolean;volume:number|null;supported:boolean}|null>(null),[dismissed,setDismissed]=useState('');
 useEffect(()=>{const bridge=window.desktop?.systemAudio;if(!bridge)return;let alive=true;void bridge.state().then(value=>{if(alive)setState(value)}).catch(()=>{});const off=bridge.onState(value=>setState(value));return()=>{alive=false;off()}},[]);
 const silent=Boolean(state?.supported&&(state.muted||state.volume===0)),key=state?.muted?'muted':'zero';
 useEffect(()=>{if(!silent)setDismissed('')},[silent]);
 if(!silent||dismissed===key)return null;
 return <span className="offline-notice" role="status">
  <UiIcon name="volume_off" aria-hidden="true"/>
  <span>{state?.muted?tx('PC ist stummgeschaltet'):tx('PC-Lautstärke ist auf 0')}</span>
  <button type="button" aria-label={tx('Hinweis schließen')} title={tx('Hinweis schließen')} onClick={()=>setDismissed(key)}><UiIcon name="close" aria-hidden="true"/></button>
 </span>;
}
