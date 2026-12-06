import {EventService,type ChurchEvent} from './community/EventService';
import {readDelayReason,readDelayReasonFields} from '../shared/delayReasons';
export function localServiceTime(date:string,time:string):number|undefined{
 return new EventService().getPlannedStart({eventKey:'local',titel:'',start_datum:date,start_uhrzeit:time,ende_datum:'',ende_uhrzeit:''})?.getTime();
}
export function serviceDelayTimes(input:{date:string;serviceTime:string;eventKey?:string},events:Array<Record<string,unknown>>,localPlan?:number,effectiveOverride?:number){
 const service=new EventService(events as ChurchEvent[]),event=input.eventKey?service.getByKey(input.eventKey):null;
 if(input.eventKey&&(!event||service.isCancelled(event)))return null;
 const local=localServiceTime(input.date,input.serviceTime),plannedAtMs=event?service.getPlannedStart(event)?.getTime():localPlan??local,effectiveAtMs=effectiveOverride??(event?service.getEffectiveStart(event)?.getTime():local);
 if(!Number.isFinite(plannedAtMs)||!Number.isFinite(effectiveAtMs))return null;
 return {plannedAtMs:plannedAtMs!,effectiveAtMs:effectiveAtMs!,reason:event?readDelayReason(event).slice(0,2000):'',...(event&&readDelayReasonFields(event).delayReasonEn?{reasonEn:readDelayReasonFields(event).delayReasonEn.slice(0,2000)}:{})};
}
/** Effective end of the linked event, or undefined when it is missing, cancelled or has no end. */
export function serviceEventEndAtMs(eventKey:string|undefined,events:Array<Record<string,unknown>>){
 if(!eventKey)return undefined;const service=new EventService(events as ChurchEvent[]),event=service.getByKey(eventKey);
 if(!event||service.isCancelled(event)||service.isTrashed(event))return undefined;const end=service.getEffectiveEnd(event)?.getTime();return end!==undefined&&Number.isFinite(end)?end:undefined;
}
