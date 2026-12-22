import {act,cleanup,fireEvent,render,screen} from '@testing-library/react';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {ReuseItemDialog} from './ReuseItemDialog';
import {createServiceItem,usePresentation} from './store';
import {usePreferences} from './preferences';

beforeEach(()=>{usePreferences.setState({language:'de',germanRegion:null});usePresentation.getState().newDocument('Heute','2026-12-27')});
afterEach(()=>{cleanup();delete (window as {desktop?:unknown}).desktop});
it('searches earlier presentations, removes duplicates and inserts a copy',async()=>{
 const creed=(id:string)=>createServiceItem('content',{id,title:'Glaubensbekenntnis',sectionId:'service',order:0});
 const docs:Record<string,unknown>={old1:{title:'Advent 1',date:'2026-11-29',items:[creed('c1'),createServiceItem('content',{id:'g',title:'Begrüßung',sectionId:'service',order:1})]},old2:{title:'Advent 2',date:'2026-12-06',items:[creed('c2')]}};
 (window as {desktop?:unknown}).desktop={presentation:{list:vi.fn(async()=>[{id:'old1',title:'Advent 1',date:'2026-11-29'},{id:'old2',title:'Advent 2',date:'2026-12-06'}]),load:vi.fn(async(id:string)=>docs[id])}};
 const close=vi.fn();
 await act(async()=>{render(<ReuseItemDialog sectionId="service" close={close}/>)});
 await act(async()=>{await new Promise(resolve=>setTimeout(resolve,0))});
 expect(screen.getByRole('status').textContent).toBe('3 Elemente aus 2 Präsentationen');
 fireEvent.change(screen.getByRole('searchbox',{name:'Elemente suchen'}),{target:{value:'glaubens'}});
 const hits=screen.getAllByRole('button').filter(button=>button.textContent?.includes('Glaubensbekenntnis'));
 expect(hits).toHaveLength(1);expect(hits[0].textContent).toContain('Advent 2');
 fireEvent.click(hits[0]);
 expect(close).toHaveBeenCalled();
 expect(usePresentation.getState().items.some(item=>item.title==='Glaubensbekenntnis'&&item.id!=='c2')).toBe(true);
});
