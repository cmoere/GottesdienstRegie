import {useEffect,useState} from 'react';
import {useI18n} from './i18n';
import {usePreferences} from './preferences';
import type {ServiceItem,Slide} from './store';
import {expandBibleReference} from '../shared/bibleBooks';
/** Lower thirds (Bauchbinden) on the LIVESTREAM output: name and role of a speaker, song title or Bible reference,
 *  shown for a few seconds at the start of an item. MAIN and STAGE stay unchanged. */
export type LowerThirdSettings={enabled:boolean;songs:boolean;bible:boolean;seconds:number};
export const defaultLowerThirdSettings:LowerThirdSettings={enabled:true,songs:true,bible:true,seconds:8};
export type LowerThird={title:string;subtitle?:string;untilMs:number};
export function readLowerThirdSettings(value:unknown):LowerThirdSettings{const raw=value&&typeof value==='object'?value as Partial<LowerThirdSettings>:{};return{enabled:raw.enabled!==false,songs:raw.songs!==false,bible:raw.bible!==false,seconds:Number.isFinite(raw.seconds)?Math.max(3,Math.min(30,Math.round(raw.seconds!))):8}}
const clean=(value:unknown)=>typeof value==='string'?value.trim().replace(/\s+/g,' ').slice(0,120):'';
/** Lower third for the first slide of an item: own text first, else automatic for songs and Bible passages. */
export function lowerThirdFor(item:Pick<ServiceItem,'type'|'title'|'metadata'|'slides'>,slide:Pick<Slide,'id'>,value:unknown,takenAtMs:number):LowerThird|undefined{
 const settings=readLowerThirdSettings(value);if(!settings.enabled)return undefined;
 const first=item.slides.find(entry=>entry.enabled!==false);if(first?.id!==slide.id)return undefined;
 const untilMs=takenAtMs+settings.seconds*1000,own=clean(item.metadata.lowerThirdTitle);
 if(own)return{title:own,...(clean(item.metadata.lowerThirdSubtitle)?{subtitle:clean(item.metadata.lowerThirdSubtitle)}:{}),untilMs};
 if(item.type==='song'&&settings.songs&&clean(item.title))return{title:clean(item.title),...(clean(item.metadata.author)?{subtitle:clean(item.metadata.author)}:{}),untilMs};
 if(item.type==='bible'&&settings.bible&&clean(item.title))return{title:expandBibleReference(clean(item.title)),subtitle:'Die Bibel',untilMs};
 return undefined;
}
export function LowerThirdOverlay({value}:{value:LowerThird|undefined}){
 const [now,setNow]=useState(()=>Date.now());
 useEffect(()=>{if(!value)return;const rest=value.untilMs-Date.now();if(rest<=0)return;setNow(Date.now());const timer=setTimeout(()=>setNow(Date.now()),rest+50);return()=>clearTimeout(timer)},[value]);
 if(!value||now>=value.untilMs)return null;
 return <div className="lower-third" role="note" style={{'--lower-third-ms':`${Math.max(0,value.untilMs-now)}ms`} as React.CSSProperties}><div className="lower-third-bar"><strong>{value.title}</strong>{value.subtitle&&<span>{value.subtitle}</span>}</div></div>;
}
export function LowerThirdSettingsPanel(){
 const {tx}=useI18n(),settings=readLowerThirdSettings(usePreferences(state=>state.lowerThirds)),set=(patch:Partial<LowerThirdSettings>)=>usePreferences.getState().setLowerThirds({...settings,...patch});
 return <section className="settings-group lower-third-settings">
  <h3>{tx("Bauchbinden im Livestream")}</h3>
  <label><input type="checkbox" checked={settings.enabled} onChange={event=>set({enabled:event.target.checked})}/> {" "}{tx("Bauchbinden auf der LIVESTREAM-Ausgabe einblenden")}</label>
  <p>{tx("Zu Beginn eines Elements erscheint unten eine Einblendung, zum Beispiel Name und Aufgabe der Person. Eigene Texte trägst du im Element unter „Bauchbinde“ ein. MAIN und STAGE bleiben unverändert.")}</p>
  <label><input type="checkbox" disabled={!settings.enabled} checked={settings.songs} onChange={event=>set({songs:event.target.checked})}/> {" "}{tx("Automatisch bei Songs: Titel und Autoren")}</label>
  <label><input type="checkbox" disabled={!settings.enabled} checked={settings.bible} onChange={event=>set({bible:event.target.checked})}/> {" "}{tx("Automatisch bei Bibeltexten: Bibelstelle")}</label>
  <label>{tx("Anzeigedauer in Sekunden")}<input type="number" min={3} max={30} disabled={!settings.enabled} value={settings.seconds} onChange={event=>set({seconds:Number(event.target.value)})}/></label>
 </section>;
}
