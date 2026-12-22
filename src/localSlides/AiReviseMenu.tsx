import {useState} from 'react';
import {useI18n} from '../i18n';
import {usePresentation,type ServiceItem,type Slide} from '../store';
import type {ReviseInstruction} from '../../shared/localSlideDraft';
import {AiThinking,useAiProgress} from './AiThinking';

/** "Mit KI überarbeiten" in the slide editor: shorten, plain language, question, spelling, festive tone or an English
 *  second language shown smaller below. Runs on this computer with the local text model. */
export function AiReviseMenu({item,slide,canEdit}:{item:ServiceItem;slide:Slide;canEdit:boolean}){
 const {tx}=useI18n(),api=window.desktop?.localSlides,[open,setOpen]=useState(false),[busy,setBusy]=useState<ReviseInstruction|null>(null),[message,setMessage]=useState('');
 const progress=useAiProgress(busy!==null);
 if(!api?.revise||!['content','announcement','bible'].includes(item.type))return null;
 const titleElement=slide.elements.find(element=>element.type==='text'&&element.properties.contentRole==='title');
 const bodyElement=slide.elements.find(element=>element.type==='text'&&element.properties.contentRole==='body')??slide.elements.find(element=>element.type==='text'&&element!==titleElement);
 const title=String(titleElement?.properties.text??slide.title??'').trim(),body=String(bodyElement?.properties.text??slide.body??'').trim();
 const actions:[ReviseInstruction,string][]=[['shorter',tx('Kürzen')],['simpler',tx('In einfache Sprache')],['question',tx('Als Frage formulieren')],['spelling',tx('Rechtschreibung korrigieren')],['festive',tx('Feierlicher')],['english',tx('Englische Zweitsprache')]];
 const run=async(instruction:ReviseInstruction)=>{
  if(!body||busy)return;setBusy(instruction);setMessage('');
  try{
   const status=await api.status();if(status.state!=='ready'){setMessage(tx('Das Textmodell ist noch nicht heruntergeladen (Einstellungen → KI).'));return}
   const result=await api.revise!({revise:true,title:title||item.title,body,instruction,topic:item.title});
   const store=usePresentation.getState();
   if(instruction==='english'){store.updateSlide({translation:{language:'English',text:result.body},songTranslationMode:'belowSmall'});setMessage(tx('Englische Zweitsprache hinzugefügt.'));}
   else{
    if(titleElement&&result.title)store.updateElement(titleElement.id,{properties:{...titleElement.properties,text:result.title}});
    if(bodyElement)store.updateElement(bodyElement.id,{properties:{...bodyElement.properties,text:result.body}});
    usePresentation.getState().updateSlide({...(titleElement&&result.title?{title:result.title}:{}),body:result.body});
    setMessage(tx('Folie überarbeitet. Mit Strg+Z rückgängig machen.'));
   }
   setOpen(false);
  }catch{setMessage(tx('Die Folie konnte nicht überarbeitet werden.'))}
  finally{setBusy(null)}
 };
 return <div className="ai-revise-menu">
  <button type="button" disabled={!canEdit||!body||busy!==null} aria-expanded={open} onClick={()=>setOpen(value=>!value)}>{busy?tx('KI arbeitet …'):tx('Mit KI überarbeiten')}</button>
  {open&&<div className="ai-revise-options" role="menu">{actions.map(([instruction,label])=><button type="button" role="menuitem" key={instruction} disabled={busy!==null} onClick={()=>void run(instruction)}>{label}</button>)}</div>}
  {busy&&<AiThinking compact situation={{task:'revise',progress,instruction:busy}}/>}
  {message&&!busy&&<small role="status">{message}</small>}
 </div>;
}
