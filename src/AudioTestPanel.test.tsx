import {expect,it} from 'vitest';
import {audioTestWav} from './AudioTestPanel';
it('builds stereo test tones on the requested channel only',()=>{
 const left=new DataView(audioTestWav('left',.1).buffer),frame=44+2000*4;
 expect(left.getUint16(22,true)).toBe(2);expect(Math.abs(left.getInt16(frame,true))).toBeGreaterThan(0);expect(left.getInt16(frame+2,true)).toBe(0);
 const right=new DataView(audioTestWav('right',.1).buffer);expect(right.getInt16(frame,true)).toBe(0);expect(Math.abs(right.getInt16(frame+2,true))).toBeGreaterThan(0);
});
