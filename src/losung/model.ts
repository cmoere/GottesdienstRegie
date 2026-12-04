import type {ServiceItem} from '../store';
import {losungSettings,losungSettingsMetadata} from '../../shared/losung';
export function synchronizeLosungItem(item:ServiceItem):ServiceItem{
 if(item.type!=='losung')return item;
 const duration=Math.max(5000,Math.min(86400000,Number(item.plannedDuration)||30000)),metadata={...item.metadata,...losungSettingsMetadata(losungSettings({...item.metadata,durationSeconds:duration/1000})),durationMs:duration};
 return{...item,metadata,plannedDuration:duration,autoAdvance:true,timing:{...item.timing,slideDurationSeconds:duration/1000,totalDurationSeconds:duration/1000,autoAdvance:true},slides:item.slides.map(slide=>({...slide,elements:slide.elements.map(element=>element.type==='loop'&&element.properties.loopType==='losung'?{...element,properties:{...element.properties,...metadata}}:element)}))};
}
