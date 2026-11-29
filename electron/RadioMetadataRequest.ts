import https from 'node:https';
import http from 'node:http';
import type {ClientRequest,IncomingMessage} from 'node:http';

type GetRequest=(url:string,options:Record<string,unknown>,callback:(response:IncomingMessage)=>void)=>ClientRequest;

export function openRadioMetadataStream(streamUrl:string,onOpen:(response:IncomingMessage)=>void,getHttps:GetRequest=https.get,maxRedirects=5,getHttp:GetRequest=http.get){
  let current:ClientRequest|undefined,response:IncomingMessage|undefined,retryTimer:ReturnType<typeof setTimeout>|undefined;
  let stopped=false,generation=0,retryDelay=5000;
  const reconnect=(attempt:number)=>{
    if(stopped||attempt!==generation||retryTimer)return;
    ++generation;
    retryTimer=setTimeout(()=>{retryTimer=undefined;open(streamUrl,maxRedirects)},retryDelay);
    retryTimer.unref?.();retryDelay=Math.min(30000,retryDelay*2);
    response?.destroy();current?.destroy();
  };
  const open=(target:string,redirectsLeft:number,base?:URL)=>{
    if(stopped)return;
    let url:URL;
    try{url=new URL(target,base)}catch{return}
    if(url.protocol!=='https:'&&url.protocol!=='http:')return;
    const attempt=++generation,get=url.protocol==='https:'?getHttps:getHttp;
    try{
      const request=get(url.href,{headers:{'Icy-MetaData':'1','User-Agent':'GottesdienstRegie'},timeout:12000},incoming=>{
        if(stopped||attempt!==generation){incoming.resume();return}
        const status=incoming.statusCode??0;
        if(status>=300&&status<400){
          incoming.resume();
          if(incoming.headers.location&&redirectsLeft>0)open(incoming.headers.location,redirectsLeft-1,url);
          return;
        }
        if(status<200||status>=300){incoming.resume();reconnect(attempt);return}
        response=incoming;retryDelay=5000;
        const interval=Number(incoming.headers['icy-metaint']);
        if(!Number.isSafeInteger(interval)||interval<=0){incoming.destroy();return}
        for(const event of ['end','close','error'])incoming.on(event,()=>reconnect(attempt));
        onOpen(incoming);
      });
      // Redirects may be synchronous in tests; retain the newest handle.
      if(attempt===generation)current=request;
      request.on('error',()=>reconnect(attempt));
      request.on('timeout',()=>reconnect(attempt));
    }catch{reconnect(attempt)}
  };
  open(streamUrl,maxRedirects);
  return{destroy(){stopped=true;++generation;if(retryTimer)clearTimeout(retryTimer);response?.destroy();current?.destroy()}};
}
