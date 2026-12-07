import type {Slide} from './store';
/** Media and authored geometry retain their canvas; reflowable layouts gain width. */
export function slideOutputLayout(slide:Slide):'fluid'|'fixed'{
 if(slide.sourceSlideId||(slide as Slide&{_powerPoint?:unknown})._powerPoint)return 'fixed';
 if(slide.backgroundImage&&slide.backgroundFit&&slide.backgroundFit!=='cover')return 'fixed';
 for(const element of slide.elements??[]){
  if(!element.visible)continue;
  if(element.rotation)return 'fixed';
  if(['video','videoInput','web'].includes(element.type))return 'fixed';
  if(element.type==='image'&&!element.id.endsWith('-announcement-info-mark')&&!element.id.endsWith('-community-logo'))return 'fixed';
  // The screen quiz lays itself out in its own container and uses the full output width; the site map keeps its canvas.
  if(element.type==='loop'&&String(element.properties.loopType)==='siteMap')return 'fixed';
  if(element.type==='shape'&&!['rectangle','rounded','rounded-rectangle'].includes(String(element.properties.shapeKind??'rectangle')))return 'fixed';
 }
 return 'fluid';
}
/** Same typography/vertical scale as the previous contain canvas; extra width reflows. */
export const outputLength=(units:number)=>`calc(${units} * var(--output-layout-unit, 1cqw))`;
