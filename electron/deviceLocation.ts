import type {WeatherLocation} from '../shared/externalLoop';
import {fetchBounded} from './externalLoop/http';
/** Approximate location of this PC from its public network address (no GPS needed). Cached for one hour. */
export class DeviceLocationService{
 private cached:{at:number;location:WeatherLocation}|null=null;private pending:Promise<WeatherLocation|null>|null=null;
 constructor(private readonly fetchText=fetchBounded,private readonly now=Date.now){}
 read():Promise<WeatherLocation|null>{
  if(this.cached&&this.now()-this.cached.at<3600000)return Promise.resolve({...this.cached.location});
  if(this.pending)return this.pending;
  this.pending=this.lookup().then(location=>{if(location)this.cached={at:this.now(),location};return location??(this.cached?{...this.cached.location}:null)}).finally(()=>{this.pending=null});
  return this.pending;
 }
 private async lookup():Promise<WeatherLocation|null>{
  const sources:Array<[string,(data:any)=>{name:unknown;latitude:unknown;longitude:unknown}]>=[
   ['https://ipapi.co/json/',data=>({name:data?.city,latitude:data?.latitude,longitude:data?.longitude})],
   ['https://ipwho.is/?fields=success,city,latitude,longitude',data=>data?.success===false?{name:'',latitude:NaN,longitude:NaN}:{name:data?.city,latitude:data?.latitude,longitude:data?.longitude}],
  ];
  for(const [url,read] of sources){
   try{
    const value=read(JSON.parse(await this.fetchText(url,AbortSignal.timeout(8000)))),latitude=Number(value.latitude),longitude=Number(value.longitude),name=typeof value.name==='string'?value.name.trim().slice(0,120):'';
    if(Number.isFinite(latitude)&&Number.isFinite(longitude)&&Math.abs(latitude)<=90&&Math.abs(longitude)<=180&&!(latitude===0&&longitude===0))
     return {name:name||'Aktueller Standort',latitude:Math.round(latitude*10000)/10000,longitude:Math.round(longitude*10000)/10000};
   }catch{/* next source */}
  }
  return null;
 }
}
