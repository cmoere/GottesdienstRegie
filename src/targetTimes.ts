import {itemDurationSeconds,type ServiceItem,type ServiceSection} from './store';

/** Proclaim "Target Start Times": when each element is expected to start. A section starts at the service time
 *  (warm-up and pre-service loop end there, the post-service loop follows the service); every element adds its
 *  length. An element can have its own target time (metadata.targetStart, HH:MM), which the following ones build on. */
export type TargetTime={atMs:number;custom:boolean;estimated:boolean};
const clock=/^([01]?\d|2[0-3]):([0-5]\d)$/;
export const localTime=(date:string,time:string)=>{const match=time.trim().match(clock);if(!match||!/^\d{4}-\d{2}-\d{2}$/.test(date))return NaN;return new Date(`${date}T${match[1].padStart(2,'0')}:${match[2]}:00`).getTime()};
export function targetTimes(input:{date:string;serviceTime:string;sections:ServiceSection[];items:ServiceItem[]}):Map<string,TargetTime>{
 const result=new Map<string,TargetTime>(),service=localTime(input.date,input.serviceTime);if(!Number.isFinite(service))return result;
 const bySection=(id:string)=>input.items.filter(item=>item.sectionId===id&&item.enabled!==false).sort((a,b)=>a.order-b.order);
 const total=(items:ServiceItem[])=>items.reduce((sum,item)=>sum+itemDurationSeconds(item),0)*1000;
 const warmup=bySection('warmup'),pre=bySection('pre'),serviceItems=bySection('service');
 const starts:Record<string,number>={warmup:service-total(warmup),service};
 starts.pre=starts.warmup-total(pre);
 let after=service+total(serviceItems);
 for(const section of input.sections.slice().sort((a,b)=>a.order-b.order)){
  const items=bySection(section.id);
  let cursor=starts[section.id]??after;
  for(const item of items){
   const own=typeof item.metadata?.targetStart==='string'?localTime(input.date,item.metadata.targetStart):NaN,custom=Number.isFinite(own);
   if(custom)cursor=own;
   result.set(item.id,{atMs:cursor,custom,estimated:!(Number(item.timing?.totalDurationSeconds)>0||item.timing?.mode==='media-duration'||item.slides.some(slide=>Number(slide.timing?.durationSeconds)>0))});
   cursor+=itemDurationSeconds(item)*1000;
  }
  if(!(section.id in starts))after=cursor;else if(section.id==='service')after=Math.max(after,cursor);
 }
 return result;
}
/** "on time" while an element started at most a minute after its target. */
export const targetStatus=(targetMs:number,actualMs:number)=>actualMs-targetMs<=60_000?'on-time' as const:'behind' as const;
export const formatClock=(ms:number,locale='de-DE')=>new Date(ms).toLocaleTimeString(locale,{hour:'2-digit',minute:'2-digit'});
