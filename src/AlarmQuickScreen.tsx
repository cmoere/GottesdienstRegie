import type {QuickScreenConfig} from './preferences';
import {technicalIssueLanguage} from './technicalIssueLanguage';
import {fireAlarmQuickScreen,amokAlarmQuickScreen} from './preferences';

/** Emergency-exit pictogram after the escape-route sign (ISO 7010 E001 style): a running person heading
 *  into an open door, with a direction arrow. Drawn with rounded strokes so it stays crisp at any size. */
function ExitPictogram(){
 return <svg viewBox="0 0 160 100" aria-hidden="true" focusable="false" className="alarm-exit-sign">
  <rect x="3" y="3" width="154" height="94" rx="8" fill="none" stroke="currentColor" strokeWidth="5"/>
  {/* door: frame with the open leaf */}
  <path d="M104 86V16h40v70" fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round"/>
  <path d="M104 16l18 7v70l-18-7" fill="currentColor" opacity=".28"/>
  {/* running person */}
  <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
   <circle cx="88" cy="21" r="7.5" fill="currentColor" stroke="none"/>
   <path d="M84 33L74 55" strokeWidth="9"/>
   <path d="M83 36l12 8 9-3" strokeWidth="6.5"/>
   <path d="M81 37l-12 2-7 9" strokeWidth="6.5"/>
   <path d="M74 55l13 9 2 18" strokeWidth="7.5"/>
   <path d="M74 55l-7 13-14 5" strokeWidth="7.5"/>
  </g>
  {/* arrow */}
  <path d="M14 50h32M46 50L33 37M46 50L33 63" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/>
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
