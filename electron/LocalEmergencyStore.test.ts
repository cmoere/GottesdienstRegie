import {it,expect,vi} from 'vitest';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {LocalEmergencyStore} from './LocalEmergencyStore';
it('roundtrips only ciphertext and never falls back to basic_text',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'regie-emergency-')),file=path.join(dir,'grant');let backend='secret_service';
 const cipher={isEncryptionAvailable:()=>true,getSelectedStorageBackend:()=>backend,encryptString:(text:string)=>Buffer.from('sealed:'+Buffer.from(text).toString('base64')),decryptString:(bytes:Buffer)=>Buffer.from(bytes.toString().slice(7),'base64').toString()};
 try{const store=new LocalEmergencyStore(file,cipher);await store.write({secret:'proof'});expect(await fs.readFile(file,'utf8')).not.toContain('proof');expect(await store.read()).toEqual({secret:'proof'});
 const writes=await Promise.allSettled(Array.from({length:6},(_,n)=>store.write({n})));expect(writes.every(result=>result.status==='fulfilled')).toBe(true);expect(await store.read()).toEqual({n:5});
 backend='basic_text';expect(await store.read()).toBeNull();await expect(store.write({secret:'proof'})).rejects.toThrow();backend='secret_service';await store.clear();expect(await store.read()).toBeNull();
 }finally{if(path.dirname(path.resolve(dir))!==path.resolve(os.tmpdir())||!path.basename(dir).startsWith('regie-emergency-'))throw Error('Unexpected temporary directory');await fs.rm(dir,{recursive:true,force:true})}
});
