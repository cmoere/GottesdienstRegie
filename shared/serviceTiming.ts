export type ServiceTiming={plannedAtMs:number;startedAtMs?:number};
export type ServiceTimingBadge={text:string;tone:'late'|'early'|'on-time'};
/**
 * Deviation of the service start from the planned start for operator views.
 * Before the start it counts up from the planned time; once service content is
 * live it freezes at the actual start. Up to 60 seconds either way is on time.
 * Self-contained so the remote page can embed it via Function#toString.
 */
export function serviceTimingBadge(timing:ServiceTiming|null|undefined,nowMs:number):ServiceTimingBadge|null{
 if(!timing||typeof timing.plannedAtMs!=='number'||!isFinite(timing.plannedAtMs)||typeof nowMs!=='number'||!isFinite(nowMs))return null;
 const started=typeof timing.startedAtMs==='number'&&isFinite(timing.startedAtMs);
 if(!started&&nowMs<timing.plannedAtMs)return null;
 const deviation=(started?timing.startedAtMs as number:nowMs)-timing.plannedAtMs,seconds=Math.floor(Math.abs(deviation)/1000);
 const pad=(value:number)=>String(value).padStart(2,'0');
 const text=(deviation<0?'-':'+')+pad(Math.floor(seconds/3600))+':'+pad(Math.floor(seconds%3600/60))+':'+pad(seconds%60);
 return {text,tone:seconds<=60?'on-time':deviation>0?'late':'early'};
}
