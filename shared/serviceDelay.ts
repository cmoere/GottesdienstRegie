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
 const delayed=nowMs>=state.plannedAtMs||state.effectiveAtMs>state.plannedAtMs&&state.effectiveAtMs>nowMs;if(!delayed)return null;
 return language==='en'?'Our service will begin a little later. Thank you for your patience.':'Unser Gottesdienst beginnt etwas später. Bitte haben Sie noch einen Moment Geduld.';
}

export function serviceDelayMinutes(state:Pick<ServiceDelaySnapshot,'plannedAtMs'|'effectiveAtMs'>,nowMs:number){return Math.max(0,Math.floor((Math.max(nowMs,state.effectiveAtMs)-state.plannedAtMs)/60000))}
export function serviceDelayLanguage(state:ServiceDelaySnapshot,nowMs:number):'de'|'en'{return state.cycleStartedAtMs===undefined||Math.max(0,nowMs-state.cycleStartedAtMs)%85000<60000?'de':'en'}
