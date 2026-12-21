import {createServiceItem,usePresentation,type ServiceItem,type SlideElement} from '../store';
import {usePreferences} from '../preferences';
import {parseSlideDraft,type SlideDraft} from '../../shared/localSlideDraft';
import {designDraft} from './draftDesign';
export type DraftLayout='light'|'dark'|'accent'|'ai'|'centered'|'sidebar'|'quote'|'band'|'minimal'|'split';
/** Fixed layouts besides the AI design (labels in the dialog). */
export const DRAFT_LAYOUTS:readonly Exclude<DraftLayout,'ai'>[]=['light','dark','accent','centered','sidebar','quote','band','minimal','split'];
/** Rough reading time on the projector: 3 s to take in the slide plus about 2.5 words per second, 6–60 s. */
export function estimateDraftSeconds(draft:Pick<SlideDraft,'title'|'body'>){
 const words=`${draft.title} ${draft.body}`.trim().split(/\s+/).filter(Boolean).length;
 return Math.min(60,Math.max(6,Math.round(3+words/2.5)));
}
export function buildDraftItem(topic:string,drafts:SlideDraft[],sectionId:string,layout:DraftLayout,images:Record<number,string>={}):ServiceItem{
 const checked=drafts,item=createServiceItem('content',{title:topic.slice(0,180),sectionId,metadata:{aiGenerated:true}}),font=usePreferences.getState().defaultFont||'Inter';
 type TextOptions={x?:number;width?:number;color?:string;align?:'left'|'center';italic?:boolean;verticalAlign?:'top'|'middle'|'bottom'};
 const text=(value:string,y:number,height:number,size:number,bold:boolean,options:TextOptions={}):SlideElement=>({id:crypto.randomUUID(),type:'text',name:bold?'Titel':'Text',x:options.x??120,y,width:options.width??1680,height,rotation:0,opacity:1,locked:false,visible:true,zIndex:bold?2:1,properties:{text:value,contentRole:bold?'title':'body',fontFamily:font,fontSize:size,fontWeight:bold?600:400,fontStyle:options.italic?'italic':'normal',color:options.color??(layout==='dark'?'#ffffff':'#101820'),align:options.align??'left',verticalAlign:options.verticalAlign??'top',lineHeight:1.2,letterSpacing:0,padding:12}});
 const shape=(name:string,x:number,y:number,width:number,height:number,fill:string):SlideElement=>({id:crypto.randomUUID(),type:'shape',name,x,y,width,height,rotation:0,opacity:1,locked:false,visible:true,zIndex:0,properties:{fill,shape:'rectangle'}});
 const design=(draft:SlideDraft):{background:string;elements:SlideElement[]}=>{
  switch(layout){
   case 'centered':return{background:'#13333d',elements:[text(draft.title,230,220,92,true,{color:'#ffffff',align:'center',verticalAlign:'bottom'}),text(draft.body,480,480,60,false,{color:'#dbe7e9',align:'center'})]};
   case 'sidebar':return{background:'#ffffff',elements:[shape('Seitenleiste',0,0,560,1080,'#608f9a'),text(draft.title,120,840,58,true,{x:70,width:440,color:'#ffffff'}),text(draft.body,120,840,60,false,{x:640,width:1180})]};
   case 'quote':return{background:'#f6f1e7',elements:[text(draft.body,160,640,70,false,{x:200,width:1520,color:'#3c3023',align:'center',italic:true,verticalAlign:'middle'}),text(draft.title,860,130,46,true,{x:200,width:1520,color:'#756249',align:'center'})]};
   case 'band':return{background:'#ffffff',elements:[shape('Band',0,930,1920,150,'#699f3e'),text(draft.title,90,220,88,true),text(draft.body,340,560,62,false)]};
   case 'minimal':return{background:'#000000',elements:[text(draft.title,120,220,96,true,{color:'#ffffff'}),text(draft.body,380,600,64,false,{color:'#cfcfcf'})]};
   case 'split':return{background:'#ffffff',elements:[shape('Kopfbereich',0,0,1920,460,'#18242a'),text(draft.title,120,280,96,true,{color:'#ffffff',verticalAlign:'bottom'}),text(draft.body,520,500,60,false)]};
   default:{const elements=[text(draft.title,90,220,88,true),text(draft.body,350,610,64,false)];if(layout==='accent')elements.unshift(shape('Kopfbereich',0,0,1920,300,'#608f9a'));return{background:layout==='dark'?'#18242a':'#ffffff',elements}}
  }
 };
 item.slides=checked.map((draft,order)=>{
  if(layout==='ai')return{...item.slides[0],id:crypto.randomUUID(),itemId:item.id,order,title:draft.title,body:draft.body,...designDraft(draft,font,images[order])};
  return{...item.slides[0],id:crypto.randomUUID(),itemId:item.id,order,title:draft.title,body:draft.body,...design(draft)};
 });
 item.slides=item.slides.map((slide,index)=>({...slide,timing:{...slide.timing,durationSeconds:estimateDraftSeconds(checked[index]??slide)}}));
 return item;
}
export function insertDraftItem(item:ServiceItem,presentationId:string,sectionId:string,afterId?:string){
 try{parseSlideDraft(JSON.stringify({slides:item.slides.map(slide=>({title:slide.title,body:slide.body}))}),item.slides.length)}catch{return false}
 return usePresentation.getState().insertDraftContent(item,presentationId,sectionId,afterId);
}
