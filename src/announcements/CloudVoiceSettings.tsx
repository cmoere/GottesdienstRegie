import {useEffect,useState} from 'react';
import {useI18n} from '../i18n';
import {cloudGermanVoices,cloudRegions,defaultCloudVoice,validCloudKey,type CloudVoiceSettings as Settings} from './cloudVoices';

type Status={configured:boolean;lastError:''|'offline'|'key'|'quota'|'failed'};
const errors:Record<Exclude<Status['lastError'],''>,string>={
 offline:'Keine Verbindung zu Microsoft. Bis zur nächsten Verbindung spricht die mitgelieferte Stimme.',
 key:'Der Zugangsschlüssel oder die Region passt nicht. Bitte beides im Azure-Portal prüfen.',
 quota:'Das kostenlose Monatskontingent ist aufgebraucht. Bis zum Monatswechsel spricht die mitgelieferte Stimme.',
 failed:'Microsoft hat die Ansage nicht erzeugt. Die mitgelieferte Stimme springt ein.',
};

/** Natural Microsoft voice (Azure Speech free tier). The key is typed here once and stored encrypted by the
 *  desktop app; it is never shown or read back. */
export function CloudVoiceSettings({value,disabled,onSave}:{value?:Settings;disabled:boolean;onSave:(value:Settings)=>Promise<boolean>}){
 const {tx}=useI18n(),cloud=window.desktop?.announcementCloud,settings=value??defaultCloudVoice;
 const [status,setStatus]=useState<Status|null>(null),[key,setKey]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 useEffect(()=>{let active=true;void cloud?.status().then(next=>{if(active)setStatus(next)}).catch(()=>{});return()=>{active=false}},[cloud]);
 if(!cloud)return null;
 const run=async(work:()=>Promise<Status>,done:string)=>{setBusy(true);setMessage('');try{const next=await work();setStatus(next);setMessage(next.lastError?'':done)}catch{setMessage('Der Schlüssel konnte nicht gespeichert werden.')}finally{setBusy(false)}};
 const change=(patch:Partial<Settings>)=>{setMessage('');void onSave({...settings,...patch})};
 return <fieldset className="announcement-cloud-voice">
  <legend>{tx('Natürliche Stimme von Microsoft')}</legend>
  <p>{tx('Deutlich natürlicher als die mitgelieferten Stimmen. Kostenlos mit einem eigenen Microsoft-Azure-Zugang im Tarif „Free F0“ (500.000 Zeichen im Monat, das reicht für viele tausend Durchsagen). Der Durchsagetext wird dafür an Microsoft gesendet. Ohne Internet oder bei einem Fehler spricht automatisch die mitgelieferte Stimme. Bereits gesprochene Texte werden auf diesem PC gespeichert und kosten kein Kontingent mehr.')}</p>
  <label><input type="checkbox" checked={settings.enabled} disabled={disabled||busy||(!settings.enabled&&!status?.configured)} onChange={event=>change({enabled:event.target.checked})}/>{tx('Natürliche Stimme verwenden')}</label>
  <label>{tx('Stimme')}<select value={settings.voice} disabled={disabled||busy} onChange={event=>change({voice:event.target.value as Settings['voice']})}>{cloudGermanVoices.map(voice=><option key={voice.id} value={voice.id}>{voice.name} ({tx(voice.gender==='female'?'weiblich':'männlich')})</option>)}</select></label>
  <label>{tx('Azure-Region')}<select value={settings.region} disabled={disabled||busy} onChange={event=>change({region:event.target.value as Settings['region']})}>{cloudRegions.map(region=><option key={region} value={region}>{region}</option>)}</select></label>
  <p role="status">{status?.configured?tx('Zugangsschlüssel ist sicher gespeichert.'):tx('Noch kein Zugangsschlüssel gespeichert.')}</p>
  <label>{tx('Zugangsschlüssel (Schlüssel 1 aus dem Azure-Portal)')}<input type="password" autoComplete="off" spellCheck={false} value={key} disabled={disabled||busy} onChange={event=>{setKey(event.target.value.trim());setMessage('')}}/></label>
  <div className="announcement-cloud-actions">
   <button type="button" disabled={disabled||busy||!validCloudKey(key)} onClick={()=>void run(async()=>{const next=await cloud.setKey(key);setKey('');if(!value)await onSave({...defaultCloudVoice});return next},'Zugangsschlüssel gespeichert.')}>{tx('Schlüssel speichern')}</button>
   <button type="button" disabled={disabled||busy||!status?.configured||!value} onClick={()=>void run(()=>cloud.test(),'Verbindung erfolgreich. Die natürliche Stimme ist bereit.')}>{tx('Verbindung testen')}</button>
   <button type="button" disabled={disabled||busy||!status?.configured} onClick={()=>void run(async()=>{const next=await cloud.setKey(null);if(settings.enabled)await onSave({...settings,enabled:false});return next},'Zugangsschlüssel entfernt.')}>{tx('Schlüssel entfernen')}</button>
  </div>
  {status?.lastError&&<p role="alert">{tx(errors[status.lastError])}</p>}
  {message&&<p role="status">{tx(message)}</p>}
 </fieldset>;
}
