/** Renderer-local catalogs: one native listener and ordered replay for late UI consumers. */
export function createRendererReplayStream<T>(listen:(publish:(value:T)=>void)=>void){
 let value:T,available=false,revision=0;const subscribers=new Set<(value:T)=>void>();
 listen(next=>{value=next;available=true;revision++;for(const subscriber of subscribers)subscriber(next)});
 return {subscribe(callback:(value:T)=>void){
  const subscriber=(next:T)=>callback(next);subscribers.add(subscriber);const captured=revision;
  if(available)queueMicrotask(()=>{if(subscribers.has(subscriber)&&revision===captured)subscriber(value)});
  return()=>{subscribers.delete(subscriber)};
 }};
}
/** An IPC start is shared within this preload instance; reloads get a fresh instance. */
export function onceSuccessful<T>(request:()=>Promise<T>):()=>Promise<T>{
 let operation:Promise<T>|undefined;
 return()=>operation??(operation=Promise.resolve().then(request).catch(error=>{operation=undefined;throw error}));
}
