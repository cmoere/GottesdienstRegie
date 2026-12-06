import {useEffect,useRef} from 'react';
import {usePresentation} from './store';
import {AppClock} from './community/AppClock';
import {slideTimingKey} from '../shared/slideTiming';
import {useSlideTiming} from './slideTimingStore';

type State=ReturnType<typeof usePresentation.getState>;
type Take={signature:string;key:string;startedAtMs:number;record:boolean};

/**
 * Learns how long service slides actually stay live. It only observes the
 * live take and writes local advisory data; it never changes the selection.
 * Only authorised real ON AIR counts, so rehearsals do not distort experience.
 */
export function SlideTimingRecorder({canSync}:{canSync:boolean}){
 const sync=useRef(canSync);sync.current=canSync;
 useEffect(()=>{
  const take=(state:State):Take|null=>{
   if(!state.onAir||!state.liveItemId||!state.liveSlideId)return null;
   const item=state.items.find(entry=>entry.id===state.liveItemId),slide=item?.slides.find(entry=>entry.id===state.liveSlideId),startedAtMs=state.liveTakenAtMs??AppClock.now().getTime();
   const signature=[state.liveItemId,state.liveSlideId,startedAtMs].join('|');
   if(!item||!slide)return {signature,key:'',startedAtMs,record:false};
   return {signature,key:slideTimingKey(item,slide),startedAtMs,record:sync.current&&item.sectionId==='service'&&!state.testPostProgramScenario};
  };
  let current=take(usePresentation.getState());
  const finish=()=>{if(current?.record)useSlideTiming.getState().record(current.key,(AppClock.now().getTime()-current.startedAtMs)/1000)};
  const off=usePresentation.subscribe(state=>{const next=take(state);if(next?.signature===current?.signature)return;finish();current=next});
  return()=>{off()};
 },[]);
 return null;
}
