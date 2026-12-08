import {useEffect,useRef,useState} from 'react';
import {useI18n} from './i18n';
import {usePreferences} from './preferences';
import {playAnnouncementAudio} from './announcements/AnnouncementPlayer';

export type AudioTestChannel='left'|'right'|'both'|'sweep';
/** Stereo test signal as WAV: 1 kHz tone on one or both channels, or a soft 200 Hz–4 kHz sweep; −12 dBFS with fades. */
export function audioTestWav(channel:AudioTestChannel,seconds=2):Uint8Array<ArrayBuffer>{
 const rate=44100,frames=Math.round(rate*seconds),buffer=new ArrayBuffer(44+frames*4),view=new DataView(buffer),text=(offset:number,value:string)=>[...value].forEach((char,index)=>view.setUint8(offset+index,char.charCodeAt(0)));
 text(0,'RIFF');view.setUint32(4,36+frames*4,true);text(8,'WAVE');text(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,2,true);view.setUint32(24,rate,true);view.setUint32(28,rate*4,true);view.setUint16(32,4,true);view.setUint16(34,16,true);text(36,'data');view.setUint32(40,frames*4,true);
 const amplitude=32767*10**(-12/20),fade=Math.round(rate*.05);let phase=0;
 for(let i=0;i<frames;i++){
  const envelope=Math.min(1,i/fade,(frames-1-i)/fade),frequency=channel==='sweep'?200*Math.pow(20,i/frames):1000;phase+=2*Math.PI*frequency/rate;
  const sample=Math.round(Math.sin(phase)*amplitude*envelope);
  view.setInt16(44+i*4,channel==='right'?0:sample,true);view.setInt16(46+i*4,channel==='left'?0:sample,true);
 }
 return new Uint8Array(buffer);
}

/** Audio part of the screen test: plays test tones through the Background-Audio output only when clicked. */
export function AudioTestPanel(){
 const {tx}=useI18n(),[playing,setPlaying]=useState<AudioTestChannel|null>(null),[message,setMessage]=useState(''),controller=useRef<AbortController|null>(null);
 useEffect(()=>()=>controller.current?.abort(),[]);
 const play=async(channel:AudioTestChannel)=>{
  controller.current?.abort();const current=new AbortController();controller.current=current;setPlaying(channel);setMessage('');
  const url=URL.createObjectURL(new Blob([audioTestWav(channel,channel==='sweep'?4:2)],{type:'audio/wav'}));
  try{await playAnnouncementAudio(url,current.signal,()=>{},usePreferences.getState().audioRouting);if(!current.signal.aborted)setMessage(tx('Testton abgespielt. Bitte im Saal hören, ob er aus dem richtigen Lautsprecher kam.'))}
  catch{if(!current.signal.aborted)setMessage(tx('Testton konnte nicht abgespielt werden. Audioausgang und Lautstärke prüfen.'))}
  finally{URL.revokeObjectURL(url);if(controller.current===current){controller.current=null;setPlaying(null)}}
 };
 const buttons:[AudioTestChannel,string][]=[['left',tx('Links')],['right',tx('Rechts')],['both',tx('Beide Seiten')],['sweep',tx('Frequenzdurchlauf')]];
 return <section className="audio-test-panel" aria-label={tx('Audiotest')}>
  <h3>{tx('Audiotest')}</h3>
  <p>{tx('Spielt einen Testton über den Background-Audio-Ausgang. Der Ton erklingt im Saal nur, wenn du eine Taste drückst.')}</p>
  <div className="audio-test-buttons">{buttons.map(([channel,label])=><button key={channel} type="button" aria-pressed={playing===channel} onClick={()=>void play(channel)}>{label}</button>)}{playing&&<button type="button" onClick={()=>controller.current?.abort()}>{tx('Stopp')}</button>}</div>
  {message&&<p role="status">{message}</p>}
 </section>;
}
