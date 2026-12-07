import {randomUUID} from 'node:crypto';
import type {LayoutElement,SlideBuild} from './PowerPointLayout';

/** At most this many click steps per slide; longer sequences stay a single slide with everything visible. */
export const MAX_BUILD_STEPS=20;
type Element=LayoutElement&{id:string};
type Slide={id:string;title:string;elements:Element[];transitionOverride?:unknown;timing?:unknown;sourceSlideId?:string;[key:string]:unknown};

/** Whether an element is on screen after `step` clicks, following the original entrance and exit effects. */
export function visibleAfter(element:Pick<LayoutElement,'shapeIds'>,builds:SlideBuild[],step:number){
 const own=builds.filter(build=>element.shapeIds?.includes(build.shapeId));
 const entrance=own.filter(build=>build.kind==='in').map(build=>build.click),exit=own.filter(build=>build.kind==='out').map(build=>build.click);
 if(entrance.length&&step<Math.min(...entrance))return false;
 return !(exit.length&&step>=Math.min(...exit));
}
/**
 * Turns the click builds of one imported slide into consecutive slides: step 1 shows what is visible before the first click, every further
 * step one click more. Newly appearing text fades in; steps follow each other without a transition. Internal shape ids are removed.
 */
/** Entrance animation of an element at the given click (effect, duration and delay from the original). */
function entrance(element:Element,builds:SlideBuild[],click:number):Record<string,string|number>|undefined{
 const build=builds.find(b=>b.kind==='in'&&b.click===click&&element.shapeIds?.includes(b.shapeId));
 if(!build||build.effect==='appear')return undefined;
 return{entranceEffect:build.effect??'fade',entranceDurationMs:build.durationMs??500,entranceDelayMs:build.delayMs??0};
}
export function expandBuilds(slide:Slide,builds:SlideBuild[]|undefined):Slide[]{
 const strip=(elements:Element[])=>elements.map(({shapeIds:_ids,...element})=>element as Element);
 const clicks=Math.max(0,...(builds??[]).map(build=>build.click));
 // Effects that start with the slide (with/after previous, no click) play when the slide is taken live.
 const atStart=(elements:Element[])=>elements.map(element=>{const effect=builds?entrance(element,builds,0):undefined;return effect?{...element,properties:{...element.properties,...effect}}:element});
 if(!builds?.length||clicks<1||clicks+1>MAX_BUILD_STEPS)return[{...slide,elements:strip(atStart(slide.elements))}];
 const steps:Slide[]=[];
 for(let step=0;step<=clicks;step++){
  const elements=slide.elements.filter(element=>visibleAfter(element,builds,step)).map(element=>{
   const appears=step===0||!visibleAfter(element,builds,step-1),effect=appears?entrance(element,builds,step):undefined;
   return {...element,id:step?randomUUID():element.id,properties:effect?{...element.properties,...effect}:element.properties};
  });
  steps.push(step===0?{...slide,elements:strip(elements),title:`${slide.title} (1/${clicks+1})`}:{...slide,id:randomUUID(),sourceSlideId:undefined,title:`${slide.title} (${step+1}/${clicks+1})`,elements:strip(elements),timing:{},transitionOverride:{type:'cut',durationMs:0,direction:'left',easing:'standard',reverseOnPrevious:true}});
 }
 return steps;
}
