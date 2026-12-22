import {expect,it} from 'vitest';
import {slidePartBadge} from './slidePartLabel';
it('labels song parts like Proclaim (German letters) and numbers other slides',()=>{
 expect(slidePartBadge('Strophe 2',0,true)).toEqual({label:'S2',kind:'verse'});
 expect(slidePartBadge('Refrain',3,true)).toEqual({label:'R',kind:'chorus'});
 expect(slidePartBadge('Chorus 1',3,true)).toEqual({label:'R1',kind:'chorus'});
 expect(slidePartBadge('Bridge',4,true)).toEqual({label:'B',kind:'bridge'});
 expect(slidePartBadge('Strophe 1',0,false)).toEqual({label:'1',kind:'number'});
 expect(slidePartBadge('Willkommen',5,true)).toEqual({label:'6',kind:'number'});
});
