import {create} from 'zustand';
export type MidiPort={id:string;name:string};
/** Ports of the Web MIDI API; empty when the system offers no MIDI. */
export const useMidiPorts=create<{inputs:MidiPort[];outputs:MidiPort[];available:boolean;access:MIDIAccess|null}>(()=>({inputs:[],outputs:[],available:false,access:null}));
let requested:Promise<MIDIAccess|null>|null=null;
export function requestMidi():Promise<MIDIAccess|null>{
 if(requested)return requested;
 requested=(typeof navigator!=='undefined'&&navigator.requestMIDIAccess?navigator.requestMIDIAccess({sysex:false}):Promise.reject(Error('no midi'))).then(access=>{
  const update=()=>useMidiPorts.setState({access,available:true,inputs:[...access.inputs.values()].map(port=>({id:port.id,name:port.name??port.id})),outputs:[...access.outputs.values()].map(port=>({id:port.id,name:port.name??port.id}))});
  update();access.onstatechange=update;return access;
 }).catch(()=>{useMidiPorts.setState({available:false});return null});
 return requested;
}
