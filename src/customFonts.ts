const DB='gottesdienstregie-fonts',STORE='files',KEY='cera-pro';
function database(){return new Promise<IDBDatabase>((resolve,reject)=>{const request=indexedDB.open(DB,1);request.onupgradeneeded=()=>request.result.createObjectStore(STORE);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)})}
export async function saveCeraPro(file:File){const db=await database();await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put(file,KEY);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)});await installCeraPro()}
export async function removeCeraPro(){const db=await database();await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).delete(KEY);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)})}
export async function installCeraPro(){const db=await database(),file=await new Promise<Blob|undefined>((resolve,reject)=>{const tx=db.transaction(STORE),request=tx.objectStore(STORE).get(KEY);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)});if(!file)return false;const url=URL.createObjectURL(file),face=new FontFace('Cera Pro',`url(${url})`);await face.load();document.fonts.add(face);return true}

/** Fonts embedded in imported PowerPoint files; kept on this PC and registered in every window (control and outputs). */
export type EmbeddedFontFile={family:string;bold:boolean;italic:boolean;data:string};
const EMBEDDED='embedded:',CHANNEL='gottesdienstregie-embedded-fonts',installed=new Set<string>();
const keyOf=(font:{family:string;bold:boolean;italic:boolean})=>`${EMBEDDED}${font.family}|${font.bold?1:0}|${font.italic?1:0}`;
function addFace(key:string,blob:Blob){
 if(installed.has(key))return Promise.resolve();installed.add(key);
 const [family,bold,italic]=key.slice(EMBEDDED.length).split('|'),face=new FontFace(family,`url(${URL.createObjectURL(blob)})`,{weight:bold==='1'?'700':'400',style:italic==='1'?'italic':'normal'});
 return face.load().then(loaded=>{document.fonts.add(loaded)},()=>{installed.delete(key)});
}
export async function saveEmbeddedFonts(fonts:unknown){
 if(!Array.isArray(fonts)||typeof indexedDB==='undefined')return 0;
 const valid=fonts.filter((font):font is EmbeddedFontFile=>Boolean(font)&&typeof font.family==='string'&&font.family.length<=120&&typeof font.data==='string'&&font.data.length<15*1024*1024&&typeof font.bold==='boolean'&&typeof font.italic==='boolean').slice(0,160);
 if(!valid.length)return 0;
 const db=await database(),entries=valid.map(font=>{const binary=atob(font.data),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);return [keyOf(font),new Blob([bytes],{type:'font/ttf'})] as const});
 await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');for(const [key,blob] of entries)tx.objectStore(STORE).put(blob,key);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)});
 await Promise.all(entries.map(([key,blob])=>addFace(key,blob)));
 try{const channel=new BroadcastChannel(CHANNEL);channel.postMessage('installed');channel.close()}catch{}
 return entries.length;
}
export async function installEmbeddedFonts(){
 if(typeof indexedDB==='undefined')return 0;const db=await database();
 const rows=await new Promise<Array<[string,Blob]>>((resolve,reject)=>{const tx=db.transaction(STORE),store=tx.objectStore(STORE),keys=store.getAllKeys(),values=store.getAll();tx.oncomplete=()=>resolve((keys.result as IDBValidKey[]).map((key,i)=>[String(key),values.result[i] as Blob]));tx.onerror=()=>reject(tx.error)});
 const embedded=rows.filter(([key])=>key.startsWith(EMBEDDED));await Promise.all(embedded.map(([key,blob])=>addFace(key,blob)));return embedded.length;
}
/** Output windows opened earlier pick up fonts imported later in the control window. */
export function listenForEmbeddedFonts(){try{const channel=new BroadcastChannel(CHANNEL);channel.onmessage=()=>void installEmbeddedFonts().catch(()=>0);return()=>channel.close()}catch{return()=>{}}}
