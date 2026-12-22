import {describe,expect,it} from 'vitest';
import {NOTICE_DESIGNS,NOTICE_TOPICS,buildNoticeItem,designNotice} from './noticeSlides';
import {shapeByKind} from './shapeCatalog';

describe('notice slides',()=>{
 it('offer three notices with 15 distinct designs each',()=>{
  expect(NOTICE_TOPICS.map(topic=>topic.id)).toEqual(['phone','smoking','alcohol']);
  expect(NOTICE_DESIGNS).toHaveLength(15);expect(new Set(NOTICE_DESIGNS.map(design=>design.id)).size).toBe(15);
  for(const topic of NOTICE_TOPICS){
   const signatures=NOTICE_DESIGNS.map(design=>{const slide=designNotice(topic.id,design.id);return JSON.stringify([slide.background,slide.elements.map(element=>[element.type,element.x,element.y,element.width,element.properties.fill])])});
   expect(new Set(signatures).size).toBe(15);
  }
 });
 it('keep every part on the slide, use library icons and show the notice text',()=>{
  for(const topic of NOTICE_TOPICS)for(const design of NOTICE_DESIGNS){
   const {elements}=designNotice(topic.id,design.id);
   const texts=elements.filter(element=>element.type==='text').map(element=>String(element.properties.text).toLocaleLowerCase('de-DE'));
   expect(texts.some(text=>text===topic.title.toLocaleLowerCase('de-DE'))).toBe(true);
   for(const element of elements){
    if(design.id!=='watermark'){expect(element.x).toBeGreaterThanOrEqual(0);expect(element.y).toBeGreaterThanOrEqual(0);expect(element.x+element.width).toBeLessThanOrEqual(1920);expect(element.y+element.height).toBeLessThanOrEqual(1080)}
    if(element.type==='shape'&&String(element.properties.shapeKind).startsWith('icon-'))expect(shapeByKind(String(element.properties.shapeKind)).kind).toBe(element.properties.shapeKind);
   }
  }
 });
 it('mark prohibitions with the prohibition sign, but phones only with a muted-sound badge',()=>{
  const kinds=(topic:'phone'|'smoking'|'alcohol')=>designNotice(topic,'sign').elements.map(element=>element.properties.shapeKind);
  expect(kinds('phone')).toContain('icon-volume-x');expect(kinds('phone')).not.toContain('icon-ban');
  expect(kinds('smoking')).toEqual(expect.arrayContaining(['icon-cigarette','icon-cannabis','icon-ban']));
  expect(kinds('alcohol')).toEqual(expect.arrayContaining(['icon-wine','icon-syringe','icon-ban']));
 });
 it('builds an editable content item with one slide',()=>{
  const item=buildNoticeItem('smoking','signal','pre');
  expect(item).toMatchObject({type:'content',sectionId:'pre',title:'Rauchen und Cannabis verboten',metadata:{noticeTopic:'smoking',noticeDesign:'signal'}});
  expect(item.slides).toHaveLength(1);expect(item.slides[0]).toMatchObject({title:'Rauchen und Cannabis verboten',background:'#ffd23f'});
 });
});

describe('inserting from the media library',()=>{
 it('adds the notice after the selected element of the target section',async()=>{
  const {usePresentation}=await import('./store');const {insertNoticeSlide}=await import('./noticeSlides');
  usePresentation.getState().newDocument('Ablauf');
  expect(insertNoticeSlide('phone','calm','pre')).toBe(true);
  const s=usePresentation.getState(),item=s.items.find(i=>i.id===s.selectedItemId)!;
  expect(item).toMatchObject({type:'content',sectionId:'pre',title:'Handy lautlos',metadata:{noticeTopic:'phone',noticeDesign:'calm'}});
  expect(insertNoticeSlide('phone','calm','missing-section')).toBe(false);
 });
});
