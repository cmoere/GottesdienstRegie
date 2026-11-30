import {afterEach,it,expect,vi} from 'vitest';
import {render,cleanup,screen,act} from '@testing-library/react';
import type {SermonSnapshot} from '../../shared/sermons';
import {SermonElement} from './SermonElement';
afterEach(()=>{cleanup();delete window.desktop;vi.useRealTimers()});
it('shares one native subscription, ignores late older snapshots and synchronizes rotation by the supplied live start',async()=>{
 vi.useFakeTimers();vi.setSystemTime(60000);let push!:(value:SermonSnapshot)=>void;let resolve!:(value:SermonSnapshot)=>void;
 const stop=vi.fn(),read=vi.fn(()=>new Promise<SermonSnapshot>(r=>{resolve=r})),onSermons=vi.fn(cb=>{push=cb;return stop});
 window.desktop={community:{sermons:read,onSermons}} as unknown as Window['desktop'];
 const properties={sermonCount:2,sermonLayout:'single',durationMs:30000};
 render(<><SermonElement properties={properties} startedAtMs={60000}/><SermonElement properties={properties} startedAtMs={60000}/></>);
 expect(read).toHaveBeenCalledTimes(1);expect(onSermons).toHaveBeenCalledTimes(1);
 const ready:SermonSnapshot={revision:2,state:'ready',nextRefreshAt:120000,slots:[{date:'2026-11-29',sermon:{id:'a',title:'Erste Predigt',speakers:'',photos:[],passage:'',series:[],isNew:true}},{date:'2026-11-22',sermon:null}]};
 await act(async()=>{push(ready);resolve({revision:0,state:'loading',slots:[],nextRefreshAt:0})});
 expect(screen.getAllByText('Erste Predigt')).toHaveLength(2);
 act(()=>vi.advanceTimersByTime(15000));expect(screen.getAllByText('Diese Predigt ist nicht öffentlich verfügbar.')).toHaveLength(2);
 cleanup();expect(stop).toHaveBeenCalledTimes(1);expect(vi.getTimerCount()).toBe(0);
});
