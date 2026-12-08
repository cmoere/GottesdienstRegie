/** What is playing on the live output, for the web control and personal monitors. */
export type RemoteMediaInfo={kind:'video'|'audio'|'announcement';durationSeconds:number|null;startedAtMs:number;texts?:{language:string;text:string}[]};
export function readRemoteMedia(value:unknown):RemoteMediaInfo|undefined{
 if(!value||typeof value!=='object')return undefined;const entry=value as Record<string,unknown>;
 const kind=entry.kind==='video'||entry.kind==='audio'||entry.kind==='announcement'?entry.kind:undefined,started=Number(entry.startedAtMs),duration=entry.durationSeconds===null?null:Number(entry.durationSeconds);
 if(!kind||!Number.isFinite(started))return undefined;
 const texts=kind==='announcement'&&Array.isArray(entry.texts)?entry.texts.slice(0,12).flatMap(value=>{const item=value as Record<string,unknown>;return typeof item?.language==='string'&&/^[a-z]{2,3}$/.test(item.language)&&typeof item.text==='string'&&item.text.trim()?[{language:item.language,text:item.text.trim().slice(0,2000)}]:[]}):[];
 return {kind,startedAtMs:started,...(texts.length?{texts}:{}),durationSeconds:duration!==null&&Number.isFinite(duration)&&duration>0&&duration<86400?Math.round(duration):null};
}
