import {beforeEach,expect,it} from 'vitest';
import {createServiceItem,nextLiveTarget,normalizeServiceTimes,usePresentation,type ServiceItem} from './store';
import {nextServiceSwitch} from './MultiServiceController';
import {localTime} from './targetTimes';

const item=(id:string,sectionId='service',order=0,extra:Partial<ServiceItem>={})=>({...createServiceItem('content',{id,sectionId,order,title:id}),...extra}) as ServiceItem;
beforeEach(()=>usePresentation.getState().newDocument('Test','2026-12-27'));

it('groups keep their members together and can be renamed and looped',()=>{
 usePresentation.setState({items:[item('a',undefined,0),item('b',undefined,1),item('c',undefined,2)]});
 usePresentation.getState().groupItems(['a','c']);
 const ordered=usePresentation.getState().items.filter(entry=>entry.sectionId==='service').sort((x,y)=>x.order-y.order).map(entry=>entry.id);
 expect(Math.abs(ordered.indexOf('a')-ordered.indexOf('c'))).toBe(1);
 const groupId=usePresentation.getState().items.find(entry=>entry.id==='a')!.groupId!;expect(groupId).toBeTruthy();
 usePresentation.getState().renameGroup(groupId,'  Lobpreis   Block ');
 expect(usePresentation.getState().items.filter(entry=>entry.groupId===groupId).every(entry=>entry.metadata.groupTitle==='Lobpreis Block')).toBe(true);
 usePresentation.getState().renameGroup(groupId,'   ');expect(usePresentation.getState().items.find(entry=>entry.id==='a')!.metadata.groupTitle).toBe('Lobpreis Block');
 usePresentation.getState().setGroupLoop(groupId,true);
 const state=usePresentation.getState(),members=state.items.filter(entry=>entry.groupId===groupId).sort((x,y)=>x.order-y.order),last=members.at(-1)!,first=members[0];
 usePresentation.setState({onAir:true,liveItemId:last.id,liveSlideId:last.slides[0].id});
 expect(nextLiveTarget(usePresentation.getState())).toMatchObject({itemId:first.id,slideId:first.slides[0].id});
});

it('applies one style to several elements at once',()=>{
 usePresentation.setState({items:[item('a'),item('b',undefined,1),item('c',undefined,2)]});
 const count=usePresentation.getState().applyItemsStyle(['a','b'],{color:'#ff0000',align:'center'});
 expect(count).toBe(2);
 const texts=(id:string)=>usePresentation.getState().items.find(entry=>entry.id===id)!.slides.flatMap(slide=>slide.elements).filter(element=>element.type==='text');
 expect(texts('a').length).toBeGreaterThan(0);
 expect(texts('a').every(element=>element.properties.color==='#ff0000'&&element.properties.align==='center')).toBe(true);
 expect(texts('c').some(element=>element.properties.color==='#ff0000')).toBe(false);
});

it('inserts copies of reused elements with new ids',()=>{
 usePresentation.setState({items:[item('a')]});
 const source=item('old',undefined,0,{title:'Glaubensbekenntnis'});
 expect(usePresentation.getState().insertReusedItems([source],'service','a')).toBe(1);
 const copy=usePresentation.getState().items.find(entry=>entry.title==='Glaubensbekenntnis')!;
 expect(copy.id).not.toBe('old');expect(copy.sectionId).toBe('service');
 expect(copy.slides.every(slide=>!source.slides.some(original=>original.id===slide.id))).toBe(true);
});

it('normalizes the extra service times of a day',()=>{
 expect(normalizeServiceTimes(['11:30','9:00','11:30','x','18:00','12:00','13:00','14:00'],'10:00')).toEqual(['11:30','12:00','13:00','14:00']);
 expect(normalizeServiceTimes('11:00','10:00')).toEqual([]);
});

it('starts the pre-service loop again before the next service of the day',()=>{
 const pre=item('pre','pre'),post=item('post','post');
 const state={onAir:true,date:'2026-12-27',serviceTime:'10:00',extraServiceTimes:['11:30'],items:[pre,post],liveItemId:'post'};
 const at=localTime('2026-12-27','11:30');
 expect(nextServiceSwitch(state,at-20*60_000)).toBeNull();
 expect(nextServiceSwitch(state,at-10*60_000)).toEqual({serviceTime:'11:30',itemId:'pre',slideId:pre.slides[0].id});
 expect(nextServiceSwitch({...state,liveItemId:'pre'},at-10*60_000)).toBeNull();
 expect(nextServiceSwitch({...state,onAir:false},at-10*60_000)).toBeNull();
});
