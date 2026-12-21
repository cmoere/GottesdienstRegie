import {afterEach,it,expect,vi} from 'vitest';
import {render,cleanup,screen,fireEvent} from '@testing-library/react';
import {LosungView} from './LosungView';
import {LosungDesigner} from './LosungDesigner';
import {parseLosungPayload} from '../../shared/losung';
import {externalRequestKey} from '../../shared/externalLoopRequest';
import {ExternalLoopController,startExternalLoopDemand} from '../externalLoop/controller';
import {getAddElementGroups} from '../addElementCatalog';
import {canInsertItemType} from '../itemPlacementPolicy';
import {createServiceItem,usePresentation} from '../store';
import {usePreferences} from '../preferences';
import {unavailableLosungTarget} from './navigation';
const now=Date.parse('2026-11-30T12:00:00Z'),request={kind:'losung' as const,mode:'random' as const,year:null,excludeTag:false};
const day={success:true,typ:'tag',datum:'2026-11-30',text:'Gott ist unsere Zuversicht.',bibelstelle:'Psalm 46,2',quelle:'Nicht sichtbar',lehrtext:{text:'Freut euch allezeit.',bibelstelle:'1. Thessalonicher 5,16'}};
const saved=usePresentation.getState(),prefs=usePreferences.getState();
afterEach(()=>{cleanup();usePresentation.setState(saved,true);usePreferences.setState(prefs,true);vi.useRealTimers()});
it('offers a pre/post element and saves independent choices and duration',()=>{
 usePreferences.setState({language:'de',germanRegion:null});expect(getAddElementGroups(null)[1].entries.some(e=>e.type==='losung')).toBe(true);
 expect(canInsertItemType('losung',{id:'service',title:'Service',order:0,supportsLoopItems:true})).toBe(false);expect(canInsertItemType('losung',{id:'pre',title:'Pre',order:0})).toBe(true);
 const a=createServiceItem('losung',{sectionId:'pre'}),b=createServiceItem('losung',{sectionId:'post'});usePresentation.setState({items:[a,b]});render(<LosungDesigner item={a} canEdit/>);
 fireEvent.change(screen.getByLabelText('Losungsart'),{target:{value:'jahr'}});fireEvent.click(screen.getByLabelText('Aktuelles Jahr verwenden'));fireEvent.change(screen.getByLabelText('Jahr'),{target:{value:'2027'}});
 const result=usePresentation.getState().items.find(i=>i.id===a.id)!;expect(result.metadata).toMatchObject({losungMode:'jahr',losungYear:2027});expect(usePresentation.getState().items.find(i=>i.id===b.id)?.metadata.losungMode).toBe('random');
});
it('shows actual daily/teaching content without a source or empty translation row',()=>{
 vi.useFakeTimers();vi.setSystemTime(now);const payload=parseLosungPayload(day,request,now)!;
 const {container}=render(<LosungView payload={payload} durationSeconds={30} elapsed={0} staticPreview/>);
 expect(screen.getByText('Tageslosung')).toBeInTheDocument();expect(screen.getByText('Freut euch allezeit.')).toBeInTheDocument();expect(screen.queryByText('Nicht sichtbar')).toBeNull();expect(container.querySelector('.losung-translation')).toBeNull();
});
it('freezes random output across prepare updates, skips failed takes, and never keeps an expired daily take',async()=>{
 const payload=parseLosungPayload(day,request,now)!;let time=now;let title='Gott ist unsere Zuversicht.';
 const controller=new ExternalLoopController(async()=>({status:'ready',snapshot:{version:1,key:externalRequestKey(request),revision:title,fetchedAt:now,stale:false,payload:{...payload,entries:[{...payload.entries[0],text:title}]}}}),()=>time);
 const item=createServiceItem('losung',{sectionId:'pre'}),slide=item.slides[0];slide.elements=[{...slide.elements[0],type:'loop',properties:{loopType:'losung'}}];
 await controller.prepare(request);expect(controller.hasEligible(item)).toBe(true);const first=controller.outputForTake(item,slide,1,time);title='Ein anderer Vers';await controller.prepare(request);expect(controller.outputForTake(item,slide,1,time)).toEqual(first);
 expect(controller.outputForTake(item,slide,2,time)?.elements[0].properties.externalSnapshotJson).toContain('Ein anderer Vers');
 time=payload.entries[0].validUntil;expect(controller.hasEligible(item)).toBe(false);expect(controller.outputForTake(item,slide,2,time)).toBeNull();controller.dispose();
 const empty=new ExternalLoopController(async()=>({snapshot:null,status:'unavailable'}),()=>now);await empty.prepare(request);expect(empty.hasEligible(item)).toBe(false);expect(empty.outputForTake(item,slide,1,now)).toBeNull();empty.dispose();
});
it('skips an unavailable live verse to the next eligible loop item, without changing OFF AIR selections',()=>{
 const a=createServiceItem('losung',{sectionId:'pre',order:0}),b=createServiceItem('content',{sectionId:'pre',order:1});
 const state={...usePresentation.getState(),onAir:true,items:[a,b],liveItemId:a.id,liveSlideId:a.slides[0].id,serviceTime:'',postProgramPendingTarget:undefined};
 const available=(item:typeof a)=>item.id!==a.id;
 expect(unavailableLosungTarget(state,available,now)).toMatchObject({itemId:b.id});
 expect(unavailableLosungTarget({...state,onAir:false},available,now)).toBeUndefined();
 expect(unavailableLosungTarget(state,()=>true,now)).toBeUndefined();
});
it('refreshes at Berlin midnight and cleans up both refresh timers',async()=>{
 vi.useFakeTimers();vi.setSystemTime(new Date('2026-11-30T22:59:59Z'));const reader=vi.fn(async()=>({snapshot:null,status:'unavailable' as const})),controller=new ExternalLoopController(reader),a=createServiceItem('losung',{sectionId:'pre'});
 const stop=startExternalLoopDemand(controller,[a]);await vi.advanceTimersByTimeAsync(0);expect(reader).toHaveBeenCalledTimes(1);await vi.advanceTimersByTimeAsync(1000);expect(reader).toHaveBeenCalledTimes(2);
 stop();controller.dispose();expect(vi.getTimerCount()).toBe(0);
});

import {losungEntryAt as entryAtV56} from '../../shared/losung';
it('keeps the last Losung entry at the end of the take instead of jumping back to the first',()=>{
 const make=(type:string,title:string)=>({type,title,text:'Text',reference:'Ps 1,1',translation:'',period:'',validUntil:Date.now()+86400000,teaching:null}) as any;
 const payload={kind:'losung',entries:[make('tag','Tageslosung'),make('monat','Monatsspruch')]} as any;
 expect(entryAtV56(payload,20,10_000_000).title).toBe('Monatsspruch');
});
