import {useEffect,useRef,useState} from 'react';
import {useI18n} from './i18n';
import {mixToMono,TRANSCRIPT_SAMPLE_RATE,transcriptSrt,transcriptText,type TranscriptProgress,type TranscriptSegment} from '../shared/sermonTranscript';
import './sermonTranscript.css';

type PackStatus={state:'missing'|'downloading'|'ready'|'error';downloadedBytes:number;totalBytes:number;busy?:boolean};
type Phase={kind:'idle'}|{kind:'reading'}|{kind:'decoding'}|{kind:'running';progress?:TranscriptProgress}|{kind:'done';segments:TranscriptSegment[];text:string}|{kind:'error';message:string};

/** Decodes any recording the browser can play to 16 kHz mono samples for Whisper. */
export async function decodeForTranscript(bytes:Uint8Array):Promise<Float32Array>{
 const context=new OfflineAudioContext(1,1,TRANSCRIPT_SAMPLE_RATE);
 const buffer=await context.decodeAudioData(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength) as ArrayBuffer);
 return mixToMono(Array.from({length:buffer.numberOfChannels},(_,index)=>buffer.getChannelData(index)));
}
const megabytes=(bytes:number)=>Math.round(bytes/1024/1024);

/** Sermon transcript (Proclaim has none built in): a local Whisper model writes the sermon down after the service. */
export function SermonTranscriptDialog({close}:{close:()=>void}){
 const {tx}=useI18n(),api=window.desktop?.sermonTranscript;
 const [pack,setPack]=useState<PackStatus|null>(null),[phase,setPhase]=useState<Phase>({kind:'idle'}),[name,setName]=useState(''),[notice,setNotice]=useState('');
 const cancelled=useRef(false);
 useEffect(()=>{if(!api)return;let active=true;void api.status().then(value=>{if(active)setPack(value)}).catch(()=>{});
  const offDownload=api.onDownloadProgress(value=>setPack(current=>({...current,...value}))),offProgress=api.onProgress(progress=>setPhase(current=>current.kind==='running'?{kind:'running',progress}:current));
  return()=>{active=false;offDownload();offProgress()}},[api]);
 const running=phase.kind==='reading'||phase.kind==='decoding'||phase.kind==='running';
 const failure=(error:unknown)=>{
  const raw=error instanceof Error?error.message:String(error);
  return raw.includes('TRANSCRIPT_ON_AIR')?tx('Während ON AIR wird keine Abschrift erstellt, damit der Gottesdienst die volle Rechenleistung hat.')
   :raw.includes('TRANSCRIPT_FILE_TOO_LARGE')?tx('Die Aufnahme ist zu groß (über 1,5 GB).')
   :raw.includes('TRANSCRIPT_TOO_LONG')?tx('Die Aufnahme ist länger als drei Stunden.')
   :raw.includes('TRANSCRIPT_NO_AUDIO')||raw.includes('decode')||raw.includes('EncodingError')?tx('In dieser Datei wurde kein lesbarer Ton gefunden.')
   :tx('Die Abschrift ist fehlgeschlagen.');
 };
 const download=()=>{if(!api)return;setNotice('');setPack(current=>current?{...current,state:'downloading'}:current);void api.download().then(setPack).catch(()=>{void api.status().then(setPack);setNotice(tx('Das Sprachmodell konnte nicht geladen werden. Bitte Internetverbindung prüfen und erneut versuchen.'))})};
 const start=async()=>{
  if(!api)return;cancelled.current=false;setNotice('');
  try{
   setPhase({kind:'reading'});const file=await api.pick();if(!file||cancelled.current){setPhase({kind:'idle'});return}
   setName(file.name);setPhase({kind:'decoding'});
   const samples=await decodeForTranscript(file.bytes);if(cancelled.current){setPhase({kind:'idle'});return}
   setPhase({kind:'running'});
   const segments=await api.run(samples);if(cancelled.current){setPhase({kind:'idle'});return}
   setPhase({kind:'done',segments,text:transcriptText(segments)});
  }catch(error){if(cancelled.current)setPhase({kind:'idle'});else setPhase({kind:'error',message:failure(error)})}
 };
 const cancel=()=>{cancelled.current=true;void api?.cancel();setPhase({kind:'idle'})};
 const save=(format:'txt'|'srt')=>{if(phase.kind!=='done'||!api)return;void api.save({text:format==='srt'?transcriptSrt(phase.segments):phase.text,format,name}).then(file=>{if(file)setNotice(tx('Gespeichert.'))}).catch(()=>setNotice(tx('Die Datei konnte nicht gespeichert werden.')))};
 const copy=()=>{if(phase.kind!=='done')return;void navigator.clipboard.writeText(phase.text).then(()=>setNotice(tx('In die Zwischenablage kopiert.')),()=>{})};
 const progress=phase.kind==='running'&&phase.progress?.stage==='transcribing'?phase.progress:undefined;
 const percent=progress?Math.round(progress.done/progress.total*100):pack?.state==='downloading'&&pack.totalBytes?Math.round(pack.downloadedBytes/pack.totalBytes*100):0;
 return <div className="transcript-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget&&!running)close()}}>
  <section className="transcript-dialog" role="dialog" aria-modal="true" aria-labelledby="transcript-title" onKeyDown={event=>{if(event.key==='Escape'&&!running)close()}}>
   <header><h2 id="transcript-title">{tx('Predigt-Abschrift')}</h2><button type="button" className="transcript-close" aria-label={tx('Schließen')} disabled={running} onClick={close}>×</button></header>
   <p className="transcript-hint">{tx('Schreibt eine Predigtaufnahme automatisch als Text auf. Die Spracherkennung läuft vollständig auf diesem PC – die Aufnahme verlässt den Rechner nicht.')}</p>
   {!api&&<p role="alert">{tx('Die Abschrift ist nur in der Desktop-App verfügbar.')}</p>}
   {api&&pack&&pack.state!=='ready'&&<div className="transcript-model">
    <p>{tx('Für die Abschrift wird einmalig ein Sprachmodell geladen (etwa {value1} MB).',{value1:String(megabytes(pack.totalBytes||252000000))})}</p>
    {pack.state==='downloading'
     ?<><progress max={100} value={percent} aria-label={tx('Download')}/><div className="transcript-actions"><span>{percent} %</span><button type="button" onClick={()=>void api.cancelDownload()}>{tx('Abbrechen')}</button></div></>
     :<button type="button" className="primary" onClick={download}>{pack.state==='error'?tx('Erneut versuchen'):tx('Sprachmodell laden')}</button>}
   </div>}
   {api&&pack?.state==='ready'&&phase.kind!=='done'&&<div className="transcript-run">
    {!running&&<button type="button" className="primary" onClick={()=>void start()}>{tx('Aufnahme wählen und Abschrift erstellen')}</button>}
    {running&&<>
     <p role="status">{phase.kind==='reading'?tx('Aufnahme wird geöffnet …'):phase.kind==='decoding'?tx('Ton wird vorbereitet …'):progress?tx('Abschrift läuft: Abschnitt {value1} von {value2}',{value1:String(progress.done),value2:String(progress.total)}):tx('Spracherkennung wird gestartet …')}</p>
     <progress max={100} value={phase.kind==='running'?percent:undefined} aria-label={tx('Fortschritt')}/>
     <div className="transcript-actions"><small>{name}</small><button type="button" onClick={cancel}>{tx('Abbrechen')}</button></div>
    </>}
    {phase.kind==='error'&&<p role="alert" className="transcript-error">{phase.message}</p>}
   </div>}
   {phase.kind==='done'&&<div className="transcript-result">
    {phase.text?<textarea aria-label={tx('Abschrift')} value={phase.text} onChange={event=>{const text=event.currentTarget.value;setPhase(current=>current.kind==='done'?{...current,text}:current)}} spellCheck lang="de"/>:<p>{tx('Es wurde keine Sprache erkannt.')}</p>}
    <div className="transcript-actions">
     <button type="button" onClick={copy} disabled={!phase.text}>{tx('Kopieren')}</button>
     <button type="button" onClick={()=>save('txt')} disabled={!phase.text}>{tx('Als Text speichern')}</button>
     <button type="button" onClick={()=>save('srt')} disabled={!phase.segments.length} title={tx('Untertitel mit Zeitangaben, z. B. für YouTube')}>{tx('Als Untertitel speichern')}</button>
     <button type="button" onClick={()=>{setPhase({kind:'idle'});setNotice('')}}>{tx('Neue Abschrift')}</button>
    </div>
    <small className="transcript-hint">{tx('Die automatische Abschrift kann Fehler enthalten, besonders bei Namen und Bibelstellen. Bitte vor dem Veröffentlichen lesen.')}</small>
   </div>}
   {notice&&<p role="status" className="transcript-notice">{notice}</p>}
  </section>
 </div>;
}
