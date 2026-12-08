import {useEffect,useRef} from 'react';
import {usePresentation} from '../store';
import {requestMidi,useMidiPorts} from './midiAccess';
import {itemMidiCue,midiBytes,parseMidiBytes,sameTrigger,useMidiSettings,type MidiMessage} from './midiModel';

type Learn=(message:MidiMessage)=>void;
let learner:Learn|null=null;
/** The next incoming MIDI message is handed to this callback instead of triggering an action. */
export function learnMidi(callback:Learn|null){learner=callback}
export function sendMidi(message:MidiMessage){
 const {access}=useMidiPorts.getState(),{outputId}=useMidiSettings.getState();
 const port=access&&outputId?access.outputs.get(outputId):undefined;
 if(!port)return false;
 try{port.send(midiBytes(message));if(message.type==='note')port.send([0x80|(message.channel-1),message.number,0],performance.now()+120);return true}catch{return false}
}

/** Sends the light cue of an element when it goes live (ON AIR) and maps MIDI input to running-order actions. */
export function MidiController(){
 const settings=useMidiSettings(),liveItemId=usePresentation(state=>state.liveItemId),onAir=usePresentation(state=>state.onAir),lastSent=useRef('');
 const wanted=settings.inputEnabled||settings.outputEnabled;
 useEffect(()=>{if(wanted)void requestMidi()},[wanted]);
 const access=useMidiPorts(state=>state.access),inputs=useMidiPorts(state=>state.inputs);
 useEffect(()=>{
  if(!settings.outputEnabled||!onAir||!liveItemId){if(!onAir)lastSent.current='';return}
  if(lastSent.current===liveItemId)return;lastSent.current=liveItemId;
  const cue=itemMidiCue(usePresentation.getState().items.find(item=>item.id===liveItemId)?.metadata);
  if(cue)sendMidi(cue);
 },[settings.outputEnabled,onAir,liveItemId,access]);
 useEffect(()=>{
  if(!access)return;
  const ports=[...access.inputs.values()];
  const listener=(event:MIDIMessageEvent)=>{
   const message=event.data?parseMidiBytes(event.data):null;if(!message)return;
   if(learner){const callback=learner;learner=null;callback(message);return}
   const current=useMidiSettings.getState();if(!current.inputEnabled||(current.inputId&&(event.target as MIDIInput|null)?.id!==current.inputId))return;
   const mapping=current.mappings.find(entry=>sameTrigger(entry.message,message));if(!mapping)return;
   const presentation=usePresentation.getState();if(!presentation.onAir)return;
   if(mapping.action==='next')presentation.nextLive();else presentation.previousLive();
  };
  for(const port of ports)port.addEventListener('midimessage',listener as EventListener);
  return()=>{for(const port of ports)port.removeEventListener('midimessage',listener as EventListener)};
 },[access,inputs,settings.inputEnabled,settings.inputId]);
 return null;
}
