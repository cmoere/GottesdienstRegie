import {useEffect,useRef,useState} from 'react';
import {useI18n} from './i18n';
import {usePresentation,type ServiceItem} from './store';
import {backgroundAudioEngine} from './BackgroundAudioEngine';

/** Text timings for songs with a playback track: each generated slide gets the second of the track at which it starts.
 *  While the song's own playback plays live, the slides advance by themselves at these times. */
export function readSongTimings(item:Pick<ServiceItem,'metadata'|'slides'>):number[]{
 try{const value=JSON.parse(String(item.metadata.songTimings??'[]'));if(!Array.isArray(value))return[];return value.slice(0,item.slides.length).map(entry=>Number.isFinite(Number(entry))&&entry!==null?Math.max(0,Number(entry)):NaN)}catch{return[]}
}
/** Slide index for a playback position: the last slide whose time has been reached (slides without a time are skipped). */
export function songTimingIndex(timings:number[],seconds:number){let index=-1;timings.forEach((time,position)=>{if(Number.isFinite(time)&&time<=seconds+0.05)index=position});return index}
export function formatTiming(seconds:number){if(!Number.isFinite(seconds))return '';const minutes=Math.floor(seconds/60),rest=seconds-minutes*60;return `${minutes}:${rest<10?'0':''}${rest.toFixed(1)}`}
export function parseTiming(value:string){const text=value.trim().replace(',','.');if(!text)return NaN;const match=/^(?:(\d{1,3}):)?(\d{1,4}(?:\.\d+)?)$/.exec(text);if(!match)return NaN;return Number(match[1]??0)*60+Number(match[2])}

export function SongTimingPanel({item,canEdit}:{item:ServiceItem;canEdit:boolean}){
 const {tx}=useI18n(),audio=useRef<HTMLAudioElement>(null),[recording,setRecording]=useState(false),[next,setNext]=useState(0),[position,setPosition]=useState(0);
 const track=item.backgroundAudio?.tracks[0],timings=readSongTimings(item),enabled=item.metadata.songTimingsEnabled===true;
 const save=(values:number[])=>{const current=usePresentation.getState().items.find(entry=>entry.id===item.id)??item;usePresentation.getState().updateItem(item.id,{metadata:{...current.metadata,songTimings:JSON.stringify(values.map(value=>Number.isFinite(value)?Math.round(value*10)/10:null))}})};
 const stamp=()=>{const node=audio.current;if(!node||!recording)return;const values=[...timings];while(values.length<item.slides.length)values.push(NaN);values[next]=node.currentTime;save(values);if(next+1>=item.slides.length){node.pause();setRecording(false)}else setNext(next+1)};
 useEffect(()=>{if(!recording)return;const key=(event:KeyboardEvent)=>{if(event.code==='Space'&&!(event.target instanceof HTMLInputElement||event.target instanceof HTMLTextAreaElement)){event.preventDefault();stamp()}};addEventListener('keydown',key);return()=>removeEventListener('keydown',key)});
 const start=()=>{const node=audio.current;if(!node)return;const values=item.slides.map((_,index)=>index===0?0:NaN);save(values);setNext(1);setRecording(true);node.currentTime=0;void node.play()};
 return <section className="song-override-panel song-timing-panel">
  <label><input type="checkbox" disabled={!canEdit} checked={enabled} onChange={event=>usePresentation.getState().updateItem(item.id,{metadata:{...item.metadata,songTimingsEnabled:event.target.checked}})}/> {tx('Folien beim Playback automatisch weiterschalten')}</label>
  {!track?<p className="notice">{tx('Lege dem Song zuerst unter Audio eine Playback-Spur zu. Dann kannst du hier die Zeitpunkte aufnehmen.')}</p>:<>
   <p>{tx('Spur: {value1}',{value1:track.name})}</p>
   <audio ref={audio} src={track.url} preload="metadata" controls onTimeUpdate={event=>setPosition(event.currentTarget.currentTime)} onEnded={()=>setRecording(false)}/>
   <div className="song-timing-actions">
    {!recording?<button type="button" className="primary" disabled={!canEdit} onClick={start}>{tx('Zeiten aufnehmen')}</button>:<>
     <button type="button" className="primary" onClick={stamp}>{tx('Nächste Folie jetzt (Leertaste)')}</button>
     <button type="button" onClick={()=>{audio.current?.pause();setRecording(false)}}>{tx('Aufnahme beenden')}</button>
    </>}
   </div>
   {recording&&<small>{tx('Drücke beim Einsatz von Folie {value1} die Leertaste.',{value1:next+1})}</small>}
  </>}
  <ol className="song-timing-list">{item.slides.map((slide,index)=><li key={slide.id} data-current={recording?index===next:songTimingIndex(timings,position)===index}>
   <span>{slide.title||tx('Folie {value1}',{value1:index+1})}</span><small>{slide.body.split('\n')[0]}</small>
   <input aria-label={tx('Startzeit von Folie {value1}',{value1:index+1})} disabled={!canEdit} defaultValue={formatTiming(timings[index])} key={`${slide.id}-${timings[index]}`} placeholder="0:00.0" onBlur={event=>{const values=[...timings];while(values.length<item.slides.length)values.push(NaN);values[index]=parseTiming(event.target.value);save(values)}}/>
  </li>)}</ol>
  <small>{tx('Format Minuten:Sekunden, zum Beispiel 1:23.5. Live schaltet GottesdienstRegie nur vorwärts, wenn genau diese Spur des Songs läuft.')}</small>
 </section>;
}

/** Live: advances the song while its own playback track plays. */
export function SongTimingController(){
 useEffect(()=>{const timer=setInterval(()=>{
  const state=usePresentation.getState();if(!state.onAir)return;
  const item=state.items.find(entry=>entry.id===state.liveItemId);if(!item||item.type!=='song'||item.metadata.songTimingsEnabled!==true)return;
  const track=item.backgroundAudio?.tracks[0],audio=backgroundAudioEngine.getState();if(!track||!audio.active||audio.paused||audio.track?.assetId!==track.assetId)return;
  const timings=readSongTimings(item),target=songTimingIndex(timings,audio.currentTime),current=item.slides.findIndex(slide=>slide.id===state.liveSlideId);
  const slide=item.slides[target];if(!slide||target<=current||slide.enabled===false)return;
  state.goLive(item.id,slide.id,undefined,true);
 },200);return()=>clearInterval(timer)},[]);
 return null;
}
