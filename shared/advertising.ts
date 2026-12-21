/** direct: one media address; vast: an ad server tag; brands: free brand spots from official YouTube channels
 *  (channel handles like @Apple or channel ids), played silently in the official embedded player. */
export type AdSource={kind:'direct'|'vast'|'brands';url:string;channels?:string[]};
export const BRANDS_SOURCE_URL='https://www.youtube.com/';
export type BrandChannel={name:string;handle:string;id?:string};
/** Default brand channels (official YouTube channels). The id saves one lookup; the handle is the fallback. */
export const DEFAULT_BRAND_CHANNELS:readonly BrandChannel[]=[
 {name:'Apple',handle:'@Apple',id:'UCE_M8A5yxnLfW0KghEeajjw'},
 {name:'Samsung',handle:'@Samsung',id:'UCWwgaK7x0_FR1goeSRazfsQ'},
 {name:'Vitra',handle:'@vitra',id:'UCRrX7JDhqmJVbHQ2wun78Gw'},
 {name:'Bang & Olufsen',handle:'@bangolufsen',id:'UCdxzd8LCzByrM0b8ZnYVPiw'},
 {name:'Porsche',handle:'@Porsche',id:'UC_BaxRhNREI_V0DVXjXDALA'},
 {name:'Mercedes-Benz',handle:'@MercedesBenz',id:'UClj0L8WZrVydk5xKOscI6-A'},
 {name:'Nike',handle:'@Nike',id:'UCUFgkRb0ZHc4Rpq15VRCICA'},
];
export const isBrandChannel=(value:string)=>/^(@[\w.\-]{2,60}|UC[\w-]{22})$/.test(value);
/** Embed address of a YouTube spot (privacy-enhanced player, no cookies until playback). */
export const youtubeEmbedUrl=(videoId:string)=>`https://www.youtube-nocookie.com/embed/${videoId}`;
export const YOUTUBE_EMBED_PATTERN=/^https:\/\/www\.youtube-nocookie\.com\/embed\/([\w-]{11})$/;
/** Proof-of-play addresses from the ad server (VAST Impression/Tracking/Error). They are only called by the desktop
 *  process when the creative was really shown during ON AIR (never in test mode). */
export type AdTracking={impression:string[];start:string[];complete:string[];error:string[]};
export type AdCreative={id:string;title:string;url:string;kind:'image'|'video'|'youtube';durationSeconds:number;advertiser?:string;categories?:string[];tracking?:AdTracking;lease?:string};
/** External advertising runs silently and short: videos up to 35 seconds, images 10 seconds by default. */
export const AD_MAX_VIDEO_SECONDS=35;
export const AD_IMAGE_SECONDS=10;
/** IAB content categories that never appear in a church: alcohol, gambling, dating, politics, adult content, tobacco,
 *  weapons and similar sensitive topics. Prefix match (IAB8-5 also blocks IAB8-5-1). */
