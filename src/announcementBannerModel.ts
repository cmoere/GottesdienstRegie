export type BannerPosition='top'|'bottom';
export type BannerContext={liveSection:'pre'|'warmup'|'service'|'post'|'other';quickType:string|null;countdownActive:boolean};
export function isBannerAllowed(context:BannerContext):boolean{
  if(context.quickType)return context.quickType==='countdown';
  return context.countdownActive||context.liveSection==='pre'||context.liveSection==='warmup'||context.liveSection==='post';
}
/** Lauftext-Tempo in px/s (1920er Raster). Ab drei Infotexten läuft das Band minimal (10 %) schneller. */
export const BANNER_SPEED_PX_PER_S=60,BANNER_SPEED_MANY_PX_PER_S=66;
export const bannerScrollSpeedPxPerS=(itemCount:number)=>itemCount>2?BANNER_SPEED_MANY_PX_PER_S:BANNER_SPEED_PX_PER_S;
export function bannerCycleDurationMs(textWidth:number,_viewportWidth:number,speedPxPerS=BANNER_SPEED_PX_PER_S):number{
  const safe=(value:number)=>Number.isFinite(value)?Math.max(0,value):0;
  return Math.max(64,safe(textWidth))/speedPxPerS*1000;
}
