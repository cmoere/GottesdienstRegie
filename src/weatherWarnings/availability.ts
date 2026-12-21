/** Whether the automatic weather-warning slide may be shown: the setting is on and a current DWD warning exists
 *  for this device's location. Kept outside the store so the loop logic can read it without import cycles. */
let available=false;
const listeners=new Set<()=>void>();
export function weatherWarningSlideAvailable(){return available}
export function setWeatherWarningSlideAvailable(value:boolean){if(available===value)return;available=value;for(const listener of listeners)listener()}
export function subscribeWeatherWarningSlide(listener:()=>void){listeners.add(listener);return()=>{listeners.delete(listener)}}
/** Whether a valid DWD warning exists right now (also OFF AIR): the run list only shows the warning slide then. */
let present=false;
const presentListeners=new Set<()=>void>();
export function weatherWarningPresent(){return present}
export function setWeatherWarningPresent(value:boolean){if(present===value)return;present=value;for(const listener of presentListeners)listener()}
export function subscribeWeatherWarningPresent(listener:()=>void){presentListeners.add(listener);return()=>{presentListeners.delete(listener)}}
