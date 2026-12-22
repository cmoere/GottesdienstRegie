import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {act,cleanup,fireEvent,render,screen} from '@testing-library/react';
import {OrderOfService} from './App';
import {usePresentation} from './store';
import {usePreferences} from './preferences';

const titles=['Begrüßung','Lied','Lesung','Predigt'];
beforeEach(()=>{
 vi.stubGlobal('IntersectionObserver',class{observe(){}unobserve(){}disconnect(){}});vi.stubGlobal('ResizeObserver',class{observe(){}unobserve(){}disconnect(){}});
 usePreferences.setState({language:'de',germanRegion:null,orderOfServiceClick:'scroll'});
 const s=usePresentation.getState();s.newDocument('Ablauf','2026-12-27');
 for(const title of titles)usePresentation.getState().addItem('content',{title,section:'',sectionId:'service',body:'Text'});
 usePresentation.setState({mode:'preview'});
});
afterEach(()=>{cleanup();vi.unstubAllGlobals();vi.restoreAllMocks();act(()=>usePresentation.getState().setOnAir?.(false))});
const row=(title:string)=>screen.getByText(title).closest('.service-item') as HTMLElement;
const item=(title:string)=>usePresentation.getState().items.find(entry=>entry.title===title)!;

it('only jumps to an element on a single click while ON AIR, like Proclaim, and presents it on double-click',()=>{
 const onTake=vi.fn();act(()=>usePresentation.getState().setOnAir(true));const goLive=vi.spyOn(usePresentation.getState(),'goLive');
 render(<OrderOfService canEdit onTake={onTake}/>);
 fireEvent.click(row('Predigt'),{detail:1});
 expect(goLive).not.toHaveBeenCalled();expect(usePresentation.getState()).toMatchObject({selectedItemId:item('Predigt').id,previewItemId:item('Predigt').id});
 fireEvent.doubleClick(row('Predigt'));expect(goLive).toHaveBeenCalledWith(item('Predigt').id,item('Predigt').slides[0].id);
});

it('keeps the old behaviour as a setting: a single click shows the first slide at once',()=>{
 usePreferences.getState().setOrderOfServiceClick('present');act(()=>usePresentation.getState().setOnAir(true));const goLive=vi.spyOn(usePresentation.getState(),'goLive');
 render(<OrderOfService canEdit onTake={vi.fn()}/>);fireEvent.click(row('Lesung'),{detail:1});
 expect(goLive).toHaveBeenCalledWith(item('Lesung').id,item('Lesung').slides[0].id);
});

it('selects a range with Shift+click',()=>{
 render(<OrderOfService canEdit onTake={vi.fn()}/>);
 fireEvent.click(row('Begrüßung'),{detail:1});fireEvent.click(row('Lesung'),{detail:1,shiftKey:true});
 expect(usePresentation.getState().selectedServiceItemIds).toEqual(['Begrüßung','Lied','Lesung'].map(title=>item(title).id));
});

it('renames an element by double-clicking its title, but not while presenting ON AIR',()=>{
 usePresentation.setState({mode:'edit'});const view=render(<OrderOfService canEdit onTake={vi.fn()}/>);
 fireEvent.doubleClick(screen.getByText('Lied'));const input=screen.getByRole('textbox',{name:'Titel'});
 fireEvent.change(input,{target:{value:'Großer Gott, wir loben dich'}});fireEvent.keyDown(input,{key:'Enter'});
 expect(item('Großer Gott, wir loben dich')).toBeTruthy();
 view.unmount();act(()=>{usePresentation.getState().setOnAir(true);usePresentation.setState({mode:'preview'})});
 render(<OrderOfService canEdit onTake={vi.fn()}/>);fireEvent.doubleClick(screen.getByText('Predigt'));
 expect(screen.queryByRole('textbox',{name:'Titel'})).toBeNull();
});
