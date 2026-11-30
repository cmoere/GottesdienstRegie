import {useSyncExternalStore} from 'react';
import {SermonCatalog} from '../../shared/SermonCatalog';
import type {SermonSnapshot} from '../../shared/sermons';
let snapshot:SermonSnapshot={revision:0,state:'loading',slots:[],nextRefreshAt:0};
const listeners=new Set<()=>void>();let generation=0,stop:(()=>void)|undefined;
function receive(value:SermonSnapshot){if(value.revision<snapshot.revision)return;snapshot=value;listeners.forEach(listener=>listener())}
async function start(epoch:number){
 const bridge=window.desktop?.community;
 if(bridge?.sermons&&bridge.onSermons){
  stop=bridge.onSermons(value=>{if(epoch===generation)receive(value)});
  try{const value=await bridge.sermons();if(epoch===generation)receive(value)}catch{if(epoch===generation)receive({...snapshot,revision:snapshot.revision+1,state:'error',slots:[]})}
  return;
 }
 try{
  const [{communityDatabase},{onValue,ref}]=await Promise.all([import('../firebase'),import('firebase/database')]);
  if(epoch!==generation)return;
  const catalog=new SermonCatalog((next,error)=>{const stops=(['predigten','series'] as const).map(path=>onValue(ref(communityDatabase,path),value=>next(path,value.val()??{}),error));return()=>stops.forEach(dispose=>dispose())});
  catalog.subscribe(receive);stop=()=>catalog.dispose();catalog.start();
 }catch{if(epoch===generation)receive({...snapshot,revision:snapshot.revision+1,state:'error',slots:[]})}
}
function subscribe(listener:()=>void){
 listeners.add(listener);if(listeners.size===1){snapshot={revision:0,state:'loading',slots:[],nextRefreshAt:0};void start(++generation)}
 return()=>{listeners.delete(listener);if(!listeners.size){generation++;stop?.();stop=undefined}};
}
export function useSermonCatalog(){return useSyncExternalStore(subscribe,()=>snapshot,()=>snapshot)}
