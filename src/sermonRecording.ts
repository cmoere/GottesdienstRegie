import {create} from 'zustand';
import {usePresentation,type ServiceItem,type ServiceSection} from './store';
import {AppClock} from './community/AppClock';

export type SermonSession={startedAtMs?:number;endedAtMs?:number};
/** Start and end of the sermon in the current ON AIR session, marked by the sermon recording elements. */
export const useSermonSession=create<{session:SermonSession;start:(atMs:number)=>void;end:(atMs:number)=>void;reset:()=>void}>((set,get)=>({
 session:{},
 start:atMs=>{const session=get().session;if(session.startedAtMs!==undefined&&session.endedAtMs===undefined)return;set({session:{startedAtMs:atMs}})},
 end:atMs=>{const session=get().session;if(session.startedAtMs===undefined||session.endedAtMs!==undefined||atMs<session.startedAtMs)return;set({session:{...session,endedAtMs:atMs}})},
 reset:()=>set({session:{}}),
}));

/** Items in running order (section order, then item order). */
export function runningOrder(items:ServiceItem[],sections:ServiceSection[]){
 const rank=(item:ServiceItem)=>sections.find(section=>section.id===item.sectionId)?.order??99;
 return [...items].sort((a,b)=>rank(a)-rank(b)||a.order-b.order);
}

/**
 * Which sermon markers lie between the previous and the new live item in running order, moving forward.
 * A marker counts as passed when the operator moves from an item before it to an item after it.
 */
export function passedSermonMarkers(items:ServiceItem[],sections:ServiceSection[],fromItemId:string|undefined,toItemId:string){
 const order=runningOrder(items,sections),from=fromItemId?order.findIndex(item=>item.id===fromItemId):-1,to=order.findIndex(item=>item.id===toItemId);
 if(to<0||to<=from)return {start:false,end:false};
 const between=order.slice(from+1,to);
 return {start:between.some(item=>item.type==='sermonRecordingStart'),end:between.some(item=>item.type==='sermonRecordingEnd')};
}

/** Clicking a sermon recording element while ON AIR marks the start or end now, without changing any output. */
export function markSermonBoundary(item:Pick<ServiceItem,'type'>){
 if(item.type!=='sermonRecordingStart'&&item.type!=='sermonRecordingEnd')return false;
 if(!usePresentation.getState().onAir)return true;
 const now=AppClock.now().getTime(),session=useSermonSession.getState();
 if(item.type==='sermonRecordingStart')session.start(now);else session.end(now);
 return true;
}
