import {act,renderHook} from '@testing-library/react';import {expect,it,vi} from 'vitest';
const runtime={events:[] as any[],listeners:new Set<()=>void>()};
vi.mock('./community/communityRuntime',()=>({getCommunityRuntimeSnapshot:()=>({events:[...runtime.events]}),subscribeCommunityRuntime:(listener:()=>void)=>{runtime.listeners.add(listener);return()=>runtime.listeners.delete(listener)}}));
vi.mock('./events',()=>({getChurchEvent:async()=>null}));
import {useLinkedChurchEvent} from './useLinkedChurchEvent';
it('finds the linked event once the community events arrive later and keeps it while they are briefly empty',async()=>{
 const {result}=renderHook(()=>useLinkedChurchEvent('event-1'));await act(async()=>{});expect(result.current[0]).toBeNull();
 runtime.events=[{eventKey:'event-1',titel:'Gottesdienst'}];act(()=>runtime.listeners.forEach(listener=>listener()));expect(result.current[0]?.titel).toBe('Gottesdienst');
 runtime.events=[];await act(async()=>{runtime.listeners.forEach(listener=>listener())});expect(result.current[0]?.titel).toBe('Gottesdienst');
});
