import {act,cleanup,fireEvent,render,screen} from '@testing-library/react';import {afterEach,beforeEach,expect,it,vi} from 'vitest';
const runtime=vi.hoisted(()=>({events:[] as any[]}));
vi.mock('./community/communityRuntime',()=>({getCommunityRuntimeSnapshot:()=>({events:[...runtime.events],mode:'online'}),subscribeCommunityRuntime:()=>()=>{}}));
import {ServiceTimingAdvice,serviceTimingEndAtMs} from './ServiceTimingAdvice';import {usePresentation} from './store';import {useSlideTiming} from './slideTimingStore';import {slideContentKey,slideTimingKey} from '../shared/slideTiming';
const event={eventKey:'event',titel:'Gottesdienst',start_datum:'2026-12-06',start_uhrzeit:'10:30',ende_datum:'2026-12-06',ende_uhrzeit:'10:40'};
const at=(time:string)=>vi.setSystemTime(new Date('2026-12-06T'+time));
const add=(title:string,seconds:number)=>{usePresentation.getState().addItem('content',{sectionId:'service',section:'',title,body:title});const item=usePresentation.getState().items.find(i=>i.title===title)!;usePresentation.getState().updateItem(item.id,{plannedDuration:seconds*1000});return usePresentation.getState().items.find(i=>i.title===title)!};
beforeEach(()=>{vi.useFakeTimers();at('10:30:00');localStorage.clear();useSlideTiming.setState({history:{},ai:{}});runtime.events=[event];usePresentation.getState().newDocument('Prüfung','2026-12-06');usePresentation.getState().updatePresentation({serviceTime:'10:30',eventLink:{eventKey:'event'}})});
afterEach(()=>{cleanup();act(()=>usePresentation.getState().setOnAir(false));delete window.desktop;vi.useRealTimers()});
it('shows the remaining time of the live slide and the buffer until the announced end, without touching the live take',()=>{
 const a=add('Begrüßung',120),b=add('Predigt',300);act(()=>{usePresentation.getState().setOnAir(true);usePresentation.setState({serviceSession:{started:true,plannedAtMs:new Date('2026-12-06T10:30:00').getTime(),announcedAtMs:new Date('2026-12-06T10:32:00').getTime()}})});
 act(()=>usePresentation.getState().goLive(a.id,a.slides[0].id));const taken=usePresentation.getState().liveTakenAtMs;render(<ServiceTimingAdvice/>);
 act(()=>{at('10:32:30');vi.advanceTimersByTime(1000)});
 const pills=screen.getAllByText(/Folie|Puffer bis Ende/);expect(pills[0].textContent).toMatch(/^Folie \+/);expect(pills[0].dataset.tone).toBe('estimate');expect(pills[1].textContent).toMatch(/^Puffer bis Ende \+/);expect(pills[1].dataset.tone).toBe('early');
 act(()=>{at('10:41:00');vi.advanceTimersByTime(1000)});expect(screen.getByText(/^Folie -/).dataset.tone).toBe('estimate');expect(screen.getByText(/^Puffer bis Ende -/).dataset.tone).toBe('late');
 expect(usePresentation.getState().liveSlideId).toBe(a.slides[0].id);expect(usePresentation.getState().liveTakenAtMs).toBe(taken);expect(b).toBeTruthy();
});
it('shifts the planned end by an announced later start but ignores automatic end extensions',()=>{
 const planned=new Date('2026-12-06T10:30:00').getTime(),end=new Date('2026-12-06T10:40:00').getTime();
 expect(serviceTimingEndAtMs({eventLink:{eventKey:'event'},serviceSession:{plannedAtMs:planned,announcedAtMs:planned+600000}},[{...event,Verspaetungsenduhrzeit:'11:30'}])).toBe(end+600000);
 expect(serviceTimingEndAtMs({eventLink:{eventKey:'event'},serviceSession:{plannedAtMs:planned}},[event])).toBe(end);
 expect(serviceTimingEndAtMs({eventLink:undefined,serviceSession:undefined},[event])).toBeUndefined();
});
it('estimates slides automatically outside ON AIR once editing has settled, without a button, and stores the answers',async()=>{
 usePresentation.getState().addItem('song',{sectionId:'service',section:'',title:'Lied',body:'Strophe eins'});const song=usePresentation.getState().items.find(i=>i.title==='Lied')!;const key=slideContentKey(song,song.slides[0]);
 const estimate=vi.fn(async(request:any)=>Object.fromEntries(request.slides.map((s:any)=>[s.key,180])));window.desktop={localTiming:{estimate,cancel:vi.fn()}} as any;
 render(<ServiceTimingAdvice/>);expect(screen.queryByRole('button')).toBeNull();
 await act(async()=>{await vi.advanceTimersByTimeAsync(3000)});expect(estimate).not.toHaveBeenCalled();
 await act(async()=>{await vi.advanceTimersByTimeAsync(1100)});
 expect(estimate).toHaveBeenCalledTimes(1);expect(estimate.mock.calls[0][0].slides.some((s:any)=>s.key===key&&s.type==='song')).toBe(true);expect(useSlideTiming.getState().ai[key]).toBe(180);
 await act(async()=>{await vi.advanceTimersByTimeAsync(10000)});expect(estimate).toHaveBeenCalledTimes(1);
});
it('waits ten minutes after an unavailable model outside ON AIR without affecting anything else',async()=>{
 usePresentation.getState().addItem('content',{sectionId:'service',section:'',title:'Gebet',body:'Herr'});const estimate=vi.fn(async()=>{throw Error('SLIDE_DRAFT_BUSY')});window.desktop={localTiming:{estimate,cancel:vi.fn()}} as any;
 render(<ServiceTimingAdvice/>);await act(async()=>{await vi.advanceTimersByTimeAsync(4100)});expect(estimate).toHaveBeenCalledTimes(1);expect(useSlideTiming.getState().ai).toEqual({});
 await act(async()=>{at('10:35:00');await vi.advanceTimersByTimeAsync(5*60_000)});expect(estimate).toHaveBeenCalledTimes(1);
});
it('keeps estimating during ON AIR in the background, starting at the live slide, in small batches',async()=>{
 for(let i=1;i<=10;i++)usePresentation.getState().addItem('content',{sectionId:'service',section:'',title:'Teil '+i,body:'Text '+i});
 const items=usePresentation.getState().items.filter(i=>i.sectionId==='service'),live=items[4];
 const estimate=vi.fn(async(request:any)=>Object.fromEntries(request.slides.map((s:any)=>[s.key,60])));window.desktop={localTiming:{estimate,cancel:vi.fn()}} as any;
 act(()=>{usePresentation.getState().setOnAir(true);usePresentation.getState().goLive(live.id,live.slides[0].id)});
 render(<ServiceTimingAdvice/>);await act(async()=>{await vi.advanceTimersByTimeAsync(10)});
 expect(estimate.mock.calls[0][0].slides).toHaveLength(8);expect(estimate.mock.calls[0][0].slides[0].key).toBe(slideContentKey(live,live.slides[0]));
 await act(async()=>{await vi.advanceTimersByTimeAsync(10)});expect(estimate).toHaveBeenCalledTimes(2);expect(estimate.mock.calls[1][0].slides).toHaveLength(2);
 expect(Object.keys(useSlideTiming.getState().ai)).toHaveLength(10);expect(usePresentation.getState().liveSlideId).toBe(live.slides[0].id);
});
it('waits ten minutes after a failed live estimate before trying again',async()=>{
 usePresentation.getState().addItem('content',{sectionId:'service',section:'',title:'Gebet',body:'Herr'});const item=usePresentation.getState().items.find(i=>i.title==='Gebet')!;
 const estimate=vi.fn(async()=>{throw Error('SLIDE_DRAFT_GENERATION_FAILED')});window.desktop={localTiming:{estimate,cancel:vi.fn()}} as any;
 act(()=>{usePresentation.getState().setOnAir(true);usePresentation.getState().goLive(item.id,item.slides[0].id)});render(<ServiceTimingAdvice/>);
 await act(async()=>{await vi.advanceTimersByTimeAsync(10)});expect(estimate).toHaveBeenCalledTimes(1);
 await act(async()=>{at('10:39:00');await vi.advanceTimersByTimeAsync(9*60_000)});expect(estimate).toHaveBeenCalledTimes(1);
 await act(async()=>{at('10:40:01');await vi.advanceTimersByTimeAsync(61_000)});expect(estimate).toHaveBeenCalledTimes(2);
});
it('checks existing experience with the AI after the rule-of-thumb slides during ON AIR',async()=>{
 usePresentation.getState().addItem('content',{sectionId:'service',section:'',title:'Erfahren',body:'Bekannt'});usePresentation.getState().addItem('content',{sectionId:'service',section:'',title:'Neu',body:'Unbekannt'});
 const known=usePresentation.getState().items.find(i=>i.title==='Erfahren')!,fresh=usePresentation.getState().items.find(i=>i.title==='Neu')!;
 useSlideTiming.setState({history:{[slideTimingKey(known,known.slides[0])]:[90]},ai:{}});
 const estimate=vi.fn(async(request:any)=>Object.fromEntries(request.slides.map((s:any)=>[s.key,60])));window.desktop={localTiming:{estimate,cancel:vi.fn()}} as any;
 act(()=>{usePresentation.getState().setOnAir(true);usePresentation.getState().goLive(known.id,known.slides[0].id)});render(<ServiceTimingAdvice/>);await act(async()=>{await vi.advanceTimersByTimeAsync(10)});
 expect(estimate.mock.calls[0][0].slides.map((s:any)=>s.key)).toEqual([slideContentKey(fresh,fresh.slides[0]),slideContentKey(known,known.slides[0])]);
 expect(useSlideTiming.getState().ai[slideContentKey(known,known.slides[0])]).toBe(60);
});
