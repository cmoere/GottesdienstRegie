import {describe,it,expect,vi} from 'vitest';
import {createLocalEmergencyEndpoints} from './LocalEmergencyEndpoints';
describe('native local-mode entry points',()=>{
 it('checks the requesting window before exposing metadata or granting access',async()=>{
  const status=vi.fn(),enter=vi.fn(),owner=createLocalEmergencyEndpoints({status,enter,leave:vi.fn()} as any,()=>{throw Error('CONTROL')},()=>false,()=>{});
  await expect(owner.status('foreign')).rejects.toThrow('CONTROL');await expect(owner.start('foreign')).rejects.toThrow('CONTROL');expect(status).not.toHaveBeenCalled();expect(enter).not.toHaveBeenCalled();
 });
 it('does not replace a currently live output',async()=>{
  const enter=vi.fn(),owner=createLocalEmergencyEndpoints({status:vi.fn(),enter,leave:vi.fn()} as any,()=>{},()=>true,()=>{});
  await expect(owner.start('control')).rejects.toThrow('LOCAL_MODE_OUTPUT_ACTIVE');expect(enter).not.toHaveBeenCalled();
 });
 it('reloads only after successful native entry and rechecks the original sender',async()=>{
  const session={localEmergency:{startedAt:1}},entered=vi.fn(),authorize=vi.fn(),leave=vi.fn();
  const owner=createLocalEmergencyEndpoints({status:async()=>({available:true}),enter:async()=>session,leave} as any,authorize,()=>false,entered);
  expect(await owner.start('control')).toEqual(session);expect(entered).toHaveBeenCalledOnce();expect(authorize).toHaveBeenCalledTimes(2);
  entered.mockClear();authorize.mockImplementationOnce(()=>{}).mockImplementationOnce(()=>{throw Error('GONE')});await expect(owner.start('control')).rejects.toThrow('GONE');expect(entered).not.toHaveBeenCalled();expect(leave).toHaveBeenCalledOnce();
 });
});
