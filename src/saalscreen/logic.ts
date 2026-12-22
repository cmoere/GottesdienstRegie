import {createSaalscreenEngine,type SaalscreenData,type SaalscreenEventFacts} from './engine';

/**
 * Judges events with the Saalscreen rules without drawing anything: a short-lived engine runs
 * against a detached document. Used by the room notice at the start of the post-service loop.
 */
export function saalscreenFacts(data:Pick<SaalscreenData,'events'|'rooms'>,nowMs:number):SaalscreenEventFacts[]{
 const document=window.document.implementation.createHTMLDocument('saalscreen');
 const host={document,innerHeight:1080,innerWidth:1920,addEventListener(){},removeEventListener(){},requestAnimationFrame:()=>0} as unknown as Window;
 const engine=createSaalscreenEngine(host,{now:()=>nowMs,startedAtMs:nowMs,static:true});
 try{engine.load({events:data.events,rooms:data.rooms});return engine.facts()}
 finally{engine.destroy()}
}
