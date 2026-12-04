import fs from 'node:fs/promises';
import path from 'node:path';
import {atomicRename} from './atomicRename';
type Cipher={isEncryptionAvailable():boolean;getSelectedStorageBackend?():string;encryptString(value:string):Buffer;decryptString(value:Buffer):string};
/** OS-protected, separate from account sessions. No plaintext fallback. */
export class LocalEmergencyStore{
 private writes:Promise<void>=Promise.resolve();
 constructor(private file:string,private cipher:Cipher){}
 secure=()=>this.cipher.isEncryptionAvailable()&&this.cipher.getSelectedStorageBackend?.()!=='basic_text';
 async read():Promise<unknown>{await this.writes;if(!this.secure())return null;try{const stat=await fs.stat(this.file);if(stat.size>32_000)return null;return JSON.parse(this.cipher.decryptString(await fs.readFile(this.file)))}catch{return null}}
 private enqueue(work:()=>Promise<void>){const operation=this.writes.then(work);this.writes=operation.catch(()=>{});return operation}
 write(value:unknown){return this.enqueue(async()=>{if(!this.secure())throw Error('LOCAL_MODE_STORAGE');await fs.mkdir(path.dirname(this.file),{recursive:true});const temp=this.file+'.tmp';await fs.writeFile(temp,this.cipher.encryptString(JSON.stringify(value)),{mode:0o600});await atomicRename(temp,this.file)})}
 clear(){return this.enqueue(async()=>{await fs.unlink(this.file).catch(()=>{})})}
}
