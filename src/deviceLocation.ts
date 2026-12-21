import type {WeatherLocation} from '../shared/externalLoop';
/** Approximate location of this PC (public network address, read in the desktop app). Used as the default weather
 *  and warning location; a place chosen in the weather element overrides it. */
let location:WeatherLocation|null=null,started=false;
const listeners=new Set<()=>void>();
export function deviceLocation(){return location}
export function subscribeDeviceLocation(listener:()=>void){listeners.add(listener);return()=>{listeners.delete(listener)}}
export function setDeviceLocation(value:WeatherLocation|null){if(JSON.stringify(value)===JSON.stringify(location))return;location=value;for(const listener of listeners)listener()}
export function startDeviceLocation(){
 if(started)return;started=true;
 const read=()=>{void window.desktop?.deviceLocation?.read().then(value=>{if(value)setDeviceLocation(value)}).catch(()=>{})};
 read();setInterval(read,3600000);
}
