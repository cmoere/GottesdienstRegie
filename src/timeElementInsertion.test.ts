import {afterEach,expect,it} from 'vitest';
import {createServiceItem,usePresentation} from './store';
import {insertTimeElement} from './timeElementInsertion';
const saved=usePresentation.getState();afterEach(()=>usePresentation.setState(saved,true));
it('inserts a real timer with seconds in rendering/timing and milliseconds in scheduling',()=>{
 usePresentation.getState().newDocument('Zeit');
 expect(insertTimeElement({kind:'countdown',seconds:90,endText:'Beginn'},'service')).toBe(true);
 const s=usePresentation.getState(),item=s.items.find(i=>i.id===s.selectedItemId)!;
 expect(item).toMatchObject({type:'countdown',plannedDuration:90000,timing:{slideDurationSeconds:90,totalDurationSeconds:90},metadata:{durationSeconds:90,endText:'Beginn'}});
 expect(item.slides[0].elements.find(e=>e.type==='text')?.properties).toMatchObject({timerDurationSeconds:90,timerEndText:'Beginn'});
});
it('places pre/post timers in their loop while preserving the current live take',()=>{
 usePresentation.getState().newDocument('Zeit');const live=createServiceItem('content');usePresentation.setState({items:[live],onAir:true,liveItemId:live.id,liveSlideId:live.slides[0].id});
 expect(insertTimeElement({kind:'timer',seconds:30,endText:'unused'},'pre')).toBe(true);
 const s=usePresentation.getState(),item=s.items.find(i=>i.id===s.selectedItemId)!;
 expect(item).toMatchObject({type:'timer',itemCategory:'loop',placementPolicy:'loopOnly',plannedDuration:30000,metadata:{endText:''}});
 expect(s.liveItemId).toBe(live.id);expect(s.liveSlideId).toBe(live.slides[0].id);expect(s.onAir).toBe(true);
});
it('rejects invalid durations and missing sections without inserting anything',()=>{
 usePresentation.getState().newDocument('Zeit');const before=usePresentation.getState().items;
 for(const seconds of [0,-1,NaN,Infinity,86401])expect(insertTimeElement({kind:'timer',seconds,endText:''},'service')).toBe(false);
 expect(insertTimeElement({kind:'timer',seconds:60,endText:''},'missing')).toBe(false);expect(usePresentation.getState().items).toBe(before);
});
