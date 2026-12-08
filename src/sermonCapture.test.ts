import {expect,it} from 'vitest';
import {needsUpscale,sermonTargetSize} from './sermonCapture';
it('scales a smaller MAIN picture up to the chosen quality',()=>{
 expect(sermonTargetSize(undefined)).toEqual({width:3840,height:2160});
 expect(needsUpscale(1920,1080,sermonTargetSize('4k'))).toBe(true);
 expect(needsUpscale(3840,2160,sermonTargetSize('4k'))).toBe(false);
 expect(needsUpscale(1920,1080,sermonTargetSize('fullhd'))).toBe(false);
});
