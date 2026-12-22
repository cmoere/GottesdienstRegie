import path from 'node:path';
import fs from 'node:fs/promises';
import {prepareFloat16Compatibility} from './localSlides/inferenceCompatibility';
import {readSlideDraftRequest,readSlideReviseRequest} from '../shared/localSlideDraft';
import {slideDraftMessages,slideDraftTokenBudget,slideReviseMessages} from '../shared/localSlidePrompts';
import {readTimingEstimateRequest,timingEstimateMessages} from '../shared/localTimingEstimate';
type ParentPort={once:(event:'message',callback:(message:{data:unknown})=>void)=>void;postMessage:(value:unknown)=>void};
const parent=(process as NodeJS.Process&{parentPort?:ParentPort}).parentPort;
parent?.once('message',async message=>{
 try{
  const value=message.data as {directory?:unknown;request?:unknown;live?:boolean},estimate=readTimingEstimateRequest(value?.request),revise=estimate?null:readSlideReviseRequest(value?.request),request=estimate||revise?null:readSlideDraftRequest(value?.request);
  if((!request&&!estimate&&!revise)||typeof value?.directory!=='string'||!path.isAbsolute(value.directory))throw Error('INVALID');
  prepareFloat16Compatibility();
  const {pipeline,env}=await import('@huggingface/transformers');
  env.allowRemoteModels=false;env.allowLocalModels=true;env.localModelPath=path.dirname(value.directory)+path.sep;
  const dtype=await fs.access(path.join(value.directory,'onnx/model_q4.onnx')).then(()=>'q4' as const,()=>'q4f16' as const);
  const generator=await pipeline('text-generation',path.basename(value.directory),{dtype,device:'cpu',session_options:{intraOpNumThreads:value.live?1:2,interOpNumThreads:1}});
  try{
   const messages=estimate?timingEstimateMessages(estimate):revise?slideReviseMessages(revise):slideDraftMessages(request!);
   const prompt=generator.tokenizer.apply_chat_template(messages,{tokenize:false,add_generation_prompt:true});
   if(typeof prompt!=='string'||prompt.length>32000)throw Error('INVALID');
   const result=await generator(prompt,{max_new_tokens:estimate?Math.min(1200,estimate.slides.length*14+40):revise?420:slideDraftTokenBudget(request!),do_sample:false,return_full_text:false});
   const output=(result as Array<{generated_text?:unknown}>)[0]?.generated_text;
   if(typeof output!=='string'||output.length>24000)throw Error('INVALID');
   parent?.postMessage({type:'result',text:output});
  }finally{await generator.dispose()}
 }catch{parent?.postMessage({type:'error'})}
});
