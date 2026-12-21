/** Whether the automatic weather-warning slide may be shown: the setting is on and a current DWD warning exists
 *  for this device's location. Kept outside the store so the loop logic can read it without import cycles. */
let available=false;
const listeners=new Set<()=>void>();
export function weatherWarningSlideAvailable(){return available}
export function setWeatherWarningSlideAvailable(value:boolean){if(available===value)return;available=value;for(const listener of listeners)listener()}
export function subscribeWeatherWarningSlide(listener:()=>void){listeners.add(listener);return()=>{listeners.delete(listener)}}
