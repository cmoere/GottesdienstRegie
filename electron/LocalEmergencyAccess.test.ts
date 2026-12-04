import {describe,it,expect} from 'vitest';
import {LocalEmergencyAccess,GRANT_MS,SESSION_MS} from './LocalEmergencyAccess';
const profile={user:{uid:'operator',email:'private@example.invalid'},permissions:['presentationView','presentationEdit','presentationLive','appSettings','mediaUpload','mediaDelete']};
function fixture(){let stored:unknown=null,now=1_800_000_000_000,device='regie',available=true,account:undefined|{allowed:boolean;permissions:string[]};const access=new LocalEmergencyAccess({read:async()=>stored,write:async value=>{stored=structuredClone(value)},clear:async()=>{stored=null},secure:()=>available,device:()=>device,now:()=>now,checkAccount:async()=>account});return{access,stored:()=>stored,setStored:(v:unknown)=>{stored=v},advance:(n:number)=>{now+=n},device:(v:string)=>{device=v},secure:(v:boolean)=>{available=v},account:(v:typeof account)=>{account=v}}}
describe('device-bound local emergency access',()=>{
 it('requires a new verified grant and keeps the local identity separate from the real account',async()=>{
  const f=fixture();expect((await f.access.status()).available).toBe(false);await expect(f.access.enter()).rejects.toThrow();
  await f.access.rememberVerified(profile);const status=await f.access.status();expect(status.available).toBe(true);
  const session=await f.access.enter();expect(session.user.uid).toBe('local-emergency');expect(session.user.email).not.toContain('private');expect(session.permissions).not.toContain('mediaUpload');expect(session.permissions).not.toContain('mediaDelete');expect(session.expiresAt-session.localEmergency!.startedAt).toBe(SESSION_MS);
 });
 it('does not renew the seven-day grant when entering, leaving or starting another session',async()=>{
  const f=fixture();await f.access.rememberVerified(profile);const expiry=(await f.access.status()).expiresAt;
  await f.access.enter();f.advance(SESSION_MS);expect(f.access.expired()).toBe(true);expect(f.access.current()?.localEmergency).toBeDefined();f.access.leave();expect(f.access.restricted).toBe(true);
  await f.access.enter();expect((await f.access.status()).expiresAt).toBe(expiry);f.advance(GRANT_MS);await expect(f.access.enter()).rejects.toThrow();
 });
 it('rejects another device, clock rollback and insecure storage',async()=>{
  const f=fixture();await f.access.rememberVerified(profile);f.device('other');expect((await f.access.status()).available).toBe(false);f.device('regie');f.advance(-120_000);await expect(f.access.enter()).rejects.toThrow();
  const g=fixture();g.secure(false);await expect(g.access.rememberVerified(profile)).rejects.toThrow();expect((await g.access.status()).available).toBe(false);
 });
 it('honors known account revocation and caps access by current permissions',async()=>{
  const f=fixture();await f.access.rememberVerified(profile);f.account({allowed:true,permissions:['presentationView']});expect((await f.access.enter()).permissions).toEqual(['presentationView']);
  f.access.leave();f.account({allowed:false,permissions:[]});await expect(f.access.enter()).rejects.toThrow();expect((await f.access.status()).available).toBe(false);
 });
 it('rejects corrupt and overlong grants instead of reconstructing privileges',async()=>{
  const f=fixture();await f.access.rememberVerified(profile);const value=f.stored() as any;f.setStored({...value,expiresAt:value.issuedAt+GRANT_MS+1});await expect(f.access.enter()).rejects.toThrow();
  f.setStored({...value,permissions:['admin','mediaUpload']});await expect(f.access.enter()).rejects.toThrow();
 });
 it('only a full authentication releases restrictions; local logout never does',async()=>{
  const f=fixture();await f.access.rememberVerified(profile);await f.access.enter();f.access.leave();expect(f.access.restricted).toBe(true);f.access.authenticated();expect(f.access.restricted).toBe(false);expect(f.access.current()).toBeNull();
 });
 it('does not re-enter from a slow account check after the operator has fully authenticated',async()=>{
  let release!:(value:undefined)=>void;let stored:unknown;
  const access=new LocalEmergencyAccess({read:async()=>stored,write:async v=>{stored=v},clear:async()=>{},secure:()=>true,device:()=>'pc',now:()=>1_800_000_000_000,checkAccount:()=>new Promise(resolve=>{release=resolve})});
  await access.rememberVerified(profile);const pending=access.enter();await Promise.resolve();await Promise.resolve();access.authenticated();release(undefined);
  await expect(pending).rejects.toThrow();expect(access.restricted).toBe(false);
 });
 it('does not overwrite a newer verified grant with an older pending entry',async()=>{
  let release!:(value:undefined)=>void;let stored:any;
  const access=new LocalEmergencyAccess({read:async()=>stored,write:async v=>{stored=v},clear:async()=>{},secure:()=>true,device:()=>'pc',now:()=>1_800_000_000_000,checkAccount:()=>new Promise(resolve=>{release=resolve})});
  await access.rememberVerified(profile);const pending=access.enter();await Promise.resolve();await Promise.resolve();
  await access.rememberVerified({user:{uid:'new-viewer'},permissions:['presentationView']});release(undefined);
  await expect(pending).rejects.toThrow();expect(stored.sourceUserId).toBe('new-viewer');expect(stored.permissions).toEqual(['presentationView']);
 });
 it('removes old device rights if the latest verified account cannot view presentations',async()=>{
  const f=fixture();await f.access.rememberVerified(profile);await f.access.rememberVerified({user:{uid:'no-view'},permissions:[]});expect((await f.access.status()).available).toBe(false);
 });
 it('removes the grant when an online account check confirms that presentation access was removed',async()=>{
  const f=fixture();await f.access.rememberVerified(profile);f.account({allowed:true,permissions:[]});await expect(f.access.enter()).rejects.toThrow();expect((await f.access.status()).available).toBe(false);
 });
 it('does not retain an older grant after failure to save a newer verified account',async()=>{
  let stored:unknown,fail=false;const access=new LocalEmergencyAccess({read:async()=>stored,write:async v=>{if(fail)throw Error('DISK');stored=v},clear:async()=>{stored=null},secure:()=>true,device:()=>'pc',now:()=>1_800_000_000_000,checkAccount:async()=>undefined});
  await access.rememberVerified(profile);fail=true;await expect(access.rememberVerified({user:{uid:'new-viewer'},permissions:['presentationView']})).rejects.toThrow('DISK');expect((await access.status()).available).toBe(false);
 });
});
