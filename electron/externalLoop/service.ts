import type {ExternalReply,ExternalRequest} from '../../shared/externalLoop';
import {NewsAdapter,type NewsDependencies} from './news';
import {ExternalCache} from './cache';
import {fetchBounded} from './http';
import {FootballAdapter} from './football';
import {createPreparedImageLoader} from './newsImages';
import {TransitAdapter,DbTransitAdapter} from './transit';
import {LosungAdapter} from './losung';
import {WeatherAdapter} from './weather';
export class ExternalLoopService{
 private readonly losung:LosungAdapter;
 private readonly news:NewsAdapter;
 private readonly football:FootballAdapter;
 private readonly weather:WeatherAdapter;
 private readonly transit:TransitAdapter;
 private readonly dbTransit:DbTransitAdapter;
 private disposed=false;
 constructor(options:{cacheDirectory:string|null;fetchText?:NewsDependencies['fetchText'];now?:()=>number}){
  const dependencies={fetchText:options.fetchText??fetchBounded,cache:new ExternalCache(options.cacheDirectory,options.now),now:options.now,loadImage:createPreparedImageLoader()};
  this.losung=new LosungAdapter(dependencies);this.news=new NewsAdapter(dependencies);this.football=new FootballAdapter(dependencies);this.weather=new WeatherAdapter(dependencies);this.transit=new TransitAdapter(dependencies);this.dbTransit=new DbTransitAdapter(dependencies);
 }
 async read(request:ExternalRequest):Promise<ExternalReply>{
  if(this.disposed)return{snapshot:null,status:'unavailable'};
  return request.kind==='losung'?this.losung.load(request):request.kind==='transit'?(request.stopId?this.dbTransit.load({stopId:request.stopId,stopName:request.stopName??'Haltestelle',walkMinutes:request.walkMinutes??5}):this.transit.load()):request.kind==='weather'?this.weather.load(request):request.kind==='news'?this.news.load(request.sources):this.football.load(request);
 }
 searchWeatherLocations(query:string){return this.weather.search(query)}
 searchTransitStops(query:string){return this.dbTransit.search(query)}
 dispose(){this.disposed=true;this.losung.dispose();this.news.dispose();this.football.dispose();this.weather.dispose();this.transit.dispose();this.dbTransit.dispose()}
}
