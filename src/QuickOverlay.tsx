import {AlarmQuickScreen} from './AlarmQuickScreen';
import {UiIcon} from './icons/UiIcon';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import {remainingCountdownMs} from './countdownClock';
import {AppClock} from './community/AppClock';
import type { QuickScreenConfig } from './preferences';
import logoFull from './assets/logo-full-dark.png';
import { BibleQuickOverlay } from './BibleQuickOverlay';
import { usePreferences } from './preferences';
import {ScreenTestPattern} from './ScreenTestPattern';
import {TechnicalIssueScreen} from './TechnicalIssueScreen';
import type {ScreenTestReceipt} from './screenTest';
import './screenTest.css';
import {ScreenQuizFrame} from './screenQuiz/ScreenQuizFrame';

const Icon=({name}:{name:string})=><UiIcon name={name} aria-hidden="true" />;

export function QuickOverlay({quick,staticPreview=false,onScreenTestResult}:{quick:QuickScreenConfig|null;staticPreview?:boolean;onScreenTestResult?:(receipt:ScreenTestReceipt)=>void}){
  const reducedMotion=usePreferences(state=>state.reduceMotion);
  const [rendered,setRendered]=useState<QuickScreenConfig|null>(quick),[leaving,setLeaving]=useState(false);
  const [now,setNow]=useState(()=>AppClock.now().getTime());
  const fallbackStart=useMemo(()=>AppClock.now().getTime(),[rendered?.id,rendered?.duration,rendered?.startedAtMs]);
  const startedAtMs=rendered?.startedAtMs??fallbackStart;
  const left=Math.ceil(remainingCountdownMs((rendered?.duration??0)*1000,startedAtMs,staticPreview?startedAtMs:now)/1000);
  useEffect(()=>{if(quick){setRendered(quick);setLeaving(false);return}if(!rendered)return;if(reducedMotion){setRendered(null);setLeaving(false);return}setLeaving(true);const timer=setTimeout(()=>{setRendered(null);setLeaving(false)},460);return()=>clearTimeout(timer)},[quick,reducedMotion]);
  useEffect(()=>{setNow(AppClock.now().getTime());if((rendered?.type!=='countdown'&&!(rendered?.id==='technical-issue'&&rendered.type==='custom')&&rendered?.type!=='fireAlarm'&&rendered?.type!=='amokAlarm')||staticPreview)return;const timer=setInterval(()=>setNow(AppClock.now().getTime()),250);return()=>clearInterval(timer)},[rendered?.id,rendered?.duration,rendered?.type,startedAtMs,staticPreview]);
  if(!rendered||rendered.type==='noText')return null;
  if(rendered.type==='screenTest')return <div data-output-layout="fixed" className="quick-overlay screenTest"><ScreenTestPattern pattern={rendered.testPattern} runId={staticPreview?undefined:rendered.testRunId} onResult={onScreenTestResult}/></div>;
  if(rendered.type==='fireAlarm'||rendered.type==='amokAlarm')return <div data-output-layout="fluid" className={`quick-overlay alarm${leaving?' leaving':''}`} style={{'--quick-bg':rendered.background??(rendered.type==='fireAlarm'?'#c8102e':'#0b1f4d')} as CSSProperties}><AlarmQuickScreen quick={rendered} now={now} staticPreview={staticPreview} reducedMotion={reducedMotion}/></div>;
  if(rendered.id==='technical-issue'&&rendered.type==='custom')return <div data-output-layout="fluid" className="quick-overlay custom" style={{'--quick-bg':rendered.background??'#000'} as CSSProperties}><TechnicalIssueScreen quick={rendered} now={now} staticPreview={staticPreview}/></div>;
  const minutes=Math.floor(left/60).toString().padStart(2,'0'),seconds=(left%60).toString().padStart(2,'0');
  if(rendered.type==='countdown'&&rendered.screenQuiz===true)return <div data-output-layout="fixed" className={`quick-overlay countdown screenquiz-countdown${leaving?' leaving':''}`}><ScreenQuizFrame properties={rendered.screenQuizTake} startedAtMs={startedAtMs} staticPreview={staticPreview} countdown={`${minutes}:${seconds}`}/></div>;
  return <div data-output-layout="fluid" className={`quick-overlay ${rendered.type}${leaving?' leaving':''}`} style={{'--quick-bg':rendered.background??'#000'} as CSSProperties}>{rendered.type==='black'?null:rendered.type==='bible'?<BibleQuickOverlay quick={rendered} reducedMotion={reducedMotion} staticPreview={staticPreview}/>:rendered.type==='quizJoin'?<div className="quiz-join-output"><div><span>JETZT MITMACHEN</span><strong>{rendered.text??rendered.name}</strong><p>QR-Code scannen oder Adresse öffnen</p><b>{rendered.joinUrl?.replace(/^https?:\/\//,'').replace(/\?code=.*$/,'')}</b></div>{rendered.imageUrl&&<img src={rendered.imageUrl} alt="QR-Code zur Quizteilnahme"/>}<div className="quiz-join-code"><span>TEILNAHMECODE</span><strong>{rendered.joinCode}</strong></div></div>:rendered.type==='logo'?<div className="philippus-logo" data-full-logo={!rendered.imageUrl}><img src={rendered.imageUrl||logoFull} alt="Philippus Gemeinde – Ev. Freikirche"/>{rendered.text&&rendered.text!=='Philippus Gemeinde Bielefeld e. V.'?<strong>{rendered.text}</strong>:null}</div>:rendered.type==='countdown'?<div className="quick-countdown-only"><strong>{minutes}:{seconds}</strong></div>:rendered.type==='amen'?<div className="amen-v2" role="img" aria-label="Amen"><span className="amen-v2-glow" aria-hidden="true"/><span className="amen-v2-word" aria-hidden="true">{["A","M","E","N"].map((letter,index)=><span key={index} style={{"--amen-index":index} as CSSProperties}>{letter}</span>)}</span><span className="amen-v2-line" aria-hidden="true"/></div>:rendered.type==='empty'?null:<strong>{rendered.text??rendered.name}</strong>}</div>;
}
