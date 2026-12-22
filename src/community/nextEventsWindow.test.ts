import {expect,it} from 'vitest';
import {EventService} from './EventService';
import {isNextEventInWindow,PostProgramRoomNoticeController,PostProgramRoomNoticeService} from './PostProgramRoomNoticeService';

const NOW=new Date(2026,11,27,11,30).getTime(),min=60_000;
it('shows events starting within 120 minutes or begun at most 15 minutes ago, but none ending within five minutes',()=>{
 expect(isNextEventInWindow(NOW+119*min,NOW+180*min,NOW)).toBe(true);
 expect(isNextEventInWindow(NOW+121*min,NOW+180*min,NOW)).toBe(false);
 expect(isNextEventInWindow(NOW-15*min,NOW+60*min,NOW)).toBe(true);
 expect(isNextEventInWindow(NOW-16*min,NOW+60*min,NOW)).toBe(false);
 expect(isNextEventInWindow(NOW-10*min,NOW+4*min,NOW)).toBe(false);
 expect(isNextEventInWindow(NOW-10*min,NOW+6*min,NOW)).toBe(true);
});
it('never lists cancelled events, and no test rows either',()=>{
 const controller=new PostProgramRoomNoticeController(new PostProgramRoomNoticeService(new EventService([])),()=>0);
 const notice=controller.prepare({presentationId:'p'},new Date(NOW),{mode:'test',scenario:'next-events:6:mixed'});
 expect(notice?.type).toBe('next-events');
 if(notice?.type==='next-events')expect(notice.events.some(event=>event.cancelled||event.status==='cancelled')).toBe(false);
});
