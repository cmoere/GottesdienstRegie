import path from 'node:path';
import {chunkBoundaries,cleanSegmentText,isSilent,TRANSCRIPT_SAMPLE_RATE,type TranscriptSegment} from '../shared/sermonTranscript';
type ParentPort={once:(event:'message',callback:(message:{data:unknown})=>void)=>void;postMessage:(value:unknown)=>void};
const parent=(process as NodeJS.Process&{parentPort?:ParentPort}).parentPort;
type Chunk={text?:unknown;timestamp?:unknown};
/** Local Whisper transcription: audio never leaves this PC; only progress and the finished text go back to the app. */
parent?.once('message',async message=>{
 try{
  const value=message.data as {directory?:unknown;samples?:unknown;threads?:unknown};
  if(typeof value?.directory!=='string'||!path.isAbsolute(value.directory)||!(value.samples instanceof Float32Array))throw Error('INVALID');
  const samples=value.samples,cuts=chunkBoundaries(samples);
  parent?.postMessage({type:'progress',stage:'loading',done:0,total:cuts.length});
  const {pipeline,env}=await import('@huggingface/transformers');
  env.allowRemoteModels=false;env.allowLocalModels=true;env.localModelPath=path.dirname(value.directory)+path.sep;
  const threads=typeof value.threads==='number'&&value.threads>=1&&value.threads<=8?Math.floor(value.threads):2;
  const transcriber=await pipeline('automatic-speech-recognition',path.basename(value.directory),{dtype:'q8',device:'cpu',session_options:{intraOpNumThreads:threads,interOpNumThreads:1}});
  try{
   const segments:TranscriptSegment[]=[];let start=0;
   for(let index=0;index<cuts.length;index++){
    const end=cuts[index],piece=samples.subarray(start,end),offset=start/TRANSCRIPT_SAMPLE_RATE,length=(end-start)/TRANSCRIPT_SAMPLE_RATE;
    if(!isSilent(piece)){
     const result=await transcriber(piece,{language:'german',task:'transcribe',return_timestamps:true}) as {text?:unknown;chunks?:Chunk[]};
     const chunks=Array.isArray(result.chunks)&&result.chunks.length?result.chunks:[{text:result.text,timestamp:[0,length]}];
     for(const chunk of chunks){
      const text=typeof chunk.text==='string'?cleanSegmentText(chunk.text):'';if(!text)continue;
      const stamp=Array.isArray(chunk.timestamp)?chunk.timestamp:[0,length];
      const from=typeof stamp[0]==='number'?Math.min(stamp[0],length):0,to=typeof stamp[1]==='number'?Math.min(Math.max(stamp[1],from),length):length;
      const previous=segments.at(-1);if(previous?.text===text&&offset+from-previous.end<2)continue;// Whisper sometimes repeats a line across a cut
      segments.push({start:offset+from,end:offset+to,text});
     }
    }
    start=end;
    parent?.postMessage({type:'progress',stage:'transcribing',done:index+1,total:cuts.length});
   }
   parent?.postMessage({type:'result',segments});
  }finally{await transcriber.dispose()}
 }catch{parent?.postMessage({type:'error'})}
});
