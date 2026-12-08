import {useEffect,useState} from 'react';
import {useI18n} from './i18n';
import type {SermonRecordingSettings as Settings,SermonRecordingStatus} from '../electron/SermonRecordingService';

/** Settings for recording the sermon (PC audio input and MAIN picture) and its automatic private upload to YouTube or GitHub. */
export function SermonRecordingSettings(){
 const {tx}=useI18n(),api=window.desktop?.sermonRecording,[status,setStatus]=useState<SermonRecordingStatus>(),[devices,setDevices]=useState<MediaDeviceInfo[]>([]),[repository,setRepository]=useState(''),[busy,setBusy]=useState(false),[actionError,setActionError]=useState<string>();
 useEffect(()=>{if(!api)return;let active=true;const refresh=()=>void api.status().then(next=>{if(active){setStatus(next);setRepository(current=>current||next.settings.repository)}}).catch(()=>{});refresh();const timer=setInterval(refresh,5000);return()=>{active=false;clearInterval(timer)}},[api]);
 useEffect(()=>{void navigator.mediaDevices?.enumerateDevices?.().then(list=>setDevices(list.filter(device=>device.kind==='audioinput'&&device.deviceId!=='default'))).catch(()=>{})},[]);
 if(!api||!status)return null;
 const save=(patch:Partial<Settings>)=>void api.configure({...status.settings,...patch}).then(setStatus).catch(()=>{});
 const run=(action:()=>Promise<SermonRecordingStatus>)=>{setBusy(true);setActionError(undefined);void action().then(setStatus).catch(error=>setActionError(error instanceof Error?error.message.replace(/^Error invoking remote method '[^']+': (Error: )?/,''):String(error))).finally(()=>setBusy(false))};
 const youtube=status.youtube;
 return <section className="settings-group sermon-recording-settings"><h3>{tx('Predigtaufnahme')}</h3>
  <label className="toggle-row"><input type="checkbox" checked={status.settings.enabled} onChange={event=>save({enabled:event.currentTarget.checked})}/> {tx('Ton und Beamerbild der Predigt aufnehmen')}</label>
  <label>{tx('Bildqualität')}<select value={status.settings.quality??'4k'} onChange={event=>save({quality:event.currentTarget.value==='fullhd'?'fullhd':'4k'})}><option value="4k">4K (3840 × 2160)</option><option value="fullhd">Full HD (1920 × 1080)</option></select></label>
  <p className="settings-hint">{tx('Aufgenommen werden das MAIN-Bild, das Mikrofon und alles, was der PC abspielt (Videos, Radio, Musik, Ansagen). Ist der MAIN-Bildschirm kleiner als die gewählte Qualität, wird das Bild auf diese Größe hochgerechnet; echte 4K-Schärfe entsteht nur mit einem 4K-Bildschirm für MAIN. Unter macOS muss GottesdienstRegie dafür die Bildschirmaufnahme erlauben (Systemeinstellungen → Datenschutz & Sicherheit).')}</p>
  <label>{tx('Audioeingang')}<select value={status.settings.audioDeviceId} onChange={event=>save({audioDeviceId:event.currentTarget.value})}><option value="">{tx('Systemstandard')}</option>{devices.map(device=><option key={device.deviceId} value={device.deviceId}>{device.label||device.deviceId.slice(0,12)}</option>)}</select></label>
  <div className="sermon-recording-folder"><span>{tx('Speicherordner')}</span><code title={status.settings.folder}>{status.settings.folder}</code><button type="button" onClick={()=>void api.chooseFolder().then(setStatus).catch(()=>{})}>{tx('Ordner wählen')}</button></div>
  <div className="sermon-recording-destination"><span id="sermon-destination-label">{tx('Ziel der Aufnahme')}</span>
   <div className="segmented-switch" role="radiogroup" aria-labelledby="sermon-destination-label">
    {([['local',tx('PC')],['cloud',status.settings.target==='github'?'GitHub':'YouTube'],['both',tx('Beides')]] as const).map(([value,label])=><button key={value} type="button" role="radio" aria-checked={status.settings.destination===value} className={status.settings.destination===value?'active':''} onClick={()=>save({destination:value})}>{label}</button>)}
   </div>
   <small>{status.settings.destination==='local'?tx('Die Aufnahme bleibt nur auf diesem PC.'):status.settings.destination==='cloud'?tx('Die Aufnahme wird nach dem Gottesdienst hochgeladen; die Datei auf dem PC wird erst nach dem bestätigten Upload entfernt.'):tx('Die Aufnahme bleibt auf diesem PC und wird nach dem Gottesdienst zusätzlich hochgeladen.')}</small>
  </div>
  {status.settings.destination!=='local'&&<label>{tx('Cloud-Ziel')}<select value={status.settings.target} onChange={event=>save({target:event.currentTarget.value==='github'?'github':'youtube'})}><option value="youtube">{tx('YouTube (privat)')}</option><option value="github">{tx('Privates GitHub-Repository')}</option></select></label>}
  {status.settings.destination!=='local'&&status.settings.target==='youtube'&&<div className="sermon-recording-youtube">
   {youtube?.connected
    ?<p role="status" className="sermon-recording-ok">{tx('YouTube ist verbunden. Aufnahmen werden nach dem Gottesdienst automatisch privat hochgeladen.')}</p>
    :<p role="status">{tx('YouTube ist noch nicht verbunden.')}</p>}
   <div className="sermon-recording-actions">
    {!youtube?.client&&<button type="button" disabled={busy} onClick={()=>run(api.youtubeImport)}>{tx('Google-Zugangsdatei laden')}</button>}
    {youtube?.client&&<button type="button" disabled={busy} onClick={()=>run(api.youtubeConnect)}>{youtube.connected?tx('Erneut verbinden'):tx('Mit YouTube verbinden')}</button>}
   </div>
  </div>}
  {status.settings.destination!=='local'&&status.settings.target==='github'&&<label>{tx('Privates GitHub-Repository für die Cloud')}<input value={repository} spellCheck={false} placeholder="owner/repository" onChange={event=>setRepository(event.currentTarget.value)} onBlur={()=>{if(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository.trim()))save({repository:repository.trim()});else setRepository(status.settings.repository)}}/></label>}
  {status.pending>0&&<p role="status">{tx('Ausstehende Uploads: {value1}',{value1:String(status.pending)})}</p>}
  {(actionError||status.lastError)&&<p role="alert">{tx('Hochladen fehlgeschlagen: {value1}',{value1:actionError??status.lastError??''})}</p>}
 </section>;
}
