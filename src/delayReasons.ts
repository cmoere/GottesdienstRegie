import bundled from '../shared/delay-reasons.json';
import {DELAY_REASON_URL,parseDelayCatalog,type DelayCatalog} from '../shared/delayReasons';
const cacheKey='gottesdienstregie.delay-reasons';
let current:DelayCatalog|undefined,expires=0;
export function initialDelayCatalog(){if(current)return current;try{const raw=localStorage.getItem(cacheKey);if(raw&&raw.length<500000)return current=parseDelayCatalog(JSON.parse(raw))}catch{}return current=parseDelayCatalog(bundled)}
export async function refreshDelayCatalog():Promise<{catalog:DelayCatalog;offline:boolean}>{
 if(expires>Date.now())return{catalog:initialDelayCatalog(),offline:false};
 try{if(window.desktop?.community?.delayReasons){const catalog=await window.desktop.community.delayReasons();if(!catalog?.reasons?.length)throw Error('INVALID_DELAY_CATALOG');current=catalog;expires=Date.now()+900000;try{localStorage.setItem(cacheKey,JSON.stringify({allowCustom:catalog.allowCustom,customLabel_de:catalog.customDe,customLabel_en:catalog.customEn,delayReasons:catalog.reasons.map(reason=>({id:reason.id,label_de:reason.de,label_en:reason.en,announcement_text_de:reason.announcementDe,announcement_text_en:reason.announcementEn,active:true,sort:reason.sort}))}))}catch{}return{catalog,offline:false}}
  const response=await fetch(DELAY_REASON_URL,{signal:AbortSignal.timeout(8000),cache:'no-cache'});if(!response.ok)throw Error('CATALOG_HTTP');const body=await response.text();if(body.length>500000)throw Error('CATALOG_SIZE');const catalog=parseDelayCatalog(JSON.parse(body));current=catalog;expires=Date.now()+900000;try{localStorage.setItem(cacheKey,body)}catch{}return{catalog,offline:false}}
 catch{return{catalog:initialDelayCatalog(),offline:true}}
}
