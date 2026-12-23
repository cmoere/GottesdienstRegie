import type {PublicBannerAnnouncement} from './community/AnnouncementService';
import type {BannerPosition} from './announcementBannerModel';
import {bannerCycleDurationMs,bannerScrollSpeedPxPerS} from './announcementBannerModel';
import type {BannerOutputState} from './outputState';
/** „++“ with generous space, also between the last and the first message of the next pass. */
export const BANNER_SEPARATOR='                ++                ';
/** Long messages are condensed horizontally (up to 72 %) so more text fits into one pass. */
export const bannerTextScale=(items:readonly unknown[])=>{
  if(items.length>1)return .72;
  const text=items.map(item=>item&&typeof item==='object'&&typeof (item as {text?:unknown}).text==='string'?(item as {text:string}).text.trim():'').join(' ');
  const length=Array.from(text).length;
  return length<=80?1:Math.max(.72,Math.round((1-(length-80)/160*.28)*1000)/1000);
};
export const bannerPhysicalWidth=(width:number,items:readonly unknown[])=>Math.max(64,Math.round(width*bannerTextScale(items)*1000)/1000);
export const bannerRibbonText=(items:PublicBannerAnnouncement[])=>items.map(item=>item.text.trim()).filter(Boolean).join(BANNER_SEPARATOR)+(items.length?BANNER_SEPARATOR:'');
export function bannerTextPages(text:string):string[]{
  const pages:string[]=[];let page='';
  for(const word of text.split(/\s+/u)){
    if(Array.from(`${page} ${word}`.trim()).length<=38){page=`${page} ${word}`.trim();continue}
    if(page){pages.push(page);page=''}
    const characters=Array.from(word);while(characters.length>38)pages.push(characters.splice(0,38).join(''));page=characters.join('');
  }
  if(page)pages.push(page);return pages.length?pages:[''];
}
/** A single message that fits into the line stands still; several messages or a longer text run. */
export const BANNER_STATIC_MAX_WIDTH=1920-2*1.5*19.2;
export function bannerIsStatic(state:Pick<BannerOutputState,'items'|'textWidth'>){
  if(state.items.length!==1)return false;
  const text=state.items[0].text.trim(),width=Math.max(0,(state.textWidth??Array.from(text).length*24)-(Array.from(BANNER_SEPARATOR).length*12));
  return width*bannerTextScale(state.items)<=BANNER_STATIC_MAX_WIDTH;
}
export function bannerDisplayDuration(state:BannerOutputState):number{
  const text=bannerRibbonText(state.items);
  return state.reducedMotion?bannerTextPages(text).reduce((sum,page)=>sum+Math.max(4000,page.length*80),0):bannerCycleDurationMs(bannerPhysicalWidth(state.textWidth??text.length*24,state.items),1920,bannerScrollSpeedPxPerS(state.items.length));
}
export class BannerSession{
  private active:BannerOutputState|null=null;
  private revision=0;
  private lastTake='';
  private lastCycleIndex=0;
  update(input:{items:PublicBannerAnnouncement[];position:BannerPosition;allowed:boolean;enabled:boolean;takeKey:string;nowMs:number;textWidths:number[];separatorWidth?:number;reducedMotion:boolean}):BannerOutputState|null{
    if(!input.enabled||!input.allowed){this.active=null;this.lastTake='';this.lastCycleIndex=0;return null}
    const safeTake=this.lastTake!==input.takeKey;this.lastTake=input.takeKey;
    if(!this.active&&!input.items.length)return null;
    const textWidth=input.items.reduce((sum,item,index)=>sum+(input.textWidths[index]??item.text.length*24)+(input.separatorWidth??32),0);
    if(this.active?.items.length){
      if(safeTake&&this.active.position!==input.position)this.active={...this.active,position:input.position,revision:++this.revision};
      const cycle=Math.floor(Math.max(0,input.nowMs-this.active.cycleStartedAtMs)/bannerDisplayDuration(this.active));
      const crossed=cycle>this.lastCycleIndex;this.lastCycleIndex=cycle;
      if(!crossed)return this.active;
      if(JSON.stringify(this.active.items)===JSON.stringify(input.items)&&this.active.reducedMotion===input.reducedMotion&&this.active.textWidth===textWidth)return this.active;
    }
    if(!input.items.length&&safeTake){this.active=null;return null}
    if(!input.items.length){
      if(this.active?.items.length)this.active={...this.active,items:[],revision:++this.revision};
      return this.active;
    }
    this.active={revision:++this.revision,position:safeTake?input.position:this.active?.position??input.position,items:structuredClone(input.items),cycleStartedAtMs:input.nowMs,reserved:true,textWidth,reducedMotion:input.reducedMotion};
    this.lastCycleIndex=0;
    return this.active;
  }
}
