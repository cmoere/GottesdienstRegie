import {useEffect} from 'react';
import {create} from 'zustand';
import {usePresentation} from './store';
import {useSermonSession} from './sermonRecording';
import {useI18n} from './i18n';

/** 4K by default, Full HD on request; a GitHub upload must stay below 2 GB for about 75 minutes. */
export function sermonVideoBitrate(settings:{quality?:'4k'|'fullhd';destination?:string;target?:string}){const wanted=settings.quality==='fullhd'?6_000_000:12_000_000;return settings.destination!=='local'&&settings.target==='github'?Math.min(wanted,3_300_000):wanted}
export const useSermonRecordingState=create<{recording:boolean;error?:string}>(()=>({recording:false}));
/** MP4 first (H.264/AAC, plays everywhere); WebM only where the recorder cannot write MP4. */
const MIME_TYPES=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4;codecs=avc1,mp4a','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
const AUDIO_MIME_TYPES=['audio/mp4;codecs=mp4a.40.2','audio/mp4','audio/webm;codecs=opus','audio/webm'];
const pick=(types:string[])=>types.find(type=>typeof MediaRecorder!=='undefined'&&MediaRecorder.isTypeSupported?.(type))??types.at(-1)!;

/**
 * Records the PC audio input together with the MAIN (projector) picture while the sermon runs between the sermon
 * recording elements, in real ON AIR only. Chunks are written to disk by the main process as they arrive.
 */
export function SermonRecorder({canSync}:{canSync:boolean}){
 const onAir=usePresentation(s=>s.onAir),startedAtMs=useSermonSession(s=>s.session.startedAtMs),endedAtMs=useSermonSession(s=>s.session.endedAtMs);
 const active=canSync&&onAir&&startedAtMs!==undefined&&endedAtMs===undefined;
 useEffect(()=>{
  const api=window.desktop?.sermonRecording;
  if(!active||!api||startedAtMs===undefined)return;
  let cancelled=false,begun=false,recorder:MediaRecorder|undefined,chain:Promise<unknown>=Promise.resolve();const streams:MediaStream[]=[];
  const release=()=>streams.forEach(stream=>stream.getTracks().forEach(track=>track.stop()));
  const fail=(error:unknown)=>useSermonRecordingState.setState({recording:false,error:error instanceof Error?error.message:String(error)});
  void (async()=>{
   try{
    const status=await api.status();if(cancelled||!status.settings.enabled)return;
    const tracks:MediaStreamTrack[]=[];
    try{const source=await api.source();if(source){const video=await navigator.mediaDevices.getUserMedia({audio:false,video:{mandatory:{chromeMediaSource:'desktop',chromeMediaSourceId:source,...(status.settings.quality==='fullhd'?{maxWidth:1920,maxHeight:1080}:{maxWidth:3840,maxHeight:2160}),maxFrameRate:30}}} as unknown as MediaStreamConstraints);streams.push(video);tracks.push(...video.getVideoTracks())}}catch{/* Without MAIN the sermon is still recorded as audio. */}
    const raw={echoCancellation:false,noiseSuppression:false,autoGainControl:false};
    try{const audio=await navigator.mediaDevices.getUserMedia({audio:status.settings.audioDeviceId?{...raw,deviceId:{exact:status.settings.audioDeviceId}}:raw,video:false});streams.push(audio);tracks.push(...audio.getAudioTracks())}catch{/* A missing microphone still allows a picture-only recording. */}
    if(cancelled){release();return}
    if(!tracks.length){release();throw Error('SERMON_RECORDING_NO_SOURCE')}
    const video=tracks.some(track=>track.kind==='video'),mimeType=pick(video?MIME_TYPES:AUDIO_MIME_TYPES),presentation=usePresentation.getState();
    await api.begin({date:presentation.date,title:presentation.title,container:mimeType.includes('mp4')?'mp4':'webm',startedAtMs});begun=true;
    if(cancelled){release();await api.finish();return}
    recorder=new MediaRecorder(new MediaStream(tracks),{mimeType,...(video?{videoBitsPerSecond:sermonVideoBitrate(status.settings)}:{}),audioBitsPerSecond:128_000});
    recorder.ondataavailable=event=>{if(!event.data.size)return;chain=chain.then(async()=>{const result=await api.append(new Uint8Array(await event.data.arrayBuffer()));if(result.full&&recorder?.state==='recording')recorder.stop()}).catch(fail)};
    recorder.onstop=()=>{release();chain=chain.then(()=>api.finish()).then(()=>useSermonRecordingState.setState({recording:false})).catch(fail)};
    recorder.start(4000);useSermonRecordingState.setState({recording:true,error:undefined});
   }catch(error){release();if(begun&&!recorder)void api.finish().catch(()=>{});fail(error)}
  })();
  return()=>{cancelled=true;if(recorder&&recorder.state!=='inactive')recorder.stop();else{release();if(begun&&!recorder)void api.finish().catch(()=>{})}};
 },[active,startedAtMs]);
 return null;
}

/** Small red indicator in the operator toolbar while the sermon is being recorded. */
export function SermonRecordingIndicator(){
 const {tx}=useI18n(),recording=useSermonRecordingState(s=>s.recording),error=useSermonRecordingState(s=>s.error);
 if(recording)return <span className="sermon-recording-indicator" role="status"><span aria-hidden="true">●</span> {tx('Predigtaufnahme läuft')}</span>;
 if(error)return <span className="sermon-recording-indicator" data-error="true" role="alert">{tx('Predigtaufnahme')} · {tx('Nicht verfügbar')}</span>;
 return null;
}
