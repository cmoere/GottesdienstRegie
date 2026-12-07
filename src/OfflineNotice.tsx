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
