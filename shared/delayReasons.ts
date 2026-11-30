export const DELAY_REASON_URL='https://pgbielefeld.neocities.org/delay_reasons.json';
export type DelayReason={id:string;de:string;en:string;announcementDe:string;announcementEn:string;sort:number};
export type DelayCatalog={allowCustom:boolean;customDe:string;customEn:string;reasons:DelayReason[]};
export type DelayReasonFields={delayReason:string;delayReasonDe:string;delayReasonEn:string;delayReasonId:string;delayAnnouncementTextDe:string;delayAnnouncementTextEn:string};
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const text=(v:unknown,max=12000)=>typeof v==='string'?v.trim().slice(0,max):'';
export function parseDelayCatalog(raw:unknown):DelayCatalog{
 if(!record(raw)||!Array.isArray(raw.delayReasons)||raw.delayReasons.length>500)throw Error('INVALID_DELAY_CATALOG');
 const ids=new Set<string>();const reasons=raw.delayReasons.flatMap(value=>{
  if(!record(value)||value.active!==true)return [];
  const id=text(value.id,128),de=text(value.label_de??value.label,2000),en=text(value.label_en,2000);if(!id||!de||ids.has(id)||!/^[-\w]+$/.test(id))return [];ids.add(id);
  return[{id,de,en,announcementDe:text(value.announcement_text_de),announcementEn:text(value.announcement_text_en),sort:Number.isFinite(value.sort)?Number(value.sort):0}];
 }).sort((a,b)=>a.sort-b.sort||a.id.localeCompare(b.id));
 if(!reasons.length)throw Error('EMPTY_DELAY_CATALOG');
 return{allowCustom:raw.allowCustom===true,customDe:text(raw.customLabel_de??raw.customLabel,2000),customEn:text(raw.customLabel_en,2000),reasons};
}
export function readDelayReason(event:Record<string,unknown>):string{
 const delay=record(event.delay)?event.delay:{};return text(event.delayReason)||text(event.delayReasonDe)||text(delay.reason_de)||text(delay.reason);
}
export function readDelayReasonFields(event:Record<string,unknown>):DelayReasonFields{
 const delay=record(event.delay)?event.delay:{},de=readDelayReason(event);return{delayReason:de,delayReasonDe:de,delayReasonEn:text(event.delayReasonEn)||text(delay.reason_en),delayReasonId:text(event.delayReasonId,128),delayAnnouncementTextDe:text(event.delayAnnouncementTextDe),delayAnnouncementTextEn:text(event.delayAnnouncementTextEn)};
}
export function delayReasonFields(reason:DelayReason):DelayReasonFields{return{delayReason:reason.de,delayReasonDe:reason.de,delayReasonEn:reason.en,delayReasonId:reason.id,delayAnnouncementTextDe:reason.announcementDe,delayAnnouncementTextEn:reason.announcementEn}}
export const emptyDelayReason:DelayReasonFields={delayReason:'',delayReasonDe:'',delayReasonEn:'',delayReasonId:'',delayAnnouncementTextDe:'',delayAnnouncementTextEn:''};
export function delayReasonPatch(fields:DelayReasonFields|null):Record<string,string|null>{
 return Object.fromEntries(Object.keys(emptyDelayReason).map(key=>{const value=fields?.[key as keyof DelayReasonFields];if(value!==undefined&&typeof value!=='string')throw Error('INVALID_DELAY_REASON');return[key,value?.trim()||null]}));
}
