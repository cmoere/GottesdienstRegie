import type {LiveQuizAnswer,LiveQuizSession} from './liveQuiz';
export type {LiveQuizAnswer,LiveQuizSession} from './liveQuiz';

/** Light LiveQuiz entry point: the Firebase SDK behind ./liveQuiz loads on first use,
 * so the control and output windows start without it. */
export const LIVE_QUIZ_JOIN_BASE='https://pgbielefeld.neocities.org/quiz';
export const liveQuizSessionKey=(quizId:string)=>`gottesdienstregie.liveQuiz.${quizId}`;
let module:Promise<typeof import('./liveQuiz')>|null=null;
const load=()=>module??=import('./liveQuiz');

export function quizJoinUrl(code:string){return `${LIVE_QUIZ_JOIN_BASE}?code=${encodeURIComponent(code)}`}
export function storedLiveQuizSessionId(quizId:string){return sessionStorage.getItem(liveQuizSessionKey(quizId))??''}

export async function createLiveQuizSession(...args:Parameters<typeof import('./liveQuiz').createLiveQuizSession>){return (await load()).createLiveQuizSession(...args)}
export async function openLiveQuizQuestion(...args:Parameters<typeof import('./liveQuiz').openLiveQuizQuestion>){return (await load()).openLiveQuizQuestion(...args)}
export async function returnLiveQuizToLobby(...args:Parameters<typeof import('./liveQuiz').returnLiveQuizToLobby>){return (await load()).returnLiveQuizToLobby(...args)}
export async function endLiveQuizSession(...args:Parameters<typeof import('./liveQuiz').endLiveQuizSession>){return (await load()).endLiveQuizSession(...args)}

function deferredWatch<T>(start:(api:typeof import('./liveQuiz'))=>()=>void,onError:()=>void):()=>void{
 let stopped=false,stop:(()=>void)|null=null;
 load().then(api=>{if(!stopped)stop=start(api)},()=>{if(!stopped)onError()});
 return()=>{stopped=true;stop?.();stop=null};
}
export function watchLiveQuizSession(sessionId:string,listener:(session:LiveQuizSession|null)=>void){return deferredWatch(api=>api.watchLiveQuizSession(sessionId,listener),()=>listener(null))}
export function watchLiveQuizAnswers(sessionId:string,listener:(answers:LiveQuizAnswer[])=>void){return deferredWatch(api=>api.watchLiveQuizAnswers(sessionId,listener),()=>listener([]))}
