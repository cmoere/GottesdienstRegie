import {formatDuration,usePresentation} from './store';
import {isLoopSection} from './loopDomain';
export type TimeElementValue={kind:'timer'|'countdown';seconds:number;endText:string};
export function insertTimeElement(value:TimeElementValue,sectionId:string,title=value.kind==='timer'?'Timer':'Countdown'):boolean{
 const state=usePresentation.getState(),section=state.sections.find(s=>s.id===sectionId),seconds=Math.round(value.seconds);
 if(!section||!Number.isFinite(value.seconds)||value.seconds<1||value.seconds>86400)return false;
 const loop=['pre','post'].includes(sectionId)||isLoopSection(section),endText=value.kind==='countdown'?value.endText:'';
 state.addItem(value.kind,{sectionId,section:'',title,body:formatDuration(seconds),metadata:{durationSeconds:seconds,endText,mode:'countdown',target:'main',endBehavior:loop?'nextSlide':'hold'}});
 const current=usePresentation.getState(),item=current.items.find(i=>i.id===current.selectedItemId);
 if(!item||item.type!==value.kind)return false;
 const primary=item.slides[0]?.elements.find(e=>e.type==='text');
 current.updateItem(item.id,{plannedDuration:seconds*1000,autoAdvance:true,itemCategory:loop?'loop':'standard',placementPolicy:loop?'loopOnly':'any',repeat:loop,timing:{...item.timing,mode:'slide-duration',slideDurationSeconds:seconds,totalDurationSeconds:seconds,autoAdvance:true,repeat:loop},slides:item.slides.map(slide=>({...slide,elements:slide.elements.map(e=>e.id===primary?.id?{...e,properties:{...e.properties,text:formatDuration(seconds),timerDurationSeconds:seconds,timerEndText:endText,timerMode:'countdown'}}:e)}))});
 if(loop&&!isLoopSection(section))usePresentation.getState().updateSection(sectionId,{supportsLoopItems:true,...(sectionId==='pre'?{autoLoop:true}:{})});
 return true;
}
