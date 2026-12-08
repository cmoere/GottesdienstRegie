/** Picture size of the recording: 4K unless Full HD was chosen. */
export const sermonTargetSize=(quality?:'4k'|'fullhd')=>quality==='fullhd'?{width:1920,height:1080}:{width:3840,height:2160};
/** A smaller MAIN picture is scaled up to the chosen size (the file then has that resolution; detail stays MAIN's). */
export const needsUpscale=(width:number|undefined,height:number|undefined,target:{width:number;height:number})=>Boolean(width&&height&&(width<target.width-8||height<target.height-8));

type CaptureApi={source():Promise<string|null>;armCapture?():Promise<boolean>};
export type SermonCapture={tracks:MediaStreamTrack[];release:()=>void;info:{systemAudio:boolean;microphone:boolean;width?:number;height?:number;upscaled:boolean}};

/**
 * MAIN picture plus everything the computer plays (loopback: videos, radio, music, announcements), mixed with the
 * preacher microphone. Falls back to the MAIN picture without system sound where loopback capture is not possible.
 */
export async function captureSermon(api:CaptureApi,settings:{quality?:'4k'|'fullhd';audioDeviceId?:string}):Promise<SermonCapture>{
 const streams:MediaStream[]=[],cleanups:(()=>void)[]=[];
 const release=()=>{for(const cleanup of cleanups.splice(0))try{cleanup()}catch{/* already gone */};streams.forEach(stream=>stream.getTracks().forEach(track=>track.stop()))};
 let video:MediaStreamTrack|undefined,system:MediaStreamTrack|undefined,mic:MediaStreamTrack|undefined;
 try{
  if(api.armCapture&&navigator.mediaDevices.getDisplayMedia&&await api.armCapture()){
   const display=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:{ideal:30,max:30}},audio:true});streams.push(display);
   video=display.getVideoTracks()[0];system=display.getAudioTracks()[0];
  }
 }catch{/* fall back to the window capture without system sound */}
 if(!video){
  try{const source=await api.source();if(source){const target=sermonTargetSize(settings.quality),stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{mandatory:{chromeMediaSource:'desktop',chromeMediaSourceId:source,maxWidth:target.width,maxHeight:target.height,maxFrameRate:30}}} as unknown as MediaStreamConstraints);streams.push(stream);video=stream.getVideoTracks()[0]}}catch{/* audio-only recording */}
 }
 const raw={echoCancellation:false,noiseSuppression:false,autoGainControl:false};
 try{const stream=await navigator.mediaDevices.getUserMedia({audio:settings.audioDeviceId?{...raw,deviceId:{exact:settings.audioDeviceId}}:raw,video:false});streams.push(stream);mic=stream.getAudioTracks()[0]}catch{/* picture and system sound only */}
 const tracks:MediaStreamTrack[]=[];
 // Picture: scaled up to the chosen size when MAIN is smaller.
 const target=sermonTargetSize(settings.quality),size=video?.getSettings?.();let upscaled=false;
 if(video&&needsUpscale(size?.width,size?.height,target)&&typeof document!=='undefined'){
  const element=document.createElement('video');element.muted=true;element.playsInline=true;element.srcObject=new MediaStream([video]);await element.play().catch(()=>undefined);
  const canvas=document.createElement('canvas');canvas.width=target.width;canvas.height=target.height;const context=canvas.getContext('2d',{alpha:false});
  if(context&&canvas.captureStream){
   context.imageSmoothingQuality='high';let stopped=false;
   const draw=()=>{if(stopped)return;const w=element.videoWidth||target.width,h=element.videoHeight||target.height,scale=Math.min(target.width/w,target.height/h),dw=w*scale,dh=h*scale;context.fillStyle='#000';context.fillRect(0,0,target.width,target.height);context.drawImage(element,(target.width-dw)/2,(target.height-dh)/2,dw,dh)};
   const frame=element as HTMLVideoElement&{requestVideoFrameCallback?:(callback:()=>void)=>number};
   const loop=()=>{if(stopped)return;draw();frame.requestVideoFrameCallback?frame.requestVideoFrameCallback(loop):setTimeout(loop,33)};loop();
   const timer=setInterval(draw,1000);// keeps frames coming while the slide does not change
   const scaled=canvas.captureStream(30).getVideoTracks()[0];
   cleanups.push(()=>{stopped=true;clearInterval(timer);scaled.stop();element.srcObject=null});
   tracks.push(scaled);upscaled=true;
  }else tracks.push(video);
 }else if(video)tracks.push(video);
 // Sound: system playback and microphone mixed into one track.
 const audioSources=[system,mic].filter((track):track is MediaStreamTrack=>Boolean(track));
 if(audioSources.length>1&&typeof AudioContext!=='undefined'){
  const context=new AudioContext({sampleRate:48000}),destination=context.createMediaStreamDestination();
  for(const track of audioSources)context.createMediaStreamSource(new MediaStream([track])).connect(destination);
  cleanups.push(()=>{void context.close()});tracks.push(...destination.stream.getAudioTracks());
 }else tracks.push(...audioSources);
 return {tracks,release,info:{systemAudio:Boolean(system),microphone:Boolean(mic),width:size?.width,height:size?.height,upscaled}};
}
