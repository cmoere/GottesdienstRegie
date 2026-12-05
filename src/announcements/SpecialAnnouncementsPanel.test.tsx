import {afterEach,describe,it,expect,vi} from 'vitest';
import {cleanup,render,screen,fireEvent,waitFor} from '@testing-library/react';
import {SpecialAnnouncementsPanel} from './SpecialAnnouncementsPanel';
import {usePreferences} from '../preferences';
import type {SpecialAnnouncement} from './specialTexts';
const calls=vi.hoisted(()=>({start:vi.fn(async()=>{}),stop:vi.fn()}));
vi.mock('./AnnouncementTestRequests',()=>({startSpecialAnnouncement:calls.start,stopSpecialAnnouncement:calls.stop}));
afterEach(()=>{cleanup();vi.clearAllMocks()});
describe('special announcement controls',()=>{
 it('saves an authored text before it becomes available for playback',async()=>{
  usePreferences.setState({language:'de',germanRegion:null});const save=vi.fn(async(_value:SpecialAnnouncement[])=>{});
  const view=render(<SpecialAnnouncementsPanel value={[]} rows={[]} onSave={save} disabled={false}/>);
  fireEvent.change(screen.getByLabelText('Titel der Sonderansage'),{target:{value:'Begrüßung'}});
  fireEvent.change(screen.getByLabelText('Ansagetext'),{target:{value:'Bitte nehmen Sie Platz.'}});
  expect(screen.getByRole('button',{name:'Sonderansage abspielen'})).toBeDisabled();
  fireEvent.click(screen.getByRole('button',{name:'Sonderansage speichern'}));await waitFor(()=>expect(save).toHaveBeenCalledOnce());
  const library=save.mock.calls[0][0];expect(library[0]).toMatchObject({title:'Begrüßung',text:'Bitte nehmen Sie Platz.'});
  view.rerender(<SpecialAnnouncementsPanel value={library} rows={[]} onSave={save} disabled={false}/>);
  fireEvent.change(screen.getByLabelText('Gespeicherte Sonderansage oder Meldung'),{target:{value:`saved:${library[0].id}`}});
  fireEvent.click(screen.getByRole('button',{name:'Sonderansage abspielen'}));await waitFor(()=>expect(calls.start).toHaveBeenCalledWith({kind:'saved',id:library[0].id}));
 });
 it('supports approved messages with a readable preview and a visible playback error',async()=>{
  const text='Bitte verlassen Sie den Raum.';calls.start.mockRejectedValueOnce(Error('Es läuft bereits eine Durchsage.'));
  render(<SpecialAnnouncementsPanel value={[]} rows={[{id:'one',title:'Hinweis',text,revision:'1',priority:'normal'}]} onSave={async()=>{}} disabled={false}/>);
  fireEvent.change(screen.getByLabelText('Gespeicherte Sonderansage oder Meldung'),{target:{value:'message:one'}});
  expect(screen.getByText(text)).toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'Sonderansage abspielen'}));
  expect(await screen.findByRole('alert')).toHaveTextContent('Es läuft bereits eine Durchsage.');
 });
 it('does not claim a save when native storage fails',async()=>{
  render(<SpecialAnnouncementsPanel value={[]} rows={[]} onSave={async()=>{throw Error('Einstellungen konnten nicht gespeichert werden.')}} disabled={false}/>);
  fireEvent.change(screen.getByLabelText('Titel der Sonderansage'),{target:{value:'Test'}});fireEvent.change(screen.getByLabelText('Ansagetext'),{target:{value:'Bitte warten Sie.'}});
  fireEvent.click(screen.getByRole('button',{name:'Sonderansage speichern'}));expect(await screen.findByRole('alert')).toHaveTextContent('konnten nicht gespeichert');
  expect(screen.getByLabelText('Ansagetext')).toHaveValue('Bitte warten Sie.');
 });
});
 it('selects bilingual presets without playing or saving, and copies a template only on request',async()=>{
  usePreferences.setState({language:'de',germanRegion:null});const save=vi.fn(async()=>{});
  render(<SpecialAnnouncementsPanel value={[]} rows={[]} onSave={save} disabled={false}/>);
  fireEvent.change(screen.getByLabelText('Gespeicherte Sonderansage oder Meldung'),{target:{value:'preset:welcome'}});
  expect(screen.getByText(/Herzlich willkommen in unserer Gemeinde/)).toBeInTheDocument();expect(calls.start).not.toHaveBeenCalled();expect(save).not.toHaveBeenCalled();
  expect(screen.queryByLabelText('Sprache der Vorlage')).toBeNull();
  expect(screen.getByText(/Welcome to our church/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Sonderansage abspielen'}));await waitFor(()=>expect(calls.start).toHaveBeenCalledWith({kind:'preset',id:'welcome'}));
  fireEvent.click(screen.getByRole('button',{name:'Als eigene Sonderansage bearbeiten'}));expect(screen.getByLabelText('Ansagetext')).toHaveValue('Herzlich willkommen in unserer Gemeinde. Bitte nehmen Sie Platz. Unser Gottesdienst beginnt in Kürze.');expect(screen.getByLabelText('Englischer Ansagetext (optional)')).toHaveValue('Welcome to our church. Please take your seats. Our service will begin shortly.');expect(save).not.toHaveBeenCalled();
 });
