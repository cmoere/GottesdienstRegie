import {useEffect,useState} from 'react';
import {useI18n} from './i18n';
import {UiIcon} from './icons/UiIcon';
import {AppClock} from './community/AppClock';
import {PARENT_CALL_MAX_LENGTH,type ParentCallState} from '../shared/parentCall';
import './parentCall.css';

const RECENT_KEY='gottesdienstregie.parent-call.recent.v1';
const readRecent=():string[]=>{try{const value=JSON.parse(localStorage.getItem(RECENT_KEY)??'[]');return Array.isArray(value)?value.filter((entry):entry is string=>typeof entry==='string').slice(0,6):[]}catch{return[]}};

/** Parent call (Proclaim "On-Screen Message"): number or name discreetly on MAIN; the slide keeps running. */
export function ParentCallButton(){
 const {tx}=useI18n(),[open,setOpen]=useState(false),[text,setText]=useState(''),[minutes,setMinutes]=useState(5),[active,setActive]=useState<ParentCallState|null>(null),[recent,setRecent]=useState(readRecent),[now,setNow]=useState(()=>AppClock.now().getTime());
 useEffect(()=>{if(!active)return;const timer=window.setInterval(()=>{const at=AppClock.now().getTime();setNow(at);if(at>=active.untilMs){setActive(null);void window.desktop?.sendParentCall?.(null)}},1000);return()=>clearInterval(timer)},[active]);
 const show=async(value:string)=>{const clean=value.replace(/\s+/g,' ').trim().slice(0,PARENT_CALL_MAX_LENGTH);if(!clean)return;const at=AppClock.now().getTime(),state={revision:at,text:clean,shownAtMs:at,untilMs:at+minutes*60_000};if(await window.desktop?.sendParentCall?.(state)===false)return;setActive(state);setNow(at);const next=[clean,...recent.filter(entry=>entry!==clean)].slice(0,6);setRecent(next);try{localStorage.setItem(RECENT_KEY,JSON.stringify(next))}catch{/* storage optional */}};
 const hide=async()=>{await window.desktop?.sendParentCall?.(null);setActive(null)};
 const left=active?Math.max(0,Math.ceil((active.untilMs-now)/60_000)):0;
 return <div className="parent-call-control">
  <button type="button" className="menu-icon" data-active={Boolean(active)} title={active?tx('Elternruf läuft: {value1}',{value1:active.text}):tx('Elternruf')} aria-label={tx('Elternruf')} onClick={()=>setOpen(value=>!value)}><UiIcon name="child_care" aria-hidden="true"/></button>
  {open&&<div className="toolbar-popover parent-call-popover" role="dialog" aria-label={tx('Elternruf')}>
   <strong>{tx('Elternruf')}</strong>
   <small>{tx('Nummer oder Name erscheint dezent unten rechts auf MAIN – die Folie läuft weiter. Nicht im Livestream.')}</small>
   <input autoFocus value={text} maxLength={PARENT_CALL_MAX_LENGTH} aria-label={tx('Nummer oder Name')} placeholder={tx('z. B. 17')} onChange={event=>setText(event.target.value)} onKeyDown={event=>{if(event.key==='Enter')void show(text);if(event.key==='Escape')setOpen(false)}}/>
   <label>{tx('Anzeigen für')}<select value={minutes} onChange={event=>setMinutes(Number(event.target.value))}>{[2,5,10,15].map(value=><option key={value} value={value}>{tx('{value1} Minuten',{value1:String(value)})}</option>)}</select></label>
   {recent.length>0&&<div className="parent-call-recent" aria-label={tx('Zuletzt verwendet')}>{recent.map(entry=><button type="button" key={entry} onClick={()=>{setText(entry);void show(entry)}}>{entry}</button>)}</div>}
   <div className="stage-message-actions"><button type="button" className="primary" disabled={!text.trim()} onClick={()=>void show(text)}>{tx('Einblenden')}</button><button type="button" disabled={!active} onClick={()=>void hide()}>{tx('Ausblenden')}</button></div>
   {active&&<p role="status">{tx('Auf MAIN sichtbar: {value1} · noch {value2} Min.',{value1:active.text,value2:String(left)})}</p>}
  </div>}
 </div>;
}

/** The overlay on MAIN. */
export function ParentCallOverlay({value}:{value:ParentCallState|null}){
 const {tx}=useI18n(),[now,setNow]=useState(()=>AppClock.now().getTime());
 useEffect(()=>{if(!value)return;const timer=window.setInterval(()=>setNow(AppClock.now().getTime()),1000);return()=>clearInterval(timer)},[value]);
 if(!value||now>=value.untilMs)return null;
 return <div className="parent-call-overlay" role="status" aria-live="polite"><span>{tx('Elternruf')}</span><strong>{value.text}</strong></div>;
}
