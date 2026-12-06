import {act,cleanup,render} from '@testing-library/react';import {afterEach,beforeEach,expect,it,vi} from 'vitest';
const backend=vi.hoisted(()=>({events:[] as any[],notify:()=>{}}));
vi.mock('./community/communityRuntime',()=>({getCommunityRuntimeSnapshot:()=>({events:backend.events,mode:'online'}),subscribeCommunityRuntime:(fn:()=>void)=>{backend.notify=fn;return()=>{backend.notify=()=>{}}}}));
import {ServiceDelayController} from './ServiceDelayController';import {createServiceItem,usePresentation} from './store';import {useLiveOutputPreview} from './liveOutputPreview';
const event={eventKey:'live-event',titel:'Gottesdienst',start_datum:'2026-12-06',start_uhrzeit:'10:30',ende_datum:'2026-12-06',ende_uhrzeit:'12:00',delayReasonDe:'Technische Störung'};
beforeEach(()=>{vi.useFakeTimers();vi.setSystemTime(new Date('2026-12-06T10:31:00'));usePresentation.getState().newDocument('Synchronisierung','2026-12-06');const item=createServiceItem('content',{sectionId:'pre'});usePresentation.setState({items:[item],date:'2026-12-06',serviceTime:'10:30',eventLink:{eventKey:event.eventKey},onAir:true,liveItemId:item.id,liveSlideId:item.slides[0].id,testPostProgramScenario:undefined,serviceSession:undefined});useLiveOutputPreview.setState({slide:{...item.slides[0],bannerContext:{liveSection:'pre',countdownActive:false}}});backend.events=[{...event}]});
afterEach(()=>{cleanup();usePresentation.getState().setOnAir(false);useLiveOutputPreview.setState({slide:null});delete window.desktop;vi.useRealTimers()});
it('sends five-minute buckets through the real event command to the bridge, preserves reasons and stops OFF AIR',async()=>{
 let receive:((rows:any[])=>void)|undefined;
 const updateEvent=vi.fn(async(key:string,patch:Record<string,unknown>)=>{expect(key).toBe(event.eventKey);backend.events=backend.events.map(row=>row.eventKey===key?{...row,...patch}:row);receive?.(backend.events);backend.notify()});
 window.desktop={sendServiceDelay:vi.fn(async()=>{}),community:{start:async()=>{},onEvents:(cb:(rows:any[])=>void)=>{receive=cb;queueMicrotask(()=>cb(backend.events));return()=>{}},onRooms:()=>()=>{},updateEvent}} as any;
 render(<ServiceDelayController canSync/>);await act(async()=>{});expect(updateEvent).toHaveBeenCalledOnce();expect(updateEvent.mock.calls[0][1]).toEqual({Verspaetungsanfangsdatum:'2026-12-06',Verspaetungsanfangsuhrzeit:'10:35',Verspaetungsenddatum:'2026-12-06',Verspaetungsenduhrzeit:'12:05'});
 await act(async()=>vi.advanceTimersByTimeAsync(5*60000));expect(updateEvent).toHaveBeenCalledTimes(2);expect(updateEvent.mock.calls.at(-1)?.[1]).toMatchObject({Verspaetungsanfangsuhrzeit:'10:40',Verspaetungsenduhrzeit:'12:10'});expect(backend.events[0].delayReasonDe).toBe('Technische Störung');
 act(()=>usePresentation.getState().setOnAir(false));await act(async()=>vi.advanceTimersByTimeAsync(180000));expect(updateEvent).toHaveBeenCalledTimes(2);
});
