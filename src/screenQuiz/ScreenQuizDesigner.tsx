import {useI18n} from '../i18n';
import {usePresentation,type ServiceItem} from '../store';
import {SCREEN_QUIZ_ROUND_SECONDS,screenQuizDuration} from './model';
import './screenQuiz.css';

export function ScreenQuizDesigner({item,canEdit}:{item:ServiceItem;canEdit:boolean}){
 const {tx}=useI18n(),duration=screenQuizDuration(item.plannedDuration/1000||SCREEN_QUIZ_ROUND_SECONDS);
 const change=(value:number)=>{const seconds=screenQuizDuration(value);usePresentation.getState().updateItem(item.id,{plannedDuration:seconds*1000,metadata:{...item.metadata,screenQuizDurationSeconds:seconds},autoAdvance:true,timing:{...item.timing,slideDurationSeconds:seconds,totalDurationSeconds:seconds,autoAdvance:true}})};
 return <section className="screenquiz-designer">
  <p>{tx('Screenquiz ist eine eigenständige Folie. Fragen und Antworten werden aus den Gemeindedaten geladen; MAIN und Vorschau zeigen dieselbe Runde.')}</p>
  <label>{tx('Anzeigedauer (Sekunden)')}<input disabled={!canEdit} type="number" min="30" max="86400" step="30" value={duration} onChange={event=>change(Number(event.target.value)||SCREEN_QUIZ_ROUND_SECONDS)}/></label>
  <button type="button" disabled={!canEdit} onClick={()=>change(SCREEN_QUIZ_ROUND_SECONDS)}>{SCREEN_QUIZ_ROUND_SECONDS} s</button>
  <p>{tx('Eine Runde dauert 30 Sekunden: 17 Sekunden Frage und 13 Sekunden Auflösung. Neue Fragen werden automatisch geladen.')}</p>
  <p>{tx('Die Fragen bleiben während einer Runde unverändert. Miniaturen zeigen eine statische Vorschau.')}</p>
  <p>{tx('Nur im Vor- und Nachprogramm verfügbar. Für die Countdown-Schnellanzeige lässt sich Screenquiz unter Einstellungen → Schnellanzeigen zuschalten.')}</p>
 </section>;
}
