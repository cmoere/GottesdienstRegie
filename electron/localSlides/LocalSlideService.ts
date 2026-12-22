import {readSlideDraftRequest,parseSlideDraftLenient,parseSlideQuestions,readSlideReviseRequest,parseSlideRevision,tidySlideDrafts,type SlideDraft,type SlideDraftRequest,type SlideReviseRequest} from '../../shared/localSlideDraft';
import {readTimingEstimateRequest,parseTimingEstimate,type TimingEstimateRequest} from '../../shared/localTimingEstimate';
type ModelPack={verifiedDirectory:(signal?:AbortSignal)=>Promise<string>};
import type {AiProgress,AiTask} from '../../shared/aiProgress';
type WorkerProgress={stage:'loading'|'thinking'|'writing';items?:number};
type Runner=(directory:string,request:SlideDraftRequest|TimingEstimateRequest|SlideReviseRequest,signal:AbortSignal,onProgress?:(progress:WorkerProgress)=>void)=>Promise<string>;
export class LocalSlideService{
 private controller?:AbortController;
 /** Receives progress for the interface (thinking lines); set by the main process. */
 onProgress?:(progress:AiProgress)=>void;
 constructor(private readonly pack:ModelPack,private readonly run:Runner,private readonly startingOutput:()=>boolean){}
 private report(progress:AiProgress){try{this.onProgress?.(progress)}catch{/* progress is optional */}}
 get busy(){return Boolean(this.controller)}
 cancel(){this.controller?.abort()}
 /** Draft slides. Unusable slides in the answer (empty, broken, markup) are generated again on their own; a completely
  *  broken answer is tried once more. Long slides are split so every slide stays readable. */
 async generate(value:unknown){
  const request=readSlideDraftRequest(value);
  if(!request||request.clarify)throw Error('SLIDE_DRAFT_REQUEST_INVALID');
  return this.session('draft',async(directory,signal)=>{
   // A slide without design is still usable: the layout then follows its kind (title, quote, points …).
   const valid=(draft:SlideDraft|null)=>Boolean(draft);
   let slides:(SlideDraft|null)[]=[];
   for(let attempt=0;attempt<2&&!slides.some(valid);attempt++){
    // The second attempt uses a minimal prompt with an example: small models often manage that when the full one fails.
    const attemptRequest:SlideDraftRequest=attempt?{...request,strict:true,design:false,speakerNotes:false}:request;
    try{slides=parseSlideDraftLenient(await this.step(directory,attemptRequest,signal,'draft',request.count));this.report({task:'draft',stage:'checking',total:request.count})}catch(error){if(signal.aborted)throw error;slides=[]}
   }
   if(!slides.some(valid))throw Error('SLIDE_DRAFT_INVALID');
   slides=slides.slice(0,request.count);while(slides.length<request.count)slides.push(null);
   for(let index=0;index<slides.length;index++){
    if(valid(slides[index]))continue;
    this.report({task:'draft',stage:'repairing',slide:index+1,total:request.count});
    const neighbours=slides.filter((slide,position)=>slide&&Math.abs(position-index)<=1).map(slide=>`${slide!.title}: ${slide!.body}`).join('\n');
    try{
     const single=parseSlideDraftLenient(await this.step(directory,{...request,count:1,notes:`${request.notes}\n\nSlide ${index+1} of ${request.count}. Neighbouring slides:\n${neighbours}`.slice(0,8000)},signal,'draft',request.count,index+1))[0];
     slides[index]=valid(single)?single:null;
    }catch(error){if(signal.aborted)throw error;slides[index]=null}
   }
   const drafts=slides.filter((slide):slide is SlideDraft=>valid(slide));
   if(!drafts.length)throw Error('SLIDE_DRAFT_INVALID');
   return tidySlideDrafts(drafts);
  });
 }
 async clarify(value:unknown){
  const request=readSlideDraftRequest(value);
  if(!request)throw Error('SLIDE_DRAFT_REQUEST_INVALID');
  return this.session('clarify',async(directory,signal)=>parseSlideQuestions(await this.step(directory,{...request,clarify:true,design:false},signal,'clarify')));
 }
 /** Revise one slide (shorter, simpler, question, spelling, English, new version). */
 async revise(value:unknown){
  const request=readSlideReviseRequest(value);
  if(!request)throw Error('SLIDE_DRAFT_REQUEST_INVALID');
  return this.session('revise',async(directory,signal)=>{
   for(let attempt=0;;attempt++){
    try{return parseSlideRevision(await this.step(directory,request,signal,'revise'))}catch(error){if(signal.aborted||attempt>=1)throw error}
   }
  });
 }
 /** Estimate how long service slides stay live; advisory only and never during output start or ON AIR. */
 async estimateTiming(value:unknown){
  const request=readTimingEstimateRequest(value);
  if(!request)throw Error('TIMING_ESTIMATE_REQUEST_INVALID');
  return this.session('timing',async(directory,signal)=>parseTimingEstimate(await this.step(directory,request,signal,'timing',request.slides.length),request));
 }
 private async step(directory:string,request:SlideDraftRequest|TimingEstimateRequest|SlideReviseRequest,signal:AbortSignal,task:AiTask,total?:number,slide?:number){
  const text=await this.run(directory,request,signal,progress=>{
   if(slide!==undefined)this.report({task,stage:progress.stage==='loading'?'loading':'repairing',slide,...(total!==undefined?{total}:{})});
   else this.report({task,stage:progress.stage,...(progress.items!==undefined?{items:progress.items}:{}),...(total!==undefined?{total}:{})});
  });
  if(signal.aborted)throw Error('SLIDE_DRAFT_CANCELLED');
  return text;
 }
 private async session<T>(task:AiTask,work:(directory:string,signal:AbortSignal)=>Promise<T>){
  if(this.startingOutput())throw Error('SLIDE_DRAFT_ON_AIR');
  if(this.controller)throw Error('SLIDE_DRAFT_BUSY');
  const controller=new AbortController();this.controller=controller;
  this.report({task,stage:'loading'});
  try{
   const directory=await this.pack.verifiedDirectory(controller.signal);
   if(controller.signal.aborted)throw Error('SLIDE_DRAFT_CANCELLED');
   return await work(directory,controller.signal);
  }finally{if(this.controller===controller)this.controller=undefined}
 }
}
