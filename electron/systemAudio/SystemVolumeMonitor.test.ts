import {describe,expect,it} from 'vitest';
import {isSilent,parseVolumeProbe} from './SystemVolumeMonitor';
describe('system volume probe',()=>{
 it('reads macOS volume settings',()=>{
  expect(parseVolumeProbe('darwin','output volume:0, input volume:50, alert volume:100, output muted:false')).toEqual({volume:0,muted:false,supported:true});
  expect(isSilent(parseVolumeProbe('darwin','output volume:40, input volume:50, alert volume:100, output muted:true'))).toBe(true);
  expect(isSilent(parseVolumeProbe('darwin','output volume:40, input volume:50, alert volume:100, output muted:false'))).toBe(false);
 });
 it('reads Windows and Linux output and treats unknown output as unsupported',()=>{
  expect(parseVolumeProbe('win32','35 True')).toEqual({volume:35,muted:true,supported:true});
  expect(parseVolumeProbe('linux','Mute: no\nVolume: front-left: 0 /   0% / -inf dB')).toEqual({muted:false,volume:0,supported:true});
  expect(isSilent(parseVolumeProbe('win32','unknown'))).toBe(false);
 });
});
