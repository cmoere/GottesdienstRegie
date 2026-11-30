import type {ServiceItem} from '../store';
import {sermonSettings} from '../../shared/sermons';
/** All editing entry points must keep the actual page clock and loop duration aligned. */
export function synchronizeSermonItem(item:ServiceItem):ServiceItem{
 if(item.type!=='sermons')return item;
 const settings=sermonSettings(item.metadata),duration=Math.max(5000,Math.min(3600000,Number(item.plannedDuration)||60000));
 const metadata={...item.metadata,sermonLayout:settings.layout,sermonCount:settings.count,durationMs:duration};
 return{...item,metadata,plannedDuration:duration,autoAdvance:true,timing:{...item.timing,slideDurationSeconds:duration/1000,totalDurationSeconds:duration/1000,autoAdvance:true},slides:item.slides.map(slide=>({...slide,elements:slide.elements.map(element=>element.type==='loop'&&element.properties.loopType==='sermons'?{...element,properties:{...element.properties,...metadata}}:element)}))};
}
