import {useEffect,useMemo,useState,useSyncExternalStore} from 'react';
import {quizLinkLabel,quizPhase} from '../../shared/screenQuiz';
import {AppClock} from '../community/AppClock';
import {getQuizQuestions,getStatisticsQuizQuestions,quizDeck,quizSource,readQuizTake,subscribeQuizQuestions} from './catalog';
import logo from '../assets/logo-community.png';
import {UiIcon} from '../icons/UiIcon';
/** Congregation questions show the church logo; numbers & facts from World Bank open data show a source badge. */
const badge=(id:string)=>id.startsWith('zahlen-wb-')?{icon:'bar_chart',label:'Zahlen & Fakten · Weltbank'}:null;
import './screenQuiz.css';
/** Native slide. The database supplies plain question data, never a remote website. */
export function ScreenQuizFrame({staticPreview=false,countdown,properties={},startedAtMs}:{staticPreview?:boolean;countdown?:string;properties?:Record<string,unknown>;startedAtMs?:number}){
 const catalog=useSyncExternalStore(subscribeQuizQuestions,getQuizQuestions),statistics=useSyncExternalStore(subscribeQuizQuestions,getStatisticsQuizQuestions),[fallback]=useState(()=>AppClock.now().getTime()),[now,setNow]=useState(()=>AppClock.now().getTime());
 const start=Number(properties.screenQuizStartedAtMs??startedAtMs??fallback),deck=useMemo(()=>properties.screenQuizQuestionsJson!==undefined?readQuizTake(properties):quizDeck(quizSource(properties.screenQuizSource),catalog),[properties.screenQuizQuestionsJson,properties.screenQuizSource,catalog,statistics]);
 useEffect(()=>{if(staticPreview)return;setNow(AppClock.now().getTime());const timer=setInterval(()=>setNow(AppClock.now().getTime()),100);return()=>clearInterval(timer)},[staticPreview,start]);
 const total=Number(properties.screenQuizDurationMs),state=quizPhase(deck,staticPreview?0:Math.max(0,now-start),Number.isFinite(total)&&total>0?total:undefined),q=state.question;
 const round=q?`${q.id}-${state.round}`:'empty';
 return <div className="screenquiz-original-frame screenquiz-native" data-quiz-phase={state.answer?'answer':'question'} data-static={staticPreview}>
  {q&&badge(q.id)?<div className="screenquiz-badge" key={"b"+badge(q.id)!.label}><UiIcon name={badge(q.id)!.icon}/><span>{badge(q.id)!.label}</span></div>:<img className="screenquiz-logo" src={logo} alt="Philippus Gemeinde"/>}
  {q?state.answer?<div className="screenquiz-answer-view" key={'a'+round}>
   <h2><span className="screenquiz-letter">{String.fromCharCode(65+q.richtig)}</span><span className="screenquiz-answer-text">{q.antworten[q.richtig]}</span></h2>
   {q.erklärung&&<p>{q.erklärung}</p>}{q.url&&<span className="screenquiz-url">{quizLinkLabel(q.url)}</span>}
  </div>:<div className="screenquiz-question-view" key={'q'+round} data-highlight={state.highlight}>
   <h2>{q.frage}</h2>
   <div className="screenquiz-answers" data-count={q.antworten.length}>{q.antworten.map((text,index)=><div key={index} className="screenquiz-answer" data-correct={state.highlight&&index===q.richtig} data-wrong={state.highlight&&index!==q.richtig} style={{animationDelay:staticPreview?'0ms':`${450+index*160}ms`}}><span className="screenquiz-letter">{String.fromCharCode(65+index)}</span><span>{text}</span></div>)}</div>
   <div className="screenquiz-progress"><i style={{transform:`scaleX(${state.progress})`}}/></div>
  </div>:<div className="screenquiz-empty">Screenquiz</div>}
  {countdown!==undefined&&<div className="screenquiz-host-countdown"><span>Beginn in</span><strong>{countdown}</strong></div>}
 </div>;
}
