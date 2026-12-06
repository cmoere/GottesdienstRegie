import {describe,expect,it} from 'vitest';
import {MAX_BUILD_STEPS,expandBuilds,visibleAfter} from './powerPointSteps';
const element=(id:string,shapeIds:string[],type:'text'|'image'='text')=>({id,type,name:id,x:0,y:0,width:10,height:10,rotation:0,opacity:1,locked:false as const,visible:true as const,zIndex:1,properties:{text:id},shapeIds});
const slide=()=>({id:'s',title:'Ablauf',sourceSlideId:'256',notes:'Hinweis',timing:{durationSeconds:5},elements:[element('title',['2']),element('first',['3']),element('second',['4']),element('logo',['9','8'],'image')]});
describe('PowerPoint click builds as slide steps',()=>{
 it('shows one more build per step, keeps the source id on the first step and removes internal shape ids',()=>{
  const steps=expandBuilds(slide(),[{shapeId:'3',click:1,kind:'in'},{shapeId:'4',click:2,kind:'in'},{shapeId:'2',click:2,kind:'out'}]);
  expect(steps.map(s=>s.title)).toEqual(['Ablauf (1/3)','Ablauf (2/3)','Ablauf (3/3)']);
  expect(steps.map(s=>s.elements.map(e=>e.name))).toEqual([['title','logo'],['title','first','logo'],['first','second','logo']]);
  expect(steps[0]).toMatchObject({id:'s',sourceSlideId:'256',timing:{durationSeconds:5}});expect(steps[1].sourceSlideId).toBeUndefined();expect(steps[1].transitionOverride).toMatchObject({type:'cut'});
  expect(steps[1].elements.find(e=>e.name==='first')!.properties.animation).toBe('fade-in');expect(steps[2].elements.find(e=>e.name==='first')!.properties.animation).toBeUndefined();
  expect(steps.flatMap(s=>s.elements).every(e=>!('shapeIds' in e))).toBe(true);expect(new Set(steps.flatMap(s=>s.elements.map(e=>e.id))).size).toBe(8);
 });
 it('applies a build on a group to all its elements and treats builds at slide start as visible',()=>{
  expect(visibleAfter({shapeIds:['9','8']},[{shapeId:'8',click:1,kind:'in'}],0)).toBe(false);
  expect(expandBuilds(slide(),[{shapeId:'3',click:0,kind:'in'}])).toHaveLength(1);
 });
 it('keeps very long sequences as one slide with everything visible',()=>{
  const builds=Array.from({length:MAX_BUILD_STEPS},(_,i)=>({shapeId:'3',click:i+1,kind:'in' as const}));
  const steps=expandBuilds(slide(),builds);expect(steps).toHaveLength(1);expect(steps[0].elements).toHaveLength(4);
 });
});
