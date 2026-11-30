/** Public display state only; never an event record or authored slide. */
export type ServiceSession={started?:boolean;deferred?:boolean;plannedAtMs?:number;scheduledAtMs?:number;countdownComplete?:boolean};
export type ServiceDelaySnapshot={revision:number;plannedAtMs:number;effectiveAtMs:number;reason:string};
export function readServiceDelaySnapshot(value:unknown):ServiceDelaySnapshot|null|undefined{
 if(value===null)return null;if(!value||typeof value!=='object'||Array.isArray(value))return;
 const state=value as ServiceDelaySnapshot;if(Object.keys(state).some(key=>!['revision','plannedAtMs','effectiveAtMs','reason'].includes(key))||!Number.isSafeInteger(state.revision)||state.revision<0||![state.plannedAtMs,state.effectiveAtMs].every(time=>typeof time==='number'&&Number.isSafeInteger(time)&&time>0&&Number.isFinite(new Date(time).getTime()))||typeof state.reason!=='string'||state.reason.length>2000)return;
 return {...state};
}
export function serviceDelayText(state:ServiceDelaySnapshot|null|undefined,nowMs:number):string|null{
 if(!state||!Number.isFinite(nowMs))return null;
 if(state.effectiveAtMs>state.plannedAtMs&&state.effectiveAtMs>nowMs)return 'Unser Gottesdienst beginnt voraussichtlich um '+new Date(state.effectiveAtMs).toLocaleTimeString('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit'})+' Uhr.';
 return nowMs>=state.plannedAtMs?'Unser Gottesdienst beginnt etwas später. Bitte haben Sie noch einen Moment Geduld.':null;
}
