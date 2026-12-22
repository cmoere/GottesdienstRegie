import {createServiceItem,usePresentation,type ServiceItem,type SlideElement} from './store';

/** Ready-made notice slides (phones silent, no smoking/cannabis, no alcohol/drugs), each in 15 designs.
 *  Every part is an ordinary editable element: texts, shapes and line icons from the object library. */
import type {NoticeDesignId,NoticeTopicId} from '../shared/noticeSlideIds';
export type {NoticeDesignId,NoticeTopicId} from '../shared/noticeSlideIds';
type Sign={icon:string;ban?:boolean;badge?:string};
export type NoticeTopic={id:NoticeTopicId;label:string;title:string;body:string;english:string;signs:Sign[]};
export const NOTICE_TOPICS:readonly NoticeTopic[]=[
 {id:'phone',label:'Handy lautlos',title:'Bitte Handy lautlos stellen',body:'Danke, dass Sie zu einer ruhigen Atmosphäre beitragen.',english:'Please switch your phone to silent',
  signs:[{icon:'icon-smartphone',badge:'icon-volume-x'},{icon:'icon-bell-off'},{icon:'icon-vibrate'}]},
 {id:'smoking',label:'Rauchen und Cannabis verboten',title:'Rauchen und Cannabis verboten',body:'Im Gebäude und auf dem gesamten Gemeindegelände – auch E-Zigaretten und Verdampfer.',english:'No smoking or cannabis',
  signs:[{icon:'icon-cigarette',ban:true},{icon:'icon-cannabis',ban:true}]},
 {id:'alcohol',label:'Alkohol und Drogen verboten',title:'Alkohol und Drogen verboten',body:'Im Gebäude und auf dem gesamten Gemeindegelände.',english:'No alcohol or drugs',
  signs:[{icon:'icon-wine',ban:true},{icon:'icon-syringe',ban:true},{icon:'icon-pill-bottle',ban:true}]},
];
export const NOTICE_DESIGNS:readonly {id:NoticeDesignId;label:string}[]=[
 {id:'sign',label:'Verbotsschild'},{id:'night',label:'Nachtblau'},{id:'split',label:'Zweigeteilt'},{id:'banner',label:'Rotes Band'},{id:'minimal',label:'Schlicht schwarz'},
 {id:'calm',label:'Gemeindegrün'},{id:'badge',label:'Plakette'},{id:'row',label:'Symbolreihe'},{id:'signal',label:'Signalgelb'},{id:'frame',label:'Rahmen'},
 {id:'bilingual',label:'Zweisprachig'},{id:'sidebar',label:'Seitenleiste'},{id:'watermark',label:'Großes Symbol'},{id:'card',label:'Karte'},{id:'footer',label:'Fußleiste'},
];
const RED='#d63e3e',GREEN='#699f3e',TEAL='#608f9a',INK='#101820';

