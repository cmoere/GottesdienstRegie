import type {ServiceItem} from '../store';

/** Original remains hosted and unmodified. Never accept a replacement from imported metadata. */
export const SCREEN_QUIZ_URL='https://pgbielefeld.neocities.org/screenquiz';
export const SCREEN_QUIZ_QUESTION_SECONDS=17;
export const SCREEN_QUIZ_ANSWER_SECONDS=13;
export const SCREEN_QUIZ_ROUND_SECONDS=SCREEN_QUIZ_QUESTION_SECONDS+SCREEN_QUIZ_ANSWER_SECONDS;
export function screenQuizDuration(value:unknown):number{const seconds=Number(value);return Number.isFinite(seconds)?Math.min(86400,Math.max(SCREEN_QUIZ_ROUND_SECONDS,Math.round(seconds))):SCREEN_QUIZ_ROUND_SECONDS}
export function screenQuizCountdownPatch(item:ServiceItem,enabled:boolean):Partial<ServiceItem>{
 return{metadata:{...item.metadata,screenQuiz:enabled},slides:item.slides.map(slide=>({...slide,elements:slide.elements.map(element=>element.type==='text'&&Number(element.properties.timerDurationSeconds)>0?{...element,properties:{...element.properties,screenQuiz:enabled}}:element)}))};
}
