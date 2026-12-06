/** Request and answer format for estimating slide durations with the local text model. */
export type TimingEstimateFacts={words:number;lines:number;noteWords:number;images:number;videos:number;qrCodes:number;songParts:number;repeats?:number;hasChorus:boolean;bibleReference:boolean};
export type TimingEstimateSlide={key:string;type:string;title:string;text:string;notes?:string;facts?:TimingEstimateFacts};
export type TimingEstimateRequest={timingEstimate:true;slides:TimingEstimateSlide[]};
export const TIMING_ESTIMATE_BATCH=30;
const KEY=/^v1:[0-9a-f]{16}$/,TYPE=/^[A-Za-z]{1,32}$/;
const clean=(value:string,max:number)=>value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f<>]/g,' ').slice(0,max);

const COUNT_FACTS=['words','lines','noteWords','images','videos','qrCodes','songParts'] as const;
function readFacts(value:unknown):TimingEstimateFacts|null{
 if(!value||typeof value!=='object'||Array.isArray(value))return null;const data=value as Record<string,unknown>;
 if(Object.keys(data).some(key=>![...COUNT_FACTS,'repeats','hasChorus','bibleReference'].includes(key))||typeof data.hasChorus!=='boolean'||typeof data.bibleReference!=='boolean')return null;
 const facts={hasChorus:data.hasChorus,bibleReference:data.bibleReference} as TimingEstimateFacts;
 for(const key of COUNT_FACTS){const count=data[key];if(typeof count!=='number'||!Number.isInteger(count)||count<0||count>100000)return null;facts[key]=count}
 if(data.repeats!==undefined){if(typeof data.repeats!=='number'||!Number.isInteger(data.repeats)||data.repeats<1||data.repeats>4)return null;facts.repeats=data.repeats}
 return facts;
}
export function readTimingEstimateRequest(value:unknown):TimingEstimateRequest|null{
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const data=value as Record<string,unknown>;
 if(data.timingEstimate!==true||!Array.isArray(data.slides)||!data.slides.length||data.slides.length>TIMING_ESTIMATE_BATCH||Object.keys(data).some(key=>key!=='timingEstimate'&&key!=='slides'))return null;
 const slides:TimingEstimateSlide[]=[];const seen=new Set<string>();
 for(const raw of data.slides){
  if(!raw||typeof raw!=='object')return null;const slide=raw as Record<string,unknown>;
  if(typeof slide.key!=='string'||!KEY.test(slide.key)||seen.has(slide.key)||typeof slide.type!=='string'||!TYPE.test(slide.type)||typeof slide.title!=='string'||slide.title.length>200||typeof slide.text!=='string'||slide.text.length>1200)return null;
  if(slide.notes!==undefined&&(typeof slide.notes!=='string'||slide.notes.length>1500))return null;
  const facts=readFacts(slide.facts);if(slide.facts!==undefined&&!facts)return null;
  if(Object.keys(slide).some(key=>!['key','type','title','text','notes','facts'].includes(key)))return null;
  seen.add(slide.key);slides.push({key:slide.key,type:slide.type,title:clean(slide.title,200),text:clean(slide.text,1200),...(slide.notes?{notes:clean(slide.notes,1500)}:{}),...(facts?{facts}:{})});
 }
 return {timingEstimate:true,slides};
}

/** Short ids keep the answer small and reliable for a small local model. */
export function timingEstimateMessages(request:TimingEstimateRequest){
 return [
  {role:'system',content:'You plan the timing of a German Protestant church service. For every slide, estimate how many seconds it typically stays on screen during the live service. Analyse the content: text is what visitors read or sing; notes are what the preacher or moderator says while the slide is up (about 130 words per minute); facts give counts of words, lines, note words, images, videos, QR codes and song parts. Songs are sung by the congregation (about 5 seconds per line; a chorus is usually repeated; repeats is the highest repeat marker such as (2x) found in the text), Bible readings and prayers are read aloud slowly, sermon slides stay up while the preacher speaks about them, announcements are spoken briefly, QR codes need time to scan, images or videos without text stay as long as the moment needs. Answer only with one JSON object mapping each id to a whole number of seconds between 5 and 1800, for example {"s1":40,"s2":95}. No explanations.'},
  {role:'user',content:JSON.stringify(request.slides.map((slide,index)=>({id:'s'+(index+1),type:slide.type,title:slide.title,text:slide.text,...(slide.notes?{notes:slide.notes}:{}),...(slide.facts?{facts:slide.facts}:{})})))},
 ];
}

/** Accepts the first JSON object in the answer and ignores anything implausible or unknown. */
export function parseTimingEstimate(text:string,request:TimingEstimateRequest):Record<string,number>{
 const start=text.indexOf('{'),end=text.lastIndexOf('}');if(start<0||end<=start)throw Error('TIMING_ESTIMATE_INVALID');
 let data:unknown;try{data=JSON.parse(text.slice(start,end+1))}catch{throw Error('TIMING_ESTIMATE_INVALID')}
 if(!data||typeof data!=='object'||Array.isArray(data))throw Error('TIMING_ESTIMATE_INVALID');
 const out:Record<string,number>={};
 request.slides.forEach((slide,index)=>{const raw=(data as Record<string,unknown>)['s'+(index+1)],seconds=typeof raw==='number'?raw:typeof raw==='string'?Number(raw):NaN;if(Number.isFinite(seconds)&&seconds>=5&&seconds<=1800)out[slide.key]=Math.round(seconds)});
 if(!Object.keys(out).length)throw Error('TIMING_ESTIMATE_INVALID');
 return out;
}
