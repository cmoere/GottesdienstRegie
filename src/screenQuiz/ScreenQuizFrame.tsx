import {SCREEN_QUIZ_URL} from './model';
import './screenQuiz.css';

/** Only the host frame/chip belongs to the app. No srcdoc, script injection or DOM rewriting. */
export function ScreenQuizFrame({staticPreview=false,countdown}:{staticPreview?:boolean;countdown?:string}){
 return <div className="screenquiz-original-frame">
  {staticPreview?<img className="screenquiz-original-preview" src={import.meta.env.BASE_URL+'screenquiz-preview.png'} alt="Screenquiz · Statische Vorschau" draggable={false}/>:<iframe
   className="screenquiz-original-page" src={SCREEN_QUIZ_URL} title="Screenquiz · Originalanzeige"
   sandbox="allow-scripts allow-same-origin" referrerPolicy="no-referrer" tabIndex={-1}
  />}
  {countdown!==undefined&&<div className="screenquiz-host-countdown"><span>Beginn in</span><strong>{countdown}</strong></div>}
 </div>;
}
