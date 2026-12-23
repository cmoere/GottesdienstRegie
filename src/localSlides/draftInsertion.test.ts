import {beforeEach,describe,it,expect} from 'vitest';
import {usePresentation,createServiceItem} from '../store';
import {buildDraftItem,insertDraftItem} from './draftInsertion';
describe('reviewed AI draft insertion',()=>{
 beforeEach(()=>usePresentation.getState().newDocument('Owned drafting test','2026-11-03'));
 it('builds editable real slide content without mutating a document, then inserts with one undo',()=>{
  const initial=usePresentation.getState(),before=initial.items.length;
  const item=buildDraftItem('Dankbarkeit',[{title:'Danke sagen',body:'Wem möchtest du heute danken?'}],'service','light');
  expect(usePresentation.getState().items).toHaveLength(before);
  expect(item.slides[0].elements.filter(e=>e.type==='text').map(e=>e.properties.text)).toEqual(['Danke sagen','Wem möchtest du heute danken?']);
  expect(insertDraftItem(item,initial.presentationId,'service')).toBe(true);
  expect(usePresentation.getState().items).toHaveLength(before+1);expect(usePresentation.getState().liveSlideId).toBe('');
  usePresentation.getState().undo();expect(usePresentation.getState().items).toHaveLength(before);
 });
 it('rejects a changed document and invalid section, including ON AIR',()=>{
  const initial=usePresentation.getState(),item=buildDraftItem('Thema',[{title:'Titel',body:'Text'}],'service','light');
  expect(insertDraftItem(item,'other','service')).toBe(false);expect(insertDraftItem(item,initial.presentationId,'missing')).toBe(false);
  usePresentation.setState({onAir:true});expect(insertDraftItem(item,'other','service')).toBe(false);
  expect(usePresentation.getState().liveSlideId).toBe('');
 });
 it('can preview temporarily empty edited fields but refuses their insertion',()=>{
  const state=usePresentation.getState();
  const item=buildDraftItem('Thema',[{title:'',body:'Text'}],'service','light');
  expect(item.slides[0].title).toBe('');expect(insertDraftItem(item,state.presentationId,'service')).toBe(false);
 });
});

import {DRAFT_LAYOUTS} from './draftInsertion';
it('offers nine fixed layouts, each with editable title and text',()=>{
 expect(DRAFT_LAYOUTS).toHaveLength(9);
 for(const layout of DRAFT_LAYOUTS){
  const item=buildDraftItem('Thema',[{title:'Titel',body:'Text'}] as any,'service',layout);
  const slide=item.slides[0];
  expect(slide.elements.filter(element=>element.type==='text').map(element=>element.properties.text),layout).toEqual(expect.arrayContaining(['Titel','Text']));
  expect(slide.background,layout).toMatch(/^#/);
 }
});

import {insertDraftItemResult} from './draftInsertion';
it('cleans edited text instead of rejecting it and names the reason when insertion is impossible',()=>{
 usePresentation.getState().newDocument('Test');const state=usePresentation.getState();
 const item=buildDraftItem('Hoffnung',[{title:'Hoffnung <3',body:'Gott ist treu -> heute\\tund morgen.'}],'service','light');
 item.slides[0].body+='\u0007';
 expect(insertDraftItemResult(item,state.presentationId,'service')).toBe('ok');
 const empty=buildDraftItem('Hoffnung',[{title:'Titel',body:'Text'}],'service','light');empty.slides[0].body='  ';
 expect(insertDraftItemResult(empty,state.presentationId,'service')).toBe('empty');
 expect(insertDraftItemResult(item,'andere','service')).toBe('presentation');
});
