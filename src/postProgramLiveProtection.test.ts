import {EventService} from './community/EventService';
import {PostProgramRoomNoticeController,PostProgramRoomNoticeService} from './community/PostProgramRoomNoticeService';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {usePresentation} from './store';
import {POST_PROGRAM_EVENTS_ID,POST_PROGRAM_SYSTEM_ID} from './postProgramSystemSlide';
import {liveProtectionRemainingMs,extendPostProgramProtection} from './store';
import {releaseUnavailablePostProgramTake} from './store';
import {useLiveOutputPreview} from './liveOutputPreview';

beforeEach(()=>{
 vi.useFakeTimers();vi.setSystemTime(new Date('2026-10-21T12:00:00Z'));
 usePresentation.getState().newDocument('Nachprogramm');
 usePresentation.getState().addItem('content',{title:'Danach',section:'NACHPROGRAMM',sectionId:'post',body:'Danke'});
 usePresentation.getState().setOnAir(true);
 const item=usePresentation.getState().items.find(i=>i.id===POST_PROGRAM_SYSTEM_ID)!;
 usePresentation.getState().goLive(item.id,item.slides[0].id);
});
afterEach(()=>{usePresentation.getState().setOnAir(false);useLiveOutputPreview.setState({slide:null});vi.useRealTimers()});
const target=()=>usePresentation.getState().items.find(i=>i.title==='Danach')!;
it('blocks direct takes and NEXT during the first 60 seconds',()=>{
 const item=target();
 for(const navigate of [()=>usePresentation.getState().goLive(item.id,item.slides[0].id),()=>usePresentation.getState().nextLive()]){
  navigate();expect(usePresentation.getState().liveItemId).toBe(POST_PROGRAM_SYSTEM_ID);
 }
 vi.advanceTimersByTime(60099);
 usePresentation.getState().goLive(item.id,item.slides[0].id);
 expect(usePresentation.getState().liveItemId).toBe(POST_PROGRAM_SYSTEM_ID);
 vi.advanceTimersByTime(1);usePresentation.getState().nextLive();
 expect(usePresentation.getState().liveItemId).toBe(POST_PROGRAM_EVENTS_ID);
});
it('does not restart protection when the same live page is taken again',()=>{
 vi.advanceTimersByTime(30000);
 const state=usePresentation.getState();state.goLive(state.liveItemId,state.liveSlideId);
 expect(usePresentation.getState().liveTransitionRevision).toBe(state.liveTransitionRevision);
 vi.advanceTimersByTime(30100);usePresentation.getState().nextLive();
 expect(usePresentation.getState().liveItemId).toBe(POST_PROGRAM_EVENTS_ID);
});
it('always allows OFF AIR and does not lock non-live preview takes',()=>{
 usePresentation.getState().setOnAir(false);
 expect(usePresentation.getState().onAir).toBe(false);
 const item=target();usePresentation.getState().goLive(item.id,item.slides[0].id);
 expect(usePresentation.getState().liveItemId).toBe(item.id);
});
it('lets the automatic loop schedule its take after the same protection deadline',()=>{
 expect(liveProtectionRemainingMs(usePresentation.getState())).toBe(60100);
 vi.advanceTimersByTime(50100);
 expect(liveProtectionRemainingMs(usePresentation.getState())).toBe(10000);
 vi.advanceTimersByTime(10000);
 expect(liveProtectionRemainingMs(usePresentation.getState())).toBe(0);
});
it('also protects a post-program page chosen before starting ON AIR',()=>{
 usePresentation.getState().setOnAir(false);
 const item=usePresentation.getState().items.find(i=>i.id===POST_PROGRAM_SYSTEM_ID)!;
 usePresentation.getState().goLive(item.id,item.slides[0].id);
 usePresentation.getState().setOnAir(true);
 const next=target();usePresentation.getState().goLive(next.id,next.slides[0].id);
 expect(usePresentation.getState().liveItemId).toBe(POST_PROGRAM_SYSTEM_ID);
});
it('does not bypass the mandatory real take through unavailable-content reconciliation',()=>{
 const state=usePresentation.getState();
 expect(releaseUnavailablePostProgramTake(state.liveItemId,state.liveSlideId,state.liveTransitionRevision)).toBe(false);
 state.nextLive();expect(usePresentation.getState().liveItemId).toBe(POST_PROGRAM_SYSTEM_ID);
});
it('never releases a stale take or a valid already visible room notice',()=>{
 const state=usePresentation.getState();
 expect(releaseUnavailablePostProgramTake(state.liveItemId,state.liveSlideId,state.liveTransitionRevision-1)).toBe(false);
 const slide=state.items.find(item=>item.id===state.liveItemId)!.slides[0];
 const controller=new PostProgramRoomNoticeController(new PostProgramRoomNoticeService(new EventService()));
 controller.prepare({},new Date());
 const fallback=controller.outputForTake(slide,state.liveTransitionRevision);
 expect(fallback.postProgramRoomNotice?.notice.type).toBe('leave-room');
 useLiveOutputPreview.setState({slide:fallback});
 expect(releaseUnavailablePostProgramTake(state.liveItemId,state.liveSlideId,state.liveTransitionRevision)).toBe(false);
 state.nextLive();expect(usePresentation.getState().liveItemId).toBe(POST_PROGRAM_SYSTEM_ID);
});

