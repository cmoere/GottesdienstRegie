import {expect,it} from 'vitest';
import {createServiceItem,usePresentation} from './store';
import {sermonEndsAtMs,serviceTimingContext} from './serviceTimingContext';
const event={eventKey:'event',titel:'Familiengottesdienst mit Taufe',prediger:'Pastorin Müller',start_datum:'2026-12-06',start_uhrzeit:'10:30',ende_datum:'2026-12-06',ende_uhrzeit:'11:30'};
it('derives the kind of service and the preacher from the linked event',()=>{
 expect(serviceTimingContext('event',[event])).toEqual({category:'familie',preacher:'Pastorin Müller'});
 expect(serviceTimingContext('event',[{...event,cancelled:true}])).toEqual({});expect(serviceTimingContext(undefined,[event])).toEqual({});
});
it('tells the preacher monitor when the live sermon item should end, only for sermon items in the service',()=>{
 const sermon=createServiceItem('content',{sectionId:'service',title:'Predigt'}),song=createServiceItem('song',{sectionId:'service',title:'Lied'});
 sermon.plannedDuration=600000;const start=new Date('2026-12-06T10:50:00').getTime();
 const state={...usePresentation.getState(),onAir:true,items:[sermon,song],liveItemId:sermon.id,liveSlideId:sermon.slides[0].id,liveTakenAtMs:start,eventLink:{eventKey:'event'},serviceSession:{plannedAtMs:new Date('2026-12-06T10:30:00').getTime()}} as any;
 const ends=sermonEndsAtMs(state,[event],{history:{},ai:{}},start+60_000)!;
 expect(ends).toBeGreaterThan(start+600_000);expect(ends).toBeLessThan(new Date('2026-12-06T11:30:00').getTime());
 expect(sermonEndsAtMs({...state,liveItemId:song.id,liveSlideId:song.slides[0].id},[event],{history:{},ai:{}},start)).toBeUndefined();
 expect(sermonEndsAtMs({...state,onAir:false},[event],{history:{},ai:{}},start)).toBeUndefined();
});
it('counts the sermon time on the preacher monitor from the marked start, independent of the live slide',()=>{
 const song=createServiceItem('song',{sectionId:'service',title:'Lied'}),sermon=createServiceItem('content',{sectionId:'service',title:'Predigt'});sermon.plannedDuration=900000;
 const state={...usePresentation.getState(),onAir:true,items:[song,sermon],liveItemId:song.id,liveSlideId:song.slides[0].id,liveTakenAtMs:0,eventLink:undefined,serviceSession:undefined} as any;
 const start=new Date('2026-12-06T10:50:00').getTime();
 expect(sermonEndsAtMs(state,[],{history:{},ai:{},sermonStartedAtMs:start},start+5000)).toBe(start+900000);
 expect(sermonEndsAtMs(state,[],{history:{},ai:{}},start)).toBeUndefined();
});
