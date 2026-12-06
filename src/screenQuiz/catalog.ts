import {normalizeQuizQuestions,type QuizQuestion} from '../../shared/screenQuiz';
let questions:QuizQuestion[]=[],loaded=false,inflight:Promise<void>|undefined,lastAt=0;
const listeners=new Set<()=>void>();
export const getQuizQuestions=()=>questions;
export const quizCatalogLoaded=()=>loaded;
export const subscribeQuizQuestions=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn)}};
export function refreshQuizQuestions(force=false):Promise<void>{
 if(inflight)return inflight;if(!force&&loaded&&Date.now()-lastAt<25000)return Promise.resolve();
 const api=window.desktop?.community?.quiz;if(!api)return Promise.resolve();
 inflight=api().then(raw=>{questions=normalizeQuizQuestions(raw);loaded=true;lastAt=Date.now();listeners.forEach(fn=>fn())}).catch(error=>console.error('SCREEN_QUIZ_READ',error)).finally(()=>{inflight=undefined});return inflight;
}
/** The operator pins a bounded immutable deck to each take. Outputs never fetch or randomize independently. */
export function quizTakeProperties(startedAtMs:number){const offset=questions.length?Math.abs(Math.floor(startedAtMs/1000))%questions.length:0;return{screenQuizQuestionsJson:JSON.stringify([...questions.slice(offset),...questions.slice(0,offset)]),screenQuizStartedAtMs:startedAtMs}}
export function readQuizTake(properties:Record<string,unknown>):QuizQuestion[]{try{const value=String(properties.screenQuizQuestionsJson??'');return value.length<=700000?normalizeQuizQuestions(JSON.parse(value)):[]}catch{return []}}
