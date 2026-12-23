/** While a fire or threat alarm is on MAIN, everything audible stops: background music, announcements,
 *  gongs and the sound of videos or audio items. Nothing restarts by itself until the alarm is taken down. */
let active=false;
const listeners=new Set<(active:boolean)=>void>();
let guard:number|undefined;

export function emergencySilenceActive(){return active}
export function subscribeEmergencySilence(listener:(active:boolean)=>void){listeners.add(listener);return()=>{listeners.delete(listener)}}

/** Pauses and mutes every <audio>/<video> in the given document. Returns how many were silenced. */
export function silenceMediaElements(doc:Document=document){
 let count=0;
 for(const media of doc.querySelectorAll<HTMLMediaElement>('audio,video')){
  if(!media.paused||!media.muted)count++;
  try{media.muted=true;media.pause()}catch{/* detached element */}
 }
 return count;
}

export function setEmergencySilence(value:boolean){
 if(active===value)return;
 active=value;
 if(typeof window!=='undefined'){
  if(guard)window.clearInterval(guard);guard=undefined;
  if(value){
   try{window.speechSynthesis?.cancel()}catch{/* no speech engine */}
   silenceMediaElements();
   // Media that a component starts again while the alarm is up is silenced straight away.
   guard=window.setInterval(()=>silenceMediaElements(),400);
  }
 }
 for(const listener of [...listeners])listener(value);
}
