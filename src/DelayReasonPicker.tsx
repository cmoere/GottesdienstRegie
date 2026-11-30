import {useEffect,useState} from 'react';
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
 const options=catalog.reasons.filter(r=>r.id===selectedId||[r.de,r.en].some(label=>label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())));
 return <section className="delay-reason-picker">
  <label>{t('delayReasonSearch')}<input type="search" disabled={disabled} value={query} onChange={e=>setQuery(e.target.value)}/></label>
  <label>{t('delayReasonLabel')}<select disabled={disabled} value={selectedId} onChange={e=>{const id=e.target.value;if(!id){changed({...emptyDelayReason});return}if(id==='__custom__'){changed({...value,delayReasonId:'custom'});return}const reason=catalog.reasons.find(r=>r.id===id);if(reason)changed(delayReasonFields(reason))}}>
   <option value="">{t('delayReasonNone')}</option>{options.map(r=><option key={r.id} value={r.id}>{english&&r.en?r.en:r.de}</option>)}{(catalog.allowCustom||custom)&&<option value="__custom__">{english?catalog.customEn||catalog.customDe:catalog.customDe}</option>}
  </select></label>
  {custom&&<div className="delay-reason-custom">
   <label>{t('delayReasonLabel')} (DE)<input disabled={disabled} value={value.delayReasonDe} maxLength={2000} onChange={e=>changed({...value,delayReasonId:'custom',delayReason:e.target.value,delayReasonDe:e.target.value,delayAnnouncementTextDe:'',delayAnnouncementTextEn:''})}/></label>
   <label>{t('delayReasonLabel')} (EN)<input disabled={disabled} value={value.delayReasonEn} maxLength={2000} onChange={e=>changed({...value,delayReasonId:'custom',delayReasonEn:e.target.value,delayAnnouncementTextEn:''})}/></label>
  </div>}
  {(value.delayAnnouncementTextDe||value.delayAnnouncementTextEn)&&<details><summary>{tx('Vorschau')}</summary>{value.delayAnnouncementTextDe&&<p lang="de">{value.delayAnnouncementTextDe}</p>}{value.delayAnnouncementTextEn&&<p lang="en">{value.delayAnnouncementTextEn}</p>}</details>}
  {offline&&<small role="status">{tx('Offline')}</small>}
 </section>;
}
