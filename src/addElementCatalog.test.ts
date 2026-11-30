import {describe,expect,it} from 'vitest';
import {getAddElementGroups} from './addElementCatalog';
import type {ServiceSection} from './store';
const section=(id:string,supportsLoopItems=false)=>({id,title:id,order:0,type:id==='pre'?'preLoop':'service',autoLoop:supportsLoopItems,supportsLoopItems} as ServiceSection);
describe('add element catalog',()=>{
 it('does not offer new info cards while preserving other loop elements',()=>{
  const entries=getAddElementGroups(section('post',true)).flatMap(group=>group.entries);
  expect(entries.some(entry=>entry.type==='infoCard')).toBe(false);
  expect(entries.some(entry=>entry.type==='announcement')).toBe(true);
 });
 it('always exposes enabled loop elements even when the selected section cannot receive them',()=>{const groups=getAddElementGroups(section('service'));expect(groups.map(g=>g.id)).toEqual(['service','loop']);expect(groups[1].entries.find(e=>e.type==='nowPlaying')).toMatchObject({label:'Läuft gerade',disabled:false})});
 it('enables loop elements in mandatory loop sections',()=>{const groups=getAddElementGroups(section('pre',true));expect(groups[1].entries.every(e=>!e.disabled)).toBe(true)});
});

it('exposes one event entry and one shared time entry, keeping the original quiz options',()=>{
 const entries=getAddElementGroups(section('pre',true)).flatMap(g=>g.entries),types=entries.map(e=>e.type);
 expect(types.filter(type=>['event','today','nextEvents'].includes(type))).toEqual(['event']);
 expect(types.filter(type=>['timer','countdown','loopCountdown'].includes(type))).toEqual(['countdown']);
 expect(types).toContain('loopQuiz');expect(types).toContain('screenQuiz');
});
