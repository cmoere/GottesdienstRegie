import {useEffect,useState} from 'react';
import {useI18n} from './i18n';
import type {SermonRecordingSettings as Settings,SermonRecordingStatus} from '../electron/SermonRecordingService';

/** Settings for recording the sermon (PC audio input and MAIN picture) and its upload to a private GitHub repository. */
export function SermonRecordingSettings(){
 const {tx}=useI18n(),api=window.desktop?.sermonRecording,[status,setStatus]=useState<SermonRecordingStatus>(),[devices,setDevices]=useState<MediaDeviceInfo[]>([]),[repository,setRepository]=useState('');
 useEffect(()=>{if(!api)return;let active=true;const refresh=()=>void api.status().then(next=>{if(active){setStatus(next);setRepository(current=>current||next.settings.repository)}}).catch(()=>{});refresh();const timer=setInterval(refresh,5000);return()=>{active=false;clearInterval(timer)}},[api]);
 useEffect(()=>{void navigator.mediaDevices?.enumerateDevices?.().then(list=>setDevices(list.filter(device=>device.kind==='audioinput'&&device.deviceId!=='default'))).catch(()=>{})},[]);
 if(!api||!status)return null;
 const save=(patch:Partial<Settings>)=>void api.configure({...status.settings,...patch}).then(setStatus).catch(()=>{});
 return <section className="settings-group sermon-recording-settings"><h3>{tx('Predigtaufnahme')}</h3>
  <label className="toggle-row"><input type="checkbox" checked={status.settings.enabled} onChange={event=>save({enabled:event.currentTarget.checked})}/> {tx('Ton und Beamerbild der Predigt aufnehmen')}</label>
  <label>{tx('Audioeingang')}<select value={status.settings.audioDeviceId} onChange={event=>save({audioDeviceId:event.currentTarget.value})}><option value="">{tx('Systemstandard')}</option>{devices.map(device=><option key={device.deviceId} value={device.deviceId}>{device.label||device.deviceId.slice(0,12)}</option>)}</select></label>
  <div className="sermon-recording-folder"><span>{tx('Speicherordner')}</span><code title={status.settings.folder}>{status.settings.folder}</code><button type="button" onClick={()=>void api.chooseFolder().then(setStatus).catch(()=>{})}>{tx('Ordner wählen')}</button></div>
  <label>{tx('Privates GitHub-Repository für die Cloud')}<input value={repository} spellCheck={false} placeholder="owner/repository" onChange={event=>setRepository(event.currentTarget.value)} onBlur={()=>{if(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository.trim()))save({repository:repository.trim()});else setRepository(status.settings.repository)}}/></label>
  {status.pending>0&&<p role="status">{tx('Ausstehende Uploads: {value1}',{value1:String(status.pending)})}</p>}
  {status.lastError&&<p role="alert">{tx('Hochladen fehlgeschlagen: {value1}',{value1:status.lastError})}</p>}
 </section>;
}
