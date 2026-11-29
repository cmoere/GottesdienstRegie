import {isRadioOnly} from './backgroundAudioSelection';
import {UiIcon} from './icons/UiIcon';
import {useI18n} from './i18n';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import type {BackgroundAudioConfig} from './store';
import {removeAssignedTrack} from './assignedAudioModel';
const Icon=({name}:{name:string})=><UiIcon name={name} aria-hidden="true" />;
export function AssignedAudioPopover({config,position,onChange,onAdd,onClose}:{config:BackgroundAudioConfig;position?:{x:number;y:number};onChange:(value?:BackgroundAudioConfig)=>void;onAdd:()=>void;onClose:()=>void}){
 const {tx}=useI18n(),ref=useRef<HTMLDivElement>(null);
 const [bounds,setBounds]=useState({left:8,top:8});
 useLayoutEffect(()=>{
  const place=()=>{
   const width=Math.min(460,window.innerWidth-16),height=ref.current?.getBoundingClientRect().height??0;
   setBounds({left:Math.max(8,Math.min(position?.x??260,window.innerWidth-width-8)),top:Math.max(8,Math.min(position?.y??180,window.innerHeight-height-8))});
  };
  place();window.addEventListener('resize',place);
  const observer=typeof ResizeObserver==='undefined'?undefined:new ResizeObserver(place);
  if(ref.current)observer?.observe(ref.current);
  return()=>{window.removeEventListener('resize',place);observer?.disconnect()};
 },[position?.x,position?.y]);
 useEffect(()=>{
  const outside=(event:PointerEvent)=>{if(!ref.current?.contains(event.target as Node))onClose()};
  const key=(event:KeyboardEvent)=>{if(event.key==='Escape')onClose()};
  window.addEventListener('pointerdown',outside);window.addEventListener('keydown',key);
  return()=>{window.removeEventListener('pointerdown',outside);window.removeEventListener('keydown',key)};
 },[onClose]);
 return <div ref={ref} className="assigned-audio-popover" role="dialog" aria-label={tx('Hintergrund-Audio')} style={bounds} onClick={event=>event.stopPropagation()}>
  <header><b>{tx('Hintergrund-Audio')}</b><button aria-label={tx('Schließen')} title={tx('Schließen')} onClick={onClose}><Icon name="close"/></button></header>
  <div className="assigned-audio-list">{config.tracks.map(track=><div key={track.assetId}><Icon name="audio_file"/><span className="assigned-audio-copy"><b>{track.name}</b>{track.artist&&<small>{track.artist}</small>}</span><button aria-label={tx('{value1} entfernen',{value1:String(track.name)})} onClick={()=>onChange(removeAssignedTrack(config,track.assetId))}><Icon name="close"/></button></div>)}</div>
  {!isRadioOnly(config.tracks)&&<label><input type="checkbox" checked={config.shuffle} onChange={event=>onChange({...config,shuffle:event.target.checked})}/> {tx('Zufällige Reihenfolge')}</label>}
  <button onClick={onAdd}><Icon name="add"/> {tx('Audio hinzufügen')}</button>
 </div>;
}
