import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {AddPopover} from './App';
import {usePreferences} from './preferences';
import {usePresentation} from './store';

afterEach(cleanup);

it('combines search with category filters and keeps matching labels whole',()=>{
  usePreferences.setState({language:'de',germanRegion:null,aiEnabled:true});
  usePresentation.getState().newDocument('Ablauf','2026-11-05');
  const close=vi.fn();
  render(<AddPopover close={close} targetSectionId="pre"/>);
  const search=screen.getByRole('searchbox',{name:'Elemente suchen'});
  expect(search).toHaveFocus();
  fireEvent.change(search,{target:{value:'folien KI'}});
  expect(screen.getByRole('button',{name:'Folien mit KI erstellen'})).toBeVisible();
  fireEvent.click(screen.getByRole('button',{name:/Loop-Elemente/i}));
  expect(screen.queryByRole('button',{name:'Folien mit KI erstellen'})).toBeNull();
  expect(screen.getByText('Keine passenden Elemente gefunden.')).toBeVisible();
  fireEvent.change(search,{target:{value:'fussball'}});
  expect(screen.getByRole('button',{name:'Fußball'})).toBeVisible();
  fireEvent.keyDown(search,{key:'Escape'});
  expect(close).toHaveBeenCalledOnce();
});

it('keeps old event search names discoverable through one entry and uses a single time form',()=>{
 usePreferences.setState({language:'de',germanRegion:null,aiEnabled:false});usePresentation.getState().newDocument('Ablauf');const close=vi.fn();render(<AddPopover close={close} targetSectionId="pre"/>);
 const search=screen.getByRole('searchbox',{name:'Elemente suchen'});
 for(const alias of ['Heute bei uns','Nächste Termine']){fireEvent.change(search,{target:{value:alias}});expect(screen.getByRole('button',{name:'Veranstaltungen'})).toBeVisible();expect(screen.queryByRole('button',{name:alias})).toBeNull()}
 fireEvent.change(search,{target:{value:'Timer'}});expect(screen.getAllByRole('button',{name:'Timer / Countdown'})).toHaveLength(1);fireEvent.click(screen.getByRole('button',{name:'Timer / Countdown'}));
 expect(screen.getByRole('dialog',{name:'Timer / Countdown'})).toBeVisible();const before=usePresentation.getState().items;
 fireEvent.click(screen.getByRole('button',{name:'Abbrechen'}));expect(usePresentation.getState().items).toBe(before);expect(close).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'Timer / Countdown'}));fireEvent.change(screen.getByLabelText('Dauer'),{target:{value:'01:30'}});fireEvent.click(screen.getByRole('button',{name:'Hinzufügen'}));expect(close).toHaveBeenCalledOnce();const state=usePresentation.getState();expect(state.items.find(i=>i.id===state.selectedItemId)?.plannedDuration).toBe(90000);
});

it('finds the shared time entry in the loop filter and routes it to the pre program',()=>{
 usePreferences.setState({language:'de',germanRegion:null,aiEnabled:false});usePresentation.getState().newDocument('Ablauf');render(<AddPopover close={vi.fn()} targetSectionId="service"/>);
 fireEvent.click(screen.getByRole('button',{name:'Loop-Elemente'}));fireEvent.click(screen.getByRole('button',{name:'Timer / Countdown'}));fireEvent.change(screen.getByRole('combobox',{name:'Ansicht'}),{target:{value:'timer'}});expect(screen.queryByLabelText('Endtext')).toBeNull();fireEvent.click(screen.getByRole('button',{name:'Hinzufügen'}));const s=usePresentation.getState(),item=s.items.find(i=>i.id===s.selectedItemId)!;expect(item).toMatchObject({type:'timer',sectionId:'pre',itemCategory:'loop',plannedDuration:300000});
});

it('lists Meldungen under „Gottesdienst & allgemein“ and adds one fixed message to the service',()=>{
 usePreferences.setState({language:'de',germanRegion:null,aiEnabled:false});usePresentation.getState().newDocument('Ablauf');const close=vi.fn();render(<AddPopover close={close} targetSectionId="service"/>);
 fireEvent.click(screen.getByRole('button',{name:'Gottesdienst & allgemein'}));
 const group=document.querySelector('.add-popover-standard-group') as HTMLElement;
 expect(group.textContent).toContain('Meldungen');expect(screen.getAllByRole('button',{name:'Meldungen'})).toHaveLength(1);
 fireEvent.click(screen.getByRole('button',{name:'Meldungen'}));
 const s=usePresentation.getState(),item=s.items.find(i=>i.id===s.selectedItemId)!;expect(item).toMatchObject({type:'announcement',sectionId:'service'});
});

it('shows Meldungen only once in „Alle“',()=>{
 usePreferences.setState({language:'de',germanRegion:null,aiEnabled:false});usePresentation.getState().newDocument('Ablauf');
 render(<AddPopover close={vi.fn()} targetSectionId="service"/>);expect(screen.getAllByRole('button',{name:'Meldungen'})).toHaveLength(1);cleanup();
 render(<AddPopover close={vi.fn()} targetSectionId="pre"/>);expect(screen.getAllByRole('button',{name:'Meldungen'})).toHaveLength(1);
});

it('keeps the notice slides out of the add menu (they live in the media library)',()=>{
 usePreferences.setState({language:'de',germanRegion:null,aiEnabled:false});usePresentation.getState().newDocument('Ablauf');
 render(<AddPopover close={vi.fn()} targetSectionId="service"/>);expect(screen.queryByRole('button',{name:'Hinweisfolien'})).toBeNull();
});