it('redirects any direct entry into a post-program element to the mandatory room notice',()=>{
 usePresentation.getState().setOnAir(false);const next=target();usePresentation.getState().goLive(next.id,next.slides[0].id);usePresentation.getState().setOnAir(true);expect(usePresentation.getState().liveItemId).toBe(POST_PROGRAM_SYSTEM_ID);
 vi.advanceTimersByTime(60100);usePresentation.getState().goLive(next.id,next.slides[0].id);expect(usePresentation.getState().liveItemId).toBe(next.id);
 usePresentation.getState().addItem('content',{sectionId:'service',title:'Service',section:'GOTTESDIENST',body:''});const service=usePresentation.getState().items.find(i=>i.title==='Service')!;usePresentation.getState().goLive(service.id,service.slides[0].id);usePresentation.getState().goLive(next.id,next.slides[0].id);expect(usePresentation.getState().liveItemId).toBe(POST_PROGRAM_SYSTEM_ID);
});
it('does not enforce the mandatory take during a test session',()=>{
 usePresentation.getState().setOnAir(false);usePresentation.getState().setTestPostProgramScenario('automatic');usePresentation.getState().setOnAir(true);const next=target();usePresentation.getState().goLive(next.id,next.slides[0].id);expect(usePresentation.getState().liveItemId).toBe(next.id);
});

it('continues with the requested post-program element after the mandatory notice',()=>{
 usePresentation.getState().setOnAir(false);usePresentation.getState().addItem('content',{title:'Gewünschtes Ziel',sectionId:'post',section:'NACHPROGRAMM',body:''});const selected=usePresentation.getState().items.find(i=>i.title==='Gewünschtes Ziel')!;usePresentation.getState().goLive(selected.id,selected.slides[0].id);usePresentation.getState().setOnAir(true);expect(usePresentation.getState().liveItemId).toBe(POST_PROGRAM_SYSTEM_ID);vi.advanceTimersByTime(60100);usePresentation.getState().nextLive();expect(usePresentation.getState().liveItemId).toBe(POST_PROGRAM_EVENTS_ID);expect(usePresentation.getState().postProgramPendingTarget?.itemId).toBe(selected.id);vi.advanceTimersByTime(35100);usePresentation.getState().nextLive();expect(usePresentation.getState().liveItemId).toBe(selected.id);expect(usePresentation.getState().postProgramPendingTarget).toBeUndefined();
});

it('extends the mandatory take when the complete event notice requires more than sixty seconds',()=>{extendPostProgramProtection(120000);vi.advanceTimersByTime(60100);const next=target();usePresentation.getState().goLive(next.id,next.slides[0].id);expect(usePresentation.getState().liveItemId).toBe(POST_PROGRAM_SYSTEM_ID);vi.advanceTimersByTime(60000);usePresentation.getState().goLive(next.id,next.slides[0].id);expect(usePresentation.getState().liveItemId).toBe(next.id)});

it('clears deferred takes and the session epoch on OFF AIR or document replacement',()=>{const state=usePresentation.getState();expect(state.liveSessionStartedAtMs).toBeDefined();state.setOnAir(false);expect(usePresentation.getState().liveSessionStartedAtMs).toBeUndefined();const item=target();usePresentation.getState().goLive(item.id,item.slides[0].id);usePresentation.getState().setOnAir(true);expect(usePresentation.getState().postProgramPendingTarget).toBeDefined();usePresentation.getState().newDocument('Neu');expect(usePresentation.getState().postProgramPendingTarget).toBeUndefined();expect(usePresentation.getState().liveProtectedUntilMs).toBeUndefined()});
it('cannot be skipped in the test mode either',()=>{
 usePresentation.setState({testPostProgramScenario:'next-events:3:normal' as never});
 extendPostProgramProtection(90000);
 const item=target();usePresentation.getState().nextLive();usePresentation.getState().goLive(item.id,item.slides[0].id);
 expect(usePresentation.getState().liveItemId).toBe(POST_PROGRAM_SYSTEM_ID);
 vi.advanceTimersByTime(90100);usePresentation.getState().goLive(item.id,item.slides[0].id);expect(usePresentation.getState().liveItemId).toBe(item.id);
});

it('always allows going back, and the notice starts its minute again when it returns',()=>{
 usePresentation.getState().addItem('content',{title:'Segen',section:'GOTTESDIENST',sectionId:'service',body:'Segen'});
 const blessing=usePresentation.getState().items.find(i=>i.title==='Segen')!;
 vi.advanceTimersByTime(20000);
 usePresentation.getState().goLive(blessing.id,blessing.slides[0].id);
 expect(usePresentation.getState().liveItemId).toBe(blessing.id);
 const notice=usePresentation.getState().items.find(i=>i.id===POST_PROGRAM_SYSTEM_ID)!;
 usePresentation.getState().goLive(notice.id,notice.slides[0].id);
 expect(usePresentation.getState().liveItemId).toBe(POST_PROGRAM_SYSTEM_ID);
 expect(liveProtectionRemainingMs(usePresentation.getState())).toBeGreaterThan(59000);
 vi.advanceTimersByTime(45000);
 const item=target();usePresentation.getState().goLive(item.id,item.slides[0].id);
 expect(usePresentation.getState().liveItemId).toBe(POST_PROGRAM_SYSTEM_ID);
});

it('shows „Veranstaltungen“ once completely after the notice: forward stays locked for the whole pass, back is always allowed',()=>{
 vi.advanceTimersByTime(60100);usePresentation.getState().nextLive();
 expect(usePresentation.getState().liveItemId).toBe(POST_PROGRAM_EVENTS_ID);
 const item=target();
 vi.advanceTimersByTime(30000);usePresentation.getState().nextLive();usePresentation.getState().goLive(item.id,item.slides[0].id);
 expect(usePresentation.getState().liveItemId).toBe(POST_PROGRAM_EVENTS_ID);
 vi.advanceTimersByTime(5100);usePresentation.getState().nextLive();
 expect(usePresentation.getState().liveItemId).toBe(item.id);
});
