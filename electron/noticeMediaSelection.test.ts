import {expect,it} from 'vitest';
import {noticeMediaSelection} from './noticeMediaSelection';
it('accepts only known notices from the media window itself and never for audio',()=>{
 expect(noticeMediaSelection('smoking','signal',7,7,{purpose:'item',targetType:'section',targetId:'pre'})).toEqual({kind:'notice-slide',topic:'smoking',design:'signal',purpose:'item',targetType:'section',targetId:'pre'});
 expect(noticeMediaSelection('smoking','signal',8,7,{purpose:'item'})).toBeNull();
 expect(noticeMediaSelection('weed','signal',7,7,{purpose:'item'})).toBeNull();
 expect(noticeMediaSelection('phone','neon',7,7,{purpose:'item'})).toBeNull();
 expect(noticeMediaSelection('phone','sign',7,7,{purpose:'audio'})).toBeNull();
});
