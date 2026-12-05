/** Model assets only; never announcement text. Works in sandboxed file:// workers. */
export function createModelAssetCache(){
 let database:Promise<IDBDatabase>|undefined;
 const open=()=>database??=new Promise<IDBDatabase>((resolve,reject)=>{const request=indexedDB.open('gottesdienstregie-announcement-models',1);request.onupgradeneeded=()=>request.result.createObjectStore('assets');request.onsuccess=()=>resolve(request.result);request.onerror=()=>{database=undefined;reject(request.error)};request.onblocked=()=>{database=undefined;reject(Error('Model cache blocked'))}});
 const key=(value:RequestInfo|URL)=>typeof value==='string'?value:value instanceof URL?value.href:value.url;
 return{
  async match(value:RequestInfo|URL):Promise<Response|undefined>{const db=await open();const row=await new Promise<{body:Blob;headers:[string,string][];status:number}|undefined>((resolve,reject)=>{const request=db.transaction('assets','readonly').objectStore('assets').get(key(value));request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)});return row?new Response(row.body,{headers:row.headers,status:row.status}):undefined},
  async put(value:RequestInfo|URL,response:Response){if(!response.ok)return;const body=await response.blob(),headers=Array.from(response.headers.entries()),db=await open();await new Promise<void>((resolve,reject)=>{const transaction=db.transaction('assets','readwrite');transaction.objectStore('assets').put({body,headers,status:response.status},key(value));transaction.oncomplete=()=>resolve();transaction.onerror=()=>reject(transaction.error);transaction.onabort=()=>reject(transaction.error)})},
 };
}
