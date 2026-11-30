import {afterEach,it,expect,vi} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {SermonView} from './SermonView';
import {SermonDesigner} from './SermonDesigner';
import {getAddElementGroups} from '../addElementCatalog';
import {canInsertItemType} from '../itemPlacementPolicy';
import {createServiceItem,usePresentation} from '../store';
import {usePreferences} from '../preferences';
import {createLoopItem} from '../loopItemFactory';
import {buildSermonSlots} from '../../shared/sermons';
const saved=usePresentation.getState(),prefs=usePreferences.getState(),now=Date.parse('2026-11-29T14:00:00Z');
afterEach(()=>{cleanup();usePresentation.setState(saved,true);usePreferences.setState(prefs,true);vi.useRealTimers()});
it('offers an optional loop element only for pre/post, not service/warmup',()=>{
 expect(getAddElementGroups(null)[1].entries.find(e=>e.type==='sermons')).toBeTruthy();
 expect(canInsertItemType('sermons',{id:'pre',title:'Pre',order:0})).toBe(true);
 expect(canInsertItemType('sermons',{id:'post',title:'Post',order:0})).toBe(true);
 expect(canInsertItemType('sermons',{id:'service',title:'Service',order:0,supportsLoopItems:true})).toBe(false);
 expect(canInsertItemType('sermons',{id:'warmup',title:'Ankommen',order:0})).toBe(false);
 expect(createLoopItem('sermons','pre').durationMs).toBe(60000);
});
it('renders public details, placeholders and optional fields cleanly in both designs',()=>{
 const slots=buildSermonSlots({a:{title:'Hoffnung trägt',date:'2026-11-29',status:'published',type:'predigt',prediger:[{first:'Anna'}],bibelstelle:'Psalm 23'}},{},now,2);
 const view=render(<SermonView slots={slots} state="ready" layout="single" page={0}/>);
 expect(screen.getByText('Hoffnung trägt')).toBeInTheDocument();expect(screen.getByText('Anna')).toBeInTheDocument();expect(screen.getByText('Psalm 23')).toBeInTheDocument();
 view.rerender(<SermonView slots={slots} state="ready" layout="overview" page={0}/>);
 expect(screen.getByText('Diese Predigt ist nicht öffentlich verfügbar.')).toBeInTheDocument();expect(screen.getAllByRole('article')).toHaveLength(2);
 view.rerender(<SermonView slots={[]} state="error" layout="single" page={0}/>);
 expect(screen.getByText(/konnten nicht geladen/)).toBeInTheDocument();expect(screen.queryByText('Diese Predigt ist nicht öffentlich verfügbar.')).toBeNull();
});
it('saves layout/count/duration independently per element',()=>{
 usePreferences.setState({language:'de',germanRegion:null});
 const a=createServiceItem('sermons',{title:'Predigten',sectionId:'pre'}),b=createServiceItem('sermons',{title:'Predigten',sectionId:'post'});
 usePresentation.setState({items:[a,b],selectedItemId:a.id,selectedSlideId:a.slides[0].id});render(<SermonDesigner item={a} canEdit/>);
 fireEvent.change(screen.getByLabelText('Ansicht'),{target:{value:'overview'}});
 expect(usePresentation.getState().items.find(i=>i.id===a.id)?.metadata.sermonLayout).toBe('overview');expect(usePresentation.getState().items.find(i=>i.id===b.id)?.metadata.sermonLayout).toBe('single');
 fireEvent.change(screen.getByLabelText('Letzte Predigttermine'),{target:{value:'8'}});
 expect(usePresentation.getState().items[0].metadata.sermonCount).toBe(8);
 fireEvent.change(screen.getByLabelText('Anzeigedauer (Sekunden)'),{target:{value:'90'}});expect(usePresentation.getState().items[0].plannedDuration).toBe(90000);
});
it('keeps the normal duration control and rendered loop settings in agreement',()=>{
 const item=createServiceItem('sermons',{sectionId:'pre'});
 item.slides[0].elements=[{...item.slides[0].elements[0],type:'loop',properties:{loopType:'sermons',durationMs:60000}}];
 usePresentation.setState({items:[item]});usePresentation.getState().updateItem(item.id,{plannedDuration:90000});
 const saved=usePresentation.getState().items.find(i=>i.id===item.id)!;
 expect(saved.slides[0].elements[0].properties.durationMs).toBe(90000);expect(saved.timing.slideDurationSeconds).toBe(90);
});
