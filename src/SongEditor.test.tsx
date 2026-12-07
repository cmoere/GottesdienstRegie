import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {afterEach,expect,it} from 'vitest';
import {SongEditor} from './ProductionWorkspace';
import {usePreferences} from './preferences';
import {readSong,songPatch} from './songStructure';
import {createServiceItem,usePresentation} from './store';

afterEach(cleanup);

it('moves and repeats sections, then edits the shared lyric from the running order',()=>{
  usePreferences.setState({language:'de',germanRegion:null});
  const state=usePresentation.getState();
  state.newDocument('Songtest','2026-11-05');
  const item=createServiceItem('song',{title:'Gemeinsam singen',sectionId:'service'});
  const verse={id:'verse',label:'Strophe 1',slides:[{...item.slides[0],id:'verse-page',body:'Erste Zeile'}]};
  const chorus={id:'chorus',label:'Refrain',slides:[{...item.slides[0],id:'chorus-page',body:'Gemeinsam singen'}]};
  const edited={...item,...songPatch(item,{sections:[verse,chorus],order:['verse','chorus']})};
  usePresentation.setState({items:[edited],selectedItemId:item.id,selectedSlideId:edited.slides[0].id});
  function Editor(){
    const song=usePresentation(current=>current.items.find(entry=>entry.id===item.id)!);
    return <SongEditor item={song} canEdit/>;
  }
  render(<Editor/>);
  fireEvent.click(screen.getByRole('button',{name:/Ablauf bearbeiten/}));
  fireEvent.click(screen.getAllByRole('button',{name:'Nach rechts verschieben'})[0]);
  fireEvent.click(screen.getAllByRole('button',{name:/^Wiederholen$/})[0]);
  fireEvent.click(screen.getByRole('button',{name:'2. Refrain'}));
  const field=screen.getAllByRole<HTMLTextAreaElement>('textbox',{name:'Text'})
    .find(textarea=>textarea.value==='Gemeinsam singen')!;
  expect(field).toHaveFocus();
  fireEvent.change(field,{target:{value:'Wir singen gemeinsam'}});
  const song=usePresentation.getState().items.find(entry=>entry.id===item.id)!;
  expect(readSong(song).order).toEqual(['chorus','chorus','verse']);
  expect(song.slides.map(slide=>slide.body)).toEqual(['Wir singen gemeinsam','Wir singen gemeinsam','Erste Zeile']);
});
import {parseLyricSheet,songSectionKind} from './songStructure';
it('parses a pasted song with headings, repeated chorus and an implicit verse order',()=>{
 const parsed=parseLyricSheet('[Strophe 1]\nErste Zeile\nZweite Zeile\n\nRefrain:\nHalleluja\n\n[Strophe 2]\nNoch eine\n\nRefrain:\n\nBridge\nHoch\n\n[Refrain]');
 expect(parsed.sections.map(section=>section.label)).toEqual(['Strophe 1','Refrain','Strophe 2','Bridge']);
 expect(parsed.order).toEqual(['strophe 1','refrain','strophe 2','refrain','bridge','refrain']);
 expect(parseLyricSheet('Eins\nzwei\n\nDrei').sections.map(section=>section.label)).toEqual(['Strophe 1','Strophe 2']);
 expect(['V1','Chorus 2','Pre-Chorus','Brücke','Intro'].map(songSectionKind)).toEqual(['verse','chorus','prechorus','bridge','intro']);
});
it('replaces the lyrics from a pasted text in the song editor',()=>{
 usePreferences.setState({language:'de',germanRegion:null});
 usePresentation.getState().newDocument('Songtest','2026-11-05');
 const item=createServiceItem('song',{title:'Gemeinsam singen',sectionId:'service'});
 usePresentation.setState({items:[item],selectedItemId:item.id,selectedSlideId:item.slides[0].id});
 function Editor(){const song=usePresentation(current=>current.items.find(entry=>entry.id===item.id)!);return <SongEditor item={song} canEdit/>}
 const confirm=window.confirm;window.confirm=()=>true;
 try{render(<Editor/>);fireEvent.click(screen.getByRole('button',{name:'Liedtext einfügen'}));
  fireEvent.change(screen.getByRole('textbox',{name:'Liedtext'}),{target:{value:'V1:\nGott ist gut\n\nC:\nHalleluja\n\nV2:\nEr ist treu\n\nC:'}});
  fireEvent.click(screen.getByRole('button',{name:'Abschnitte übernehmen'}));
  const song=usePresentation.getState().items.find(entry=>entry.id===item.id)!;
  expect(readSong(song).sections.map(section=>section.label)).toEqual(['V1','C','V2']);expect(song.slides.map(slide=>slide.body)).toEqual(['Gott ist gut','Halleluja','Er ist treu','Halleluja']);
 }finally{window.confirm=confirm}
});
