import {useEffect} from 'react';
import {usePresentation,type State} from './store';
import {AppClock} from './community/AppClock';
import {localTime} from './targetTimes';

/** Several services on one day (Proclaim): after the post-service loop of one service, the pre-service loop starts
 *  again this long before the next service time; warm-up and service then follow as usual. */
export const NEXT_SERVICE_LEAD_MS=15*60_000;
export function nextServiceSwitch(state:Pick<State,'onAir'|'date'|'serviceTime'|'extraServiceTimes'|'items'|'liveItemId'>,now:number){
 if(!state.onAir)return null;
 const live=state.items.find(item=>item.id===state.liveItemId);if(live?.sectionId!=='post')return null;
 const next=(state.extraServiceTimes??[]).filter(time=>time>state.serviceTime.padStart(5,'0')).sort()[0];if(!next)return null;
 const at=localTime(state.date,next);if(!Number.isFinite(at)||now<at-NEXT_SERVICE_LEAD_MS||now>at+60*60_000)return null;
 const entry=['pre','warmup','service'].map(section=>state.items.filter(item=>item.sectionId===section&&item.enabled!==false&&item.slides.some(slide=>slide.enabled)).sort((a,b)=>a.order-b.order)[0]).find(Boolean);
 const slide=entry?.slides.filter(value=>value.enabled).sort((a,b)=>a.order-b.order)[0];
 return entry&&slide?{serviceTime:next,itemId:entry.id,slideId:slide.id}:null;
}
export function MultiServiceController(){
 useEffect(()=>{
  let original:{presentationId:string;serviceTime:string}|null=null;
  const tick=()=>{
   const state=usePresentation.getState();
   if(!state.onAir){if(original&&original.presentationId===state.presentationId&&state.serviceTime!==original.serviceTime)state.updatePresentation({serviceTime:original.serviceTime});original=null;return}
   const step=nextServiceSwitch(state,AppClock.now().getTime());if(!step)return;
   if(!original||original.presentationId!==state.presentationId)original={presentationId:state.presentationId,serviceTime:state.serviceTime};
   // The next service becomes the current one for this live session; the saved time returns after OFF AIR.
   state.updatePresentation({serviceTime:step.serviceTime});
   usePresentation.getState().goLive(step.itemId,step.slideId);
  };
  const timer=window.setInterval(tick,5000);tick();return()=>clearInterval(timer);
 },[]);
 return null;
}
