import {readSlideDraftRequest,parseSlideDraftLenient,parseSlideQuestions,readSlideReviseRequest,parseSlideRevision,tidySlideDrafts,type SlideDraft,type SlideDraftRequest,type SlideReviseRequest} from '../../shared/localSlideDraft';
import {readTimingEstimateRequest,parseTimingEstimate,type TimingEstimateRequest} from '../../shared/localTimingEstimate';
type ModelPack={verifiedDirectory:(signal?:AbortSignal)=>Promise<string>};
type Runner=(directory:string,request:SlideDraftRequest|TimingEstimateRequest|SlideReviseRequest,signal:AbortSignal)=>Promise<string>;
export class LocalSlideService{
 private controller?:AbortController;
 constructor(private readonly pack:ModelPack,private readonly run:Runner,private readonly startingOutput:()=>boolean){}
 get busy(){return Boolean(this.controller)}
 cancel(){this.controller?.abort()}
 /** Draft slides. Unusable slides in the answer (empty, broken, markup) are generated again on their own; a completely
  *  broken answer is tried once more. Long slides are split so every slide stays readable. */
 async generate(value:unknown){
  const request=readSlideDraftRequest(value);
  if(!request||request.clarify)throw Error('SLIDE_DRAFT_REQUEST_INVALID');
  return this.session(async(directory,signal)=>{
   const valid=(draft:SlideDraft|null)=>Boolean(draft&&(!request.design||draft.design));
   let slides:(SlideDraft|null)[]=[];
   for(let attempt=0;attempt<2&&!slides.some(valid);attempt++){
    try{slides=parseSlideDraftLenient(await this.step(directory,request,signal))}catch(error){if(signal.aborted)throw error;slides=[]}
   }
   if(!slides.some(valid))throw Error('SLIDE_DRAFT_INVALID');
   slides=slides.slice(0,request.count);while(slides.length<request.count)slides.push(null);
   for(let index=0;index<slides.length;index++){
    if(valid(slides[index]))continue;
    const neighbours=slides.filter((slide,position)=>slide&&Math.abs(position-index)<=1).map(slide=>`${slide!.title}: ${slide!.body}`).join('\n');
    try{
     const single=parseSlideDraftLenient(await this.step(directory,{...request,count:1,notes:`${request.notes}\n\nSlide ${index+1} of ${request.count}. Neighbouring slides:\n${neighbours}`.slice(0,8000)},signal))[0];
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
  return this.session(async(directory,signal)=>parseSlideQuestions(await this.step(directory,{...request,clarify:true,design:false},signal)));
 }
 /** Revise one slide (shorter, simpler, question, spelling, English, new version). */
 async revise(value:unknown){
  const request=readSlideReviseRequest(value);
  if(!request)throw Error('SLIDE_DRAFT_REQUEST_INVALID');
  return this.session(async(directory,signal)=>{
   for(let attempt=0;;attempt++){
    try{return parseSlideRevision(await this.step(directory,request,signal))}catch(error){if(signal.aborted||attempt>=1)throw error}
   }
  });
 }
 /** Estimate how long service slides stay live; advisory only and never during output start or ON AIR. */
 async estimateTiming(value:unknown){
  const request=readTimingEstimateRequest(value);
  if(!request)throw Error('TIMING_ESTIMATE_REQUEST_INVALID');
  return this.session(async(directory,signal)=>parseTimingEstimate(await this.step(directory,request,signal),request));
 }
 private async step(directory:string,request:SlideDraftRequest|TimingEstimateRequest|SlideReviseRequest,signal:AbortSignal){
  const text=await this.run(directory,request,signal);
  if(signal.aborted)throw Error('SLIDE_DRAFT_CANCELLED');
  return text;
 }
 private async session<T>(work:(directory:string,signal:AbortSignal)=>Promise<T>){
  if(this.startingOutput())throw Error('SLIDE_DRAFT_ON_AIR');
  if(this.controller)throw Error('SLIDE_DRAFT_BUSY');
  const controller=new AbortController();this.controller=controller;
  try{
   const directory=await this.pack.verifiedDirectory(controller.signal);
   if(controller.signal.aborted)throw Error('SLIDE_DRAFT_CANCELLED');
   return await work(directory,controller.signal);
  }finally{if(this.controller===controller)this.controller=undefined}
 }
}
