/** What is playing on the live output, for the web control and personal monitors. */
export type RemoteMediaInfo={kind:'video'|'audio'|'announcement';durationSeconds:number|null;startedAtMs:number};
export function readRemoteMedia(value:unknown):RemoteMediaInfo|undefined{
 if(!value||typeof value!=='object')return undefined;const entry=value as Record<string,unknown>;
 const kind=entry.kind==='video'||entry.kind==='audio'||entry.kind==='announcement'?entry.kind:undefined,started=Number(entry.startedAtMs),duration=entry.durationSeconds===null?null:Number(entry.durationSeconds);
 if(!kind||!Number.isFinite(started))return undefined;
 return {kind,startedAtMs:started,durationSeconds:duration!==null&&Number.isFinite(duration)&&duration>0&&duration<86400?Math.round(duration):null};
}
