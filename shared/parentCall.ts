/** Parent call (Proclaim "On-Screen Message"): a short number or name shown discreetly on MAIN without changing the slide. */
export type ParentCallState={revision:number;text:string;shownAtMs:number;untilMs:number};
export const PARENT_CALL_MAX_LENGTH=24;
/** Undefined means invalid; null clears the call. */
export function readParentCall(value:unknown):ParentCallState|null|undefined{
 if(value===null)return null;
 if(!value||typeof value!=='object'||Array.isArray(value))return undefined;
 const data=value as Record<string,unknown>,keys=Object.keys(data);
 if(keys.some(key=>!['revision','text','shownAtMs','untilMs'].includes(key)))return undefined;
 const text=typeof data.text==='string'?data.text.replace(/[\u0000-\u001f<>]/g,'').replace(/\s+/g,' ').trim():'';
 if(!text||text.length>PARENT_CALL_MAX_LENGTH)return undefined;
 for(const key of ['revision','shownAtMs','untilMs'])if(typeof data[key]!=='number'||!Number.isFinite(data[key] as number)||(data[key] as number)<0)return undefined;
 if((data.untilMs as number)<(data.shownAtMs as number))return undefined;
 return{revision:data.revision as number,text,shownAtMs:data.shownAtMs as number,untilMs:data.untilMs as number};
}
