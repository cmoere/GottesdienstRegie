import {expect, it} from 'vitest';
import {createServiceItem, usePresentation} from './store';
import {remoteItemContext, remoteLiveMetadata, remoteUpcomingSlides} from './remoteLiveMetadata';

function presentation() {
 const items = Array.from({length: 7}, (_, index) => {
  const item = createServiceItem('content', {sectionId: 'service'});
  item.order = index;
  item.title = 'Inhalt ' + index;
  item.slides[0].title = 'Folie ' + index;
  return item;
 });
 return {...usePresentation.getState(), items, liveItemId: items[0].id,
  liveSlideId: items[0].slides[0].id, liveTransitionRevision: 12, liveLoopRound: 1};
}

it('prepares four actual slides in live order, skipping disabled content without moving the live take', () => {
 const state = presentation();
 state.items[1].disabled = true;
 state.items[3].slides[0].enabled = false;
 const before = {item: state.liveItemId, slide: state.liveSlideId, round: state.liveLoopRound};
 const upcoming = remoteUpcomingSlides(state);
 expect(upcoming.map(packet => packet.slide.title)).toEqual(['Folie 2', 'Folie 4', 'Folie 5', 'Folie 6']);
 expect({item: state.liveItemId, slide: state.liveSlideId, round: state.liveLoopRound}).toEqual(before);
});

it('uses the current loop forecast as the first preview and continues from that take', () => {
 const state = presentation();
 const target = {itemId: state.items[3].id, slideId: state.items[3].slides[0].id};
 expect(remoteUpcomingSlides(state, {revision: 12, target}).map(packet => packet.slide.title))
  .toEqual(['Folie 3', 'Folie 4', 'Folie 5', 'Folie 6']);
 expect(remoteUpcomingSlides(state, {revision: 11, target})[0].slide.title).toBe('Folie 1');
});

it('returns only remaining slides and preserves the original PowerPoint reference per preview', () => {
 const state = presentation();
 state.liveItemId = state.items[5].id;
 state.liveSlideId = state.items[5].slides[0].id;
 state.items[6].metadata = {...state.items[6].metadata, importMode: 'original', powerPointSourceHash: 'a'.repeat(64)};
 const metadata = remoteLiveMetadata(state, []);
 expect(metadata.upcoming).toHaveLength(1);
 expect(metadata.next).toBe(state.items[6].slides[0]);
 expect(metadata.nextSourceHash).toBe('a'.repeat(64));
 expect(metadata.upcoming[0].sourceHash).toBe(metadata.nextSourceHash);
 expect(remoteUpcomingSlides(state, {revision: 12, target: undefined})).toEqual([]);
});

it('forecasts the first service content after the pre-program countdown', () => {
 const state = presentation();
 const countdown = createServiceItem('countdown', {sectionId: 'pre'});
 const skipped = createServiceItem('content', {sectionId: 'warmup'});
 state.items = [countdown, skipped, ...state.items];
 state.liveItemId = countdown.id;
 state.liveSlideId = countdown.slides[0].id;
 expect(remoteUpcomingSlides(state)[0].slide.id).toBe(state.items[2].slides[0].id);
});

it.each(['pre','post'])('keeps four automatic previews in the %s loop and suppresses lighting recommendations', sectionId => {
 const state=presentation(),a=createServiceItem('news',{sectionId}),b=createServiceItem('weather',{sectionId});
 a.order=0;b.order=1;state.items=[a,b,...state.items];state.liveItemId=a.id;state.liveSlideId=a.slides[0].id;state.serviceTime='';
 const prepareSlide=(_item:any,slide:any)=>({...slide,body:'Prepared loop content'});
 const metadata=remoteLiveMetadata(state,[],undefined,{nowMs:1000,prepareSlide});
 expect(metadata.upcoming.map(p=>p.slide.id)).toEqual([b.slides[0].id,a.slides[0].id,b.slides[0].id,a.slides[0].id]);
 expect(metadata.upcoming.every(p=>p.slide.body==='Prepared loop content')).toBe(true);
 expect(metadata.lightingColorsAllowed).toBe(false);
 expect(a.slides[0].body).not.toBe('Prepared loop content');
});

it('uses forecast times and the configured service start for later loop previews',()=>{
 const state=presentation(),a=createServiceItem('weather',{sectionId:'pre'}),b=createServiceItem('news',{sectionId:'pre'});
 a.order=0;b.order=1;b.plannedDuration=20000;state.items=[a,b,...state.items];state.liveItemId=a.id;state.liveSlideId=a.slides[0].id;state.date='2026-11-25';state.serviceTime='10:30';state.liveSessionStartedAtMs=0;
 const forecast={revision:12,target:{itemId:b.id,slideId:b.slides[0].id},dueAtMs:new Date('2026-11-25T10:29:50').getTime()};
 const result=remoteUpcomingSlides(state,forecast);
 expect(result[0].slide.id).toBe(b.slides[0].id);expect(result[1].slide.id).toBe(state.items[2].slides[0].id);
 expect(remoteLiveMetadata(presentation(),[]).lightingColorsAllowed).toBe(true);
});
it('shares the planned and actual service start only while on air',()=>{
 const state={...presentation(),onAir:true,serviceSession:{started:true,plannedAtMs:1000,startedAtMs:5000}} as any;
 expect(remoteLiveMetadata(state,[]).serviceTiming).toEqual({plannedAtMs:1000,startedAtMs:5000});
 expect(remoteLiveMetadata({...state,serviceSession:{plannedAtMs:1000}},[]).serviceTiming).toEqual({plannedAtMs:1000});
 expect(remoteLiveMetadata({...state,onAir:false},[]).serviceTiming).toBeUndefined();
 expect(remoteLiveMetadata({...state,serviceSession:undefined},[]).serviceTiming).toBeUndefined();
});
it('uses the announced start as reference and hides the deviation in the post-program',()=>{
 const base=presentation();const state={...base,onAir:true,serviceSession:{plannedAtMs:1000,announcedAtMs:4000,startedAtMs:5000}} as any;
 expect(remoteLiveMetadata(state,[]).serviceTiming).toEqual({plannedAtMs:4000,startedAtMs:5000});
 const post=createServiceItem('content',{sectionId:'post'});const inPost={...state,items:[...state.items,post],liveItemId:post.id,liveSlideId:post.slides[0].id};
 expect(remoteLiveMetadata(inPost,[]).serviceTiming).toBeUndefined();
});

it('names the current and the next service element for lighting desks, even when the current element has many slides', () => {
 const state = presentation();
 const first = state.items[0];
 first.slides = Array.from({length: 9}, (_, index) => ({...first.slides[0], id: 'strophe-' + index, title: 'Strophe ' + index}));
 state.liveSlideId = first.slides[0].id;
 state.items[1].disabled = true;
 expect(remoteItemContext(state)).toEqual({
  currentItem: {id: first.id, title: 'Inhalt 0', lightingColorsAllowed: true},
  nextItem: {id: state.items[2].id, title: 'Inhalt 2', lightingColorsAllowed: true}
 });
 const metadata = remoteLiveMetadata(state, []);
 expect(metadata.nextItem?.title).toBe('Inhalt 2');
 state.liveItemId = state.items[6].id;
 state.liveSlideId = state.items[6].slides[0].id;
 expect(remoteItemContext(state).nextItem).toBeNull();
});
