import {it,expect} from 'vitest';
import {createServiceItem} from './store';
import {ensurePostProgramSystemSlide} from './postProgramSystemSlide';
import {postProgramCandidates,unavailablePostProgramTarget} from './postProgramNavigation';
it('includes ordinary authored post slides after the system page',()=>{
 const content=createServiceItem('content',{id:'thanks',sectionId:'post'});
 const items=ensurePostProgramSystemSlide([content]);
 expect(postProgramCandidates(items,true).map(i=>i.id)).toEqual(['system-post-program-room-notice','system-post-program-events','thanks']);
 expect(postProgramCandidates(items,false).map(i=>i.id)).toEqual(['system-post-program-events','thanks']);
 expect(unavailablePostProgramTarget(items)?.itemId).toBe('system-post-program-events');
});
it('falls back to the fixed „Veranstaltungen“, else the final service slide, when no room notice is available',()=>{
 const service=createServiceItem('content',{id:'last',sectionId:'service'});
 expect(unavailablePostProgramTarget(ensurePostProgramSystemSlide([service]))?.itemId).toBe('system-post-program-events');
 const noEvents=(item:{id:string})=>item.id!=='system-post-program-events';
 expect(unavailablePostProgramTarget(ensurePostProgramSystemSlide([service]),noEvents)?.itemId).toBe('last');
 expect(unavailablePostProgramTarget(ensurePostProgramSystemSlide([]),noEvents)).toBeUndefined();
});
it('does not select an empty announcement as a room-notice fallback',()=>{
 const message=createServiceItem('announcement',{id:'empty-message',sectionId:'post',itemCategory:'loop'});
 expect(unavailablePostProgramTarget(ensurePostProgramSystemSlide([message]),()=>false)).toBeUndefined();
});
