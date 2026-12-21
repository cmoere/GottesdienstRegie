import type {ServiceItem,Slide,SlideElement} from './store';
/** CCLI mode: like the credit line of CCLI-licensed song projection, song slides show title, authors, copyright,
 *  CCLI song number and the congregation's CCLI licence number. Only for songs marked "Unter CCLI-Lizenz". */
export type CcliPlacement='first'|'firstAndLast'|'all';
export type CcliSettings={enabled:boolean;licenseNumber:string;placement:CcliPlacement};
export const defaultCcliSettings:CcliSettings={enabled:false,licenseNumber:'',placement:'firstAndLast'};
export function readCcliSettings(value:unknown):CcliSettings{
 const raw=value&&typeof value==='object'?value as Partial<CcliSettings>:{};
 return{enabled:raw.enabled===true,licenseNumber:typeof raw.licenseNumber==='string'?raw.licenseNumber.replace(/[^\d]/g,'').slice(0,12):'',placement:raw.placement==='first'||raw.placement==='all'?raw.placement:'firstAndLast'};
}
const text=(value:unknown)=>typeof value==='string'?value.trim().replace(/\s+/g,' ').slice(0,200):'';
/** Credit lines in the usual CCLI order. Empty when the song has nothing to credit or is not under CCLI licence. */
export function ccliCreditLines(item:Pick<ServiceItem,'type'|'title'|'metadata'>,settings:CcliSettings):string[]{
 if(item.type!=='song'||item.metadata.ccliLicensed===false)return [];
 const title=text(item.title),author=text(item.metadata.author),copyright=text(item.metadata.copyright),song=text(item.metadata.ccli).replace(/[^\d]/g,'');
 if(!author&&!copyright&&!song)return [];
 const first=[title?`„${title}“`:'',author?`Text und Musik: ${author}`:''].filter(Boolean).join(' · ');
 const second=[copyright?`© ${copyright.replace(/^©\s*/,'')}`:'',song?`CCLI-Liednummer ${song}`:'',settings.licenseNumber?`CCLI-Lizenz ${settings.licenseNumber}`:''].filter(Boolean).join(' · ');
 return [first,second].filter(Boolean);
}
export function showsCcliCredit(item:Pick<ServiceItem,'slides'>,slideId:string,placement:CcliPlacement){
 const index=item.slides.findIndex(slide=>slide.id===slideId);if(index<0)return false;
 return placement==='all'||index===0||(placement==='firstAndLast'&&index===item.slides.length-1);
}
/** Adds the credit as a small text line at the bottom of the outgoing slide (never in the stored song). */
export function withCcliCredit(item:Pick<ServiceItem,'type'|'title'|'metadata'|'slides'>,slide:Slide,value:unknown):Slide{
 const settings=readCcliSettings(value);if(!settings.enabled||!showsCcliCredit(item,slide.id,settings.placement))return slide;
 const lines=ccliCreditLines(item,settings);if(!lines.length)return slide;
 const element:SlideElement={id:`${slide.id}-ccli`,type:'text',name:'CCLI',x:60,y:1080-30-lines.length*34,width:1800,height:lines.length*34+8,rotation:0,opacity:.92,locked:true,visible:true,zIndex:999,properties:{text:lines.join('\n'),fontFamily:'Inter',fontSize:26,fontWeight:500,color:'#ffffff',align:'left',verticalAlign:'bottom',lineHeight:1.3,padding:0,overlay:true,textShadow:'0 2px 6px rgba(0,0,0,.85)'}};
 return{...slide,elements:[...slide.elements.filter(entry=>entry.id!==element.id),element]};
}
