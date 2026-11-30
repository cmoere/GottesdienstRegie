import {DELAY_REASON_URL,parseDelayCatalog,type DelayCatalog} from '../shared/delayReasons';
/** Fixed public catalog only: no renderer-provided URL or credentials. */
export async function fetchDelayReasons(fetcher:typeof fetch=fetch):Promise<DelayCatalog>{
 const response=await fetcher(DELAY_REASON_URL,{signal:AbortSignal.timeout(10000),redirect:'error'});if(!response.ok)throw Error('DELAY_CATALOG_HTTP');
 let body='';if(response.body){const reader=response.body.getReader(),decoder=new TextDecoder();let bytes=0;try{for(;;){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>500000){await reader.cancel();throw Error('DELAY_CATALOG_SIZE')}body+=decoder.decode(value,{stream:true})}body+=decoder.decode()}finally{reader.releaseLock()}}
 else{body=await response.text();if(body.length>500000)throw Error('DELAY_CATALOG_SIZE')}
 return parseDelayCatalog(JSON.parse(body));
}
