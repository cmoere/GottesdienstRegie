import {createHash} from 'node:crypto';
import type {ExternalReply,ExternalSnapshot} from '../../shared/externalLoop';
import {LOSUNG_API,losungEndpoint,parseLosungPayload,losungPayloadCurrent,type LosungRequest} from '../../shared/losung';
import {externalRequestKey,readExternalRequest} from '../../shared/externalLoopRequest';
import {readExternalSnapshot} from '../../shared/externalLoopValidation';
type Dependencies={fetchText:(url:string,signal:AbortSignal)=>Promise<string>;now?:()=>number};
export class LosungAdapter{
 private pending=new Map<string,Promise<ExternalReply>>();private cache=new Map<string,ExternalSnapshot>();private controllers=new Set<AbortController>();private disposed=false;
 constructor(private dependencies:Dependencies){}
 private now(){return this.dependencies.now?.()??Date.now()}
 load(request:LosungRequest):Promise<ExternalReply>{
  if(this.disposed||!readExternalRequest(request))return Promise.resolve({snapshot:null,status:'unavailable'});
  const key=externalRequestKey(request),pending=this.pending.get(key);if(pending)return pending;
  const cached=this.cache.get(key);if(cached&&cached.payload.kind==='losung'&&this.now()-cached.fetchedAt<10000&&losungPayloadCurrent(cached.payload,this.now()))return Promise.resolve({snapshot:structuredClone(cached),status:'ready'});
  const work=this.prepare(request,key).finally(()=>this.pending.delete(key));this.pending.set(key,work);return work;
 }
 private async prepare(request:LosungRequest,key:string):Promise<ExternalReply>{
  const empty:ExternalReply={snapshot:null,status:'unavailable'},controller=new AbortController();this.controllers.add(controller);
  try{
   const raw=JSON.parse(await this.dependencies.fetchText(LOSUNG_API+losungEndpoint(request),controller.signal));
   if(this.disposed||controller.signal.aborted)return empty;
   const now=this.now(),payload=parseLosungPayload(raw,request,now);if(!payload)throw Error('Keine aktuelle Losung verfügbar');
   const snapshot:ExternalSnapshot={version:1,key,revision:createHash('sha256').update(JSON.stringify(payload)).digest('hex'),fetchedAt:now,stale:false,payload};
   if(!readExternalSnapshot(snapshot,key,now))throw Error('Ungültige Losungsdaten');
   this.cache.set(key,snapshot);while(this.cache.size>32)this.cache.delete(this.cache.keys().next().value!);
   return{snapshot:structuredClone(snapshot),status:'ready'};
  }catch(error){this.cache.delete(key);if(!this.disposed&&!controller.signal.aborted)console.warn('Losung wird übersprungen:',error instanceof Error?error.message:'Abruf fehlgeschlagen');return empty}
  finally{this.controllers.delete(controller)}
 }
 dispose(){this.disposed=true;for(const controller of this.controllers)controller.abort();this.controllers.clear();this.cache.clear()}
}
