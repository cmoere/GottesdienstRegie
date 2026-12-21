import type{NewsSource}from'./externalLoop';
/** One news source is shown at a time. WDR is kept parseable for stored items but maps to the Westfalen-Blatt. */
export const NEWS_SOURCE_INFO={
 'westfalen-blatt':{name:'Westfalen-Blatt',region:true,hosts:['www.westfalen-blatt.de','westfalen-blatt.de']},
 tagesschau:{name:'tagesschau',region:false,hosts:['www.tagesschau.de','tagesschau.de']},
 zdfheute:{name:'ZDFheute',region:false,hosts:['www.zdf.de','www.zdfheute.de','zdfheute.de']},
 deutschlandfunk:{name:'Deutschlandfunk',region:false,hosts:['www.deutschlandfunk.de','deutschlandfunk.de']},
} as const;
export type SelectableNewsSource=keyof typeof NEWS_SOURCE_INFO;
export const selectableNewsSources=Object.keys(NEWS_SOURCE_INFO) as SelectableNewsSource[];
export const isSelectableNewsSource=(value:unknown):value is SelectableNewsSource=>typeof value==='string'&&Object.hasOwn(NEWS_SOURCE_INFO,value);
export function currentNewsSources(value:readonly unknown[]):NewsSource[]{
 const chosen=value.find(source=>isSelectableNewsSource(source)&&source!=='westfalen-blatt');
 if(chosen)return [chosen as NewsSource];
 return value.some(source=>source==='westfalen-blatt'||source==='wdr-owl')?['westfalen-blatt']:[];
}
export function isCurrentNewsEntry(entry:{source:unknown;url:unknown}){
 if(!isSelectableNewsSource(entry.source)||typeof entry.url!=='string')return false;
 try{const url=new URL(entry.url);return url.protocol==='https:'&&!url.username&&!url.password&&(NEWS_SOURCE_INFO[entry.source].hosts as readonly string[]).includes(url.hostname)}catch{return false}
}
