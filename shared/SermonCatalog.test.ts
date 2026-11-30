import {afterEach,it,expect,vi} from 'vitest';
import {SermonCatalog,type SermonSource} from './SermonCatalog';
afterEach(()=>vi.useRealTimers());
it('shares a source, emits only projected records, updates at publication/expiry and disposes timers',()=>{
 vi.useFakeTimers();vi.setSystemTime(new Date('2026-11-29T13:00:00Z'));
 let receive!:(path:'predigten'|'series',value:unknown)=>void;const stop=vi.fn();
 const source:SermonSource=(next)=>{receive=next;return stop};const catalog=new SermonCatalog(source);const notify=vi.fn();
 const dispose=catalog.subscribe(notify);catalog.start();catalog.start();receive('series',{});
 receive('predigten',{secret:{title:'Secret',status:'draft',date:'2026-11-29',type:'predigt'},a:{title:'Public',type:'sermon',status:'published',date:'2026-11-29',publishAt:Date.now()+1000,expiresAt:Date.now()+2000}});
 expect(JSON.stringify(catalog.read())).not.toContain('Secret');expect(catalog.read().slots[0].sermon).toBeNull();
 vi.advanceTimersByTime(1000);expect(catalog.read().slots[0].sermon?.title).toBe('Public');
 vi.advanceTimersByTime(1000);expect(catalog.read().slots[0].sermon).toBeNull();
 dispose();catalog.dispose();expect(stop).toHaveBeenCalledTimes(1);expect(vi.getTimerCount()).toBe(0);
});
it('fails closed if either Firebase read is denied',()=>{
 let fail!:()=>void,receive!:(path:'predigten'|'series',value:unknown)=>void;const catalog=new SermonCatalog((next,error)=>{receive=next;fail=error;next('predigten',{});next('series',{});return()=>{}});catalog.start();fail();expect(catalog.read()).toMatchObject({state:'error',slots:[]});receive('predigten',{});expect(catalog.read()).toMatchObject({state:'error',slots:[]});catalog.dispose();
});
it('shows a recoverable error instead of an endless loading indicator offline',()=>{
 vi.useFakeTimers();let receive!:(path:'predigten'|'series',value:unknown)=>void;
 const catalog=new SermonCatalog(next=>{receive=next;return()=>{}});catalog.start();receive('series',{});
 vi.advanceTimersByTime(15000);expect(catalog.read().state).toBe('error');
 receive('predigten',{});expect(catalog.read().state).toBe('ready');catalog.dispose();
});
