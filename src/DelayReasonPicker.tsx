import {useEffect,useId,useRef,useState} from 'react';
import {useI18n} from './i18n';
import {usePreferences} from './preferences';
import {initialDelayCatalog,refreshDelayCatalog} from './delayReasons';
import {delayReasonFields,emptyDelayReason,readDelayReasonFields,type DelayReasonFields,type DelayCatalog} from '../shared/delayReasons';
import './delayReasonPicker.css';
export function DelayReasonPicker({event,onChange,disabled=false,load=refreshDelayCatalog}:{event:Record<string,unknown>;onChange:(value:DelayReasonFields)=>void;disabled?:boolean;load?:()=>Promise<{catalog:DelayCatalog;offline:boolean}>}){
 const {t,tx}=useI18n(),language=usePreferences(s=>s.language),english=language==='en';
 const [catalog,setCatalog]=useState(initialDelayCatalog),[offline,setOffline]=useState(false),[query,setQuery]=useState(''),[value,setValue]=useState(()=>readDelayReasonFields(event));
 useEffect(()=>{let alive=true;void load().then(result=>{if(alive){setCatalog(result.catalog);setOffline(result.offline)}}).catch(()=>{if(alive)setOffline(true)});return()=>{alive=false}},[load]);
 const selected=value.delayReasonId==='custom'?undefined:catalog.reasons.find(r=>r.id===value.delayReasonId)||catalog.reasons.find(r=>r.de===value.delayReasonDe),custom=!!value.delayReasonDe&&!selected||value.delayReasonId==='custom';
 const selectedId=selected?.id??(custom?'__custom__':'');
 const changed=(next:DelayReasonFields)=>{setValue(next);onChange(next)};
 const label=(r:{de:string;en:string})=>english&&r.en?r.en:r.de,customLabel=english?catalog.customEn||catalog.customDe:catalog.customDe;
 const currentLabel=selected?label(selected):custom?customLabel:'';
 const [open,setOpen]=useState(false),[active,setActive]=useState(0),listId=useId(),box=useRef<HTMLDivElement>(null);
 const needle=query.trim().toLocaleLowerCase();
 type Choice={id:string;text:string};
 const choices:Choice[]=[{id:'',text:t('delayReasonNone')},...catalog.reasons.map(r=>({id:r.id,text:label(r)})),...((catalog.allowCustom||custom)?[{id:'__custom__',text:customLabel}]:[])]
  .filter(choice=>!needle||!choice.id||(choice.id&&choice.id!=='__custom__'?[catalog.reasons.find(r=>r.id===choice.id)!.de,catalog.reasons.find(r=>r.id===choice.id)!.en]:[choice.text]).some(text=>text.toLocaleLowerCase().includes(needle)));
 const choose=(id:string)=>{setOpen(false);setQuery('');if(!id){changed({...emptyDelayReason});return}if(id==='__custom__'){changed({...value,delayReasonId:'custom'});return}const reason=catalog.reasons.find(r=>r.id===id);if(reason)changed(delayReasonFields(reason))};
 const show=(next:boolean)=>{setOpen(next);if(next)setActive(Math.max(0,choices.findIndex(c=>c.id===selectedId)))};
 return <section className="delay-reason-picker">
  <label htmlFor={`${listId}-input`}>{t('delayReasonLabel')}</label>
  <div className="delay-reason-combobox" ref={box} onBlur={event=>{if(!box.current?.contains(event.relatedTarget as Node|null)){setOpen(false);setQuery('')}}}>
   <input id={`${listId}-input`} type="text" role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list" aria-activedescendant={open&&choices[active]?`${listId}-${active}`:undefined} autoComplete="off"
    disabled={disabled} placeholder={open?t('delayReasonSearch'):t('delayReasonNone')} value={open?query:currentLabel}
    onFocus={()=>show(true)} onClick={()=>{if(!open)show(true)}}
    onChange={e=>{setQuery(e.target.value);setOpen(true);setActive(e.target.value.trim()?1:0)}}
    onKeyDown={e=>{
     if(e.key==='ArrowDown'){e.preventDefault();if(!open)show(true);else setActive(i=>Math.min(choices.length-1,i+1))}
     else if(e.key==='ArrowUp'){e.preventDefault();setActive(i=>Math.max(0,i-1))}
     else if(e.key==='Enter'){if(open&&choices[active]){e.preventDefault();choose(choices[active].id)}}
     else if(e.key==='Escape'){if(open){e.preventDefault();e.stopPropagation();setOpen(false);setQuery('')}}
    }}/>
   <span className="delay-reason-caret" aria-hidden="true">▾</span>
   {open&&<ul id={listId} role="listbox" aria-label={t('delayReasonLabel')}>
    {choices.map((choice,index)=><li key={choice.id||'none'} id={`${listId}-${index}`} role="option" tabIndex={-1} aria-selected={choice.id===selectedId} data-active={index===active}
     onMouseDown={e=>e.preventDefault()} onMouseEnter={()=>setActive(index)} onClick={()=>choose(choice.id)}>{choice.text}</li>)}
   </ul>}
  </div>
  {custom&&<div className="delay-reason-custom">
   <label>{t('delayReasonLabel')} (DE)<input disabled={disabled} value={value.delayReasonDe} maxLength={2000} onChange={e=>changed({...value,delayReasonId:'custom',delayReason:e.target.value,delayReasonDe:e.target.value,delayAnnouncementTextDe:'',delayAnnouncementTextEn:''})}/></label>
   <label>{t('delayReasonLabel')} (EN)<input disabled={disabled} value={value.delayReasonEn} maxLength={2000} onChange={e=>changed({...value,delayReasonId:'custom',delayReasonEn:e.target.value,delayAnnouncementTextEn:''})}/></label>
  </div>}
  {(value.delayAnnouncementTextDe||value.delayAnnouncementTextEn)&&<details><summary>{tx('Vorschau')}</summary>{value.delayAnnouncementTextDe&&<p lang="de">{value.delayAnnouncementTextDe}</p>}{value.delayAnnouncementTextEn&&<p lang="en">{value.delayAnnouncementTextEn}</p>}</details>}
  {offline&&<small role="status">{tx('Offline')}</small>}
 </section>;
}
