import type {QuickScreenConfig} from './preferences';
import {technicalIssueLanguage} from './technicalIssueLanguage';
import {fireAlarmQuickScreen,amokAlarmQuickScreen} from './preferences';

/** Emergency-exit pictogram in the style of escape-route signs: person running through a door, direction arrow. */
function ExitPictogram(){
 return <svg viewBox="0 0 120 80" aria-hidden="true" focusable="false">
  <rect x="2" y="2" width="116" height="76" rx="4" fill="none" stroke="currentColor" strokeWidth="4"/>
  <path d="M74 12h30v56H74" fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round"/>
  <circle cx="54" cy="17" r="6.5" fill="currentColor"/>
  <path d="M46 27l14-2 8 12 9 2-1 5-12-3-5-6-4 12 9 8 3 16h-6l-3-13-9-7-5 11-12 6-2-5 10-6 6-15 2-10-6 2-5 9-5-2 6-12z" fill="currentColor"/>
  <path d="M8 40h22M8 40l9-9M8 40l9 9" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
 </svg>;
}
function ShelterPictogram(){
 return <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
  <path d="M12 58V10h28v48" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/>
  <rect x="34" y="28" width="20" height="16" rx="2.5" fill="currentColor"/>
  <path d="M38 28v-5a6 6 0 0 1 12 0v5" fill="none" stroke="currentColor" strokeWidth="4"/>
  <circle cx="44" cy="36" r="2.2" fill="#111214"/>
 </svg>;
}

/** Emergency message for MAIN as it is shown at venues: fire → escape-route green evacuation screen with exit
 *  pictogram and numbered steps; threat → dark, calm screen without flashing and with plain instructions.
 *  German and English alternate every 8 seconds. First line of the text is the headline, every further line a step. */
export function AlarmQuickScreen({quick,now=0,staticPreview=false,reducedMotion=false}:{quick:QuickScreenConfig;now?:number;staticPreview?:boolean;reducedMotion?:boolean}){
 const fire=quick.type==='fireAlarm',fallback=fire?fireAlarmQuickScreen:amokAlarmQuickScreen;
 const language=staticPreview?'de':technicalIssueLanguage(quick.activatedAtMs,now);
 const source=language==='en'?(quick.technicalIssueEnglishText?.trim()||fallback.technicalIssueEnglishText!):(quick.text?.trim()||fallback.text!);
 const [title,...rest]=source.split('\n').map(line=>line.trim()).filter(Boolean);
 // Older single-paragraph texts are split into sentences so they still read as steps.
 const steps=(rest.length===1?rest[0].split(/(?<=[.!])\s+/):rest).map(step=>step.replace(/[.]$/,'')).filter(Boolean).slice(0,6);
 const kicker=fire?(language==='en'?'Fire alarm · Evacuation':'Feueralarm · Räumung'):(language==='en'?'Security alert':'Sicherheitslage');
 return <section className={`alarm-quick-screen ${fire?'alarm-fire':'alarm-amok'}`} data-reduced-motion={reducedMotion||staticPreview} lang={language} role="alert">
  <div className="alarm-sign" aria-hidden="true">{fire?<ExitPictogram/>:<ShelterPictogram/>}</div>
  <div className="alarm-copy">
   <span className="alarm-kicker">{kicker}</span>
   <h1>{title}</h1>
   {steps.length>0&&<ol>{steps.map((step,index)=><li key={index}><span>{index+1}</span>{step}</li>)}</ol>}
  </div>
  <footer>{fire?(language==='en'?'Emergency 112':'Notruf 112'):(language==='en'?'Police 110':'Polizei 110')}</footer>
 </section>;
}
