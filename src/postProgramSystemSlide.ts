import type {ServiceItem,ServiceSection} from './store';

export const POST_PROGRAM_SYSTEM_ID='system-post-program-room-notice';
export const isPostProgramSystemItem=(item?:Pick<ServiceItem,'id'|'metadata'>)=>Boolean(item&&(item.id===POST_PROGRAM_SYSTEM_ID||item.metadata?.automaticRoomNotice===true));
export function ensurePostProgramSection(sections:ServiceSection[]):ServiceSection[]{
 return sections.some(section=>section.id==='post')?sections:[...sections,{id:'post',title:'NACHPROGRAMM',order:Math.max(0,...sections.map(section=>section.order))+1,type:'postLoop',autoLoop:true,supportsLoopItems:true}];
}

export const POST_PROGRAM_EVENTS_ID='system-post-program-events';
/** Fixed „Veranstaltungen“ (Saalscreen) right after the room notice: one complete pass through all pages. */
export const isPostProgramEventsItem=(item?:Pick<ServiceItem,'id'|'metadata'>)=>Boolean(item&&(item.id===POST_PROGRAM_EVENTS_ID||item.metadata?.automaticPostEvents===true));
export const WEATHER_WARNING_PRE_ID='system-weather-warning-pre',WEATHER_WARNING_POST_ID='system-weather-warning-post';
/** Automatic weather-warning slide: first in the pre-programme loop, second in the post-programme loop. */
export const isWeatherWarningSystemItem=(item?:Pick<ServiceItem,'id'|'metadata'>)=>Boolean(item&&(item.id===WEATHER_WARNING_PRE_ID||item.id===WEATHER_WARNING_POST_ID||item.metadata?.automaticWeatherWarning===true));
/** Items the operator can neither move, copy nor edit. */
export const isSystemLoopItem=(item?:Pick<ServiceItem,'id'|'metadata'>)=>isPostProgramSystemItem(item)||isPostProgramEventsItem(item)||isWeatherWarningSystemItem(item);
const STAMP='2026-10-10T00:00:00.000Z';
function weatherWarningItem(id:string,sectionId:'pre'|'post'):ServiceItem{
 return {id,type:'infoCard',itemCategory:'loop',placementPolicy:'loopOnly',title:'Wetterwarnung (automatisch)',section:sectionId==='pre'?'VORPROGRAMM':'NACHPROGRAMM',sectionId,order:0,enabled:true,plannedDuration:30000,metadata:{automaticWeatherWarning:true},autoAdvance:true,repeat:true,timing:{mode:'slide-duration',slideDurationSeconds:30,autoAdvance:true,repeat:true,shuffle:false,mediaDurationSeconds:0,totalDurationSeconds:30},notes:'',stageDirection:'',createdAt:STAMP,updatedAt:STAMP,
  slides:[{id:id+'-slide',itemId:id,order:0,enabled:true,title:'Amtliche Wetterwarnung',body:'',background:'#ffffff',elements:[{id:id+'-layer',type:'loop',name:'Wetterwarnung',x:0,y:0,width:1920,height:1080,rotation:0,opacity:1,visible:true,locked:true,zIndex:0,properties:{loopType:'weatherWarning',systemLayer:true}}],transition:'fade',transitionDuration:500,notes:'',timing:{durationSeconds:30}}]} as ServiceItem;
}

function postEventsItem():ServiceItem{
 const id=POST_PROGRAM_EVENTS_ID;
 return {id,type:'event',itemCategory:'loop',placementPolicy:'loopOnly',title:'Veranstaltungen (automatisch)',section:'NACHPROGRAMM',sectionId:'post',order:0,enabled:true,plannedDuration:35000,metadata:{automaticPostEvents:true,source:'firebase',eventDesign:'table'},autoAdvance:true,repeat:true,timing:{mode:'slide-duration',slideDurationSeconds:35,autoAdvance:true,repeat:true,shuffle:false,mediaDurationSeconds:0,totalDurationSeconds:35},notes:'',stageDirection:'',createdAt:STAMP,updatedAt:STAMP,
  slides:[{id:id+'-slide',itemId:id,order:0,enabled:true,title:'Veranstaltungen',body:'',background:'#ffffff',elements:[{id:id+'-layer',type:'loop',name:'Veranstaltungen',x:0,y:0,width:1920,height:1080,rotation:0,opacity:1,visible:true,locked:true,zIndex:0,properties:{loopType:'event',eventDesign:'table',systemLayer:true}}],transition:'fade',transitionDuration:500,notes:'',timing:{durationSeconds:35}}]};
}

// Canonical system-owned content. User edits and imported copies cannot change it.
export function ensurePostProgramSystemSlide(items:ServiceItem[]):ServiceItem[]{
 const id=POST_PROGRAM_SYSTEM_ID;
 const system:ServiceItem={id,type:'infoCard',itemCategory:'loop',placementPolicy:'loopOnly',title:'Nächste Veranstaltung / Raum verlassen',section:'NACHPROGRAMM',sectionId:'post',order:0,enabled:true,plannedDuration:60000,metadata:{automaticRoomNotice:true},autoAdvance:true,repeat:true,timing:{mode:'slide-duration',slideDurationSeconds:60,autoAdvance:true,repeat:true,shuffle:false,mediaDurationSeconds:0,totalDurationSeconds:60},notes:'',stageDirection:'',createdAt:STAMP,updatedAt:STAMP,slides:[{id:id+'-slide',itemId:id,order:0,enabled:true,title:'Automatischer Raumhinweis',body:'',background:'#000000',elements:[],transition:'fade',transitionDuration:500,notes:'',timing:{durationSeconds:60}}]};
 const canonical=(value:ServiceItem)=>{const previous=items.find(item=>item.id===value.id);value.order=-1;return previous&&JSON.stringify({...previous,order:-1})===JSON.stringify(value)?previous:value};
 const notice=canonical(system),events=canonical(postEventsItem()),pre=canonical(weatherWarningItem(WEATHER_WARNING_PRE_ID,'pre')),post=canonical(weatherWarningItem(WEATHER_WARNING_POST_ID,'post'));
 const rest=items.filter(item=>!isSystemLoopItem(item));
 const postIndex=rest.findIndex(item=>item.sectionId==='post');
 rest.splice(postIndex<0?rest.length:postIndex,0,notice,events);
 // The weather slides are kept at the end of the list; their order values put them first in the pre loop and
 // second in the post loop, so the position of the operator's own items in the list stays unchanged.
 rest.push(pre,post);
 // Post loop: room notice, then „Veranstaltungen“ (fixed, one complete pass), then the weather warning.
 const orders=new Map<ServiceItem,number>([[pre,-2],[notice,-3],[events,-2],[post,-1]]);
 return rest.map((item,order)=>{const nextOrder=orders.get(item)??order;return item.order===nextOrder?item:{...item,order:nextOrder}});
}
