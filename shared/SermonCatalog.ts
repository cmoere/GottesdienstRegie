import {buildSermonSlots,nextSermonRefreshAt,type SermonSnapshot} from './sermons';
export type SermonSource=(next:(path:'predigten'|'series',value:unknown)=>void,error:()=>void)=>()=>void;
/** One pair of source subscriptions, irrespective of preview/thumbnail count. */
export class SermonCatalog{
 private raw:unknown={};private series:unknown={};private loaded=new Set<string>();private failed=false;
 private stop?:()=>void;private started=false;private timer?:ReturnType<typeof setTimeout>;private loadingTimer?:ReturnType<typeof setTimeout>;
 private listeners=new Set<(snapshot:SermonSnapshot)=>void>();
 private snapshot:SermonSnapshot={revision:0,state:'loading',slots:[],nextRefreshAt:0};
 constructor(private source:SermonSource,private clock=()=>Date.now()){}
 read(){return this.snapshot}
 /** Raw sermon records for internal, operator-side lookups; never send them to a renderer. */
 rawSermons(){return this.raw}
 subscribe(listener:(snapshot:SermonSnapshot)=>void){this.listeners.add(listener);listener(this.snapshot);return()=>{this.listeners.delete(listener)}}
 start(){
  if(this.started)return;this.started=true;
  this.loadingTimer=setTimeout(()=>{this.failed=true;this.refresh()},15000);
  this.stop=this.source((path,value)=>{this.loaded.add(path);if(this.loaded.size===2)this.failed=false;if(path==='predigten')this.raw=value;else this.series=value;this.refresh()},()=>{this.failed=true;this.loaded.clear();this.raw={};this.series={};this.refresh()});
 }
 private refresh(){
  clearTimeout(this.timer);const now=this.clock(),ready=this.loaded.size===2&&!this.failed;
  if(ready||this.failed)clearTimeout(this.loadingTimer);
  this.snapshot={revision:this.snapshot.revision+1,state:this.failed?'error':ready?'ready':'loading',slots:ready?buildSermonSlots(this.raw,this.series,now):[],nextRefreshAt:nextSermonRefreshAt(this.raw,now)};
  this.listeners.forEach(listener=>listener(this.snapshot));
  if(ready)this.timer=setTimeout(()=>this.refresh(),Math.max(1,this.snapshot.nextRefreshAt-now));
 }
 dispose(){clearTimeout(this.timer);clearTimeout(this.loadingTimer);this.stop?.();this.listeners.clear();this.started=false}
}
