import {extraLanguage,type ExtraAnnouncementLanguage} from './languages';
/** Local model inference stays off the live UI thread. No spoken text is uploaded. */
const cache=new Map<string,string>();let sequence=0;
let worker:Worker|undefined;
export async function translateAnnouncement(text:string,signal:AbortSignal,target:'en'|ExtraAnnouncementLanguage='en'):Promise<string>{
 if(signal.aborted)throw Error('Durchsage abgebrochen.');const route=target==='en'?undefined:extraLanguage(target).translation,cacheKey=`${target}\u0000${text}`;const cached=cache.get(cacheKey);if(cached)return cached;
 const id=++sequence,owner=worker??=new Worker(new URL('./translation.worker.ts',import.meta.url),{type:'module'});
 return new Promise((resolve,reject)=>{
  const cleanup=()=>{clearTimeout(timer);signal.removeEventListener('abort',abort);owner.removeEventListener('message',message);owner.removeEventListener('error',failure)};
  const stop=()=>{owner.terminate();if(worker===owner)worker=undefined};
  const failure=()=>{cleanup();stop();reject(Error(target==='en'?'Englischer Ansagetext konnte nicht lokal übersetzt werden.':'Ansagetext konnte nicht lokal übersetzt werden.'))};
  const abort=()=>{cleanup();stop();reject(Error('Durchsage abgebrochen.'))};
  const message=(event:MessageEvent)=>{if(event.data?.id!==id)return;if(event.data.error||typeof event.data.text!=='string'||!event.data.text.trim()){failure();return}cleanup();const result=event.data.text.trim();if(cache.size>=64)cache.delete(cache.keys().next().value!);cache.set(cacheKey,result);resolve(result)};
  const timer=setTimeout(failure,180000);owner.addEventListener('message',message);owner.addEventListener('error',failure);signal.addEventListener('abort',abort,{once:true});owner.postMessage({id,text,...(route?{model:route.model,...('prefix' in route?{prefix:route.prefix}:{})}:{})});
 });
}
