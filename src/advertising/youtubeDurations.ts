import {AD_MAX_VIDEO_SECONDS} from '../../shared/advertising';
/** Lengths of YouTube spots as reported by the official embedded player (IFrame API messages).
 *  >0: seconds; -1: not playable/embeddable. Unknown ids are probed once in the background. */
const KEY='gottesdienstregie.advertising.youtubeDurations';
let cache:Record<string,number>|null=null;
const listeners=new Set<()=>void>();
function read():Record<string,number>{if(cache)return cache;try{const raw=JSON.parse(localStorage.getItem(KEY)??'{}');cache=raw&&typeof raw==='object'&&!Array.isArray(raw)?Object.fromEntries(Object.entries(raw).filter(([id,value])=>/^[\w-]{11}$/.test(id)&&typeof value==='number'&&Number.isFinite(value))) as Record<string,number>:{}}catch{cache={}}return cache!}
export const youtubeDuration=(videoId:string):number|undefined=>read()[videoId];
export function setYoutubeDuration(videoId:string,seconds:number){const all=read();all[videoId]=seconds>0?Math.round(seconds*10)/10:-1;const ids=Object.keys(all);if(ids.length>2000)for(const id of ids.slice(0,ids.length-2000))delete all[id];try{localStorage.setItem(KEY,JSON.stringify(all))}catch{/* storage full or unavailable */}listeners.forEach(fn=>fn())}
export const subscribeYoutubeDurations=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn)}};
/** A YouTube spot is used only when the player reported a length of at most 35 seconds. */
export function youtubeSpotFits(videoId:string){const seconds=youtubeDuration(videoId);return seconds!==undefined&&seconds>0&&seconds<=AD_MAX_VIDEO_SECONDS}
export function resetYoutubeDurationsForTest(){cache=null;try{localStorage.removeItem(KEY)}catch{/* ignore */}}
/** Reads one message of the YouTube IFrame API ("widget" channel): the length, or -1 for a player error. */
export function youtubeMessageDuration(data:unknown):number|null{
 let value:unknown=data;if(typeof value==='string'){try{value=JSON.parse(value)}catch{return null}}
 if(!value||typeof value!=='object')return null;const message=value as {event?:unknown;info?:unknown};
 if(message.event==='onError')return -1;
 if((message.event==='infoDelivery'||message.event==='initialDelivery')&&message.info&&typeof message.info==='object'){const duration=Number((message.info as {duration?:unknown}).duration);return Number.isFinite(duration)&&duration>0?duration:null}
 return null;
}
