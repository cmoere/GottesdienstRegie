import {expect,it,vi} from 'vitest';
import {LocalAdminAccess,isLocalAdminIdentifier} from './LocalAdminAccess';
const permissions=['presentationView','presentationLive','presentationEdit','appSettings','mediaUpload'];
function fixture(){let saved:unknown=null,now=1000000;const io={secure:()=>true,read:vi.fn(async()=>saved),write:vi.fn(async(value:unknown)=>{saved=value}),clear:vi.fn(async()=>{saved=null})};const verify=vi.fn(async(value:string)=>value==='test-only-password');const options={permissions,io,verify,now:()=>now};return{io,verify,options,clock:(value:number)=>{now=value},saved:()=>saved,service:new LocalAdminAccess(options)}}
it('accepts the reserved username and derives admin rights without a central account or two-factor challenge',async()=>{
 const f=fixture();expect(isLocalAdminIdentifier(' Admin ')).toBe(true);expect(isLocalAdminIdentifier('admin@example.test')).toBe(false);
 const session=await f.service.login('test-only-password',false);expect(session.localAdmin).toBe(true);expect(session.user.uid).toBe('local-admin');expect(session.user.appAccess.gottesdienstRegie).toMatchObject({role:'admin',authMode:'local',enabled:true});expect(session.permissions).toEqual(permissions);expect(f.io.write).not.toHaveBeenCalled();expect(JSON.stringify(session)).not.toContain('test-only-password');
});
it('rejects invalid credentials and limits repeated and parallel attempts',async()=>{
 const f=fixture();for(let attempt=0;attempt<5;attempt++)await expect(f.service.login('wrong',false)).rejects.toThrow('INVALID_CREDENTIALS');
 await expect(f.service.login('test-only-password',false)).rejects.toThrow('ACCOUNT_LOCKED');expect(f.verify).toHaveBeenCalledTimes(5);f.clock(1300001);await expect(f.service.login('test-only-password',false)).resolves.toMatchObject({localAdmin:true});
});
it('restores a remembered session using protected native storage and derives its rights again',async()=>{
 const f=fixture();const initial=await f.service.login('test-only-password',true);expect(f.io.write).toHaveBeenCalled();expect(JSON.stringify(f.saved())).not.toContain('password');
 const reloaded=new LocalAdminAccess(f.options);const session=await reloaded.restore(false,false);expect(session).toEqual(initial);expect(session!.permissions).not.toBe(permissions);
});
it('expires and logs out remembered sessions without contacting the account service',async()=>{
 const f=fixture();const session=await f.service.login('test-only-password',true);f.clock(session.expiresAt+1);expect(await f.service.restore(true,false)).toBeNull();expect(f.saved()).toBeNull();
 f.clock(2000000);await f.service.login('test-only-password',true);await f.service.logout();expect(await new LocalAdminAccess(f.options).restore(false,false)).toBeNull();
});
it('does not restore a saved session automatically on a shared PC',async()=>{
 const f=fixture();await f.service.login('test-only-password',true);expect(await new LocalAdminAccess(f.options).restore(false,true)).toBeNull();expect(f.saved()).toBeNull();
});
it('requires OS protection for remembering and never revives a cancelled login',async()=>{
 const f=fixture();f.io.secure=()=>false;await expect(f.service.login('test-only-password',true)).rejects.toThrow('SECURE_STORAGE_UNAVAILABLE');expect(await f.service.restore(true,false)).toBeNull();
 let finish!:(value:boolean)=>void;f.verify.mockImplementationOnce(()=>new Promise<boolean>(resolve=>{finish=resolve}));const pending=f.service.login('test-only-password',false);await f.service.logout();finish(true);await expect(pending).rejects.toThrow('INVALID_CREDENTIALS');expect(await f.service.restore(true,false)).toBeNull();
});
it('does not let a cancelled slow persistence overwrite a newer remembered login',async()=>{
 const f=fixture(),write=f.io.write.getMockImplementation()!;let entered!:()=>void,release!:()=>void;const started=new Promise<void>(resolve=>{entered=resolve}),gate=new Promise<void>(resolve=>{release=resolve});
 f.io.write.mockImplementationOnce(async value=>{entered();await gate;await write(value)});
 const first=f.service.login('test-only-password',true),rejected=expect(first).rejects.toThrow('INVALID_CREDENTIALS');await started;
 const leaving=f.service.logout(),second=f.service.login('test-only-password',true);await Promise.resolve();await Promise.resolve();release();await leaving;await rejected;const current=await second;
 expect(await new LocalAdminAccess(f.options).restore(false,false)).toEqual(current);
});
it('rejects malformed or forged persisted grants',async()=>{
 const f=fixture();f.io.read.mockResolvedValueOnce({version:1,username:'admin',startedAt:0,expiresAt:Infinity});expect(await f.service.restore(false,false)).toBeNull();
});
it('reports a storage failure instead of claiming logout while a remembered session survives',async()=>{
 const f=fixture();await f.service.login('test-only-password',true);f.io.clear.mockRejectedValueOnce(Error('storage locked'));await expect(f.service.logout()).rejects.toThrow('storage locked');
});
it('shares an in-flight initial restore between concurrent callers',async()=>{
 const f=fixture(),expected=await f.service.login('test-only-password',true);let release!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve}),read=f.io.read.getMockImplementation()!;
 f.io.read.mockImplementationOnce(async()=>{await gate;return read()});const service=new LocalAdminAccess(f.options),one=service.restore(false,false),two=service.restore(false,false);release();expect(await Promise.all([one,two])).toEqual([expected,expected]);
});
