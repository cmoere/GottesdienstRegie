/** Public display state only; never an event record or authored slide. */
export type ServiceSession={started?:boolean;startedAtMs?:number;announcedAtMs?:number;delayEpoch?:number;deferred?:boolean;plannedAtMs?:number;scheduledAtMs?:number;countdownComplete?:boolean};
export type ServiceDelaySnapshot={revision:number;plannedAtMs:number;effectiveAtMs:number;reason:string;reasonEn?:string;cycleStartedAtMs?:number};
export function readServiceDelaySnapshot(value:unknown):ServiceDelaySnapshot|null|undefined{
 if(value===null)return null;if(!value||typeof value!=='object'||Array.isArray(value))return;
 const state=value as ServiceDelaySnapshot;if(Object.keys(state).some(key=>!['revision','plannedAtMs','effectiveAtMs','reason','reasonEn','cycleStartedAtMs'].includes(key))||!Number.isSafeInteger(state.revision)||state.revision<0||![state.plannedAtMs,state.effectiveAtMs].every(time=>typeof time==='number'&&Number.isSafeInteger(time)&&time>0&&Number.isFinite(new Date(time).getTime()))||typeof state.reason!=='string'||state.reason.length>2000)return;
 if(state.reasonEn!==undefined&&(typeof state.reasonEn!=='string'||state.reasonEn.length>2000)||state.cycleStartedAtMs!==undefined&&(!Number.isSafeInteger(state.cycleStartedAtMs)||state.cycleStartedAtMs<0))return;
 return {...state};
}
/** Visitors are told that the service starts later, never a computed or saved clock time. */
export function serviceDelayText(state:ServiceDelaySnapshot|null|undefined,nowMs:number,language:'de'|'en'='de'):string|null{
 if(!state||!Number.isFinite(nowMs))return null;
 // An earlier start is announced until it is reached; afterwards the service is running, never "later".
 if(serviceStartsEarly(state)){if(nowMs>=state.effectiveAtMs)return null;return language==='en'?'Our service will begin a little earlier today.':'Unser Gottesdienst beginnt heute etwas früher als geplant.'}
 const delayed=nowMs>=state.plannedAtMs||state.effectiveAtMs>state.plannedAtMs&&state.effectiveAtMs>nowMs;if(!delayed)return null;
 // "A little later" fits short delays only; from half an hour on the notice says plainly that it is later than planned.
 if(Math.max(nowMs,state.effectiveAtMs)-state.plannedAtMs>=30*60000)return language==='en'?'Our service will begin later than planned today. Thank you for your patience.':'Unser Gottesdienst beginnt heute später als geplant. Vielen Dank für Ihre Geduld.';
 return language==='en'?'Our service will begin a little later. Thank you for your patience.':'Unser Gottesdienst beginnt etwas später. Bitte haben Sie noch einen Moment Geduld.';
}

/** The control room moved the start to an earlier time than planned. */
export function serviceStartsEarly(state:Pick<ServiceDelaySnapshot,'plannedAtMs'|'effectiveAtMs'>){return state.effectiveAtMs<state.plannedAtMs-30000}
/** Minutes the start was brought forward (0 when not early). */
export function serviceEarlyMinutes(state:Pick<ServiceDelaySnapshot,'plannedAtMs'|'effectiveAtMs'>){return serviceStartsEarly(state)?Math.round((state.plannedAtMs-state.effectiveAtMs)/60000):0}
export function serviceDelayMinutes(state:Pick<ServiceDelaySnapshot,'plannedAtMs'|'effectiveAtMs'>,nowMs:number){return Math.max(0,Math.floor((Math.max(nowMs,state.effectiveAtMs)-state.plannedAtMs)/60000))}
export function serviceDelayLanguage(state:ServiceDelaySnapshot,nowMs:number):'de'|'en'{return state.cycleStartedAtMs===undefined||Math.max(0,nowMs-state.cycleStartedAtMs)%85000<60000?'de':'en'}

/** Delay length for screens: "25 Min.", "1 Std. 20 Min.", "2 Std." (English: "25 min", "1 h 20 min"). */
export function formatDelayShort(minutes:number,language:'de'|'en'='de'){
 const total=Math.max(0,Math.round(minutes)),hours=Math.floor(total/60),rest=total%60;
 if(language==='en')return hours?`${hours} h${rest?` ${rest} min`:''}`:`${rest} min`;
 return hours?`${hours} Std.${rest?` ${rest} Min.`:''}`:`${rest} Min.`;
}
/** Delay length for speech: "25 Minuten", "eine Stunde und 20 Minuten", "zwei Stunden". */
export function formatDelaySpoken(minutes:number,language:'de'|'en'='de'){
 const total=Math.max(0,Math.round(minutes)),hours=Math.floor(total/60),rest=total%60;
 if(language==='en'){const h=hours===1?'one hour':hours===2?'two hours':`${hours} hours`;return hours?(rest?`${h} and ${rest} minutes`:h):`${rest} minutes`}
 const h=hours===1?'eine Stunde':hours===2?'zwei Stunden':hours===3?'drei Stunden':`${hours} Stunden`;
 return hours?(rest?`${h} und ${rest} Minuten`:h):`${rest} Minuten`;
}
