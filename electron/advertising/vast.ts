import {SaxesParser} from 'saxes';
import {advertisingUrl,AD_IMAGE_SECONDS,AD_MAX_VIDEO_SECONDS,type AdTracking} from '../../shared/advertising';
export type VastCreative={title:string;url:string;kind:'image'|'video';durationSeconds:number;advertiser?:string;categories?:string[];tracking:AdTracking};
export type VastWrapper={url:string;tracking:AdTracking};
export const emptyTracking=():AdTracking=>({impression:[],start:[],complete:[],error:[]});
export function mergeTracking(target:AdTracking,extra:AdTracking){for(const key of ['impression','start','complete','error'] as const)for(const url of extra[key])if(target[key].length<20&&!target[key].includes(url))target[key].push(url);return target}
type Media={url:string;kind:'image'|'video';width:number;type:string};
/** Preference for the 1920×1080 hall screen: a video wins over a still; MP4 over WebM; the width closest to 1920. */
const score=(media:Media)=>(media.kind==='video'?100000:0)+(media.type==='video/mp4'?50000:0)-Math.abs((media.width||1920)-1920);
/** Reads VAST 2–4 inline ads and wrappers. Only bitmap and video files are used; scripts, VPAID, click-throughs and
 *  interactive parts are ignored. Impression/start/complete/error addresses are kept for proof of play. Videos
 *  longer than 35 seconds are not accepted (silent short spots only). */
export function parseVast(xml:string):{creatives:VastCreative[];wrappers:VastWrapper[];errors:string[]}{
 if(Buffer.byteLength(xml)>1024*1024||/<!\s*(DOCTYPE|ENTITY)/i.test(xml))throw Error('Ungültige VAST-Datei.');
 const parser=new SaxesParser({xmlns:true}),stack:string[]=[],creatives:VastCreative[]=[],wrappers:VastWrapper[]=[],errors:string[]=[];
 let text='',adDepth=0,title='Werbung',advertiser='',categories:string[]=[],duration=0,tracking=emptyTracking(),media:Media[]=[],wrapperUrl='',current:{type:string;width:number}|null=null,event='';
 const push=(list:string[],value:string)=>{try{const url=advertisingUrl(value);if(list.length<20&&!list.includes(url))list.push(url)}catch{/* not a public HTTPS address */}};
 parser.on('doctype',()=>{throw Error('Ungültige VAST-Datei.')});
 parser.on('opentag',tag=>{
  stack.push(tag.local);text='';if(stack.length>64)throw Error('VAST-Datei ist zu tief verschachtelt.');
  const attr=(name:string)=>Object.values(tag.attributes).find(entry=>entry.local===name)?.value??'';
  if(tag.local==='Ad'){adDepth=stack.length;title='Werbung';advertiser='';categories=[];duration=0;tracking=emptyTracking();media=[];wrapperUrl=''}
  if(tag.local==='MediaFile'||tag.local==='StaticResource')current={type:(attr('type')||attr('creativeType')).toLowerCase(),width:Number(attr('width'))||0};
  if(tag.local==='Tracking')event=attr('event');
 });
 parser.on('text',value=>{text+=value});parser.on('cdata',value=>{text+=value});
 parser.on('closetag',tag=>{
  const value=text.trim(),inAd=adDepth>0;
  if(!inAd&&tag.local==='Error'&&value)push(errors,value);
  if(inAd){
   if(tag.local==='AdTitle'&&value)title=value.slice(0,300);
   if(tag.local==='Advertiser'&&value)advertiser=value.slice(0,300);
   if(tag.local==='Category'&&value&&categories.length<30)categories.push(...value.split(/[,\s]+/).filter(Boolean).map(entry=>entry.slice(0,40)).slice(0,30-categories.length));
   if(tag.local==='Duration'){const parts=value.match(/^(\d{2}):(\d{2}):(\d{2}(?:\.\d+)?)$/);if(parts)duration=Math.max(1,Math.min(600,Math.round(Number(parts[1])*3600+Number(parts[2])*60+Number(parts[3]))))}
   if(tag.local==='Impression'&&value)push(tracking.impression,value);
   if(tag.local==='Error'&&value)push(tracking.error,value);
   if(tag.local==='Tracking'&&value){if(event==='start'||event==='creativeView')push(tracking.start,value);else if(event==='complete')push(tracking.complete,value)}
   if(tag.local==='VASTAdTagURI'&&value){try{wrapperUrl=advertisingUrl(value)}catch{/* ignored */}}
   if((tag.local==='MediaFile'||tag.local==='StaticResource')&&current){
    if(['video/mp4','video/webm','image/png','image/jpeg','image/webp'].includes(current.type)){try{media.push({url:advertisingUrl(value),kind:current.type.startsWith('video/')?'video':'image',width:current.width,type:current.type})}catch{/* ignored */}}
    current=null;
   }
   if(tag.local==='Ad'&&stack.length===adDepth){
    if(wrapperUrl){if(wrappers.length<3)wrappers.push({url:wrapperUrl,tracking})}
    else{
     const usable=media.filter(entry=>entry.kind==='image'||(duration||15)<=AD_MAX_VIDEO_SECONDS).sort((a,b)=>score(b)-score(a))[0];
     if(usable&&creatives.length<20)creatives.push({title,url:usable.url,kind:usable.kind,durationSeconds:usable.kind==='video'?(duration||15):(duration?Math.min(duration,600):AD_IMAGE_SECONDS),...(advertiser?{advertiser}:{}),...(categories.length?{categories}:{}),tracking});
     else if(!usable&&tracking.error.length)errors.push(...tracking.error.slice(0,20-errors.length));
    }
    adDepth=0;
   }
  }
  stack.pop();text='';
 });
 parser.write(xml).close();return{creatives,wrappers,errors};
}
