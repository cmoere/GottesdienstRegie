/**
 * Advisory timing for service slides. Nothing here switches slides: it only
 * estimates how long each slide may take so the service ends on time.
 */
export type TimingSource='media'|'manual'|'history'|'ai'|'estimate';
export type TimingSlide={id:string;title?:string;enabled?:boolean;elements?:Array<{type?:string;visible?:boolean;properties?:Record<string,unknown>}>;timing?:{durationSeconds?:number};notes?:string;backgroundImage?:string};
export type TimingItem={id:string;type:string;title:string;sectionId:string;enabled?:boolean;notes?:string;plannedDuration?:number;autoAdvance?:boolean;timing?:{mediaDurationSeconds?:number;slideDurationSeconds?:number};slides:TimingSlide[]};
export type SlideTimingEntry={itemId:string;slideId:string;key:string;aiKey:string;seconds:number;source:TimingSource;fixed:boolean;needsAi:boolean};
export type TimingHistory=Record<string,number[]>;
/** Service context for more specific experience: the kind of service and, for sermon slides, the preacher. */
export type TimingContext={category?:string;preacher?:string};
export type AiTimingEstimates=Record<string,number>;

const MIN_SECONDS=5,MAX_SECONDS=3600;
const clamp=(value:number)=>Math.min(MAX_SECONDS,Math.max(MIN_SECONDS,Math.round(value)));

/** Visible text of a slide without markup, used for estimates and stable keys. */
export function slideText(slide:TimingSlide){
 return (slide.elements??[]).map(element=>typeof element.properties?.text==='string'?element.properties.text:'').join('\n')
  .replace(/<br\s*\/?>/gi,'\n').replace(/<\/(p|div|li)>/gi,'\n').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/[ \t]+/g,' ').replace(/ *\n */g,'\n').replace(/\n+/g,'\n').trim();
}
function hash(value:string){let a=0x811c9dc5,b=0x01000193;for(let i=0;i<value.length;i++){const c=value.charCodeAt(i);a=Math.imul(a^c,0x01000193)>>>0;b=Math.imul(b^c,0x5bd1e995)>>>0}return a.toString(16).padStart(8,'0')+b.toString(16).padStart(8,'0')}
/** Same song or text slide gets the same key in every presentation, so experience carries over. */
export function slideTimingKey(item:Pick<TimingItem,'type'|'title'>,slide:TimingSlide){return 'v1:'+hash([item.type,item.title.trim().toLowerCase(),slideText(slide).toLowerCase()].join('\u0000'))}

