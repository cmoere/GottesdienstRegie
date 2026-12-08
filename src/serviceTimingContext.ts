import {EventService,type ChurchEvent} from './community/EventService';
import {estimateServiceSlides,expectedSermonSeconds,isSermonItem,planServiceTiming,timingContextFor,type AiTimingEstimates,type TimingContext,type TimingHistory} from '../shared/slideTiming';
import type {usePresentation} from './store';
type State=ReturnType<typeof usePresentation.getState>;
/** Kind of service and preacher of the linked event, or an empty context without a usable event. */
/** Kind of service from the linked event; preacher from the event or, usually, from the sermon planned for that date. */
export function serviceTimingContext(eventKey:string|undefined,events:Array<Record<string,unknown>>,sermonPreacher?:string):TimingContext{
 if(!eventKey)return sermonPreacher?{preacher:sermonPreacher}:{};
 const service=new EventService(events as ChurchEvent[]),event=service.getByKey(eventKey);
 return event&&!service.isCancelled(event)?timingContextFor(event,sermonPreacher):sermonPreacher?{preacher:sermonPreacher}:{};
}

/** Planned end shifted by an announced later start; automatic end extensions are deliberately ignored. */
export function serviceTimingEndAtMs(state:Pick<State,'eventLink'|'serviceSession'>,events:Array<Record<string,unknown>>){
 const key=state.eventLink?.eventKey;if(!key)return undefined;
 const service=new EventService(events as ChurchEvent[]),event=service.getByKey(key);if(!event||service.isCancelled(event))return undefined;
 const end=service.getPlannedEnd(event)?.getTime();if(end===undefined||!Number.isFinite(end))return undefined;
 const planned=state.serviceSession?.plannedAtMs,announced=state.serviceSession?.announcedAtMs;
 return planned!==undefined&&announced!==undefined&&announced>planned?end+announced-planned:end;
}
/** While a sermon item is live in the service, the time its remaining slides should end, for the preacher's monitor. */
export function sermonEndsAtMs(state:Pick<State,'onAir'|'items'|'liveItemId'|'liveSlideId'|'liveTakenAtMs'|'eventLink'|'serviceSession'>,events:Array<Record<string,unknown>>,sources:{history:TimingHistory;ai:AiTimingEstimates;sermonPreacher?:string;sermonStartedAtMs?:number},nowMs:number){
 const item=state.items.find(entry=>entry.id===state.liveItemId);
 if(!state.onAir||item?.sectionId==='post')return undefined;
 const context=serviceTimingContext(state.eventLink?.eventKey,events,sources.sermonPreacher),entries=estimateServiceSlides(state.items,{history:sources.history,ai:sources.ai,context});
 // Between the sermon recording elements the sermon runs from its marked start, independent of slide changes.
 if(sources.sermonStartedAtMs!==undefined){const sermonIds=new Set(state.items.filter(entry=>isSermonItem(entry)).map(entry=>entry.id)),expected=expectedSermonSeconds(sources.history,context)??entries.filter(entry=>sermonIds.has(entry.itemId)).reduce((sum,entry)=>sum+entry.seconds,0);return expected>0?Math.round(sources.sermonStartedAtMs+expected*1000):undefined}
 if(!item||item.sectionId!=='service'||!isSermonItem(item))return undefined;
 const plan=planServiceTiming(entries,{currentSlideId:state.liveSlideId,slideStartedAtMs:state.liveTakenAtMs??nowMs,nowMs,endAtMs:serviceTimingEndAtMs(state,events)});
 return plan?Math.round(nowMs+plan.itemRemainingMs):undefined;
}

/** While service content is live: when the rest of the service will probably end at the current pace
 *  (remaining time of the live slide plus the estimated time of every later service slide). */
export function forecastServiceEndAtMs(state:Pick<State,'onAir'|'items'|'liveItemId'|'liveSlideId'|'liveTakenAtMs'|'eventLink'>,events:Array<Record<string,unknown>>,sources:{history:TimingHistory;ai:AiTimingEstimates;sermonPreacher?:string},nowMs:number){
 const item=state.items.find(entry=>entry.id===state.liveItemId);
 if(!state.onAir||!item||item.sectionId!=='service')return undefined;
 const context=serviceTimingContext(state.eventLink?.eventKey,events,sources.sermonPreacher),entries=estimateServiceSlides(state.items,{history:sources.history,ai:sources.ai,context});
 const plan=planServiceTiming(entries,{currentSlideId:state.liveSlideId,slideStartedAtMs:state.liveTakenAtMs??nowMs,nowMs});
 return plan?Math.round(nowMs+Math.max(0,plan.slideRemainingMs)+plan.restPlannedMs):undefined;
}
