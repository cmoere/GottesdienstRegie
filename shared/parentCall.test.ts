import {expect,it} from 'vitest';
import {readParentCall} from './parentCall';
it('accepts a short number or name and rejects markup, long texts and unknown keys',()=>{
 expect(readParentCall({revision:1,text:' 17 ',shownAtMs:10,untilMs:20})).toEqual({revision:1,text:'17',shownAtMs:10,untilMs:20});
 expect(readParentCall(null)).toBeNull();
 expect(readParentCall({revision:1,text:'<b>17</b>',shownAtMs:10,untilMs:20})?.text).toBe('b17/b');
 expect(readParentCall({revision:1,text:'x'.repeat(25),shownAtMs:10,untilMs:20})).toBeUndefined();
 expect(readParentCall({revision:1,text:'17',shownAtMs:30,untilMs:20})).toBeUndefined();
 expect(readParentCall({revision:1,text:'17',shownAtMs:1,untilMs:2,extra:true})).toBeUndefined();
});
