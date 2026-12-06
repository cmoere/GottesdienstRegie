import {create} from 'zustand';
import {readAiTimingEstimates,readTimingHistory,recordTimingSample,type AiTimingEstimates,type TimingHistory} from '../shared/slideTiming';

const HISTORY_KEY='gottesdienstregie.slide-timing-history.v1',AI_KEY='gottesdienstregie.slide-timing-ai.v1';
const load=<T,>(key:string,read:(value:unknown)=>T,fallback:T):T=>{try{const raw=localStorage.getItem(key);return raw&&raw.length<2_000_000?read(JSON.parse(raw)):fallback}catch{return fallback}};
const save=(key:string,value:unknown)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{/* Advisory data only: a full or blocked storage must never affect live operation. */}};

type SlideTimingState={history:TimingHistory;ai:AiTimingEstimates;record:(key:string|string[],seconds:number)=>void;mergeAi:(estimates:AiTimingEstimates)=>void};
/** Locally stored experience and AI estimates for slide durations on this computer. */
export const useSlideTiming=create<SlideTimingState>((set,get)=>({
 history:load(HISTORY_KEY,readTimingHistory,{}),
 ai:load(AI_KEY,readAiTimingEstimates,{}),
 record:(key,seconds)=>{let history=get().history;for(const entry of Array.isArray(key)?key:[key])history=recordTimingSample(history,entry,seconds);if(history===get().history)return;set({history});save(HISTORY_KEY,history)},
 mergeAi:estimates=>{const ai=readAiTimingEstimates({...get().ai,...estimates});const keys=Object.keys(ai);const capped=keys.length>3000?Object.fromEntries(keys.slice(-3000).map(key=>[key,ai[key]])):ai;set({ai:capped});save(AI_KEY,capped)},
}));
