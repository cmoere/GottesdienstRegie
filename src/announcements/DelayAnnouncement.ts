import type {ServiceDelaySnapshot} from '../../shared/serviceDelay';
import {formatDelaySpoken,serviceDelayText,serviceStartsEarly} from '../../shared/serviceDelay';
import type {SpokenAnnouncement} from './types';
type Times=Omit<ServiceDelaySnapshot,'revision'>;
export function buildDelayAnnouncement(times:Times|null,now:number):SpokenAnnouncement|null{
 if(!times||![times.plannedAtMs,times.effectiveAtMs,now].every(Number.isFinite))return null;
 const text=serviceDelayText({...times,revision:0},now);
 if(!text)return null;
 const sentence=(value?:string)=>{const text=value?.trim()??'';return text&&!/[.!?…]$/.test(text)?text+'.':text};
 const reason=times.reason.trim(),early=serviceStartsEarly(times),spokenReason=sentence(reason),spokenReasonEn=sentence(times.reasonEn);
 // Approximate shift, rounded to five minutes and always spoken as "circa"; without a new start time it stays "einige Minuten".
 const shift=Math.abs(times.effectiveAtMs-times.plannedAtMs)/60000,rounded=shift<2.5?0:Math.max(5,Math.round(shift/5)*5);
 const amountDe=rounded?`circa ${formatDelaySpoken(rounded)}`:'einige Minuten',amountEn=rounded?`about ${formatDelaySpoken(rounded,'en')}`:'a few minutes';
 // Spoken in the style of station announcements; the screen keeps the short notice from serviceDelayText.
 const german=early
  ?[`Sehr geehrte Gäste, bitte beachten Sie: Unser Gottesdienst beginnt heute ${amountDe} früher als geplant.`,spokenReason,'Bitte nehmen Sie rechtzeitig Ihre Plätze ein. Vielen Dank.']
  :[`Sehr geehrte Gäste, bitte beachten Sie: Der Beginn unseres Gottesdienstes verzögert sich heute um ${amountDe}.`,spokenReason,'Wir bitten um Ihr Verständnis.'];
 const english=early
  ?[`Dear guests, please note: today’s service will begin ${amountEn} earlier than planned.`,spokenReasonEn,'Please take your seats in good time. Thank you.']
  :[`Dear guests, please note: the start of today’s service is delayed by ${amountEn}.`,spokenReasonEn,'We apologise for any inconvenience.'];
 const englishText=!reason||times.reasonEn?.trim()?english.filter(Boolean).join(' '):undefined;
 const revision=JSON.stringify([times.plannedAtMs,times.effectiveAtMs,reason,times.reasonEn]);
 return{id:'service-delay',title:early?'Früherer Gottesdienstbeginn':'Verspätung des Gottesdienstes',text:german.filter(Boolean).join(' '),...(englishText?{englishText}:{}),revision,priority:'normal'};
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
