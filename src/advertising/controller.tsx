import {useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {youtubeDuration,setYoutubeDuration,subscribeYoutubeDurations,youtubeMessageDuration} from './youtubeDurations';
import {usePresentation} from '../store';
import {adSelectionForItem,isAdvertising,advertisingRuntime,advertisingSlide,youtubeVideoId,type AdvertisingShown} from './model';
import {readAdCampaign,type AdCreative,type AdLogEntry,type AdSource} from '../../shared/advertising';
type AdvertisingBridge={read:(source:AdSource,fresh?:boolean)=>Promise<unknown>;track?:(urls:string[],errorCode?:string)=>Promise<number>;log?:(entry:Omit<AdLogEntry,'at'>)=>Promise<void>};
const bridge=()=>(window.desktop as unknown as {advertising?:AdvertisingBridge}|undefined)?.advertising;
/** Programmatic spots are requested close to the break and replaced after each play; unused ones after 10 minutes. */
export const VAST_LEASE_MAX_AGE_MS=10*60000;
const DIRECT_REFRESH_MS=5*60000;
const BRANDS_REFRESH_MS=60*60000;

/** Proof of play for one shown creative: impression and start at once, complete after the full screen time while the
 *  spot is still on air. Never in test mode or OFF AIR. Every play is written to the local advertising log. */
export function reportAdvertisingShown(event:AdvertisingShown,schedule:(fn:()=>void,ms:number)=>unknown=setTimeout){
 const api=bridge(),state=usePresentation.getState();
 if(event.testMode||!state.onAir)return false;
 const tracking=event.creative.tracking,tracked=Boolean(tracking&&(tracking.impression.length||tracking.start.length));
 if(tracking&&api?.track){
  void api.track([...tracking.impression,...tracking.start]).catch(()=>0);
  if(tracking.complete.length)schedule(()=>{const now=usePresentation.getState();if(now.onAir&&now.liveItemId===event.item.id)void api.track!(tracking.complete).catch(()=>0)},Math.max(0,event.screenSeconds*1000-500));
 }
 void api?.log?.({title:event.creative.title,...(event.creative.advertiser?{advertiser:event.creative.advertiser}:{}),kind:event.creative.kind,durationSeconds:event.screenSeconds,source:event.source,tracked}).catch(()=>undefined);
 return true;
}

export function AdvertisingController(){
 useEffect(()=>{
  let disposed=false,lastAir=usePresentation.getState().onAir;const fetched=new Map<string,number>(),pending=new Set<string>(),prepared=new Map<string,string>();
  const offShown=advertisingRuntime.onShown(event=>{reportAdvertisingShown(event);if(event.creative.lease)setTimeout(tick,0)});
  const needsFreshSpot=(creatives:AdCreative[],key:string)=>{const usable=creatives.filter(creative=>creative.lease&&!advertisingRuntime.isConsumed(creative));return !usable.length||Date.now()-(fetched.get(key)??0)>=VAST_LEASE_MAX_AGE_MS};
  const tick=()=>{
   if(disposed)return;const state=usePresentation.getState();if(!state.onAir&&lastAir)advertisingRuntime.reset();lastAir=state.onAir;
   for(const item of state.items){if(!isAdvertising(item)||!item.enabled)continue;const settings=adSelectionForItem(item);if(!settings?.source)continue;const source=settings.source,key=JSON.stringify(source),next=prepared.get(key);
    if(next&&(!state.onAir||state.liveItemId!==item.id)&&item.metadata.advertisingCreativesJson!==next){const creatives=JSON.parse(next) as AdCreative[];state.updateItem(item.id,{metadata:{...item.metadata,advertisingCreativesJson:next},slides:item.slides.map((slide,index)=>index===0&&creatives[0]?advertisingSlide(slide,creatives[0]):slide)});continue}
    if(pending.has(key))continue;
    const api=bridge();if(!api)continue;
    let fresh=false;
    if(source.kind==='vast'){
     // Ask the marketer for a new spot only while ON AIR and only when no unplayed spot is left (or it got old):
     // unused requests lower the network's fill/spend rate.
     const current=prepared.has(key)?JSON.parse(prepared.get(key)!) as AdCreative[]:settings.creatives;
     if(!state.onAir){if(fetched.has(key))continue}
     else if(!needsFreshSpot(current,key))continue;
     fresh=state.onAir;
    }else if(Date.now()-(fetched.get(key)??0)<(source.kind==='brands'?BRANDS_REFRESH_MS:DIRECT_REFRESH_MS))continue;
    pending.add(key);fetched.set(key,Date.now());
    void api.read(source,fresh).then(value=>{if(disposed)return;const campaign=readAdCampaign(value);prepared.set(key,JSON.stringify(campaign.creatives));tick()}).catch(()=>{}).finally(()=>pending.delete(key));
   }
  };
  const timer=setInterval(tick,5000),off=usePresentation.subscribe(tick);tick();return()=>{disposed=true;clearInterval(timer);off();offShown();advertisingRuntime.reset()};
 },[]);return <YoutubeDurationProbe/>;
}

/** YouTube ids of all brand spots in the run list whose length is still unknown. */
export function unknownYoutubeSpots(items=usePresentation.getState().items){
 const ids:string[]=[];for(const item of items){if(!isAdvertising(item))continue;for(const creative of adSelectionForItem(item)?.creatives??[]){if(creative.kind!=='youtube')continue;const id=youtubeVideoId(creative);if(id&&youtubeDuration(id)===undefined&&!ids.includes(id))ids.push(id)}}return ids;
}
/** Measures spot lengths with the official embedded player, invisibly and muted, one video at a time. Only the
 *  player's own IFrame API messages are read; nothing is downloaded from YouTube. */
function YoutubeDurationProbe(){
 const items=usePresentation(state=>state.items),version=useSyncExternalStore(subscribeYoutubeDurations,youtubeDurationVersion);
 const [failed,setFailed]=useState<Record<string,number>>({}),frame=useRef<HTMLIFrameElement>(null);
 const queue=unknownYoutubeSpots(items).filter(id=>(failed[id]??0)<2),current=queue[0];
 useEffect(()=>{
  if(!current)return;let done=false;
  const finish=(seconds:number|null)=>{if(done)return;done=true;if(seconds===null)setFailed(value=>({...value,[current]:(value[current]??0)+1}));else setYoutubeDuration(current,seconds)};
  const onMessage=(event:MessageEvent)=>{if(event.source!==frame.current?.contentWindow)return;const seconds=youtubeMessageDuration(event.data);if(seconds!==null)finish(seconds)};
  window.addEventListener('message',onMessage);
  const listen=setInterval(()=>{try{frame.current?.contentWindow?.postMessage(JSON.stringify({event:'listening',id:'regie-probe',channel:'widget'}),'*')}catch{/* not loaded yet */}},500);
  const timeout=setTimeout(()=>finish(null),20000);
  return()=>{done=true;window.removeEventListener('message',onMessage);clearInterval(listen);clearTimeout(timeout)};
 },[current,version]);
 if(!current)return null;
 return <iframe ref={frame} key={current} title="YouTube-Längenprüfung" aria-hidden="true" tabIndex={-1} src={`https://www.youtube-nocookie.com/embed/${current}?enablejsapi=1&autoplay=1&mute=1&controls=0&rel=0&playsinline=1`} allow="autoplay" referrerPolicy="strict-origin-when-cross-origin" style={{position:'fixed',left:-10000,top:0,width:320,height:180,opacity:0,pointerEvents:'none',border:0}}/>;
}
let durationVersion=0;subscribeYoutubeDurations(()=>{durationVersion++});
function youtubeDurationVersion(){return durationVersion}
