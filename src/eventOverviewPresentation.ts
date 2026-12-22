import {eventSlideItems,normalizeEventSlideSettings} from './dynamicEventSlide';
import {eventTextWidth,paginateReducedMotionEvents} from './eventPagination';
import {prepareEventScrollPlan} from './eventScroll';
import {EVENT_TABLE_TITLE_WIDTH,eventOverviewTitleWidth} from './autoSlideLayout';
import {SAALSCREEN_PAGE_MS,saalscreenPages} from './saalscreen/data';
export const EVENT_TABLE_ROWS_PER_PAGE=6,EVENT_TABLE_PAGE_MS=30000;
export function prepareEventOverview(properties:Record<string,unknown>){
 const items=eventSlideItems(properties),{design}=normalizeEventSlideSettings(properties);
 if(design==='table'){
  // The table turns pages (six rows each) instead of scrolling. A page stays long
  // enough for its longest title to finish its horizontal motion.
  const overflow=(item:typeof items[number])=>Math.max(0,eventTextWidth(item.title,34,500)-EVENT_TABLE_TITLE_WIDTH,eventTextWidth(item.status,22,500)-EVENT_TABLE_TITLE_WIDTH);
  const pageDurationMs=Math.max(EVENT_TABLE_PAGE_MS,Math.ceil((Math.max(0,...items.map(overflow))/35*1000+10000)/1000)*1000);
  const pages=Math.max(1,Math.ceil(items.length/EVENT_TABLE_ROWS_PER_PAGE));
  const plan=prepareEventScrollPlan({contentHeight:0,viewportHeight:700});
  // „Veranstaltungen“ and „Nächste Termine“ are the Saalscreen: it measures its own pages (35 s each) like the real screen.
  if(properties.loopType==='event'||properties.loopType==='nextEvents')return {items,plan,pageDurationMs:SAALSCREEN_PAGE_MS,minDurationMs:Math.max(SAALSCREEN_PAGE_MS,saalscreenPages()*SAALSCREEN_PAGE_MS)};
  return {items,plan,pageDurationMs,minDurationMs:Math.max(plan.minDurationMs,pages*pageDurationMs)};
 }
 const columns=design==='cards'||design==='poster'?2:1;
 const rows=Math.ceil(items.length/columns),rowHeight=150,gap=design==='cards'?67.2:22.08;
 const titleWidth=eventOverviewTitleWidth(design);
 const horizontalOverflow=Math.max(0,...items.map(item=>eventTextWidth(item.title,45.12,800)-titleWidth));
 const plan=prepareEventScrollPlan({contentHeight:rows*rowHeight+Math.max(0,rows-1)*gap,viewportHeight:760,horizontalOverflow});
 if(horizontalOverflow>0){
  const visibleRows=Math.floor((760+gap)/(rowHeight+gap));
  const firstOverflow=Math.max(0,...items.slice(0,visibleRows*columns).map(item=>eventTextWidth(item.title,45.12,800)-titleWidth));
  plan.startPauseMs=Math.max(5000,firstOverflow>0?firstOverflow/35*1000+10000:5000);
  if(plan.distance>0)plan.travelMs=Math.max(plan.travelMs,plan.distance/(760-rowHeight)*plan.endPauseMs);
  plan.minDurationMs=plan.startPauseMs+plan.travelMs+plan.endPauseMs;
 }
 const titleStartsAfterMs=items.map((_,index)=>{const row=Math.floor(index/columns),enterDistance=Math.max(0,(row+1)*rowHeight+row*gap-760);return enterDistance>0&&plan.distance>0?plan.startPauseMs+enterDistance/plan.distance*plan.travelMs:0});
 return {items,plan,titleWidth,titleStartsAfterMs,minDurationMs:Math.max(plan.minDurationMs,paginateReducedMotionEvents(items,titleWidth).length*EVENT_TABLE_PAGE_MS)};
}
