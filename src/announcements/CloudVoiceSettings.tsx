import {useEffect,useState} from 'react';
import {useI18n} from '../i18n';
import {cloudRegions,defaultCloudVoice,defaultVoiceFor,validCloudKey,voicesFor,type CloudProvider,type CloudVoiceSettings as Settings} from './cloudVoices';

type Status={configured:boolean;lastError:''|'offline'|'key'|'quota'|'failed'};
const errors:Record<Exclude<Status['lastError'],''>,string>={
 offline:'Keine Verbindung zum Anbieter. Bis zur nächsten Verbindung spricht die mitgelieferte Stimme.',
 key:'Der Zugangsschlüssel passt nicht. Bitte beim Anbieter prüfen.',
 quota:'Das kostenlose Monatskontingent ist aufgebraucht. Bis zum Monatswechsel spricht die mitgelieferte Stimme.',
 failed:'Der Anbieter hat die Ansage nicht erzeugt. Die mitgelieferte Stimme springt ein.',
};
const providerInfo:Record<CloudProvider,{label:string;text:string;key:string}>={
 elevenlabs:{label:'ElevenLabs (kostenlos ohne Kreditkarte)',text:'Sehr natürliche Stimmen. Der kostenlose Tarif von ElevenLabs braucht nur ein Konto mit E-Mail-Adresse und enthält 10.000 Zeichen im Monat, das sind etwa 20 bis 30 neue Durchsagen; wiederholte Texte kosten nichts. Laut ElevenLabs ist der kostenlose Tarif nur für nicht-kommerzielle Nutzung mit Nennung von ElevenLabs gedacht.',key:'API-Schlüssel (ElevenLabs → Developers → API Keys)'},
 azure:{label:'Microsoft Azure (kostenlos, Abo nötig)',text:'Kostenlos mit einem Microsoft-Azure-Abo im Tarif „Free F0“ (500.000 Zeichen im Monat). Für das Abo verlangt Microsoft eine Kreditkarte zur Prüfung.',key:'Zugangsschlüssel (Schlüssel 1 aus dem Azure-Portal)'},
};

/** Natural cloud voice. The key is typed here once and stored encrypted by the desktop app; it is never shown or read back. */
export function CloudVoiceSettings({value,disabled,onSave}:{value?:Settings;disabled:boolean;onSave:(value:Settings)=>Promise<boolean>}){
 const {tx}=useI18n(),cloud=window.desktop?.announcementCloud,settings=value??defaultCloudVoice,provider=settings.provider;
 const [status,setStatus]=useState<Status|null>(null),[key,setKey]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 useEffect(()=>{let active=true;setStatus(null);void cloud?.status(provider).then(next=>{if(active)setStatus(next)}).catch(()=>{});return()=>{active=false}},[cloud,provider]);
 if(!cloud)return null;
 const run=async(work:()=>Promise<Status>,done:string)=>{setBusy(true);setMessage('');try{const next=await work();setStatus(next);setMessage(next.lastError?'':done)}catch{setMessage('Der Schlüssel konnte nicht gespeichert werden.')}finally{setBusy(false)}};
 const change=(patch:Partial<Settings>)=>{setMessage('');void onSave({...settings,...patch})};
 const info=providerInfo[provider];
 return <fieldset className="announcement-cloud-voice">
  <legend>{tx('Natürliche Cloud-Stimme')}</legend>
  <p>{tx('Deutlich natürlicher als die mitgelieferten Stimmen. Der Durchsagetext wird dafür an den Anbieter gesendet. Ohne Internet oder bei einem Fehler spricht automatisch die mitgelieferte Stimme. Bereits gesprochene Texte werden auf diesem PC gespeichert und kosten kein Kontingent mehr.')}</p>
  <label>{tx('Anbieter')}<select value={provider} disabled={disabled||busy} onChange={event=>{const next=event.target.value==='azure'?'azure' as const:'elevenlabs' as const;setKey('');change({provider:next,voice:defaultVoiceFor(next),enabled:false})}}>
   <option value="elevenlabs">{tx(providerInfo.elevenlabs.label)}</option>
   <option value="azure">{tx(providerInfo.azure.label)}</option>
  </select></label>
  <p>{tx(info.text)}</p>
  <label><input type="checkbox" checked={settings.enabled} disabled={disabled||busy||(!settings.enabled&&!status?.configured)} onChange={event=>change({enabled:event.target.checked})}/>{tx('Natürliche Stimme verwenden')}</label>
  <label>{tx('Stimme')}<select value={settings.voice} disabled={disabled||busy} onChange={event=>change({voice:event.target.value as Settings['voice']})}>{voicesFor(provider).map(voice=><option key={voice.id} value={voice.id}>{voice.name} ({tx(voice.gender==='female'?'weiblich':'männlich')})</option>)}</select></label>
  {provider==='azure'&&<label>{tx('Azure-Region')}<select value={settings.region} disabled={disabled||busy} onChange={event=>change({region:event.target.value as Settings['region']})}>{cloudRegions.map(region=><option key={region} value={region}>{region}</option>)}</select></label>}
  <p role="status">{status?.configured?tx('Zugangsschlüssel ist sicher gespeichert.'):tx('Noch kein Zugangsschlüssel gespeichert.')}</p>
  <label>{tx(info.key)}<input type="password" autoComplete="off" spellCheck={false} value={key} disabled={disabled||busy} onChange={event=>{setKey(event.target.value.trim());setMessage('')}}/></label>
  <div className="announcement-cloud-actions">
   <button type="button" disabled={disabled||busy||!validCloudKey(key)} onClick={()=>void run(async()=>{const next=await cloud.setKey(provider,key);setKey('');if(!value)await onSave({...settings});return next},'Zugangsschlüssel gespeichert.')}>{tx('Schlüssel speichern')}</button>
   <button type="button" disabled={disabled||busy||!status?.configured||!value} onClick={()=>void run(()=>cloud.test(),'Verbindung erfolgreich. Die natürliche Stimme ist bereit.')}>{tx('Verbindung testen')}</button>
   <button type="button" disabled={disabled||busy||!status?.configured} onClick={()=>void run(async()=>{const next=await cloud.setKey(provider,null);if(settings.enabled)await onSave({...settings,enabled:false});return next},'Zugangsschlüssel entfernt.')}>{tx('Schlüssel entfernen')}</button>
  </div>
  {status?.lastError&&<p role="alert">{tx(errors[status.lastError])}</p>}
  {message&&<p role="status">{tx(message)}</p>}
 </fieldset>;
}
