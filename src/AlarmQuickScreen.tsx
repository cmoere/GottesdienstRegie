import type {QuickScreenConfig} from './preferences';
import {technicalIssueLanguage} from './technicalIssueLanguage';
import {fireAlarmQuickScreen,amokAlarmQuickScreen} from './preferences';

/** Emergency message for MAIN: German and English alternate every 8 seconds, the frame pulses so it is noticed at once. */
export function AlarmQuickScreen({quick,now=0,staticPreview=false,reducedMotion=false}:{quick:QuickScreenConfig;now?:number;staticPreview?:boolean;reducedMotion?:boolean}){
 const fire=quick.type==='fireAlarm',fallback=fire?fireAlarmQuickScreen:amokAlarmQuickScreen;
 const language=staticPreview?'de':technicalIssueLanguage(quick.activatedAtMs,now);
 const source=language==='en'?(quick.technicalIssueEnglishText?.trim()||fallback.technicalIssueEnglishText!):(quick.text?.trim()||fallback.text!);
 const [title,...rest]=source.split('\n');
 return <section className={`alarm-quick-screen ${fire?'alarm-fire':'alarm-amok'}`} data-reduced-motion={reducedMotion||staticPreview} lang={language} role="alert">
  <span className="alarm-quick-icon" aria-hidden="true">{fire?<svg viewBox="0 0 64 64"><path d="M32 4c4 12 16 18 16 34a16 16 0 0 1-32 0c0-8 4-13 8-17 0 7 3 10 6 11-2-11 0-20 2-28Z" fill="currentColor"/></svg>:<svg viewBox="0 0 64 64"><path d="M32 4 58 54H6Z" fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round"/><path d="M32 22v16" stroke="currentColor" strokeWidth="5" strokeLinecap="round"/><circle cx="32" cy="46" r="3.5" fill="currentColor"/></svg>}</span>
  <h1>{title}</h1>
  {rest.join('\n').trim()&&<p>{rest.join('\n').trim()}</p>}
 </section>;
}
