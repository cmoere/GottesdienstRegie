import {expect,it} from 'vitest';
import {createServiceItem} from './store';
import {canPlaceItem} from './loopDomain';
import {testPresentationEntries} from './testPresentation';
import {localTestEvents,isLocalTestEventKey,LOCAL_TEST_SERVICE_KEY} from '../shared/localTestEvents';
import {EventService} from './community/EventService';
it('covers pre and post loops, the arrival countdown and the service with placeable items',()=>{
 const sections=new Set(testPresentationEntries.map(entry=>entry[1]));expect([...sections]).toEqual(expect.arrayContaining(['pre','warmup','service','post']));
 for(const [type,sectionId] of testPresentationEntries){const item=createServiceItem(type,{sectionId});expect(canPlaceItem(item,{id:sectionId,type:sectionId==='pre'?'preLoop':sectionId==='post'?'postLoop':sectionId==='warmup'?'warmup':'service'} as never),`${type} in ${sectionId}`).toBe(true)}
});
it('builds local-only test events that the event service understands',()=>{
 const events=localTestEvents(new Date('2026-12-13T09:47:00'),'room-1');
 expect(events.every(event=>isLocalTestEventKey(event.eventKey))).toBe(true);expect(events[0].eventKey).toBe(LOCAL_TEST_SERVICE_KEY);
 const service=new EventService();const start=service.getPlannedStart(events[0] as never);
 expect(start?.getHours()).toBe(10);expect(start?.getMinutes()).toBe(10);expect(service.isCancelled(events[2] as never)).toBe(true);
});
