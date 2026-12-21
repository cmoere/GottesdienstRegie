import {useLayoutEffect,useRef} from 'react';
import {losungEntryAt,losungPayloadCurrent,type LosungPayload} from '../../shared/losung';
import {UiIcon} from '../icons/UiIcon';
import {expandBibleReference,expandBibleReferencesInText} from '../../shared/bibleBooks';
import './styles.css';
export function LosungView({payload,durationSeconds,elapsed,staticPreview=false}:{payload:LosungPayload;durationSeconds:number;elapsed:number;staticPreview?:boolean}){
 const content=useRef<HTMLDivElement>(null),entry=losungEntryAt(payload,durationSeconds,elapsed),valid=losungPayloadCurrent(payload,Date.now());
 useLayoutEffect(()=>{
  const node=content.current;if(!node)return;let active=true;
  const fit=()=>{if(!active||!node.clientHeight)return;node.style.setProperty('--losung-scale','1');if(node.scrollHeight<=node.clientHeight+1)return;let low=.35,high=1;for(let i=0;i<8;i++){const middle=(low+high)/2;node.style.setProperty('--losung-scale',String(middle));if(node.scrollHeight>node.clientHeight+1)high=middle;else low=middle}node.style.setProperty('--losung-scale',String(low))};
  fit();const observer=typeof ResizeObserver==='function'?new ResizeObserver(fit):undefined;observer?.observe(node);void document.fonts?.ready.then(fit);
  return()=>{active=false;observer?.disconnect()};
 },[entry,valid,staticPreview]);
 if(!valid)return null;
 return <section className="losung-slide" aria-label={entry.title}>
  <header className="losung-heading"><span><UiIcon name="menu_book"/>{entry.title}</span>{payload.entries.length>1&&<small>{payload.entries.indexOf(entry)+1} / {payload.entries.length}</small>}</header>
  <div className="losung-content" ref={content}>
   <div className="losung-main"><blockquote>{expandBibleReferencesInText(entry.text)}</blockquote>{entry.reference&&<p className="losung-reference">{expandBibleReferencesInText(expandBibleReference(entry.reference))}</p>}{entry.translation&&<p className="losung-translation">{entry.translation}</p>}</div>
   {entry.teaching&&<div className="losung-teaching"><span>Lehrtext</span><blockquote>{expandBibleReferencesInText(entry.teaching.text)}</blockquote>{entry.teaching.reference&&<p className="losung-reference">{expandBibleReferencesInText(expandBibleReference(entry.teaching.reference))}</p>}{entry.teaching.translation&&<p className="losung-translation">{entry.teaching.translation}</p>}</div>}
  </div>
  <footer className="losung-source">Die Bibel</footer>
 </section>;
}
