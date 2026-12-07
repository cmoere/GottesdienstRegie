import {useEffect,useMemo,useState,useSyncExternalStore} from 'react';
import {quizLinkLabel,quizPhase} from '../../shared/screenQuiz';
import {AppClock} from '../community/AppClock';
import {getQuizQuestions,readQuizTake,subscribeQuizQuestions} from './catalog';
import logo from '../assets/logo-community.png';
import './screenQuiz.css';
/** Native slide. The database supplies plain question data, never a remote website. */
export function ScreenQuizFrame({staticPreview=false,countdown,properties={},startedAtMs}:{staticPreview?:boolean;countdown?:string;properties?:Record<string,unknown>;startedAtMs?:number}){
 const catalog=useSyncExternalStore(subscribeQuizQuestions,getQuizQuestions),[fallback]=useState(()=>AppClock.now().getTime()),[now,setNow]=useState(()=>AppClock.now().getTime());
 const start=Number(properties.screenQuizStartedAtMs??startedAtMs??fallback),deck=useMemo(()=>properties.screenQuizQuestionsJson!==undefined?readQuizTake(properties):catalog,[properties.screenQuizQuestionsJson,catalog]);
 useEffect(()=>{if(staticPreview)return;setNow(AppClock.now().getTime());const timer=setInterval(()=>setNow(AppClock.now().getTime()),100);return()=>clearInterval(timer)},[staticPreview,start]);
 const state=quizPhase(deck,staticPreview?0:Math.max(0,now-start)),q=state.question;
 return <div className="screenquiz-original-frame screenquiz-native" data-quiz-phase={state.answer?'answer':'question'}>
  <img className="screenquiz-logo" src={logo} alt="Philippus Gemeinde"/>
  {q?state.answer?<div className="screenquiz-answer-view"><h2><span className="screenquiz-letter">{String.fromCharCode(65+q.richtig)}</span>{q.antworten[q.richtig]}</h2>{q.erklärung&&<p>{q.erklärung}</p>}{q.url&&<span className="screenquiz-url">{quizLinkLabel(q.url)}</span>}</div>:<div className="screenquiz-question-view"><h2>{q.frage}</h2><div className="screenquiz-answers">{q.antworten.map((text,index)=><div key={index} className="screenquiz-answer" data-correct={state.highlight&&index===q.richtig} style={{opacity:staticPreview||state.elapsed>=1000+index*500?1:0}}><span className="screenquiz-letter">{String.fromCharCode(65+index)}</span><span>{text}</span></div>)}</div><div className="screenquiz-progress"><i style={{transform:`scaleX(${state.progress})`}}/></div></div>:<div className="screenquiz-empty">Screenquiz</div>}
  {countdown!==undefined&&<div className="screenquiz-host-countdown"><span>Beginn in</span><strong>{countdown}</strong></div>}
 </div>;
}
