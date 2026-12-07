import {useEffect,useState} from 'react';
import {getChurchEvent,type ChurchEvent} from './events';
import {getCommunityRuntimeSnapshot,subscribeCommunityRuntime} from './community/communityRuntime';

/**
 * The linked church event of the presentation. The community events may arrive after the presentation (start-up, back from ON AIR)
 * or be briefly empty, so the event is looked up again on every update instead of showing the link as missing for good.
 */
export function useLinkedChurchEvent(eventKey:string|undefined,refresh?:unknown){
 const [linked,setLinked]=useState<ChurchEvent|null>(null);
 useEffect(()=>{
  if(!eventKey){setLinked(null);return}
  let active=true;
  const resolve=()=>{const known=getCommunityRuntimeSnapshot().events.find(event=>event?.eventKey===eventKey) as ChurchEvent|undefined;if(known){setLinked(known);return}void getChurchEvent(eventKey).then(event=>{if(active&&event)setLinked(event)}).catch(()=>{})};
  setLinked(null);resolve();
  const stop=subscribeCommunityRuntime(resolve);
  return()=>{active=false;stop()};
 },[eventKey,refresh]);
 return [linked,setLinked] as const;
}
