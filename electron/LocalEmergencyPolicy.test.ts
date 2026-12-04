import {describe,it,expect,vi} from 'vitest';
import {guardLocalEmergencyIpc,authorizeLocalChannel,blockLocalAccountRequest} from './LocalEmergencyPolicy';
const active={restricted:true,current:()=>({permissions:['presentationEdit']}),expired:()=>false,assertPermission:vi.fn(),assertCloud:()=>{throw Error('LOCAL_MODE_CLOUD_BLOCKED')}};
describe('local-only boundaries',()=>{
 it.each(['community:update-event','media:sync','media:cloud-remove','session:write','session:read','spotify:connect','unregistered:future-write'])('blocks %s before invoking native work',channel=>{expect(()=>authorizeLocalChannel(active as any,channel)).toThrow()});
 it('checks original local permissions for new output and leaves saving/stopping available after expiry',()=>{
  authorizeLocalChannel(active as any,'outputs:on-air');expect(active.assertPermission).toHaveBeenCalledWith('presentationLive');
  const expired={...active,expired:()=>true,assertPermission:()=>{throw Error('EXPIRED')}};
  expect(()=>authorizeLocalChannel(expired as any,'outputs:send-slide')).toThrow();
  expect(()=>authorizeLocalChannel(expired as any,'outputs:off-air')).not.toThrow();expect(()=>authorizeLocalChannel(expired as any,'presentation:save')).not.toThrow();
  expect(()=>authorizeLocalChannel({...expired,current:()=>null} as any,'presentation:save')).toThrow();
  expect(()=>authorizeLocalChannel({...expired,current:()=>({permissions:['presentationView']})} as any,'presentation:save')).toThrow();
 });
 it('keeps normal authentication and safe read-only status reachable',()=>{
  for(const channel of['auth:login','auth:2fa:verify','auth:local-start','auth:local-status','auth:restore','auth:logout','presentation:load','displays:list'])expect(()=>authorizeLocalChannel(active as any,channel)).not.toThrow();
  expect(()=>authorizeLocalChannel({...active,restricted:false} as any,'unregistered:future-write')).not.toThrow();
 });
 it('guards the registered handler itself, preserving event and argument forwarding',()=>{
  const listeners=new Map<string,Function>(),native={handle:(key:string,fn:Function)=>listeners.set(key,fn)},spy=vi.fn();const ipc=guardLocalEmergencyIpc(native,active as any);
  ipc.handle('media:sync',spy);expect(()=>listeners.get('media:sync')!({},'asset')).toThrow();expect(spy).not.toHaveBeenCalled();
  ipc.handle('presentation:load',spy);listeners.get('presentation:load')!('sender','document');expect(spy).toHaveBeenCalledWith('sender','document');
 });
 it.each(['https://philippusgemeindebie-default-rtdb.europe-west1.firebasedatabase.app/users/x.json','wss://x.firebaseio.com/.ws','https://firestore.googleapis.com/google.firestore.v1.Firestore/Write/channel','https://script.google.com/macros/s/a/exec?action=write'])('fences renderer account traffic %s',url=>expect(blockLocalAccountRequest(url)).toBe(true));
 it.each(['https://jahreslosung-pg.social-1a3.workers.dev/api','https://example.org','gottesdienst-media://local/picture.png'])('retains unrelated visitor resources %s',url=>expect(blockLocalAccountRequest(url)).toBe(false));
});
