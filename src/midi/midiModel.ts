import {create} from 'zustand';
import {persist} from 'zustand/middleware';

/** One MIDI message: note on, control change or program change on channel 1–16, number/value 0–127. */
export type MidiMessage={type:'note'|'cc'|'program';channel:number;number:number;value:number};
export type MidiAction='next'|'previous';
export type MidiMapping={id:string;action:MidiAction;message:Omit<MidiMessage,'value'>};
export type MidiSettings={outputEnabled:boolean;outputId:string;inputEnabled:boolean;inputId:string;mappings:MidiMapping[]};

const clamp=(value:unknown,min:number,max:number,fallback:number)=>{const number=Math.round(Number(value));return Number.isFinite(number)?Math.min(max,Math.max(min,number)):fallback};
export function normalizeMidiMessage(value:unknown):MidiMessage|null{
 if(!value||typeof value!=='object')return null;const entry=value as Record<string,unknown>;
 const type=entry.type==='note'||entry.type==='cc'||entry.type==='program'?entry.type:null;if(!type)return null;
 return {type,channel:clamp(entry.channel,1,16,1),number:clamp(entry.number,0,127,0),value:clamp(entry.value,0,127,127)};
}
/** Raw bytes for the MIDI output (status byte with channel, then data bytes). */
export function midiBytes(message:MidiMessage):number[]{
 const channel=message.channel-1;
 if(message.type==='program')return [0xc0|channel,message.number];
 if(message.type==='cc')return [0xb0|channel,message.number,message.value];
 return [0x90|channel,message.number,Math.max(1,message.value)];
}
/** Parses incoming bytes; note-off and note-on with velocity 0 are ignored. */
export function parseMidiBytes(data:ArrayLike<number>):MidiMessage|null{
 const status=data[0]??0,kind=status&0xf0,channel=(status&0x0f)+1;
 if(kind===0x90&&(data[2]??0)>0)return {type:'note',channel,number:data[1]??0,value:data[2]??0};
 if(kind===0xb0&&(data[2]??0)>0)return {type:'cc',channel,number:data[1]??0,value:data[2]??0};
 if(kind===0xc0)return {type:'program',channel,number:data[1]??0,value:0};
 return null;
}
export const sameTrigger=(a:Omit<MidiMessage,'value'>,b:Omit<MidiMessage,'value'>)=>a.type===b.type&&a.channel===b.channel&&a.number===b.number;
export function midiLabel(message:Omit<MidiMessage,'value'>&{value?:number}){return `${message.type==='note'?'Note':message.type==='cc'?'CC':'Program'} ${message.number} · Kanal ${message.channel}${message.type==='program'||message.value===undefined?'':' · Wert '+message.value}`}
/** Light cue of a running-order element, stored in its metadata as JSON. */
export function itemMidiCue(metadata:Record<string,unknown>|undefined):MidiMessage|null{try{return normalizeMidiMessage(JSON.parse(String(metadata?.midiCue??'null')))}catch{return null}}

type Store=MidiSettings&{set:(patch:Partial<MidiSettings>)=>void};
export const useMidiSettings=create<Store>()(persist(set=>({outputEnabled:false,outputId:'',inputEnabled:false,inputId:'',mappings:[],set:patch=>set(patch)}),{name:'gdr-midi-settings',version:1,partialize:({set:_set,...rest})=>rest}));