export const AD_BLOCKED_CATEGORIES:readonly string[]=['IAB8-5','IAB8-18','IAB9-7','IAB14-1','IAB11','IAB23','IAB25','IAB26','IAB7-39','IAB7-28','IAB19-30','IAB7-3','IAB7-1'];
export type AdLogEntry={at:number;title:string;advertiser?:string;kind:'image'|'video'|'youtube';durationSeconds:number;source:'vast'|'direct'|'brands'|'file';tracked:boolean};
export function adCategoryBlocked(categories:readonly string[]|undefined,blocked:readonly string[]=AD_BLOCKED_CATEGORIES){return (categories??[]).some(category=>{const value=category.trim().toUpperCase();return blocked.some(entry=>value===entry.toUpperCase()||value.startsWith(entry.toUpperCase()+'-'))})}
/** Operator keywords (comma separated) that exclude advertisers or titles, e.g. "Bier, Casino, Wette". */
export function adKeywordBlocked(creative:Pick<AdCreative,'title'|'advertiser'>,keywords:string){const words=keywords.split(/[,;\n]/).map(word=>word.trim().toLocaleLowerCase('de')).filter(word=>word.length>=2);const text=`${creative.title} ${creative.advertiser??''}`.toLocaleLowerCase('de');return words.some(word=>text.includes(word))}
/** Seconds a creative really stays on screen: videos never longer than 35 s. */
export function adScreenSeconds(creative:Pick<AdCreative,'kind'|'durationSeconds'>){return creative.kind!=='image'?Math.max(1,Math.min(AD_MAX_VIDEO_SECONDS,creative.durationSeconds)):Math.max(1,Math.min(600,creative.durationSeconds))}
const urlList=(value:unknown)=>{if(value===undefined)return [];if(!Array.isArray(value)||value.length>20)throw Error('Ungültiges Werbemedium.');return value.map(entry=>advertisingUrl(entry))};
function readTracking(value:unknown):AdTracking|undefined{if(value===undefined)return undefined;if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Ungültiges Werbemedium.');const raw=value as Record<string,unknown>;return{impression:urlList(raw.impression),start:urlList(raw.start),complete:urlList(raw.complete),error:urlList(raw.error)}}
export type AdCampaign={source:AdSource;fetchedAt:number;creatives:AdCreative[]};
export type AdSelection={source?:AdSource;creatives:AdCreative[];intervalMinutes:number;sectionId?:'pre'|'post'};
export function readAdSelection(value:unknown):AdSelection{
 if(!value||typeof value!=='object')throw Error('Ungültige Werbeauswahl.');const selection=value as AdSelection;
 const campaign=readAdCampaign({source:selection.source??{kind:'direct',url:'https://local-file.invalid/'},fetchedAt:0,creatives:selection.creatives});
 if(!Number.isFinite(selection.intervalMinutes)||selection.intervalMinutes<1||selection.intervalMinutes>120)throw Error('Bitte ein Intervall zwischen 1 und 120 Minuten wählen.');
 if(selection.sectionId!==undefined&&!['pre','post'].includes(selection.sectionId))throw Error('Werbung ist nur im Vor- und Nachprogramm zulässig.');
 return{...(selection.source?{source:campaign.source}:{}),creatives:campaign.creatives,intervalMinutes:selection.intervalMinutes,...(selection.sectionId?{sectionId:selection.sectionId}:{})};
}
export function advertisingUrl(value:unknown):string{
 if(typeof value!=='string'||value.length>4096)throw Error('Bitte eine gültige HTTPS-Medien- oder Kampagnenadresse angeben.');const url=new URL(value.trim());if(url.protocol!=='https:'||url.username||url.password||url.port||url.hostname==='localhost'||url.hostname.endsWith('.local'))throw Error('Nur öffentliche HTTPS-Adressen sind erlaubt.');url.hash='';return url.href;
}
export function readAdSource(value:unknown):AdSource{
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Ungültige Werbequelle.');const source=value as AdSource;if(!['direct','vast','brands'].includes(source.kind)||Object.keys(source).some(key=>!['kind','url','channels'].includes(key)))throw Error('Ungültige Werbequelle.');
 if(source.kind==='brands'){const channels=source.channels;if(!Array.isArray(channels)||!channels.length||channels.length>30||channels.some(entry=>typeof entry!=='string'||!isBrandChannel(entry)))throw Error('Bitte mindestens einen gültigen YouTube-Kanal (@name) auswählen.');return{kind:'brands',url:BRANDS_SOURCE_URL,channels:[...new Set(channels)]}}
 if(source.channels!==undefined)throw Error('Ungültige Werbequelle.');return{kind:source.kind,url:advertisingUrl(source.url)};
}
export function readAdCampaign(value:unknown):AdCampaign{
 if(!value||typeof value!=='object')throw Error('Ungültige Werbekampagne.');const result=value as AdCampaign,source=readAdSource(result.source);if(!Number.isFinite(result.fetchedAt)||!Array.isArray(result.creatives)||!result.creatives.length||result.creatives.length>60)throw Error('Die Kampagne enthält keine unterstützten Medien.');
 for(const item of result.creatives){if(!item||typeof item.id!=='string'||item.id.length>200||typeof item.title!=='string'||item.title.length>300||!['image','video','youtube'].includes(item.kind)||!Number.isFinite(item.durationSeconds)||item.durationSeconds<1||item.durationSeconds>600||typeof item.url!=='string'||!(item.kind==='youtube'?YOUTUBE_EMBED_PATTERN.test(item.url):/^gottesdienst-media:\/\/media\/[a-f0-9]{64}\.(png|jpg|jpeg|webp|mp4|webm)$/.test(item.url)))throw Error('Ungültiges Werbemedium.')}
 const creatives=result.creatives.map(item=>{
  if(item.advertiser!==undefined&&(typeof item.advertiser!=='string'||item.advertiser.length>300))throw Error('Ungültiges Werbemedium.');
  if(item.categories!==undefined&&(!Array.isArray(item.categories)||item.categories.length>30||item.categories.some(entry=>typeof entry!=='string'||entry.length>40)))throw Error('Ungültiges Werbemedium.');
  if(item.lease!==undefined&&(typeof item.lease!=='string'||item.lease.length>100))throw Error('Ungültiges Werbemedium.');
  const tracking=readTracking(item.tracking);
  return{id:item.id,title:item.title,url:item.url,kind:item.kind,durationSeconds:item.durationSeconds,...(item.advertiser?{advertiser:item.advertiser}:{}),...(item.categories?.length?{categories:[...item.categories]}:{}),...(tracking?{tracking}:{}),...(item.lease?{lease:item.lease}:{})} as AdCreative;
 });
 return{source,fetchedAt:result.fetchedAt,creatives};
}
