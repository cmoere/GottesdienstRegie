import './midi.css';
import {useEffect,useState} from 'react';
import {useI18n} from '../i18n';
import {requestMidi,useMidiPorts} from './midiAccess';
import {learnMidi,sendMidi} from './MidiController';
import {midiLabel,useMidiSettings,type MidiAction} from './midiModel';

/** Settings for light control over MIDI (cues to e.g. Lightkey) and MIDI input to control the running order. */
export function MidiSettings(){
 const {tx}=useI18n(),settings=useMidiSettings(),ports=useMidiPorts(),[learning,setLearning]=useState<MidiAction|null>(null),[message,setMessage]=useState('');
 useEffect(()=>{void requestMidi()},[]);
 useEffect(()=>()=>learnMidi(null),[]);
 const learn=(action:MidiAction)=>{setLearning(action);setMessage('');learnMidi(received=>{setLearning(null);const trigger={type:received.type,channel:received.channel,number:received.number};const state=useMidiSettings.getState();state.set({mappings:[...state.mappings.filter(entry=>entry.action!==action),{id:crypto.randomUUID(),action,message:trigger}]})})};
 const actions:[MidiAction,string][]=[['next',tx('Nächste Folie')],['previous',tx('Vorherige Folie')]];
 return <section className="settings-card midi-settings"><h3>{tx('Licht & MIDI')}</h3>
  {!ports.available&&<p role="status">{tx('Kein MIDI verfügbar. Bitte ein MIDI-Gerät oder einen virtuellen MIDI-Bus anschließen.')}</p>}
  <h4>{tx('MIDI-Ausgang (Licht-Cues)')}</h4>
  <label className="toggle-row"><input type="checkbox" checked={settings.outputEnabled} onChange={event=>settings.set({outputEnabled:event.target.checked})}/>{tx('Licht-Cues beim Live-Schalten senden')}</label>
  <label>{tx('Ausgang')}<select value={settings.outputId} onChange={event=>settings.set({outputId:event.target.value})}><option value="">{tx('Bitte wählen')}</option>{ports.outputs.map(port=><option key={port.id} value={port.id}>{port.name}</option>)}</select></label>
  <button type="button" disabled={!settings.outputId} onClick={()=>setMessage(sendMidi({type:'note',channel:1,number:60,value:127})?tx('Testsignal gesendet.'):tx('Testsignal konnte nicht gesendet werden.'))}>{tx('Testsignal senden')}</button>
  <p className="settings-hint">{tx('Den Licht-Cue legst du pro Element im Ablauf fest. In Lightkey oder einer anderen Lichtsoftware den Cue auf dieselbe MIDI-Nachricht lernen lassen.')}</p>
  <h4>{tx('MIDI-Eingang (Steuerung)')}</h4>
  <label className="toggle-row"><input type="checkbox" checked={settings.inputEnabled} onChange={event=>settings.set({inputEnabled:event.target.checked})}/>{tx('Ablauf über MIDI steuern (nur ON AIR)')}</label>
  <label>{tx('Eingang')}<select value={settings.inputId} onChange={event=>settings.set({inputId:event.target.value})}><option value="">{tx('Alle Eingänge')}</option>{ports.inputs.map(port=><option key={port.id} value={port.id}>{port.name}</option>)}</select></label>
  <ul className="midi-mappings">{actions.map(([action,label])=>{const mapping=settings.mappings.find(entry=>entry.action===action);return <li key={action}><span>{label}</span><code>{mapping?midiLabel(mapping.message):tx('Nicht belegt')}</code><button type="button" aria-pressed={learning===action} onClick={()=>learning===action?(learnMidi(null),setLearning(null)):learn(action)}>{learning===action?tx('Taste am MIDI-Gerät drücken …'):tx('Lernen')}</button>{mapping&&<button type="button" onClick={()=>settings.set({mappings:settings.mappings.filter(entry=>entry.action!==action)})}>{tx('Entfernen')}</button>}</li>})}</ul>
  {message&&<p role="status">{message}</p>}
 </section>;
}
