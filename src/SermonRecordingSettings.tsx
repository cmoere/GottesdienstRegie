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
 const run=(action:()=>Promise<SermonRecordingStatus>)=>{setBusy(true);setActionError(undefined);void action().then(setStatus).catch(error=>{const raw=error instanceof Error?error.message.replace(/^Error invoking remote method '[^']+': (Error: )?/,''):String(error);const known:Record<string,string>={SHARE_PASSPHRASE_WRONG:tx('Das Freigabe-Passwort ist falsch.'),SHARE_PASSPHRASE_TOO_SHORT:tx('Mindestens 8 Zeichen.'),YOUTUBE_SHARED_MISSING:tx('Es ist keine YouTube-Anmeldung freigegeben.'),YOUTUBE_LOGIN_REQUIRED:tx('YouTube ist noch nicht verbunden.'),YOUTUBE_SHARED_INVALID:tx('Die freigegebene YouTube-Anmeldung ist ungültig. Bitte auf dem freigebenden PC neu freigeben.')};setActionError(known[raw]??raw)}).finally(()=>setBusy(false))};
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
   <YouTubeSharing connected={Boolean(youtube?.connected)} busy={busy} run={run}/>
  </div>}
  {status.settings.destination!=='local'&&status.settings.target==='github'&&<label>{tx('Privates GitHub-Repository für die Cloud')}<input value={repository} spellCheck={false} placeholder="owner/repository" onChange={event=>setRepository(event.currentTarget.value)} onBlur={()=>{if(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository.trim()))save({repository:repository.trim()});else setRepository(status.settings.repository)}}/></label>}
  {status.pending>0&&<p role="status">{tx('Ausstehende Uploads: {value1}',{value1:String(status.pending)})}</p>}
  {actionError&&<p role="alert">{actionError}</p>}
  {!actionError&&status.lastError&&<p role="alert">{tx('Hochladen fehlgeschlagen: {value1}',{value1:status.lastError})}</p>}
 </section>;
}

/** YouTube sign-in for all control PCs, sealed with a sharing password that is never stored. */
function YouTubeSharing({connected,busy,run}:{connected:boolean;busy:boolean;run:(action:()=>Promise<SermonRecordingStatus>)=>void}){
 const {tx}=useI18n(),api=window.desktop?.sermonRecording as unknown as {youtubeShare?:(p:string)=>Promise<SermonRecordingStatus>;youtubeImportShared?:(p:string)=>Promise<SermonRecordingStatus>;youtubeUnshare?:()=>Promise<SermonRecordingStatus>}|undefined;
 const [shared,setShared]=useState(false),[mode,setMode]=useState<'share'|'import'|null>(null),[password,setPassword]=useState(''),[repeat,setRepeat]=useState('');
 useEffect(()=>{const bridge=(window.desktop as unknown as {sharedSettings?:{state():Promise<{youtubeShared?:boolean}>}}|undefined)?.sharedSettings;let alive=true;const refresh=()=>void bridge?.state().then(value=>{if(alive)setShared(Boolean(value?.youtubeShared))}).catch(()=>{});refresh();const timer=setInterval(refresh,5000);return()=>{alive=false;clearInterval(timer)}},[]);
 if(!api?.youtubeShare)return null;
 const submit=()=>{const value=password;setPassword('');setRepeat('');setMode(null);run(()=>mode==='share'?api.youtubeShare!(value):api.youtubeImportShared!(value))};
 return <div className="youtube-sharing">
  {connected&&!shared&&mode!=='share'&&<button type="button" disabled={busy} onClick={()=>setMode('share')}>{tx('Für alle Regie-PCs freigeben')}</button>}
  {connected&&shared&&<p role="status">{tx('Die YouTube-Anmeldung ist für alle Regie-PCs freigegeben.')} <button type="button" disabled={busy} onClick={()=>run(api.youtubeUnshare!)}>{tx('Freigabe entfernen')}</button></p>}
  {!connected&&shared&&mode!=='import'&&<button type="button" disabled={busy} onClick={()=>setMode('import')}>{tx('Freigegebene YouTube-Anmeldung übernehmen')}</button>}
  {mode&&<form onSubmit={event=>{event.preventDefault();if(mode==='share'&&(password.length<8||password!==repeat))return;submit()}}>
   <p>{mode==='share'?tx('Lege ein Freigabe-Passwort fest (mindestens 8 Zeichen). Es wird nirgends gespeichert und wird auf den anderen PCs einmal eingegeben.'):tx('Freigabe-Passwort eingeben, das beim Freigeben festgelegt wurde.')}</p>
   <input type="password" autoComplete="new-password" aria-label={tx('Freigabe-Passwort')} value={password} onChange={event=>setPassword(event.target.value)}/>
   {mode==='share'&&<input type="password" autoComplete="new-password" aria-label={tx('Freigabe-Passwort wiederholen')} placeholder={tx('Wiederholen')} value={repeat} onChange={event=>setRepeat(event.target.value)}/>}
   {mode==='share'&&password.length>0&&password.length<8&&<small role="alert">{tx('Mindestens 8 Zeichen.')}</small>}
   {mode==='share'&&repeat.length>0&&password!==repeat&&<small role="alert">{tx('Die Passwörter stimmen nicht überein.')}</small>}
   <button type="submit" disabled={busy||!password||(mode==='share'&&(password.length<8||password!==repeat))}>{mode==='share'?tx('Freigeben'):tx('Übernehmen')}</button>
   <button type="button" onClick={()=>{setMode(null);setPassword('');setRepeat('')}}>{tx('Abbrechen')}</button>
  </form>}
 </div>;
}
