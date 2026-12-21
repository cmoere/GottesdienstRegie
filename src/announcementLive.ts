import type {ServiceItem,Slide} from './store';
import {AnnouncementService,type RawAnnouncement} from './community/AnnouncementService';
import type {AnnouncementPlacement} from './loopData';
import {qrImage} from './qrImage';
import {prepareAnnouncementPages,announcementTextElement,type PreparedAnnouncementPage} from './announcementDesign';
import {announcementRuns,announcementRunsText} from './announcementRichText';
import {announcementSettings,configuredAnnouncements} from './announcementSettings';
import communityLogo from'./assets/logo-community.png';import communityLogoOnDark from'./assets/logo-full-dark.png';import{usePreferences}from'./preferences';

export function announcementPlainText(value:string):string{
  return announcementRunsText(announcementRuns(value)).trim();
}
export function announcementPlacement(sectionId:string):AnnouncementPlacement{return sectionId==='post'||sectionId==='postLoop'?'postLoop':'preLoop'}
export function isAnnouncementLoop(item:ServiceItem|undefined):item is ServiceItem{return item?.type==='announcement'&&item.itemCategory==='loop'}
/** Inside the service an announcement slide never rotates: it shows the one message the operator selected. */
export function isFixedAnnouncement(item:Pick<ServiceItem,'sectionId'>|undefined){return item?.sectionId==='service'}
export const fixedAnnouncementId=(item:Pick<ServiceItem,'metadata'>)=>typeof item.metadata.announcementMessageId==='string'?item.metadata.announcementMessageId:'';
export function buildAnnouncementSlide(slide:Slide,message:{title:string;text:string;durationMs:number;qrCode?:boolean;qrReference?:string},page:PreparedAnnouncementPage,index:number,count:number,readingSeconds=0):Slide{
 const title=announcementPlainText(message.title),elements=page.decorations.map((decoration,n)=>({id:`${slide.id}-announcement-decoration-${n}`,type:'shape' as const,name:'Meldungsdesign',...decoration,rotation:0,opacity:1,locked:true,visible:true,zIndex:1,properties:{fill:decoration.fill,shapeKind:'rectangle'}}));
 const textElements=[
  announcementTextElement(`${slide.id}-announcement-title`,'Meldungstitel',page.titleElement,page.titleText,page.titleFontSize,page.color,600,page.titleRichLines),
  announcementTextElement(`${slide.id}-announcement-body`,'Meldungstext',page.bodyElement,page.bodyLines.join('\n'),page.bodyFontSize,page.color,400,page.bodyRichLines),
 ];
 const readingMs=Math.max(12000,page.bodyText.length*80+4000);
 const durationMs=readingSeconds>0?Math.max(readingSeconds*1000,count>1?readingMs:0):count>1?Math.max(message.durationMs/count,readingMs):message.durationMs;
 const scrollMinimum=page.scrollPlan.distance>0?page.scrollPlan.minDurationMs:0;
 if(scrollMinimum>0)Object.assign(textElements[1].properties,{announcementScrollHeight:page.bodyHeight,announcementViewportHeight:page.bodyElement.height});
 const output:Slide={...structuredClone(slide),title,body:page.bodyText,background:page.background,backgroundImage:undefined,notes:'',timing:{...slide.timing,durationSeconds:Math.ceil(Math.max(durationMs,scrollMinimum)/1000)},elements:[...elements,...textElements]};
 const reference=page.referenceLayout,headerSvg=reference?'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 372 78"><path fill="#699f3e" d="M0 0H372V54Q372 78 348 78H0Z"/></svg>':'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 100"><path fill="#699f3e" d="M0 0H700V70Q700 100 670 100H0Z"/><circle cx="54" cy="50" r="24" fill="none" stroke="white" stroke-width="4"/><circle cx="54" cy="38" r="3" fill="white"/><path d="M54 49V65" stroke="white" stroke-width="5" stroke-linecap="round"/></svg>';
 output.elements.push({id:`${slide.id}-announcement-info-mark`,name:'Info-Kopf',type:'image',x:reference?35:32,y:reference?12:32,width:reference?372:700,height:reference?78:100,rotation:0,opacity:1,locked:true,visible:true,zIndex:3,properties:{src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(headerSvg),fit:'contain'}},{...announcementTextElement(`${slide.id}-announcement-info-label`,'Aktuelle Infos',reference?{x:58,y:19,width:340,height:64}:{x:112,y:42,width:600,height:80},'Aktuelle Infos',reference?50:58,'#ffffff',600),zIndex:4});
 output.elements.push({id:`${slide.id}-community-logo`,name:'Gemeindelogo',type:'image',...(reference?{x:1695,y:12,width:210,height:75}:{x:1656,y:46,width:220,height:82}),rotation:0,opacity:1,locked:true,visible:true,zIndex:3,properties:{src:usePreferences.getState().quickScreens.find(quick=>quick.type==='logo'&&quick.imageUrl)?.imageUrl||(page.color.toLowerCase()==='#ffffff'?communityLogoOnDark:communityLogo),fit:'contain'}});
 if(count>1)output.elements.push(announcementTextElement(`${slide.id}-announcement-page`,'Meldungsseite',{x:130,y:990,width:1250,height:45},`${index+1} / ${count}`,24,page.color,400));
 if(page.qrElement&&message.qrReference)output.elements.push({id:`${slide.id}-public-announcement-qr`,type:'qr',name:'Meldungs-QR-Code',...page.qrElement,rotation:0,opacity:1,locked:true,visible:true,zIndex:2,properties:{src:qrImage(message.qrReference),text:message.qrReference}});
 return output;
}
export class AnnouncementLiveController {
  private records:RawAnnouncement[]=[];
  private readonly service=new AnnouncementService();
  private readonly nextIndex=new Map<string,number>();
  private readonly continuation=new Map<string,{messageId:string;signature:string;page:number}>();
  private takeKey='';
  private lastMessageId:string|undefined;
  private output:Slide|null=null;
  setRecords(records:RawAnnouncement[]){this.records=structuredClone(records)}
  forkPreview(){const copy=new AnnouncementLiveController();copy.records=structuredClone(this.records);copy.lastMessageId=this.lastMessageId;for(const [id,index]of this.nextIndex)copy.nextIndex.set(id,index);for(const [id,pending]of this.continuation)copy.continuation.set(id,{...pending});return copy}
  private rowsFor(item:ServiceItem,now:Date){
    if(isFixedAnnouncement(item)){const id=fixedAnnouncementId(item);return id?this.service.getForService(this.records,now).filter(row=>row.id===id):[]}
    return configuredAnnouncements(this.service.getForPlacement(this.records,now,announcementPlacement(item.sectionId)),item.metadata);
  }
  hasEligible(item:ServiceItem,now=new Date()){return this.rowsFor(item,now).length>0}
  hasContinuation(itemId:string){return this.continuation.has(itemId)}
  outputForTake(item:ServiceItem,slide:Slide,revision:number,now=new Date()):Slide|null{
    const key=`${item.id}:${slide.id}:${revision}`;
    if(key===this.takeKey)return this.output;
    this.takeKey=key;
    const settings=announcementSettings(item.metadata),rows=this.rowsFor(item,now);
    if(!rows.length){this.output=null;this.continuation.delete(item.id);return null}
    const pending=this.continuation.get(item.id),continuedIndex=pending?rows.findIndex(row=>row.id===pending.messageId):-1;
    let index=continuedIndex>=0?continuedIndex:(this.nextIndex.get(item.id)??0)%rows.length;
    if(continuedIndex<0&&rows.length>1&&rows[index].id===this.lastMessageId)index=(index+1)%rows.length;
    const message=rows[index];this.lastMessageId=message.id;
    const title=message.title.trim(),body=message.text.trim(),qrCode=message.qrCode&&settings.qrEnabled,signature=JSON.stringify([title,body,qrCode,item.metadata.announcementDesign]);
    const pages=prepareAnnouncementPages({title,body,qrCode,qrSize:settings.qrSize,design:item.metadata.announcementDesign});
    const page=pending?.signature===signature?Math.min(pending.page,pages.length-1):0;
    if(page+1<pages.length)this.continuation.set(item.id,{messageId:message.id,signature,page:page+1});
    else{this.continuation.delete(item.id);this.nextIndex.set(item.id,index+1)}
    this.output=buildAnnouncementSlide(slide,message,pages[page],page,pages.length,settings.readingSeconds);
    return this.output;
  }
}
