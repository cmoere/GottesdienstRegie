import type {AiProgress} from '../../shared/aiProgress';
/** Expected duration of a slide draft on this computer. Starts with cautious defaults and learns from finished runs
 *  (model start and seconds per slide, separately for the normal and the ON AIR model). */
const KEY='gottesdienstregie.ai-duration.v1';
type Learned={load:number;perSlide:number;runs:number};
type Store={normal?:Learned;live?:Learned};
const DEFAULTS:Record<'normal'|'live',Learned>={normal:{load:45,perSlide:22,runs:0},live:{load:25,perSlide:12,runs:0}};
function read():Store{try{const value=JSON.parse(localStorage.getItem(KEY)??'{}');return value&&typeof value==='object'?value:{}}catch{return{}}}
const valid=(value:unknown):value is Learned=>!!value&&typeof value==='object'&&Number.isFinite((value as Learned).load)&&Number.isFinite((value as Learned).perSlide);
export function learnedDuration(model:'normal'|'live'):Learned{const stored=read()[model];return valid(stored)?stored:DEFAULTS[model]}
export function estimateDraftDurationSeconds(model:'normal'|'live',count:number,options:{design?:boolean;notes?:boolean;source?:boolean}={}){
 const learned=learnedDuration(model),factor=1+(options.design?0.35:0)+(options.notes?0.25:0);
 return Math.round(learned.load+(options.source?8:0)+learned.perSlide*factor*Math.max(1,count));
}
/** Remembers a finished run (moving average, so a slow first start does not dominate). */
export function recordDraftDuration(model:'normal'|'live',loadSeconds:number,totalSeconds:number,count:number,options:{design?:boolean;notes?:boolean}={}){
 if(!(totalSeconds>0)||!(count>0)||loadSeconds<0||loadSeconds>totalSeconds)return;
 const factor=1+(options.design?0.35:0)+(options.notes?0.25:0),perSlide=(totalSeconds-loadSeconds)/count/factor;
 const previous=learnedDuration(model),weight=previous.runs?0.35:0.6;
 const next={load:Math.round(previous.load*(1-weight)+loadSeconds*weight),perSlide:Math.round((previous.perSlide*(1-weight)+perSlide*weight)*10)/10,runs:previous.runs+1};
 try{localStorage.setItem(KEY,JSON.stringify({...read(),[model]:next}))}catch{/* only an estimate */}
}
/** Progress 0…0.97 from elapsed time and the slides already written, plus the remaining seconds. */
export function draftProgress(elapsed:number,estimate:number,progress:AiProgress|null,count:number,load:number){
 const timeFraction=estimate>0?elapsed/estimate:0;
 let stageFraction=0;
 if(progress?.stage==='writing'&&(progress.items??0)>0)stageFraction=(load+((progress.items??1)-0.5)*Math.max(1,(estimate-load)/Math.max(1,count)))/Math.max(1,estimate);
 if(progress?.stage==='checking')stageFraction=0.92;
 if(progress?.stage==='repairing')stageFraction=Math.max(0.85,timeFraction);
 const fraction=Math.min(0.97,Math.max(timeFraction,stageFraction,0));
 // When the run is slower than expected, the remaining time grows with it instead of sticking at "a few seconds".
 const projected=fraction>0.15?Math.max(estimate,elapsed/fraction):estimate;
 return{fraction,remaining:Math.max(0,Math.round(projected-elapsed))};
}
