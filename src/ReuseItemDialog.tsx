import {useEffect,useMemo,useRef,useState} from 'react';
import {useI18n} from './i18n';
import {usePresentation,type ServiceItem} from './store';
import {SlideRenderer} from './SlideRenderer';
import {isSystemLoopItem} from './postProgramSystemSlide';
import './reuseItems.css';

type Entry={key:string;item:ServiceItem;presentationTitle:string;date:string};
/** How many recent presentations are searched (newest first). */
export const REUSE_PRESENTATION_LIMIT=30;
const normalize=(value:string)=>value.toLocaleLowerCase('de').normalize('NFKD').replace(/\p{M}/gu,'').replaceAll('ß','ss');

/** Proclaim "Reuse Item": search elements of earlier presentations and insert a copy. */
export function ReuseItemDialog({sectionId,close}:{sectionId:string;close:()=>void}){
 const {tx}=useI18n(),currentId=usePresentation(state=>state.presentationId),anchorId=useRef(usePresentation.getState().selectedItemId);
 const [entries,setEntries]=useState<Entry[]>([]),[loaded,setLoaded]=useState(0),[total,setTotal]=useState(0),[query,setQuery]=useState(''),[error,setError]=useState(''),[done,setDone]=useState(false);
 useEffect(()=>{let active=true;void(async()=>{
  try{
   const list=((await window.desktop?.presentation.list())??[]).filter(entry=>entry.id!==currentId).sort((a,b)=>String((b as {date?:string}).date??'').localeCompare(String((a as {date?:string}).date??''))).slice(0,REUSE_PRESENTATION_LIMIT);
   if(!active)return;setTotal(list.length);
   for(const [index,entry] of list.entries()){
    const document=await window.desktop?.presentation.load(entry.id).catch(()=>null) as {title?:string;date?:string;items?:ServiceItem[]}|null;
    if(!active)return;
    const items=Array.isArray(document?.items)?document.items.filter(item=>item&&typeof item.title==='string'&&Array.isArray(item.slides)&&!isSystemLoopItem(item)):[];
    setEntries(current=>[...current,...items.map(item=>({key:`${entry.id}:${item.id}`,item,presentationTitle:String(document?.title??entry.title??''),date:String(document?.date??(entry as {date?:string}).date??'')}))]);
    setLoaded(index+1);
   }
  }catch{if(active)setError(tx('Die früheren Präsentationen konnten nicht geladen werden.'))}
  finally{if(active)setDone(true)}
 })();return()=>{active=false}},[currentId,tx]);
 const results=useMemo(()=>{const terms=normalize(query).trim().split(/\s+/).filter(Boolean),seen=new Set<string>();
  return entries.filter(entry=>terms.every(term=>normalize(`${entry.item.title} ${entry.presentationTitle}`).includes(term))).filter(entry=>{const key=normalize(entry.item.title)+'|'+entry.item.type;if(seen.has(key))return false;seen.add(key);return true}).slice(0,60)},[entries,query]);
 const insert=(entry:Entry)=>{const count=usePresentation.getState().insertReusedItems([entry.item],sectionId,anchorId.current);if(!count){setError(tx('Dieses Element passt nicht in den gewählten Bereich.'));return}close()};
 return <div className="reuse-backdrop" onPointerDown={event=>{if(event.target===event.currentTarget)close()}}>
  <div className="reuse-dialog" role="dialog" aria-modal="true" aria-labelledby="reuse-title" onKeyDown={event=>{if(event.key==='Escape'){event.stopPropagation();close()}}}>
   <header><h2 id="reuse-title">{tx('Element wiederverwenden')}</h2><button type="button" className="reuse-close" aria-label={tx('Schließen')} onClick={close}>×</button></header>
   <input type="search" autoFocus aria-label={tx('Elemente suchen')} placeholder={tx('Titel suchen, z. B. „Großer Gott“ oder „Begrüßung“')} value={query} onChange={event=>setQuery(event.target.value)}/>
   <p className="reuse-status" role="status">{done?tx('{value1} Elemente aus {value2} Präsentationen',{value1:String(entries.length),value2:String(total)}):tx('Präsentationen werden durchsucht … {value1} von {value2}',{value1:String(loaded),value2:String(total)})}</p>
   {error&&<p role="alert" className="reuse-error">{error}</p>}
   <ul className="reuse-results">
    {results.map(entry=><li key={entry.key}><button type="button" onClick={()=>insert(entry)}>
     <span className="reuse-thumb">{entry.item.slides[0]&&<SlideRenderer slide={entry.item.slides[0]} mode="thumbnail"/>}</span>
     <span className="reuse-copy"><b>{entry.item.title}</b><small>{entry.presentationTitle}{entry.date?` · ${entry.date}`:''} · {tx('{value1} Folien',{value1:String(entry.item.slides.length)})}</small></span>
    </button></li>)}
    {done&&!results.length&&<li className="reuse-empty">{tx('Keine passenden Elemente gefunden.')}</li>}
   </ul>
  </div>
 </div>;
}
