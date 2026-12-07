import {act,cleanup,render} from '@testing-library/react';import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {usePresentation,createServiceItem} from './store';import {markSermonBoundary,passedSermonMarkers,useSermonSession} from './sermonRecording';
import {SlideTimingRecorder,useTimingReport} from './SlideTimingRecorder';import {useSlideTiming} from './slideTimingStore';import {SERMON_TOTAL_KEY,estimateServiceSlides,expectedSermonSeconds} from '../shared/slideTiming';
const at=(time:string)=>vi.setSystemTime(new Date('2026-12-06T'+time));
const add=(type:any,title:string,sectionId='service')=>{usePresentation.getState().addItem(type,{sectionId,section:'',title,body:title});return usePresentation.getState().items.find(i=>i.title===title)!};
const live=(item:{id:string;slides:{id:string}[]})=>act(()=>usePresentation.getState().goLive(item.id,item.slides[0]?.id??''));
beforeEach(()=>{vi.useFakeTimers();at('10:30:00');localStorage.clear();useSlideTiming.setState({history:{},ai:{}});useSermonSession.getState().reset();useTimingReport.setState({rows:[],dismissed:true});usePresentation.getState().newDocument('Prüfung','2026-12-06')});
afterEach(()=>{cleanup();act(()=>usePresentation.getState().setOnAir(false));vi.useRealTimers()});
it('creates markers that never produce output and are skipped when moving through the running order',()=>{
 const marker=createServiceItem('sermonRecordingStart',{title:'Predigt-Aufnahme Start'});expect(marker.slides).toEqual([]);
 const a=add('content','Lesung'),start=add('sermonRecordingStart','Predigt-Aufnahme Start'),b=add('content','Predigt');
 act(()=>usePresentation.getState().setOnAir(true));live(a);act(()=>usePresentation.getState().nextLive());expect(usePresentation.getState().liveItemId).toBe(b.id);
 act(()=>usePresentation.getState().previousLive());expect(usePresentation.getState().liveItemId).toBe(a.id);
 act(()=>usePresentation.getState().goLive(start.id,''));expect(usePresentation.getState().liveItemId).toBe(a.id);
});
it('detects markers passed when moving forward only',()=>{
 const a=add('content','A'),start=add('sermonRecordingStart','S'),b=add('content','B'),end=add('sermonRecordingEnd','E'),c=add('content','C');const {items,sections}=usePresentation.getState();
 expect(passedSermonMarkers(items,sections,a.id,b.id)).toEqual({start:true,end:false});expect(passedSermonMarkers(items,sections,b.id,c.id)).toEqual({start:false,end:true});
 expect(passedSermonMarkers(items,sections,c.id,a.id)).toEqual({start:false,end:false});expect(passedSermonMarkers(items,sections,a.id,c.id)).toEqual({start:true,end:true});void start;void end;
});
it('records the sermon between the markers, learns its total length and shows it in the review',()=>{
 const a=add('content','Lesung');add('sermonRecordingStart','Predigt-Aufnahme Start');const b=add('content','Predigt');add('sermonRecordingEnd','Predigt-Aufnahme Ende');const c=add('content','Segen');
 act(()=>usePresentation.getState().setOnAir(true));render(<SlideTimingRecorder canSync/>);live(a);at('10:35:00');live(b);expect(useSermonSession.getState().session.startedAtMs).toBe(new Date('2026-12-06T10:35:00').getTime());
 at('10:55:00');live(c);expect(useSermonSession.getState().session.endedAtMs).toBe(new Date('2026-12-06T10:55:00').getTime());
 at('11:00:00');act(()=>usePresentation.getState().setOnAir(false));
 const sermon=useTimingReport.getState().rows.find(row=>row.kind==='sermon')!;expect(sermon.actualMs).toBe(1_200_000);expect(useTimingReport.getState().dismissed).toBe(false);
 expect(useSlideTiming.getState().history[SERMON_TOTAL_KEY]).toEqual([1200]);expect(useSermonSession.getState().session).toEqual({});
});
it('marks start and end by clicking the markers while ON AIR, without changing the output, and ends at the post-program',()=>{
 const a=add('content','Lesung'),start=add('sermonRecordingStart','Predigt-Aufnahme Start'),post=add('content','Nachher','post');
 expect(markSermonBoundary(a)).toBe(false);act(()=>usePresentation.getState().setOnAir(true));render(<SlideTimingRecorder canSync={false}/>);live(a);
 at('10:40:00');expect(markSermonBoundary(start)).toBe(true);expect(useSermonSession.getState().session.startedAtMs).toBe(new Date('2026-12-06T10:40:00').getTime());expect(usePresentation.getState().liveItemId).toBe(a.id);
 at('11:05:00');live(post);expect(useSermonSession.getState().session.endedAtMs).toBe(new Date('2026-12-06T11:05:00').getTime());
 act(()=>usePresentation.getState().setOnAir(false));expect(useSlideTiming.getState().history[SERMON_TOTAL_KEY]).toBeUndefined();
});
it('spreads a measured sermon length over the sermon slides',()=>{
 const history={[SERMON_TOTAL_KEY]:[1500,1500]};expect(expectedSermonSeconds(history)).toBe(1500);
 const sermon=createServiceItem('content',{title:'Predigt',sectionId:'service'});sermon.slides=[sermon.slides[0],{...sermon.slides[0],id:'second'}];
 expect(estimateServiceSlides([sermon],{history}).map(entry=>[entry.seconds,entry.source])).toEqual([[750,'history'],[750,'history']]);
});
it('allows each sermon marker only once and always keeps the start before the end',()=>{
 const end=add('sermonRecordingEnd','E');add('content','Predigt');const start=add('sermonRecordingStart','S');
 usePresentation.getState().addItem('sermonRecordingStart',{sectionId:'service',section:'',title:'S2',body:''});
 const {items,sections}=usePresentation.getState();
 expect(items.filter(item=>item.type==='sermonRecordingStart')).toHaveLength(1);expect(items.find(item=>item.title==='S2')).toBeUndefined();
 const order=[...items].filter(item=>item.sectionId==='service').sort((a,b)=>a.order-b.order).map(item=>item.id);
 expect(order.indexOf(start.id)).toBeLessThan(order.indexOf(end.id));expect(sections.length).toBeGreaterThan(0);
});
it('keeps sermon markers out of selection and editing: they have no slides and cannot be selected',()=>{
 const a=add('content','Lesung');act(()=>usePresentation.getState().select(a.id));
 const start=add('sermonRecordingStart','S');expect(start.slides).toEqual([]);expect(usePresentation.getState().selectedItemId).toBe(a.id);
 act(()=>usePresentation.getState().select(start.id));expect(usePresentation.getState().selectedItemId).toBe(a.id);
 usePresentation.getState().loadDocument({...usePresentation.getState(),items:[{...start,slides:[{id:'old',order:0,enabled:false,elements:[]}]}]});
 expect(usePresentation.getState().items.find(item=>item.type==='sermonRecordingStart')?.slides).toEqual([]);
});
