import {canPlaceItem} from './loopDomain';
import type {ServiceItem,Slide,ServiceSection} from './store';
import type {ServiceSession} from '../shared/serviceDelay';
export type ServiceScheduleInput={items:ServiceItem[];sections?:ServiceSection[];date:string;serviceTime:string;serviceSession?:ServiceSession;onAir?:boolean;liveSessionStartedAtMs?:number};
const positive=(...values:unknown[])=>values.map(Number).find(value=>Number.isFinite(value)&&value>0);
export function countdownDurationSeconds(item:ServiceItem,slide:Slide){
 return positive(...slide.elements.filter(e=>e.visible!==false).map(e=>e.properties.timerDurationSeconds),item.metadata.countdownDurationSeconds,item.metadata.timerDurationSeconds,item.metadata.durationSeconds,item.plannedDuration/1000,item.timing.slideDurationSeconds)??7;
}
export function playbackItemSeconds(item:ServiceItem){
 const slides=item.slides.filter(slide=>slide.enabled);if(!slides.length)return 0;
 if(item.type==='countdown')return slides.reduce((sum,slide)=>sum+countdownDurationSeconds(item,slide),0);
 if(item.timing.mode==='media-duration'&&positive(item.timing.mediaDurationSeconds))return item.timing.mediaDurationSeconds;
 if(slides.some(s=>positive(s.timing?.durationSeconds)))return slides.reduce((sum,s)=>sum+(positive(s.timing?.durationSeconds,item.timing.slideDurationSeconds)??7),0);
 return positive(item.timing.totalDurationSeconds,item.plannedDuration/1000)??slides.length*(positive(item.timing.slideDurationSeconds)??7);
}
export function serviceStartAtMs(state:ServiceScheduleInput):number|undefined{
 if(Number.isFinite(state.serviceSession?.scheduledAtMs))return state.serviceSession!.scheduledAtMs;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(state.date)||!/^([01]?\d|2[0-3]):[0-5]\d$/.test(state.serviceTime))return;
 const result=new Date(state.date+'T'+state.serviceTime.padStart(5,'0')+':00').getTime();return Number.isFinite(result)?result:undefined;
}
export type ArrivalSlot={itemId:string;slideId:string;startAtMs:number;endAtMs:number;durationMs:number};
export function arrivalTimeline(state:ServiceScheduleInput):ArrivalSlot[]{
 const end=serviceStartAtMs(state);if(end===undefined)return[];
 const entries=state.items.filter(i=>i.sectionId==='warmup'&&i.enabled&&!i.disabled&&(!state.sections||canPlaceItem(i,state.sections.find(section=>section.id===i.sectionId)))).sort((a,b)=>a.order-b.order).flatMap(item=>{
  const slides=item.slides.filter(s=>s.enabled).sort((a,b)=>a.order-b.order),total=playbackItemSeconds(item);
  return slides.map(slide=>({itemId:item.id,slideId:slide.id,durationMs:(item.type==='countdown'?countdownDurationSeconds(item,slide):(!(item.timing.mode==='media-duration'&&positive(item.timing.mediaDurationSeconds))&&slides.some(s=>positive(s.timing?.durationSeconds))?(positive(slide.timing?.durationSeconds,item.timing.slideDurationSeconds)??7):total/slides.length))*1000}));
 });
 let cursor=end-entries.reduce((sum,e)=>sum+e.durationMs,0);return entries.map(entry=>{const startAtMs=cursor;cursor+=entry.durationMs;return{...entry,startAtMs,endAtMs:cursor}});
}
export function arrivalCountdownClock(state:ServiceScheduleInput,item:ServiceItem,slide:Slide,nowMs:number){
 if(!state.onAir||state.serviceSession?.started||state.serviceSession?.deferred||item.sectionId!=='warmup')return;
 const slot=arrivalTimeline(state).find(s=>s.itemId===item.id&&s.slideId===slide.id);
 if(!slot||nowMs<slot.startAtMs||nowMs>=slot.endAtMs)return;
 return{startedAtMs:slot.startAtMs,dueAtMs:slot.endAtMs,durationMs:slot.durationMs};
}
export function nextServiceBoundary(state:ServiceScheduleInput,nowMs:number):number|undefined{
 return [serviceStartAtMs(state),...arrivalTimeline(state).flatMap(slot=>[slot.startAtMs,slot.endAtMs])].filter((v):v is number=>typeof v==='number'&&v>nowMs).sort((a,b)=>a-b)[0];
}
/** Poll for changed settings, but wake exactly at the next scheduled boundary. */
export function runServiceSchedule<T extends ServiceScheduleInput>({state,now,resolve,take}:{state:()=>T;now:()=>number;resolve:(state:T,now:number)=>{itemId:string;slideId:string}|undefined;take:(target:{itemId:string;slideId:string})=>void}){
 let disposed=false,timer:ReturnType<typeof setTimeout>;const tick=()=>{if(disposed)return;const value=state();if(!value.onAir)return;const at=now(),target=resolve(value,at);if(target)take(target);const boundary=nextServiceBoundary(state(),at);timer=setTimeout(tick,boundary===undefined?1000:Math.min(1000,Math.max(1,boundary-at)))};tick();return()=>{disposed=true;clearTimeout(timer)};
}
