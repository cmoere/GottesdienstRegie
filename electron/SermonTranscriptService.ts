import {utilityProcess} from 'electron';
import path from 'node:path';
import os from 'node:os';
import {constants,setPriority} from 'node:os';
import type {SlideModelPack,SlidePackStatus} from './localSlides/SlideModelPack';
import {readTranscriptSegments,TRANSCRIPT_MAX_SECONDS,TRANSCRIPT_SAMPLE_RATE,type TranscriptProgress,type TranscriptSegment} from '../shared/sermonTranscript';

export type TranscriptRunner=(directory:string,samples:Float32Array,signal:AbortSignal,onProgress:(progress:TranscriptProgress)=>void)=>Promise<TranscriptSegment[]>;
export type SermonTranscriptStatus=SlidePackStatus&{busy:boolean};

export function readTranscriptProgress(value:unknown):TranscriptProgress|null{
 if(!value||typeof value!=='object')return null;const data=value as Record<string,unknown>;
 if(data.type!=='progress'||(data.stage!=='loading'&&data.stage!=='transcribing'))return null;
 const done=Number(data.done),total=Number(data.total);
 if(!Number.isInteger(done)||!Number.isInteger(total)||done<0||total<1||done>total||total>100000)return null;
 return{stage:data.stage,done,total};
}

/** Runs the Whisper worker in its own utility process, at low priority, so the service keeps its CPU. */
export const runTranscriptWorker:TranscriptRunner=(directory,samples,signal,onProgress)=>new Promise((resolve,reject)=>{
 if(signal.aborted){reject(Error('TRANSCRIPT_CANCELLED'));return}
 const child=utilityProcess.fork(path.join(__dirname,'sermonTranscriptWorker.js'),[],{stdio:'pipe',serviceName:'GottesdienstRegie'});
 child.stdout?.resume();child.stderr?.resume();
 let settled=false;
 const finish=(error:Error|null,segments?:TranscriptSegment[])=>{if(settled)return;settled=true;clearTimeout(timer);signal.removeEventListener('abort',cancel);child.kill();if(error)reject(error);else resolve(segments!)};
 const cancel=()=>finish(Error('TRANSCRIPT_CANCELLED'));
 const timer=setTimeout(()=>finish(Error('TRANSCRIPT_TIMEOUT')),6*3600000);
 signal.addEventListener('abort',cancel,{once:true});
 child.once('spawn',()=>{
  if(signal.aborted){cancel();return}
  try{if(child.pid!==undefined)setPriority(child.pid,constants.priority.PRIORITY_BELOW_NORMAL)}catch{/* priority is best effort */}
  child.postMessage({directory,samples,threads:Math.max(1,Math.min(4,os.availableParallelism()-1))});
 });
 child.on('message',(message:unknown)=>{
  const progress=readTranscriptProgress(message);if(progress){onProgress(progress);return}
  const value=message as {type?:unknown;segments?:unknown};
  if(value?.type==='result'){const segments=readTranscriptSegments(value.segments);segments?finish(null,segments):finish(Error('TRANSCRIPT_FAILED'))}
  else if(value?.type==='error')finish(Error('TRANSCRIPT_FAILED'));
 });
 child.once('exit',()=>finish(Error('TRANSCRIPT_FAILED')));
});

/** Sermon transcription: downloads the speech model on request and transcribes decoded audio (16 kHz mono). */
export class SermonTranscriptService{
 private controller?:AbortController;
 constructor(private readonly pack:Pick<SlideModelPack,'status'|'download'|'cancel'|'remove'|'verifiedDirectory'>,private readonly runner:TranscriptRunner=runTranscriptWorker,private readonly blocked:()=>boolean=()=>false){}
 get busy(){return Boolean(this.controller)}
 async status():Promise<SermonTranscriptStatus>{return{...await this.pack.status(),busy:this.busy}}
 download(){return this.pack.download()}
 cancelDownload(){this.pack.cancel()}
 remove(){if(this.busy)throw Error('TRANSCRIPT_BUSY');return this.pack.remove()}
 async transcribe(samples:unknown,onProgress:(progress:TranscriptProgress)=>void){
  if(this.controller)throw Error('TRANSCRIPT_BUSY');
  if(this.blocked())throw Error('TRANSCRIPT_ON_AIR');
  if(!(samples instanceof Float32Array)||samples.length<TRANSCRIPT_SAMPLE_RATE/2)throw Error('TRANSCRIPT_NO_AUDIO');
  if(samples.length>TRANSCRIPT_MAX_SECONDS*TRANSCRIPT_SAMPLE_RATE)throw Error('TRANSCRIPT_TOO_LONG');
  const controller=new AbortController();this.controller=controller;
  try{const directory=await this.pack.verifiedDirectory(controller.signal);if(!directory)throw Error('TRANSCRIPT_MODEL_MISSING');return await this.runner(directory,samples,controller.signal,onProgress)}
  finally{if(this.controller===controller)this.controller=undefined}
 }
 cancel(){this.controller?.abort()}
}
