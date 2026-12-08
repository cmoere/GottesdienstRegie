import {useEffect,useState} from 'react';
import {useI18n} from './i18n';
import {usePreferences} from './preferences';
import {useMidiSettings,normalizeMidiMessage,type MidiMapping} from './midi/midiModel';

type Bridge={get():Promise<Record<string,unknown>>;publish(section:string,value:unknown):Promise<unknown>;onApply(callback:(entry:{section:string;value:unknown})=>void):()=>void};
const slideDefaultKeys=['defaultFont','defaultFontSize','defaultFontWeight','defaultFontStyle'] as const;

export const sharedSections={
 quickScreens:{read:()=>usePreferences.getState().quickScreens,apply:(value:unknown)=>{if(Array.isArray(value)&&value.length<=60&&value.every(entry=>entry&&typeof entry==='object'&&typeof (entry as {id?:unknown}).id==='string'))usePreferences.setState({quickScreens:value as never})}},
 slideDefaults:{read:()=>{const state=usePreferences.getState() as unknown as Record<string,unknown>;return Object.fromEntries(slideDefaultKeys.map(key=>[key,state[key]]))},apply:(value:unknown)=>{if(!value||typeof value!=='object')return;const entry=value as Record<string,unknown>,patch:Record<string,unknown>={};if(typeof entry.defaultFont==='string'&&entry.defaultFont.length<80)patch.defaultFont=entry.defaultFont;const size=Number(entry.defaultFontSize);if(Number.isFinite(size)&&size>=8&&size<=400)patch.defaultFontSize=Math.round(size);const weight=Number(entry.defaultFontWeight);if([100,200,300,400,500,600,700,800,900].includes(weight))patch.defaultFontWeight=weight;if(entry.defaultFontStyle==='normal'||entry.defaultFontStyle==='italic')patch.defaultFontStyle=entry.defaultFontStyle;usePreferences.setState(patch as never)}},
 midiMappings:{read:()=>useMidiSettings.getState().mappings,apply:(value:unknown)=>{if(!Array.isArray(value))return;const mappings=value.slice(0,20).flatMap(entry=>{const item=entry as Record<string,unknown>,message=normalizeMidiMessage({...(item?.message as object),value:0});return (item?.action==='next'||item?.action==='previous')&&message&&typeof item.id==='string'?[{id:item.id,action:item.action,message:{type:message.type,channel:message.channel,number:message.number}} satisfies MidiMapping]:[]});useMidiSettings.getState().set({mappings})}},
} as const;
type Section=keyof typeof sharedSections;

/**
 * Keeps quick screens, defaults for new slide texts and the MIDI key assignment identical on all control PCs.
 * Values from the other PCs are applied here; local changes are handed to the shared file after a short pause.
 */
export function SharedSettingsBridge(){
 useEffect(()=>{
  const bridge=(window.desktop as unknown as {sharedSettings?:Bridge}|undefined)?.sharedSettings;if(!bridge)return;
  const last:Partial<Record<Section,string>>={},timers:Partial<Record<Section,ReturnType<typeof setTimeout>>>={};let ready=false;
  const apply=(section:string,value:unknown)=>{if(!(section in sharedSections)||value===undefined||value===null)return;const name=section as Section;sharedSections[name].apply(value);last[name]=JSON.stringify(sharedSections[name].read())};
  const check=()=>{if(!ready)return;for(const name of Object.keys(sharedSections) as Section[]){const current=JSON.stringify(sharedSections[name].read());if(current===last[name])continue;last[name]=current;clearTimeout(timers[name]);timers[name]=setTimeout(()=>void bridge.publish(name,JSON.parse(current)).catch(()=>{}),1500)}};
  void bridge.get().then(values=>{for(const [section,value] of Object.entries(values??{}))apply(section,value);for(const name of Object.keys(sharedSections) as Section[])last[name]??=JSON.stringify(sharedSections[name].read());ready=true}).catch(()=>{ready=true;for(const name of Object.keys(sharedSections) as Section[])last[name]=JSON.stringify(sharedSections[name].read())});
  const offApply=bridge.onApply(entry=>apply(entry.section,entry.value));
  const offPreferences=usePreferences.subscribe(check),offMidi=useMidiSettings.subscribe(check);
  return()=>{offApply();offPreferences();offMidi();for(const timer of Object.values(timers))clearTimeout(timer)};
 },[]);
 return null;
}

/** Settings card: which areas are shared, the sharing status, and a one-time "take this PC's settings for all". */
export function SharedSettingsPanel(){
 const {tx}=useI18n(),[state,setState]=useState<{status:string;lastSyncAt?:string;repository:string}|null>(null),[message,setMessage]=useState('');
 useEffect(()=>{const bridge=(window.desktop as unknown as {sharedSettings?:{state():Promise<typeof state>;onState(callback:(value:typeof state)=>void):()=>void}}|undefined)?.sharedSettings;if(!bridge)return;let alive=true;void bridge.state().then(value=>{if(alive)setState(value)}).catch(()=>{});const off=bridge.onState(value=>setState(value));return()=>{alive=false;off()}},[]);
 const bridge=(window.desktop as unknown as {sharedSettings?:Bridge&{publishAll():Promise<unknown>}}|undefined)?.sharedSettings;
 if(!bridge)return null;
 const takeOver=async()=>{if(!confirm(tx('Die gemeinsamen Einstellungen dieses PCs werden für alle Regie-PCs übernommen. Fortfahren?')))return;await bridge.publishAll();for(const name of Object.keys(sharedSections) as Section[])await bridge.publish(name,sharedSections[name].read());setMessage(tx('Wird für alle Regie-PCs gespeichert.'))};
 return <section className="settings-group shared-settings-panel"><h3>{tx('Gemeinsame Einstellungen aller Regie-PCs')}</h3>
  <p>{tx('Gleich auf allen Regie-PCs: Ansagen (Musikpegel, Sprachen, Abstand, Verspätungs- und Sonderansagen, Sprechweise), Schnellanzeigen, Predigtaufnahme (Qualität und Ziel), Standards für neue Texte, MIDI-Belegung und auf Wunsch die YouTube-Anmeldung. Bildschirme, Audioausgänge, Mikrofon und MIDI-Geräte bleiben pro PC.')}</p>
  {state&&<p role="status">{state.status==='synced'?tx('Abgeglichen über GitHub ({value1}) · zuletzt {value2} Uhr',{value1:state.repository,value2:state.lastSyncAt?new Date(state.lastSyncAt).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}):'–'}):state.status==='pending'?tx('Gilt für alle Regie-PCs · wird gespeichert …'):state.status==='offline'?tx('Gilt für alle Regie-PCs · gerade keine Verbindung, der letzte Stand gilt'):state.status==='login-required'?tx('Für alle Regie-PCs: Auf diesem PC fehlt die GitHub-Anmeldung (Git).'):state.status==='no-access'?tx('Für alle Regie-PCs: Kein Zugriff auf {value1}.',{value1:state.repository}):tx('Für alle Regie-PCs: Abgleich gerade nicht möglich.')}</p>}
  <button type="button" onClick={()=>void takeOver()}>{tx('Einstellungen dieses PCs für alle übernehmen')}</button>
  {message&&<p role="status">{message}</p>}
 </section>;
}
