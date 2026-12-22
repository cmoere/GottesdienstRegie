import {useMemo,useState} from 'react';
import {useI18n} from '../i18n';
import type {ServiceItem} from '../store';
import {findBibleReferences} from './passages';
import {BiblePassageDialog} from './BiblePassageDialog';
import {createBibleItem} from './createBibleItem';
import {DEFAULT_OSB_SETTINGS} from '../osb/settingsModel';

/** Bible references written in the slides or notes of an item ("Joh 3,16"); one click turns each into Bible slides
 *  right after this item. */
export function BibleReferenceChips({item,canEdit}:{item:ServiceItem;canEdit:boolean}){
 const {tx}=useI18n(),[open,setOpen]=useState<string|null>(null);
 const references=useMemo(()=>findBibleReferences([item.notes,...item.slides.flatMap(slide=>[slide.body,slide.notes,...slide.elements.filter(element=>element.type==='text').map(element=>String(element.properties.text??''))])].join('\n')).slice(0,12),[item]);
 if(item.type==='bible'||!references.length)return null;
 return <div className="bible-reference-chips" aria-label={tx('Bibelstellen im Text')}>
  <small>{tx('Bibelstellen im Text')}</small>
  {references.map(reference=><button type="button" key={reference.label} disabled={!canEdit} onClick={()=>setOpen(reference.label)} title={tx('Als Bibelfolien nach diesem Element einfügen')}>{reference.label} <span aria-hidden="true">→</span> {tx('Folie')}</button>)}
  {open&&<BiblePassageDialog initialReference={open} initialTranslation={DEFAULT_OSB_SETTINGS.defaultBibleTranslationId} close={()=>setOpen(null)} onCreate={value=>{createBibleItem(value,item.sectionId,item.id);setOpen(null)}}/>}
 </div>;
}
