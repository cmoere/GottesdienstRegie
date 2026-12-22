import {usePresentation} from '../store';
import type {BibleSlidesResult} from './BiblePassageDialog';
/** Inserts a Bible passage as an item (after `afterItemId` when given). The second translation travels as the slide's
 *  translation, so the renderer places it beside or below exactly like bilingual songs. */
export function createBibleItem(result:BibleSlidesResult,sectionId:string,afterItemId?:string){
 const store=usePresentation.getState(),first=result.pages[0];if(!first)return;
 const translation=[result.translationName,result.secondTranslationName].filter(Boolean).join(' · ');
 store.addItem('bible',{title:result.reference,section:'',sectionId,body:first.body,metadata:{reference:result.reference,translation,...(result.secondTranslationName?{secondTranslation:result.secondTranslationName,bibleLayout:result.layout}:{})}});
 const itemId=usePresentation.getState().selectedItemId;
 const patch=(page:BibleSlidesResult['pages'][number])=>({title:page.title,body:page.body,...(page.second?{translation:{language:result.secondTranslationName??'',text:page.second},songTranslationMode:result.layout}:{})});
 usePresentation.getState().updateSlide(patch(first));
 for(const page of result.pages.slice(1)){usePresentation.getState().addSlide();usePresentation.getState().updateSlide(patch(page))}
 if(afterItemId&&afterItemId!==itemId){const current=usePresentation.getState(),after=current.items.find(item=>item.id===afterItemId);if(after)current.reorder(itemId,afterItemId,after.sectionId,'after')}
 usePresentation.getState().select(itemId,usePresentation.getState().items.find(item=>item.id===itemId)?.slides[0]?.id);
}