type Text={x:number;y:number;w:number;h:number;size:number;weight?:number;color:string;align?:'left'|'center'|'right';valign?:'top'|'middle'|'bottom';italic?:boolean;spacing?:number;role?:'title'|'body'};
function builder(font:string){
 const elements:SlideElement[]=[];
 const add=(type:SlideElement['type'],name:string,x:number,y:number,width:number,height:number,properties:SlideElement['properties'],opacity=1)=>{elements.push({id:crypto.randomUUID(),type,name,x:Math.round(x),y:Math.round(y),width:Math.round(width),height:Math.round(height),rotation:0,opacity,locked:false,visible:true,zIndex:elements.length,properties})};
 const box=(x:number,y:number,w:number,h:number,fill:string,extra:SlideElement['properties']={},opacity=1)=>add('shape','Form',x,y,w,h,{shapeKind:'rectangle',fill,...extra},opacity);
 const round=(x:number,y:number,w:number,h:number,fill:string,radius=48,extra:SlideElement['properties']={})=>add('shape','Form',x,y,w,h,{shapeKind:'rounded',fill,radius,...extra});
 const circle=(x:number,y:number,size:number,fill:string,extra:SlideElement['properties']={})=>add('shape','Kreis',x,y,size,size,{shapeKind:'ellipse',fill,...extra});
 const icon=(kind:string,x:number,y:number,size:number,color:string,stroke=2,opacity=1)=>add('shape','Symbol',x,y,size,size,{shapeKind:kind,fill:color,iconStrokeWidth:stroke},opacity);
 const text=(value:string,t:Text)=>add('text',t.role==='title'?'Titel':'Text',t.x,t.y,t.w,t.h,{text:value,contentRole:t.role??'body',fontFamily:font,fontSize:t.size,fontWeight:t.weight??(t.role==='title'?700:400),fontStyle:t.italic?'italic':'normal',color:t.color,align:t.align??'left',verticalAlign:t.valign??'top',lineHeight:1.15,letterSpacing:t.spacing??0,padding:8});
 /** A pictogram: the icon, for prohibitions inside a red prohibition sign, for phones with a small muted-sound badge. */
 const sign=(s:Sign,x:number,y:number,size:number,color:string,banColor=RED,badgeFill='#ffffff')=>{
  if(s.ban){const inset=size*.22;icon(s.icon,x+inset,y+inset,size-inset*2,color,1.9);icon('icon-ban',x,y,size,banColor,2.2);return}
  icon(s.icon,x,y,size,color,1.6);
  if(s.badge){const b=size*.42;circle(x+size-b*.8,y+size-b*.9,b,badgeFill,{stroke:banColor,strokeWidth:Math.max(6,b*.06)});icon(s.badge,x+size-b*.8+b*.2,y+size-b*.9+b*.2,b*.6,banColor,2.2)}
 };
 /** Up to two signs side by side, centred on cx (phones keep their single sign with badge). */
 const group=(signs:Sign[],cx:number,y:number,size:number,color:string,banColor=RED,badgeFill='#ffffff')=>{const list=signs[0]?.badge?[signs[0]]:signs.slice(0,2),gap=size*.25,width=list.length*size+(list.length-1)*gap;list.forEach((entry,index)=>sign(entry,cx-width/2+index*(size+gap),y,size,color,banColor,badgeFill))};
 return{elements,box,round,circle,icon,text,sign,group};
}
export function designNotice(topicId:NoticeTopicId,designId:NoticeDesignId,font='Inter'):{background:string;elements:SlideElement[]}{
 const topic=NOTICE_TOPICS.find(entry=>entry.id===topicId)??NOTICE_TOPICS[0],{elements,box,round,circle,icon,text,sign,group}=builder(font);
 const [hero,...rest]=topic.signs,title=topic.title,body=topic.body;
 let background='#ffffff';
 switch(designId){
  case 'sign':
   group(topic.signs,960,90,400,INK);text(title,{x:120,y:540,w:1680,h:200,size:96,role:'title',color:INK,align:'center',valign:'middle'});text(body,{x:220,y:760,w:1480,h:220,size:54,color:'#4a5358',align:'center'});break;
  case 'night':
   background='#0f1d33';box(0,0,1920,1080,'#0f1d33',{fillMode:'linear',fillGradientEnd:'#1f3a5c',fillGradientAngle:160});
   circle(740,110,440,'#0f1d33',{fillEnabled:false,stroke:'#e8c46a',strokeWidth:8});sign(hero,830,200,260,'#ffffff','#e8c46a');
   text(title,{x:120,y:600,w:1680,h:180,size:88,role:'title',color:'#ffffff',align:'center',valign:'middle'});text(body,{x:220,y:800,w:1480,h:200,size:52,color:'#c9d6e6',align:'center'});break;
  case 'split':
   box(0,0,820,1080,hero.ban?RED:TEAL);sign({...hero,ban:false},210,340,400,'#ffffff');if(hero.ban)icon('icon-ban',160,290,500,'#ffffff',2);
   text(title,{x:920,y:220,w:900,h:420,size:96,role:'title',color:INK,valign:'bottom'});box(930,680,160,12,hero.ban?RED:TEAL);text(body,{x:920,y:730,w:900,h:280,size:52,color:'#4a5358'});break;
  case 'banner':
   box(0,0,1920,300,RED);text(title,{x:100,y:40,w:1720,h:220,size:92,role:'title',color:'#ffffff',align:'center',valign:'middle'});
   group(topic.signs,960,380,320,INK);text(body,{x:220,y:780,w:1480,h:220,size:54,color:INK,align:'center'});break;
  case 'minimal':
   background='#000000';box(0,0,1920,1080,'#000000');icon(hero.icon,140,380,320,'#ffffff',1);if(hero.ban)icon('icon-ban',100,340,400,'#ffffff',1.2);if(hero.badge)icon(hero.badge,380,620,120,'#ffffff',1.4);
   text(title,{x:620,y:330,w:1180,h:260,size:92,weight:300,role:'title',color:'#ffffff',valign:'bottom'});text(body,{x:620,y:620,w:1180,h:240,size:50,weight:300,color:'#9a9a9a'});break;
  case 'calm':
   background='#f6f1e7';box(0,0,1920,1080,'#f6f1e7');circle(130,300,480,'#e8efe0');sign(hero,210,380,320,GREEN,GREEN,'#f6f1e7');
   text(title,{x:720,y:280,w:1080,h:300,size:84,weight:600,role:'title',color:'#3b5d22',valign:'bottom'});text(body,{x:720,y:610,w:1080,h:260,size:52,color:'#5b5245'});break;
  case 'badge':
   background='#13333d';box(0,0,1920,1080,'#13333d');circle(740,100,440,'#ffffff');sign(hero,830,190,260,INK);
   text(title,{x:120,y:600,w:1680,h:180,size:86,role:'title',color:'#ffffff',align:'center',valign:'middle'});text(body,{x:220,y:800,w:1480,h:200,size:52,color:'#dbe7e9',align:'center'});break;
  case 'row':{
   background='#eef1f3';box(0,0,1920,1080,'#eef1f3');const all=topic.signs,size=260,gap=120,start=(1920-(all.length*size+(all.length-1)*gap))/2;
   all.forEach((entry,index)=>{round(start+index*(size+gap)-30,120,size+60,size+60,'#ffffff',40);sign(entry,start+index*(size+gap),150,size,INK)});
   text(title,{x:120,y:540,w:1680,h:180,size:90,role:'title',color:INK,align:'center',valign:'middle'});text(body,{x:220,y:740,w:1480,h:220,size:52,color:'#4a5358',align:'center'});break;}
  case 'signal':
   background='#ffd23f';box(0,0,1920,1080,'#ffd23f');box(0,0,1920,60,'#101820',{fillMode:'linear',fillGradientEnd:'#101820'});box(0,1020,1920,60,'#101820');
   sign(hero,150,300,420,INK,RED,'#ffd23f');text(title.toLocaleUpperCase('de-DE'),{x:660,y:260,w:1160,h:320,size:88,weight:900,role:'title',color:INK,valign:'bottom',spacing:1});text(body,{x:660,y:610,w:1160,h:300,size:52,weight:600,color:INK});break;
  case 'frame':
   box(60,60,1800,960,'#ffffff',{stroke:hero.ban?RED:TEAL,strokeWidth:28});sign(hero,180,180,260,INK);
   text(title,{x:500,y:170,w:1240,h:300,size:88,role:'title',color:INK,valign:'middle'});box(180,540,1560,6,'#d5dadd');text(body,{x:180,y:600,w:1560,h:340,size:62,color:'#4a5358'});break;
  case 'bilingual':
   background='#254f85';box(0,0,1920,1080,'#254f85');group(topic.signs,960,90,300,'#ffffff','#ffd23f','#254f85');
   text(title,{x:120,y:440,w:1680,h:170,size:86,role:'title',color:'#ffffff',align:'center',valign:'middle'});box(860,640,200,6,'#ffd23f');
   text(topic.english,{x:120,y:680,w:1680,h:120,size:60,italic:true,color:'#d7e3f4',align:'center',valign:'middle'});text(body,{x:220,y:830,w:1480,h:180,size:46,color:'#b7c8e2',align:'center'});break;
  case 'sidebar':{
   box(0,0,480,1080,INK);const size=210,count=Math.min(3,topic.signs.length),start=(1080-(count*size+(count-1)*70))/2;
   topic.signs.slice(0,count).forEach((entry,index)=>sign(entry,135,start+index*(size+70),size,'#ffffff',RED,INK));
   text(title,{x:600,y:240,w:1220,h:340,size:96,role:'title',color:INK,valign:'bottom'});text(body,{x:600,y:620,w:1220,h:280,size:54,color:'#4a5358'});break;}
  case 'watermark':
   background='#2a1438';box(0,0,1920,1080,'#2a1438',{fillMode:'radial',fillGradientEnd:'#14091c'});icon(hero.icon,1060,60,960,'#ffffff',1,.1);if(hero.ban)icon('icon-ban',1000,0,1080,'#ffffff',1,.1);
   sign(hero,140,150,200,'#ffffff','#ff6b6b','#2a1438');text(title,{x:120,y:400,w:1300,h:330,size:104,role:'title',color:'#ffffff',valign:'top'});text(body,{x:130,y:760,w:1200,h:240,size:52,color:'#d9c6e6'});break;
  case 'card':
   background='#d9dee2';box(0,0,1920,1080,'#d9dee2');round(260,110,1400,860,'#ffffff',56);box(260,110,1400,22,hero.ban?RED:TEAL);
   group(topic.signs,960,200,280,INK);text(title,{x:340,y:520,w:1240,h:180,size:84,role:'title',color:INK,align:'center',valign:'middle'});text(body,{x:380,y:720,w:1160,h:220,size:50,color:'#4a5358',align:'center'});break;
  case 'footer':
   sign(hero,150,190,440,INK);text(title,{x:700,y:190,w:1100,h:300,size:96,role:'title',color:INK,valign:'bottom'});text(body,{x:700,y:520,w:1100,h:300,size:54,color:'#4a5358'});
   box(0,880,1920,200,GREEN);text('Vielen Dank für Ihr Verständnis!',{x:120,y:900,w:1680,h:160,size:54,weight:600,color:'#ffffff',align:'center',valign:'middle'});break;
 }
 void rest;
 return{background,elements};
}
/** A content item with one notice slide in the chosen design. */
export function buildNoticeItem(topicId:NoticeTopicId,designId:NoticeDesignId,sectionId:string,font='Inter'):ServiceItem{
 const topic=NOTICE_TOPICS.find(entry=>entry.id===topicId)??NOTICE_TOPICS[0],item=createServiceItem('content',{title:topic.label,sectionId,metadata:{noticeTopic:topic.id,noticeDesign:designId}});
 item.slides=[{...item.slides[0],title:topic.title,body:topic.body,...designNotice(topic.id,designId,font),timing:{...item.slides[0].timing,durationSeconds:12}}];
 return item;
}
/** Inserts the notice after the selected element (or at the end of the section); false if the section refuses it. */
export function insertNoticeSlide(topicId:NoticeTopicId,designId:NoticeDesignId,sectionId?:string,font='Inter'):boolean{
 const state=usePresentation.getState(),selected=state.items.find(item=>item.id===state.selectedItemId),section=sectionId??selected?.sectionId??'service';
 if(!state.sections.some(entry=>entry.id===section))return false;
 return state.insertDraftContent(buildNoticeItem(topicId,designId,section,font),state.presentationId,section,selected?.sectionId===section?selected.id:undefined);
}