const plain=(value:unknown)=>typeof value==='string'?value.replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim():'';
const countWords=(value:string)=>value?value.split(/\s+/).filter(Boolean).length:0;
export type SlideContent={text:string;notes:string;words:number;lines:number;noteWords:number;images:number;videos:number;qrCodes:number;songParts:number;hasChorus:boolean;bibleReference:boolean;repeats:number};
/** Highest repeat marker in a song text such as (2x), x3, 3× or Wdh.; 1 without any marker, at most 4. */
export function songRepeats(text:string){let highest=1;for(const match of text.matchAll(/(?:\b|\()([2-4])\s?[x×](?=\W|$)|\b[x×]\s?([2-4])\b/gi))highest=Math.max(highest,Number(match[1]??match[2]));if(highest===1&&/\bWdh\.?|\bwiederholen\b|\bnochmal\b/i.test(text))highest=2;return Math.min(4,highest)}
/** What a slide contains, as far as it matters for how long it stays up. */
export function slideContent(item:Pick<TimingItem,'notes'>,slide:TimingSlide):SlideContent{
 const text=slideText(slide),notes=[plain(item.notes),plain(slide.notes)].filter(Boolean).join('\n').slice(0,4000),visible=(slide.elements??[]).filter(element=>element.visible!==false);
 const parts=text.match(/\b(Strophe|Vers|Refrain|Chorus|Kehrvers|Bridge|Pre-?Chorus)\b/gi)??[];
 return {text,notes,words:countWords(text),lines:text?text.split('\n').filter(Boolean).length:0,noteWords:countWords(notes),
  images:visible.filter(element=>element.type==='image').length+(slide.backgroundImage?1:0),videos:visible.filter(element=>element.type==='video'||element.type==='videoInput').length,qrCodes:visible.filter(element=>element.type==='qr').length,
  songParts:parts.length,repeats:songRepeats(text),hasChorus:/\b(Refrain|Chorus|Kehrvers)\b/i.test(text),bibleReference:/\b(?:[1-5]\.?\s?)?[A-ZÄÖÜ][a-zäöü]{1,12}\.?\s\d{1,3}\s?[,:]\s?\d{1,3}/.test(text)};
}
/** Changes whenever anything relevant for an AI estimate changes, including notes and media. */
export function slideContentKey(item:Pick<TimingItem,'type'|'title'|'notes'>,slide:TimingSlide){const content=slideContent(item,slide);return 'v1:'+hash(['content',item.type,item.title.trim().toLowerCase(),content.text.toLowerCase(),content.notes.toLowerCase(),content.images,content.videos,content.qrCodes].join('\u0000'))}

const CATEGORIES:Array<[string,RegExp]>=[['familie',/famil|kinder|krabbel|mini/i],['abendmahl',/abendmahl|eucharist/i],['taufe',/tauf/i],['konfirmation',/konfirm/i],['jugend',/jugend|youth/i],['fest',/weihnacht|heiligabend|christmette|ostern|osternacht|pfingst|erntedank|silvester|neujahr/i],['gebet',/gebet|lobpreis|worship|anbetung/i],['abend',/abend(?!mahl)|taiz/i]];
/** Kind of service from the event title, e.g. family service or Communion; undefined for an ordinary service. */
export function serviceCategory(title:unknown){const value=typeof title==='string'?title:'';return CATEGORIES.find(([,pattern])=>pattern.test(value))?.[0]}
/** Sermon-like items whose length depends mostly on the person speaking. */
export function isSermonItem(item:Pick<TimingItem,'title'>){return /predigt|sermon|impuls|andacht|ansprache|auslegung/i.test(item.title)}
/** More specific experience keys for this slide, most specific first. */
export function contextTimingKeys(key:string,item:Pick<TimingItem,'title'>,context:TimingContext={}){
 const keys:string[]=[],preacher=context.preacher?.trim().toLowerCase();
 if(preacher&&isSermonItem(item))keys.push(key+'@p:'+hash(preacher).slice(0,8));
 if(context.category&&/^[a-z]{1,16}$/.test(context.category))keys.push(key+'@a:'+context.category);
 return keys;
}
/** Context of the linked event: kind of service from its title and the preacher entered for it. */
export function timingContextFor(event:{titel?:unknown;prediger?:unknown}|null|undefined,sermonPreacher?:string):TimingContext{
 const category=serviceCategory(event?.titel),preacher=(typeof event?.prediger==='string'?event.prediger.trim().slice(0,200):'')||sermonPreacher||'';
 return {...(category?{category}:{}),...(preacher?{preacher}:{})};
}
/** Every key a measurement is stored under: all services plus the matching kind of service and preacher. */
export function timingHistoryKeys(key:string,item:Pick<TimingItem,'title'>,context:TimingContext={}){return [key,...contextTimingKeys(key,item,context)]}
/** Experience from the most specific context with at least two plausible samples, otherwise all services. */
export function contextSamples(history:TimingHistory|undefined,key:string,item:Pick<TimingItem,'title'>,context:TimingContext|undefined,ai?:number){
 for(const specific of contextTimingKeys(key,item,context)){const values=plausibleSamples(history?.[specific]??[],ai);if(values.length>=2)return history![specific]}
 return history?.[key]??[];
}

/** Key for the measured length of the whole sermon between the sermon recording elements. */
export const SERMON_TOTAL_KEY='v1:'+hash('sermon-total');
export const SERMON_TOTAL_ITEM={title:'Predigt'};
/** Expected length of the whole sermon from measured sermons (preacher, then kind of service, then all), if any. */
export function expectedSermonSeconds(history:TimingHistory|undefined,context?:TimingContext){
 const samples=contextSamples(history,SERMON_TOTAL_KEY,SERMON_TOTAL_ITEM,context);return samples.length?blendExperience(samples):undefined;
}

/** Rule-of-thumb duration when there is neither experience nor an AI estimate. */
export function heuristicSlideSeconds(item:Pick<TimingItem,'type'|'notes'>,slide:TimingSlide){
 const content=slideContent(item,slide),spoken=content.noteWords?content.noteWords/2.2:0;
 if(item.type==='song')return clamp(Math.max(20,content.lines*5)*Math.max(content.hasChorus?1.5:1,content.repeats));
 if(item.type==='bible'||content.bibleReference)return clamp(Math.max(content.words/2.2+10,spoken));
 if(['image','pdf','web','slideshow','liveQuiz','videoInput'].includes(item.type)||(!content.words&&(content.images||content.videos||content.qrCodes)))return clamp(Math.max(30,spoken,content.qrCodes?45:0));
 return content.words||spoken?clamp(Math.max(content.words/2.5+15,spoken)):30;
}
/**
 * Measured durations checked for plausibility: samples far away from the AI estimate (forgotten slides, accidental
 * clicks) and, with three or more samples, far away from the other measurements are left out.
 */
export function plausibleSamples(samples:number[],ai?:number){
 let values=samples.filter(value=>Number.isFinite(value)&&value>0);
 if(ai!==undefined&&ai>0){const kept=values.filter(value=>value<=ai*4&&value>=ai/4);if(kept.length)values=kept}
 if(values.length>=3){const middle=median(values)!;const kept=values.filter(value=>value<=middle*3&&value>=middle/3);if(kept.length)values=kept}
 return values;
}
/** Experience counts more the more often a slide was measured; the AI estimate fills in while there are few samples. */
export function blendExperience(samples:number[],ai?:number){
 const values=plausibleSamples(samples,ai),learned=median(values);
 if(learned===undefined)return undefined;
 if(ai===undefined||!(ai>0))return learned;
 const weight=values.length/(values.length+2);return weight*learned+(1-weight)*ai;
}
function median(values:number[]):number|undefined{const sorted=values.filter(value=>Number.isFinite(value)&&value>0).sort((a,b)=>a-b);if(!sorted.length)return undefined;const middle=Math.floor(sorted.length/2);return sorted.length%2?sorted[middle]:(sorted[middle-1]+sorted[middle])/2}

/** Estimates for every enabled slide of the enabled service items, in running order. */
export function estimateServiceSlides(items:TimingItem[],sources:{history?:TimingHistory;ai?:AiTimingEstimates;context?:TimingContext}={}):SlideTimingEntry[]{
 const entries:SlideTimingEntry[]=[];
 for(const item of items){
  if(item.sectionId!=='service'||item.enabled===false)continue;
  const slides=item.slides.filter(slide=>slide.enabled!==false);if(!slides.length)continue;
  const media=Number(item.timing?.mediaDurationSeconds),manual=Number(item.plannedDuration)/1000;
  for(const slide of slides){
   const key=slideTimingKey(item,slide),aiKey=slideContentKey(item,slide),own=Number(slide.timing?.durationSeconds);
   let seconds:number,source:TimingSource,fixed=false;
   if((item.type==='video'||item.type==='audio')&&media>0){seconds=media/slides.length;source='media';fixed=true}
   else if((item.type==='countdown'||item.type==='timer')&&manual>0){seconds=manual/slides.length;source='media';fixed=true}
   else if(item.autoAdvance&&own>0){seconds=own;source='media';fixed=true}
   else if(manual>0){seconds=manual/slides.length;source='manual'}
   else{const ai=Number(sources.ai?.[aiKey]),known=ai>0?ai:undefined,learned=blendExperience(contextSamples(sources.history,key,item,sources.context,known),known);
    if(learned!==undefined){seconds=learned;source='history'}else if(known!==undefined){seconds=known;source='ai'}else{seconds=heuristicSlideSeconds(item,slide);source='estimate'}}
   entries.push({itemId:item.id,slideId:slide.id,key,aiKey,seconds:fixed?Math.max(1,Math.round(seconds)):clamp(seconds),source,fixed,needsAi:(source==='estimate'||source==='history')&&!(Number(sources.ai?.[aiKey])>0)});
  }
 }
 // A measured whole sermon is spread over the slides of the sermon items that have no manual or fixed length.
 const sermonTotal=expectedSermonSeconds(sources.history,sources.context);
 if(sermonTotal!==undefined){const sermonItems=new Set(items.filter(item=>isSermonItem(item)).map(item=>item.id)),flexible=entries.filter(entry=>sermonItems.has(entry.itemId)&&!entry.fixed&&entry.source!=='manual');
  if(flexible.length){const share=sermonTotal/flexible.length;for(const entry of flexible){entry.seconds=clamp(share);entry.source='history'}}}
 return entries;
}

export type TimingPlan={slideTargetMs:number;slideRemainingMs:number;itemRemainingMs:number;bufferMs?:number;restPlannedMs:number};
/**
 * Spread the time left until the end over the remaining slides. Fixed media
 * keep their length; every other slide is scaled by the same factor. Without
 * an end time only the slide estimate itself is shown.
 */
export function planServiceTiming(entries:SlideTimingEntry[],input:{currentSlideId:string;slideStartedAtMs:number;nowMs:number;endAtMs?:number}):TimingPlan|null{
 const index=entries.findIndex(entry=>entry.slideId===input.currentSlideId);if(index<0||!Number.isFinite(input.slideStartedAtMs)||!Number.isFinite(input.nowMs))return null;
 const current=entries[index],rest=entries.slice(index+1),elapsed=Math.max(0,input.nowMs-input.slideStartedAtMs);
 const restMs=rest.reduce((sum,entry)=>sum+entry.seconds*1000,0),currentMs=current.seconds*1000;
 const sameItem=rest.filter((entry,offset)=>rest.slice(0,offset+1).every(candidate=>candidate.itemId===current.itemId));
 if(input.endAtMs===undefined||!Number.isFinite(input.endAtMs))return {slideTargetMs:currentMs,slideRemainingMs:currentMs-elapsed,itemRemainingMs:currentMs-elapsed+sameItem.reduce((sum,entry)=>sum+entry.seconds*1000,0),restPlannedMs:restMs};
 const available=input.endAtMs-input.slideStartedAtMs,fixedMs=[current,...rest].filter(entry=>entry.fixed).reduce((sum,entry)=>sum+entry.seconds*1000,0),flexMs=currentMs+restMs-fixedMs;
 const factor=flexMs>0?Math.min(3,Math.max(.25,(available-fixedMs)/flexMs)):1,target=current.fixed?currentMs:currentMs*factor;
 const bufferMs=input.endAtMs-input.nowMs-(Math.max(0,currentMs-elapsed)+restMs);
 const itemRest=sameItem.reduce((sum,entry)=>sum+entry.seconds*1000*(entry.fixed?1:factor),0);
 return {slideTargetMs:Math.round(target),slideRemainingMs:Math.round(target-elapsed),itemRemainingMs:Math.round(target-elapsed+itemRest),bufferMs:Math.round(bufferMs),restPlannedMs:restMs};
}

/** Signed M:SS (or H:MM:SS) text and the tone shared with the start deviation badge. */
export function timingText(ms:number){const seconds=Math.floor(Math.abs(ms)/1000),h=Math.floor(seconds/3600),m=Math.floor(seconds%3600/60),s=seconds%60,pad=(v:number)=>String(v).padStart(2,'0');return (ms<0?'-':'+')+(h?h+':'+pad(m):String(m))+':'+pad(s)}
export function bufferTone(ms:number):'late'|'early'|'on-time'{return Math.abs(ms)<=60000?'on-time':ms<0?'late':'early'}

/** Keep the last ten observed durations per slide, at most 3000 slides, newest first. */
export function recordTimingSample(history:TimingHistory,key:string,seconds:number,limit=3000):TimingHistory{
 if(!key||!Number.isFinite(seconds)||seconds<3||seconds>MAX_SECONDS)return history;
 const next:TimingHistory={[key]:[Math.round(seconds),...(history[key]??[])].slice(0,10)};
 for(const [other,values] of Object.entries(history)){if(other===key)continue;if(Object.keys(next).length>=limit)break;next[other]=values}
 return next;
}
export function readTimingHistory(value:unknown):TimingHistory{
 if(!value||typeof value!=='object'||Array.isArray(value))return {};
 const out:TimingHistory={};for(const [key,list] of Object.entries(value as Record<string,unknown>)){if(!/^v1:[0-9a-f]{16}(@(p:[0-9a-f]{8}|a:[a-z]{1,16}))?$/.test(key)||!Array.isArray(list))continue;const values=list.filter((v):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=3&&v<=MAX_SECONDS).slice(0,10);if(values.length)out[key]=values}
 return out;
}
export function readAiTimingEstimates(value:unknown):AiTimingEstimates{
 if(!value||typeof value!=='object'||Array.isArray(value))return {};
 const out:AiTimingEstimates={};for(const [key,seconds] of Object.entries(value as Record<string,unknown>))if(/^v1:[0-9a-f]{16}$/.test(key)&&typeof seconds==='number'&&Number.isFinite(seconds)&&seconds>=MIN_SECONDS&&seconds<=MAX_SECONDS)out[key]=Math.round(seconds);
 return out;
}
