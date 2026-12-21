import type {ServiceItem,Slide,SlideElement} from '../store';
import {adKeywordBlocked,adScreenSeconds,readAdSelection,YOUTUBE_EMBED_PATTERN,type AdCreative,type AdSelection} from '../../shared/advertising';
import {youtubeDuration,youtubeSpotFits} from './youtubeDurations';
export const isAdvertising=(item:Pick<ServiceItem,'metadata'>|undefined|null)=>item?.metadata.externalAdvertising===true;
export function advertisingDurationMs(item:ServiceItem,slide:Slide|null|undefined,soleCandidate:boolean){const duration=(slide?.timing?.durationSeconds??15)*1000;return soleCandidate?Math.max(duration,(adSelectionForItem(item)?.intervalMinutes??5)*60000):duration}
export function adSelectionForItem(item:Pick<ServiceItem,'metadata'>):AdSelection|null{
 try{return readAdSelection({creatives:JSON.parse(String(item.metadata.advertisingCreativesJson??'')),source:item.metadata.advertisingSourceJson?JSON.parse(String(item.metadata.advertisingSourceJson)):undefined,intervalMinutes:Number(item.metadata.advertisingIntervalMinutes??5)})}catch{return null}
}
export const advertisingBlockKeywords=(item:Pick<ServiceItem,'metadata'>)=>String(item.metadata.advertisingBlockKeywords??'');
/** Optional operator keywords; without keywords every advertisement is shown. */
export function advertisingBlocked(item:Pick<ServiceItem,'metadata'>,creative:AdCreative){return adKeywordBlocked(creative,advertisingBlockKeywords(item))}
export const youtubeVideoId=(creative:Pick<AdCreative,'url'>)=>creative.url.match(YOUTUBE_EMBED_PATTERN)?.[1]??'';
/** Seconds on screen; a YouTube spot uses the length its player reported (at most 35 s). */
export function creativeScreenSeconds(creative:AdCreative){if(creative.kind==='youtube'){const seconds=youtubeDuration(youtubeVideoId(creative));return adScreenSeconds({kind:'youtube',durationSeconds:seconds&&seconds>0?Math.ceil(seconds):creative.durationSeconds})}return adScreenSeconds(creative)}
/** External advertising is always silent; videos stop after 35 seconds at the latest. */
export function advertisingSlide(slide:Slide,creative:AdCreative):Slide{
 const base={id:slide.id+'-ad',name:creative.title,x:0,y:0,width:1920,height:1080,rotation:0,opacity:1,locked:true,visible:true,zIndex:1};
 // YouTube spots play muted in the official privacy-enhanced player, without controls, info cards or related videos.
 const element:SlideElement=creative.kind==='youtube'
  ?{...base,type:'web' as const,properties:{url:`${creative.url}?autoplay=1&mute=1&controls=0&rel=0&playsinline=1&iv_load_policy=3&disablekb=1&fs=0`,zoom:100,webAudio:true,allowInteraction:false,referrerPolicy:'strict-origin-when-cross-origin'}}
  :{...base,type:creative.kind,properties:{src:creative.url,fit:'contain',autoplay:creative.kind==='video',volume:0,muted:true,loop:false,endBehavior:'hold'}};
 return{...structuredClone(slide),title:creative.title,body:'',background:'#000000',timing:{durationSeconds:creativeScreenSeconds(creative)},elements:[element]};
}
export type AdvertisingShown={item:ServiceItem;creative:AdCreative;source:'vast'|'direct'|'brands'|'file';testMode:boolean;screenSeconds:number};
export class AdvertisingRuntime{
 private shown=new Map<string,number>();private indices=new Map<string,number>();private takeKey='';private frozen:Slide|null=null;
 /** Leases of programmatic spots that were already played; each spot is shown and counted exactly once. */
 private consumed=new Set<string>();
 private testMode=false;
 private listeners=new Set<(event:AdvertisingShown)=>void>();
 setTestMode(value:boolean){this.testMode=value}
 onShown(listener:(event:AdvertisingShown)=>void){this.listeners.add(listener);return()=>{this.listeners.delete(listener)}}
 isConsumed(creative:AdCreative){return Boolean(creative.lease&&this.consumed.has(creative.lease))}
 usable(item:Pick<ServiceItem,'metadata'>,settings=adSelectionForItem(item)){return (settings?.creatives??[]).filter(creative=>!this.isConsumed(creative)&&!advertisingBlocked(item,creative)&&(creative.kind!=='youtube'||youtubeSpotFits(youtubeVideoId(creative))))}
 eligible(item:ServiceItem,currentItemId:string,now:number){if(!isAdvertising(item))return true;if(!['pre','post'].includes(item.sectionId))return false;const settings=adSelectionForItem(item);if(!settings)return false;if(item.id===currentItemId)return true;return this.usable(item,settings).length>0&&now-(this.shown.get(item.id)??-Infinity)>=settings.intervalMinutes*60000}
 take(item:ServiceItem,slide:Slide,revision:number,now:number):Slide|null{
  const key=`${item.id}:${slide.id}:${revision}`;if(key===this.takeKey)return this.frozen;this.takeKey=key;this.frozen=null;const settings=adSelectionForItem(item);if(!settings||!['pre','post'].includes(item.sectionId))return null;
  const usable=this.usable(item,settings);if(!usable.length)return null;
  const index=this.indices.get(item.id)??0,creative=usable[index%usable.length];this.indices.set(item.id,index+1);this.shown.set(item.id,now);
  // In test mode a programmatic spot is shown as preview only: not consumed and never counted.
  if(creative.lease&&!this.testMode)this.consumed.add(creative.lease);
  this.frozen=advertisingSlide(slide,creative);
  const event:AdvertisingShown={item,creative,source:settings.source?.kind??'file',testMode:this.testMode,screenSeconds:creativeScreenSeconds(creative)};
  for(const listener of this.listeners){try{listener(event)}catch(error){console.error('ADVERTISING_LISTENER',error)}}
  return this.frozen;
 }
 reset(){this.shown.clear();this.indices.clear();this.takeKey='';this.frozen=null}
}
export const advertisingRuntime=new AdvertisingRuntime();
