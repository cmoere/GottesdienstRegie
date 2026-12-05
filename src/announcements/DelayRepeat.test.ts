import {expect,it} from 'vitest';
import {DelayAnnouncementGate} from './DelayAnnouncement';
const now=Date.parse('2026-12-06T09:30:00Z'),times={plannedAtMs:now,effectiveAtMs:now,reason:''};
it('repeats an unchanged overdue notice every180 seconds, while clock echoes do not restart the deadline',()=>{
 const gate=new DelayAnnouncementGate();expect(gate.next('live',times,now,false)).toBeNull();expect(gate.next('live',times,now+2000,false)).not.toBeNull();
 expect(gate.next('live',times,now+181999,false)).toBeNull();expect(gate.next('live',times,now+182000,false)).not.toBeNull();
 const echo={...times,effectiveAtMs:now+240000};gate.next('live',echo,now+240000,false);expect(gate.next('live',echo,now+242000,false)).toBeNull();
 expect(gate.next('live',echo,now+362000,true)).toBeNull();expect(gate.next('live',echo,now+363000,false)).not.toBeNull();
 expect(gate.next(null,null,now+364000,false)).toBeNull();expect(gate.next('new',times,now+365000,false)).toBeNull();expect(gate.next('new',times,now+367000,false)).not.toBeNull();
});
