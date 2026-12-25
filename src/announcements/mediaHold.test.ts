// @vitest-environment jsdom
import {afterEach,describe,expect,it,vi} from 'vitest';
import {announcementMediaActivity,announcementMediaDecision,combineMediaActivity,createMediaHold,idleMediaActivity,measureMediaActivity,readMediaActivity,setAnnouncementMediaActivity} from './mediaHold';

const media=(options:{paused?:boolean;muted?:boolean;loop?:boolean;duration?:number;currentTime?:number;mark?:boolean}={})=>{
 const element=document.createElement('video');if(options.mark!==false)element.setAttribute('data-announcement-media','');
 let paused=options.paused??false;
 Object.defineProperty(element,'paused',{get:()=>paused});Object.defineProperty(element,'duration',{value:options.duration??120});
 Object.defineProperty(element,'currentTime',{value:options.currentTime??30,writable:true});
 element.muted=options.muted??false;element.loop=options.loop??false;
 element.pause=vi.fn(()=>{paused=true});element.play=vi.fn(async()=>{paused=false});
 document.body.append(element);return element;
};
afterEach(()=>{document.body.innerHTML=''});
describe('slide media during announcements',()=>{
 it('measures only audible live slide media, never muted, paused or unmarked elements (camera feeds)',()=>{
  media({muted:true});media({paused:true});media({mark:false});
  expect(measureMediaActivity()).toEqual(idleMediaActivity);
  media({duration:120,currentTime:30.4});
  expect(measureMediaActivity()).toEqual({playing:true,loop:false,remainingSeconds:90});
  media({duration:Infinity});
  expect(measureMediaActivity().remainingSeconds).toBeNull();
 });
 it('waits only for media that ends within the allowed time; loops and endless media are paused',()=>{
  expect(announcementMediaDecision(idleMediaActivity,3)).toBe('none');
  expect(announcementMediaDecision({playing:true,loop:false,remainingSeconds:180},3)).toBe('wait');
  expect(announcementMediaDecision({playing:true,loop:false,remainingSeconds:181},3)).toBe('interrupt');
  expect(announcementMediaDecision({playing:true,loop:true,remainingSeconds:10},3)).toBe('interrupt');
  expect(announcementMediaDecision({playing:true,loop:false,remainingSeconds:null},3)).toBe('interrupt');
  expect(announcementMediaDecision({playing:true,loop:false,remainingSeconds:5},0)).toBe('interrupt');
 });
 it('pauses everything that plays, also media that starts during the announcement, and continues exactly those',()=>{
  const playing=media(),stopped=media({paused:true});let guard!:()=>void;
  const hold=createMediaHold(document,callback=>{guard=callback;return()=>{guard=()=>{}}});
  hold.hold();expect(playing.pause).toHaveBeenCalled();expect(stopped.pause).not.toHaveBeenCalled();expect(hold.holding).toBe(true);
  const late=media();guard();expect(late.pause).toHaveBeenCalled();
  hold.release(true);expect(playing.play).toHaveBeenCalled();expect(late.play).toHaveBeenCalled();expect(stopped.play).not.toHaveBeenCalled();expect(hold.holding).toBe(false);
  const again=media();hold.hold();hold.release(false);expect(again.play).not.toHaveBeenCalled();
 });
 it('validates and combines reports from several output windows; stale reports count as silent',()=>{
  expect(readMediaActivity({playing:true,loop:false,remainingSeconds:12})).toEqual({playing:true,loop:false,remainingSeconds:12});
  for(const bad of [null,[],{playing:'yes',loop:false,remainingSeconds:1},{playing:true,loop:false,remainingSeconds:-1},{playing:true,loop:false,remainingSeconds:1,extra:1}])expect(readMediaActivity(bad)).toBeNull();
  expect(combineMediaActivity([idleMediaActivity,{playing:true,loop:false,remainingSeconds:30},{playing:true,loop:false,remainingSeconds:90}])).toEqual({playing:true,loop:false,remainingSeconds:90});
  expect(combineMediaActivity([{playing:true,loop:false,remainingSeconds:30},{playing:true,loop:true,remainingSeconds:null}])).toEqual({playing:true,loop:true,remainingSeconds:null});
  setAnnouncementMediaActivity({playing:true,loop:false,remainingSeconds:30},1000);
  expect(announcementMediaActivity(4000).playing).toBe(true);expect(announcementMediaActivity(6000)).toEqual(idleMediaActivity);
 });
});
