import {useEffect,useState} from 'react';
import {getCommunityRuntimeSnapshot,subscribeCommunityRuntime} from '../community/communityRuntime';
import {getCommunionRules,subscribeCommunionRules} from '../community/communionRules';
import {AppClock} from '../community/AppClock';
import {normalizeOverviewSettings,overviewRows,type OverviewKind} from './model';

/** Rows for the communion or service overview from the current church data (control window). */
export function currentOverviewRows(kind:OverviewKind,properties:Record<string,unknown>){
 const snapshot=getCommunityRuntimeSnapshot();
 return overviewRows(kind,snapshot.events as Record<string,unknown>[],snapshot.rooms,getCommunionRules(),normalizeOverviewSettings(kind,properties),AppClock.now().getTime());
}

/** Live rows that follow changes in Firebase; used where no prepared rows came with the slide (editor and preview). */
export function useOverviewRowsJson(kind:OverviewKind,properties:Record<string,unknown>,prepared:unknown){
 const [json,setJson]=useState(()=>typeof prepared==='string'?prepared:JSON.stringify(currentOverviewRows(kind,properties)));
 const days=properties.overviewDays,limit=properties.overviewLimit;
 useEffect(()=>{
  if(typeof prepared==='string'){setJson(prepared);return}
  const update=()=>setJson(JSON.stringify(currentOverviewRows(kind,{overviewDays:days,overviewLimit:limit})));
  update();const offCommunity=subscribeCommunityRuntime(update),offRules=subscribeCommunionRules(update),timer=setInterval(update,60_000);
  return()=>{offCommunity();offRules();clearInterval(timer)};
 },[kind,prepared,days,limit]);
 return json;
}
