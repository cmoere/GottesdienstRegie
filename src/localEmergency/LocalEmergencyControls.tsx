import {useEffect,useState} from 'react';
import type {AuthSession,LocalEmergencyStatus} from '../auth';
import type {AuthService} from '../platform/PlatformServices';
import {useI18n} from '../i18n';
import './local-emergency.css';
const deadlineLabel=(time:number,locale:string)=>new Date(time).toLocaleString(locale,{weekday:'short',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});

export function useLocalEmergencyExpiry(deadline?:number){
 const [expired,setExpired]=useState(()=>deadline!==undefined&&Date.now()>=deadline);
 useEffect(()=>{setExpired(deadline!==undefined&&Date.now()>=deadline);if(deadline===undefined)return;const timer=setTimeout(()=>setExpired(true),Math.max(0,deadline-Date.now())+10);return()=>clearTimeout(timer)},[deadline]);
 return expired;
}
export function LocalEmergencyEntry({auth,accepted,onEntered}:{auth:Pick<AuthService,'localStatus'|'startLocal'>;accepted:boolean;onEntered:(session:AuthSession)=>void}){
 const {tx,locale}=useI18n();const [status,setStatus]=useState<LocalEmergencyStatus|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>{let alive=true;if(auth.localStatus)void auth.localStatus().then(value=>{if(alive)setStatus(value)}).catch(()=>{if(alive)setStatus({available:false})});return()=>{alive=false}},[auth]);
 if(!auth.localStatus||!auth.startLocal)return null;
 async function start(){setBusy(true);setError('');try{const session=await auth.startLocal!();onEntered(session)}catch(reason){const code=reason instanceof Error?reason.message:'';setError(code.includes('REVOKED')?'Die Freischaltung wurde zurückgezogen. Bitte vollständig anmelden.':code.includes('UNAVAILABLE')?'Auf diesem PC ist keine gültige lokale Freischaltung vorhanden. Bitte einmal mit 2FA anmelden.':code.includes('OUTPUT_ACTIVE')?'Bitte die laufende Ausgabe vor dem Wechsel beenden.':'Der lokale Notbetrieb konnte nicht gestartet werden.')}finally{setBusy(false)}}
 return <section className="local-emergency-entry">
  <button type="button" disabled={!status?.available||!accepted||busy} onClick={()=>void start()}>{busy?tx('Lokaler Zugang wird gestartet …'):tx('Lokal weiterarbeiten')}</button>
  <p>{status===null?tx('Lokaler Zugang wird geprüft …'):status.available?tx('Lokale Präsentationen bearbeiten und ausgeben. Cloud- und Kontoänderungen bleiben gesperrt. Höchstens vier Stunden pro Sitzung.'):tx('Dieser Zugang wird nach einer erfolgreichen 2FA-Anmeldung auf diesem PC für sieben Tage freigeschaltet.')}</p>
  {status?.available&&status.expiresAt&&<small>{tx('Freigeschaltet bis {value1}',{value1:deadlineLabel(status.expiresAt,locale)})}</small>}
  {error&&<p role="alert">{tx(error)}</p>}
 </section>;
}
export function LocalEmergencyBanner({session,onSave,onStop,onLeave}:{session:AuthSession;onSave:()=>void;onStop:()=>void;onLeave:()=>void}){
 const {tx,locale}=useI18n(),expired=useLocalEmergencyExpiry(session.expiresAt),[now,setNow]=useState(Date.now);
 useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),30_000);return()=>clearInterval(timer)},[]);
 if(!session.localEmergency)return null;
 const near=session.expiresAt-now<=5*60_000;
 return <aside className={`local-emergency-banner ${expired?'expired':near?'expiring':''}`} role={expired?'alert':'status'}>
  <div><strong>{tx('Lokaler Notbetrieb')}</strong><span>{expired?tx('Die Sitzung ist abgelaufen. Neue Ausgaben sind gesperrt; Speichern und Ausgabe beenden bleiben möglich.'):near?tx('Die lokale Sitzung läuft in wenigen Minuten ab. Bitte speichern oder vollständig anmelden.'):tx('Cloud- und Kontoänderungen sind gesperrt.')}</span>
   {!expired&&<small>{tx('Gültig bis {value1}',{value1:deadlineLabel(session.expiresAt,locale)})}</small>}</div>
  <div className="local-emergency-actions"><button type="button" disabled={!session.permissions.includes('presentationEdit')} onClick={onSave}>{tx('Lokal speichern')}</button><button type="button" onClick={onStop}>{tx('Ausgabe beenden')}</button><button type="button" onClick={onLeave}>{tx('Vollständig anmelden')}</button></div>
 </aside>;
}
