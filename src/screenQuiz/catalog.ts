import {normalizeQuizQuestions,type QuizQuestion} from '../../shared/screenQuiz';
/** Question set of a quiz slide: the congregation's own questions (community data), numbers & facts generated at
 *  runtime from free World Bank open data (no questions are bundled in the source), or both mixed. */
export type QuizSource='gemeinde'|'statistik'|'gemischt';
export const quizSources:readonly QuizSource[]=['gemeinde','statistik','gemischt'];
// Legacy values from 0.99.53 ('allgemein', 'glaube') map onto the remaining sources.
export const quizSource=(value:unknown):QuizSource=>value==='statistik'||value==='allgemein'?'statistik':value==='gemischt'?'gemischt':'gemeinde';
let statistics:QuizQuestion[]=[],statisticsInflight:Promise<void>|undefined,statisticsAt=0;
export const getStatisticsQuizQuestions=()=>statistics;
export function refreshStatisticsQuestions(force=false):Promise<void>{
 if(statisticsInflight)return statisticsInflight;if(!force&&statistics.length&&Date.now()-statisticsAt<3600000)return Promise.resolve();
 const api=window.desktop?.community?.statisticsQuiz;if(!api)return Promise.resolve();
 statisticsInflight=api().then(raw=>{statistics=normalizeQuizQuestions(raw);statisticsAt=Date.now();listeners.forEach(fn=>fn())}).catch(error=>console.error('SCREEN_QUIZ_STATISTICS',error)).finally(()=>{statisticsInflight=undefined});return statisticsInflight;
}
/** Test hook: replace the runtime statistics questions. */
export const setStatisticsQuizQuestions=(list:QuizQuestion[])=>{statistics=list;listeners.forEach(fn=>fn())};
const interleave=(...lists:QuizQuestion[][])=>{const mixed:QuizQuestion[]=[],length=Math.max(0,...lists.map(list=>list.length));for(let i=0;i<length;i++)for(const list of lists)if(list[i])mixed.push(list[i]);return mixed};
export function quizDeck(source:QuizSource,congregation:QuizQuestion[]=questions):QuizQuestion[]{
 if(source==='statistik')return statistics;
 if(source==='gemischt')return interleave(congregation,statistics);
 // Without community questions (offline, none entered yet) the slide shows numbers & facts instead of staying empty.
 return congregation.length?congregation:statistics;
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
export function quizTakeProperties(startedAtMs:number,source:QuizSource='gemeinde',durationMs?:number){const deck=quizDeck(source),offset=deck.length?Math.abs(Math.floor(startedAtMs/1000))%deck.length:0;return{...(durationMs&&Number.isFinite(durationMs)?{screenQuizDurationMs:Math.round(durationMs)}:{}),screenQuizQuestionsJson:JSON.stringify([...deck.slice(offset),...deck.slice(0,offset)]),screenQuizStartedAtMs:startedAtMs}}
export function readQuizTake(properties:Record<string,unknown>):QuizQuestion[]{try{const value=String(properties.screenQuizQuestionsJson??'');return value.length<=700000?normalizeQuizQuestions(JSON.parse(value)):[]}catch{return []}}
