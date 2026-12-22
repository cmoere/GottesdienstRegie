import {useEffect,useMemo,useState} from 'react';
import {useI18n} from '../i18n';
import {loadBiblePassage,loadBibleTranslations,type BiblePassage,type BibleTranslation} from './provider';
import {parseBiblePassage,splitBiblePassage,versesInRange,type BibleSplitMode,type BiblePage} from './passages';
import {expandBibleReference} from '../../shared/bibleBooks';

export type BibleSlidesResult={reference:string;translationName:string;secondTranslationName?:string;layout:'columns'|'belowSmall';pages:{title:string;body:string;second?:string}[]};
/** Creates a Bible passage as an item: any translation, optionally a second one beside or below, split into slides
 *  by verse, by sentence or by length, with a preview of every slide before inserting. */
export function BiblePassageDialog({initialReference='',initialTranslation='luther1912',close,onCreate}:{initialReference?:string;initialTranslation?:string;close:()=>void;onCreate:(value:BibleSlidesResult)=>void}){
 const {tx}=useI18n();
 const [reference,setReference]=useState(initialReference||'Johannes 3,16–18'),[translations,setTranslations]=useState<BibleTranslation[]>([]);
 const [translation,setTranslation]=useState(initialTranslation),[second,setSecond]=useState(''),[layout,setLayout]=useState<'columns'|'belowSmall'>('columns');
 const [mode,setMode]=useState<BibleSplitMode>('length'),[maxChars,setMaxChars]=useState(320),[numbers,setNumbers]=useState(true);
 const [passages,setPassages]=useState<{first:BiblePassage;second?:BiblePassage}|null>(null),[loading,setLoading]=useState(false),[error,setError]=useState('');
 const parsed=useMemo(()=>parseBiblePassage(expandBibleReference(reference)),[reference]);
 useEffect(()=>{let active=true;void loadBibleTranslations().then(items=>{if(active&&items.length){setTranslations(items);if(!items.some(item=>item.id===translation))setTranslation(items[0].id)}});return()=>{active=false}},[]);
 useEffect(()=>{setPassages(null);setError('')},[reference,translation,second]);
 useEffect(()=>{const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();close()}};addEventListener('keydown',key);return()=>removeEventListener('keydown',key)},[close]);
 const load=async()=>{
  if(!parsed){setError(tx('Bitte eine Bibelstelle wie „Joh 3,16–18“ eingeben.'));return}
  setLoading(true);setError('');
  try{
   const request={book:parsed.bookId,bookLabel:parsed.bookName,chapter:parsed.chapter,fromVerse:parsed.fromVerse,toVerse:parsed.toVerse};
   const [first,other]=await Promise.all([loadBiblePassage({...request,translation}),second?loadBiblePassage({...request,translation:second}):Promise.resolve(undefined)]);
   setPassages({first,...(other?{second:other}:{})});
  }catch{setError(tx('Für diese Bibelstelle wurde kein Text gefunden oder der Bibeltextdienst ist nicht erreichbar.'))}
  finally{setLoading(false)}
 };
 const pages:BiblePage[]=useMemo(()=>passages?splitBiblePassage(passages.first.verses,mode,maxChars,numbers):[],[passages,mode,maxChars,numbers]);
 const nameOf=(id:string)=>translations.find(entry=>entry.id===id)?.name??id;
 const label=parsed?.label??reference;
 const result=():BibleSlidesResult=>({reference:label,translationName:passages?.first.translation||nameOf(translation),...(passages?.second?{secondTranslationName:passages.second.translation||nameOf(second)}:{}),layout,
  pages:pages.map((page,index)=>({title:pages.length>1?`${label} · ${index+1}`:label,body:page.text,...(passages?.second?{second:versesInRange(passages.second.verses,page.fromVerse,page.toVerse,numbers)}:{})}))});
 const options=translations.map(entry=><option key={entry.id} value={entry.id}>{entry.name}{entry.language?` · ${entry.language}`:''}</option>);
 return <div className="modal-backdrop bible-dialog-backdrop" onMouseDown={event=>event.target===event.currentTarget&&close()}>
  <section className="bible-text-dialog bible-passage-dialog" role="dialog" aria-modal="true" aria-labelledby="bible-passage-title">
   <header><div><small>{tx('ELEMENT')}</small><h2 id="bible-passage-title">{tx('Bibelstelle einfügen')}</h2></div><button onClick={close} aria-label={tx('Schließen')}>×</button></header>
   <div className="bible-dialog-body">
    <section className="bible-reference-fields">
     <label>{tx('Bibelstelle')}<input autoFocus value={reference} onChange={event=>setReference(event.target.value)} onKeyDown={event=>{if(event.key==='Enter')void load()}} placeholder={tx('z. B. Joh 3,16–18')}/></label>
     <small>{parsed?tx('Erkannt: {value1}',{value1:parsed.label}):tx('Noch keine gültige Bibelstelle')}</small>
     <label>{tx('Übersetzung')}<select value={translation} onChange={event=>setTranslation(event.target.value)}>{options}</select></label>
     <label>{tx('Zweite Übersetzung (optional)')}<select value={second} onChange={event=>setSecond(event.target.value)}><option value="">{tx('Keine')}</option>{options}</select></label>
     {second&&<label>{tx('Anordnung')}<select value={layout} onChange={event=>setLayout(event.target.value as 'columns'|'belowSmall')}><option value="columns">{tx('Nebeneinander')}</option><option value="belowSmall">{tx('Untereinander, zweite kleiner')}</option></select></label>}
     <label>{tx('Aufteilen')}<select value={mode} onChange={event=>setMode(event.target.value as BibleSplitMode)}><option value="verse">{tx('Ein Vers pro Folie')}</option><option value="sentence">{tx('Nach Sätzen')}</option><option value="length">{tx('Nach Länge')}</option></select></label>
     {mode!=='verse'&&<label>{tx('Höchstens Zeichen pro Folie')}<input type="number" min={80} max={1200} step={20} value={maxChars} onChange={event=>setMaxChars(Math.max(80,Math.min(1200,Number(event.target.value)||320)))}/></label>}
     <label><input type="checkbox" checked={numbers} onChange={event=>setNumbers(event.target.checked)}/> {tx('Versnummern anzeigen')}</label>
     <button className="primary" disabled={loading||!parsed} onClick={()=>void load()}>{loading?tx('TEXT WIRD GELADEN …'):tx('BIBELTEXT LADEN')}</button>
     {error&&<p className="bible-error" role="alert">{error}</p>}
    </section>
    <section className="bible-passage-preview bible-split-preview" aria-live="polite">
     <header><b>{tx('Vorschau der Folien')}</b>{pages.length>0&&<small>{tx('{value1} Folien',{value1:pages.length})}</small>}</header>
     {pages.length?<ol>{pages.map((page,index)=><li key={index} data-layout={passages?.second?layout:'single'}><div>{page.text}</div>{passages?.second&&<div className="bible-split-second">{versesInRange(passages.second.verses,page.fromVerse,page.toVerse,numbers)}</div>}</li>)}</ol>:<p className="bible-empty">{tx('Lade den Text, um die Aufteilung zu sehen.')}</p>}
    </section>
   </div>
   <footer><small>{tx('Die Folien lassen sich danach wie jedes Element bearbeiten.')}</small><div><button onClick={close}>{tx('ABBRECHEN')}</button><button className="primary" disabled={!pages.length} onClick={()=>onCreate(result())}>{tx('Als Element einfügen')}</button></div></footer>
  </section>
 </div>;
}
