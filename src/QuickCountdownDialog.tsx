import {useEffect,useState} from 'react';
import {AppClock} from './community/AppClock';
import {useI18n} from './i18n';
import type {QuickScreenConfig} from './preferences';

export const QUICK_COUNTDOWN_MINUTES=Array.from({length:120},(_,index)=>index+1);
/** Default selection: the saved countdown length in whole minutes (1–120), otherwise five minutes. */
export function quickCountdownDefaultMinutes(quick:Pick<QuickScreenConfig,'duration'>){const minutes=Math.round((quick.duration??300)/60);return Math.min(120,Math.max(1,Number.isFinite(minutes)&&minutes>0?minutes:5))}

/** Asks for the countdown length before the MAIN quick countdown starts. */
export function QuickCountdownDialog({quick,onStart,onCancel}:{quick:QuickScreenConfig;onStart:(quick:QuickScreenConfig)=>void;onCancel:()=>void}){
 const {tx}=useI18n(),[minutes,setMinutes]=useState(()=>quickCountdownDefaultMinutes(quick));
 const [now,setNow]=useState(()=>AppClock.now().getTime());
 useEffect(()=>{const timer=window.setInterval(()=>setNow(AppClock.now().getTime()),250);return()=>window.clearInterval(timer)},[]);
 const clock=(ms:number)=>new Intl.DateTimeFormat('de-DE',{hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(ms);
 return <div className="modal-backdrop" onMouseDown={event=>event.target===event.currentTarget&&onCancel()} onKeyDown={event=>{if(event.key==='Escape')onCancel()}}>
  <form className="quick-countdown-dialog" role="dialog" aria-modal="true" aria-label={tx('Countdown starten')} onSubmit={event=>{event.preventDefault();onStart({...quick,duration:minutes*60})}}>
   <h2>{tx('Countdown starten')}</h2>
   <label>{tx('Dauer')}<select autoFocus value={minutes} onChange={event=>setMinutes(Number(event.target.value))}>{QUICK_COUNTDOWN_MINUTES.map(value=><option key={value} value={value}>{value} {value===1?tx('Minute'):tx('Minuten')}</option>)}</select></label>
   <dl className="quick-countdown-times" aria-live="off">
    <div><dt>{tx('Jetzt')}</dt><dd>{clock(now)} {tx('Uhr')}</dd></div>
    <div><dt>{tx('Endet um')}</dt><dd>{clock(now+minutes*60_000)} {tx('Uhr')}</dd></div>
   </dl>
   <footer><button type="button" onClick={onCancel}>{tx('Abbrechen')}</button><button type="submit" className="primary">{tx('Starten')}</button></footer>
  </form>
 </div>;
}
