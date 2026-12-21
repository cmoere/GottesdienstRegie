import {normalizeQuizQuestions,type QuizQuestion} from '../../shared/screenQuiz';
import generalRaw from './generalQuestions.json';
import faithRaw from './faithQuestions.json';
/** Question set of a quiz slide: the congregation's own questions (community data), general knowledge in the style of
 *  screen-quiz services, Bible and church questions, or everything mixed. */
export type QuizSource='gemeinde'|'allgemein'|'glaube'|'gemischt';
export const quizSources:readonly QuizSource[]=['gemeinde','allgemein','glaube','gemischt'];
export const quizSource=(value:unknown):QuizSource=>value==='allgemein'||value==='glaube'||value==='gemischt'?value:'gemeinde';
const generalQuestions=normalizeQuizQuestions(generalRaw),faithQuestions=normalizeQuizQuestions(faithRaw);
export const getGeneralQuizQuestions=()=>generalQuestions;
export const getFaithQuizQuestions=()=>faithQuestions;
const interleave=(...lists:QuizQuestion[][])=>{const mixed:QuizQuestion[]=[],length=Math.max(0,...lists.map(list=>list.length));for(let i=0;i<length;i++)for(const list of lists)if(list[i])mixed.push(list[i]);return mixed.slice(0,100)};
export function quizDeck(source:QuizSource,congregation:QuizQuestion[]=questions):QuizQuestion[]{
 if(source==='allgemein')return generalQuestions;
 if(source==='glaube')return faithQuestions;
 if(source==='gemischt')return interleave(congregation,generalQuestions,faithQuestions);
 // Without community questions (offline, none entered yet) the slide shows general questions instead of staying empty.
 return congregation.length?congregation:generalQuestions;
}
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
export function quizTakeProperties(startedAtMs:number,source:QuizSource='gemeinde'){const deck=quizDeck(source),offset=deck.length?Math.abs(Math.floor(startedAtMs/1000))%deck.length:0;return{screenQuizQuestionsJson:JSON.stringify([...deck.slice(offset),...deck.slice(0,offset)]),screenQuizStartedAtMs:startedAtMs}}
export function readQuizTake(properties:Record<string,unknown>):QuizQuestion[]{try{const value=String(properties.screenQuizQuestionsJson??'');return value.length<=700000?normalizeQuizQuestions(JSON.parse(value)):[]}catch{return []}}
