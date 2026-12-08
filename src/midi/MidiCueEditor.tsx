import {useI18n} from '../i18n';
import {usePresentation,type ServiceItem} from '../store';
import {itemMidiCue,type MidiMessage} from './midiModel';
import {sendMidi} from './MidiController';
/** Light cue (MIDI message) of one running-order element; sent when the element goes live. */
export function MidiCueEditor({item,canEdit}:{item:ServiceItem;canEdit:boolean}){
 const {tx}=useI18n(),cue=itemMidiCue(item.metadata);
 const save=(next:MidiMessage|null)=>{if(!canEdit)return;const latest=usePresentation.getState().items.find(entry=>entry.id===item.id);if(latest)usePresentation.getState().updateItem(item.id,{metadata:{...latest.metadata,midiCue:next?JSON.stringify(next):''}})};
 const value=cue??{type:'note' as const,channel:1,number:60,value:127};
 const number=(text:string,min:number,max:number)=>Math.min(max,Math.max(min,Math.round(Number(text))||0));
 return <fieldset className="midi-cue-editor" disabled={!canEdit}><legend>{tx('Licht-Cue (MIDI)')}</legend>
  <label className="toggle-row"><input type="checkbox" checked={Boolean(cue)} onChange={event=>save(event.target.checked?value:null)}/>{tx('Beim Live-Schalten senden')}</label>
  {cue&&<div className="midi-cue-row"><label>{tx('Art')}<select value={cue.type} onChange={event=>save({...cue,type:event.target.value as MidiMessage['type']})}><option value="note">Note</option><option value="cc">Control Change</option><option value="program">Program Change</option></select></label><label>{tx('Kanal')}<input type="number" min="1" max="16" value={cue.channel} onChange={event=>save({...cue,channel:number(event.target.value,1,16)})}/></label><label>{tx('Nummer')}<input type="number" min="0" max="127" value={cue.number} onChange={event=>save({...cue,number:number(event.target.value,0,127)})}/></label>{cue.type!=='program'&&<label>{tx('Wert')}<input type="number" min="1" max="127" value={cue.value} onChange={event=>save({...cue,value:number(event.target.value,1,127)})}/></label>}<button type="button" onClick={()=>sendMidi(cue)}>{tx('Testen')}</button></div>}
 </fieldset>;
}
