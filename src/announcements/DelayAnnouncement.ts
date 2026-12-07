import type {ServiceDelaySnapshot} from '../../shared/serviceDelay';
import {serviceDelayText,serviceStartsEarly} from '../../shared/serviceDelay';
import type {SpokenAnnouncement} from './types';
type Times=Omit<ServiceDelaySnapshot,'revision'>;
export function buildDelayAnnouncement(times:Times|null,now:number):SpokenAnnouncement|null{
 if(!times||![times.plannedAtMs,times.effectiveAtMs,now].every(Number.isFinite))return null;
 const text=serviceDelayText({...times,revision:0},now);
 if(!text)return null;
 const reason=times.reason.trim(),early=serviceStartsEarly(times);
 const englishBase=serviceDelayText({...times,revision:0},now,'en');
 const englishText=!reason||times.reasonEn?.trim()?[englishBase,early||englishBase?.includes('Thank you')?'':'Thank you for your patience.',times.reasonEn?.trim()].filter(Boolean).join(' '):undefined;
 const revision=JSON.stringify([times.plannedAtMs,times.effectiveAtMs,reason,times.reasonEn]);
 return{id:'service-delay',title:early?'Früherer Gottesdienstbeginn':'Verspätung des Gottesdienstes',text:[text,early||text.includes('Bitte haben Sie')?'':'Bitte haben Sie noch einen Moment Geduld.',reason].filter(Boolean).join(' '),...(englishText?{englishText}:{}),revision,priority:'normal'};
}
/** Separate from interval messages: settle changes and repeat an eligible notice every three minutes. */
export class DelayAnnouncementGate{
 private session='';private candidate='';private since=0;private spoken='';private lastSpoken:Times|null=null;private spokenAt:number|undefined;
 next(session:string|null,times:Times|null,now:number,busy:boolean):SpokenAnnouncement|null{
  if(session!==this.session){this.session=session??'';this.candidate='';this.spoken='';this.lastSpoken=null;this.spokenAt=undefined}
  const row=session?buildDelayAnnouncement(times,now):null;
  if(!row){this.candidate='';return null}
  if(row.revision!==this.candidate){this.candidate=row.revision;this.since=now;return null}
  if(busy||now-this.since<2000)return null;
  const same=row.revision===this.spoken||Boolean(this.lastSpoken&&times&&times.effectiveAtMs<=now&&this.lastSpoken.effectiveAtMs<=now&&times.plannedAtMs===this.lastSpoken.plannedAtMs&&times.reason.trim()===this.lastSpoken.reason.trim()&&times.reasonEn?.trim()===this.lastSpoken.reasonEn?.trim());
  if(same&&this.spokenAt!==undefined&&now-this.spokenAt<180000)return null;
  this.spoken=row.revision;this.spokenAt=now;this.lastSpoken=times?{...times}:null;return row;
 }
}
