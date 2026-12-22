import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {act,cleanup,fireEvent,render,screen} from '@testing-library/react';
import {OrderOfService} from './App';
import {usePresentation} from './store';
import {usePreferences} from './preferences';

beforeEach(()=>{
 vi.stubGlobal('IntersectionObserver',class{observe(){}unobserve(){}disconnect(){}});vi.stubGlobal('ResizeObserver',class{observe(){}unobserve(){}disconnect(){}});
 usePreferences.setState({language:'de',germanRegion:null,orderOfServiceClick:'scroll',showTargetTimes:false});
 usePresentation.getState().newDocument('Ablauf','2026-12-27');
 for(const title of ['Lied 1','Lied 2','Gebet'])usePresentation.getState().addItem('content',{title,section:'',sectionId:'service',body:'Text'});
 usePresentation.setState({mode:'edit'});
});
afterEach(()=>{cleanup();vi.unstubAllGlobals();vi.restoreAllMocks()});
const ids=(...titles:string[])=>titles.map(title=>usePresentation.getState().items.find(item=>item.title===title)!.id);

it('shows a group header that collapses, selects all members and toggles the loop',async()=>{
 act(()=>usePresentation.getState().groupItems(ids('Lied 1','Lied 2')));
 render(<OrderOfService canEdit onTake={vi.fn()}/>);
 const header=screen.getByRole('group',{name:/^Gruppe /});
 expect(header.textContent).toContain('2 Elemente');
 fireEvent.click(header.querySelector('.service-group-title')!);
 expect(new Set(usePresentation.getState().selectedServiceItemIds)).toEqual(new Set(ids('Lied 1','Lied 2')));
 const loop=header.querySelector('.service-group-loop') as HTMLButtonElement;
 if(loop.getAttribute('aria-pressed')==='false')fireEvent.click(loop);
 expect(usePresentation.getState().items.find(item=>item.title==='Lied 1')!.metadata.groupLoop).toBe(true);
 const toggle=header.querySelector('.service-group-toggle') as HTMLButtonElement;
 act(()=>usePresentation.setState({selectedItemId:ids('Gebet')[0],selectedServiceItemIds:ids('Gebet')}));
 expect(toggle.getAttribute('aria-expanded')).toBe('true');fireEvent.click(toggle);
 expect(screen.queryByText('Lied 1')).toBeNull();expect(screen.getByText('Gebet')).toBeTruthy();
});

it('shows planned start times once target times are switched on',()=>{
 usePresentation.getState().updatePresentation({serviceTime:'10:00'});
 render(<OrderOfService canEdit onTake={vi.fn()}/>);
 expect(document.querySelector('.service-target')).toBeNull();
 fireEvent.click(screen.getByTitle('Zielzeiten anzeigen'));
 expect(usePreferences.getState().showTargetTimes).toBe(true);
 expect(document.querySelectorAll('.service-target').length).toBeGreaterThan(0);
 expect(document.querySelector('.service-target')!.textContent).toMatch(/10:00/);
});
