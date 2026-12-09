import type {ServiceItem,SlideElement} from '../store';
import {normalizeOverviewSettings,type OverviewKind} from './model';

export const churchOverviewTypes={communionOverview:'communion',serviceOverview:'services'} as const satisfies Record<string,OverviewKind>;
export const isChurchOverviewType=(type:unknown):type is keyof typeof churchOverviewTypes=>type==='communionOverview'||type==='serviceOverview';

/** Keeps the full-screen overview layer of a communion/service overview item in sync with its settings. */
export function synchronizeChurchOverviewItem(item:ServiceItem):ServiceItem{
 if(!isChurchOverviewType(item.type))return item;
 const kind=churchOverviewTypes[item.type],settings=normalizeOverviewSettings(kind,item.metadata);
 const metadata={...item.metadata,source:'firebase',overviewDays:settings.days,overviewLimit:settings.limit,overviewHeading:String(item.metadata.overviewHeading??'').slice(0,80)};
 const values={overviewDays:settings.days,overviewLimit:settings.limit,overviewHeading:metadata.overviewHeading,loopType:item.type,systemLayer:true};
 return {...item,metadata,slides:item.slides.map(slide=>{
  const core=slide.elements.find(element=>element.type==='loop'&&element.properties.loopType===item.type);
  const element:SlideElement=core?{...core,properties:{...core.properties,...values}}:{id:slide.id+'-overview',type:'loop',name:kind==='communion'?'Abendmahl':'Gottesdienste',x:0,y:0,width:1920,height:1080,rotation:0,opacity:1,visible:true,locked:true,zIndex:0,properties:values};
  return {...slide,body:'',elements:[element,...slide.elements.filter(entry=>entry.id!==core?.id&&!(!core&&entry===slide.elements[0]&&entry.type==='text'&&!String(entry.properties.text??'').trim())&&!(entry.type==='loop'&&entry.properties.loopType===item.type))]};
 })};
}
