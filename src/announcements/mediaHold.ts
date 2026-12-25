/** Videos and audio items on live slides during announcements.
 *  Output windows report what is audible; the control window decides whether an automatic announcement waits
 *  for the media to end or pauses it, and pauses it completely for the duration of every announcement. */

export type AnnouncementMediaActivity={playing:boolean;remainingSeconds:number|null;loop:boolean};
export const idleMediaActivity:AnnouncementMediaActivity={playing:false,remainingSeconds:null,loop:false};
export const ANNOUNCEMENT_MEDIA_SELECTOR='[data-announcement-media]';

const audible=(media:HTMLMediaElement)=>!media.paused&&!media.ended&&!media.muted&&media.volume>0&&media.isConnected;

/** What is audible right now in this (output) window. */
export function measureMediaActivity(doc:Document=document):AnnouncementMediaActivity{
 let playing=false,loop=false,remaining:number|null=0;
 for(const media of doc.querySelectorAll<HTMLMediaElement>(ANNOUNCEMENT_MEDIA_SELECTOR)){
  if(!audible(media))continue;
  playing=true;
  if(media.loop)loop=true;
  const left=Number.isFinite(media.duration)?Math.max(0,media.duration-media.currentTime):null;
  remaining=left===null||remaining===null?null:Math.max(remaining,left);
 }
 return playing?{playing,loop,remainingSeconds:remaining===null?null:Math.ceil(remaining)}:idleMediaActivity;
}

export function readMediaActivity(value:unknown):AnnouncementMediaActivity|null{
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const raw=value as Record<string,unknown>;
 if(Object.keys(raw).length!==3||typeof raw.playing!=='boolean'||typeof raw.loop!=='boolean')return null;
 if(raw.remainingSeconds!==null&&!(typeof raw.remainingSeconds==='number'&&Number.isFinite(raw.remainingSeconds)&&raw.remainingSeconds>=0&&raw.remainingSeconds<=86400*7))return null;
 return {playing:raw.playing,loop:raw.loop,remainingSeconds:raw.remainingSeconds as number|null};
}

/** Several output windows: playing if any plays, looping if any loops, the longest remaining time counts. */
export function combineMediaActivity(values:readonly AnnouncementMediaActivity[]):AnnouncementMediaActivity{
 const playing=values.filter(value=>value.playing);
 if(!playing.length)return idleMediaActivity;
 return {playing:true,loop:playing.some(value=>value.loop),remainingSeconds:playing.some(value=>value.remainingSeconds===null)?null:Math.max(...playing.map(value=>value.remainingSeconds as number))};
}

/** Automatic announcements: wait while the media ends within the allowed time, otherwise pause it.
 *  Looping or endless media never ends by itself, so it is paused. */
export function announcementMediaDecision(activity:AnnouncementMediaActivity,maxWaitMinutes:number):'none'|'wait'|'interrupt'{
 if(!activity.playing)return 'none';
 if(activity.loop||activity.remainingSeconds===null)return 'interrupt';
 return activity.remainingSeconds<=maxWaitMinutes*60?'wait':'interrupt';
}

/** Output window: pauses audible live media completely and later continues exactly those elements. */
export function createMediaHold(doc:Document=document,interval:(callback:()=>void)=>()=>void=callback=>{const id=window.setInterval(callback,300);return()=>window.clearInterval(id)}){
 const held=new Set<HTMLMediaElement>();let stopGuard:(()=>void)|null=null;
 const pauseAll=()=>{for(const media of doc.querySelectorAll<HTMLMediaElement>(ANNOUNCEMENT_MEDIA_SELECTOR)){if(media.paused||media.ended)continue;held.add(media);try{media.pause()}catch{/* detached */}}};
 return {
  hold(){pauseAll();
   // A slide change during the announcement may start new media: it waits as well.
   stopGuard??=interval(pauseAll)},
  release(resume:boolean){
   stopGuard?.();stopGuard=null;
   const media=[...held];held.clear();
   if(resume)for(const element of media)if(element.isConnected&&element.paused&&!element.ended)void element.play()?.catch(()=>{});
  },
  get holding(){return stopGuard!==null},
 };
}

let current:AnnouncementMediaActivity=idleMediaActivity,receivedAt=0;
/** Control window: latest combined report from the output windows; older than four seconds counts as silent. */
export function setAnnouncementMediaActivity(value:AnnouncementMediaActivity,now=Date.now()){current=value;receivedAt=now}
export function announcementMediaActivity(now=Date.now()):AnnouncementMediaActivity{return now-receivedAt<=4000?current:idleMediaActivity}
