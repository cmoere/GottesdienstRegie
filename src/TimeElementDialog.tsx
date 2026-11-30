import {useState} from 'react';
import {useI18n} from './i18n';
import {parseDuration} from './store';
import {insertTimeElement,type TimeElementValue} from './timeElementInsertion';
import './timeElements.css';
export function TimeElementDialog({sectionId,onAdded,onCancel}:{sectionId:string;onAdded:()=>void;onCancel:()=>void}){
 const {tx}=useI18n(),[kind,setKind]=useState<TimeElementValue['kind']>('countdown'),[duration,setDuration]=useState('05:00'),[endText,setEndText]=useState('');
 const seconds=parseDuration(duration),valid=seconds!==null&&seconds>=1&&seconds<=86400;
 return <section className="time-element-dialog" role="dialog" aria-label={`${tx('Timer')} / ${tx('Countdown')}`}>
  <form onSubmit={event=>{event.preventDefault();if(valid&&insertTimeElement({kind,seconds:seconds!,endText},sectionId,kind==='timer'?tx('Timer'):tx('Countdown')))onAdded()}}>
   <label>{tx('Ansicht')}<select value={kind} onChange={e=>setKind(e.target.value as TimeElementValue['kind'])}><option value="timer">{tx('Timer')}</option><option value="countdown">{tx('Countdown')}</option></select></label>
   <label>{tx('Dauer')}<input autoFocus placeholder="MM:SS" value={duration} onChange={e=>setDuration(e.target.value)} aria-invalid={!valid}/></label>
   {kind==='countdown'&&<label>{tx('Endtext')}<input value={endText} onChange={e=>setEndText(e.target.value)}/></label>}
   <footer><button type="button" onClick={onCancel}>{tx('Abbrechen')}</button><button type="submit" className="primary" disabled={!valid}>{tx('Hinzufügen')}</button></footer>
  </form>
 </section>;
}
