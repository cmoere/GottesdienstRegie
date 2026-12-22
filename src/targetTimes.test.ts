import {expect,it} from 'vitest';
import {targetTimes,targetStatus,formatClock} from './targetTimes';
import {createServiceItem,type ServiceSection} from './store';
const sections:ServiceSection[]=['pre','warmup','service','post'].map((id,order)=>({id,title:id,order} as unknown as ServiceSection));
const item=(sectionId:string,order:number,seconds:number,extra:Record<string,unknown>={})=>{const base=createServiceItem('content',{title:sectionId+order,sectionId});return{...base,order,timing:{...base.timing,totalDurationSeconds:seconds},...extra}};
it('expects the service elements one after another from the service time, the loops around it',()=>{
 const items=[item('pre',0,300),item('warmup',0,120),item('service',0,60),item('service',1,600),item('post',0,30)];
 const times=targetTimes({date:'2026-12-27',serviceTime:'10:30',sections,items});
 const at=(index:number)=>formatClock(times.get(items[index].id)!.atMs);
 expect([at(0),at(1),at(2),at(3),at(4)]).toEqual(['10:23','10:28','10:30','10:31','10:41']);
});
it('uses an own target time and continues from it; marks estimated lengths',()=>{
 const items=[item('service',0,60),{...item('service',1,60),metadata:{targetStart:'11:00'}},(()=>{const base=item('service',2,60);return{...base,timing:{...base.timing,totalDurationSeconds:0}}})()];
 const times=targetTimes({date:'2026-12-27',serviceTime:'10:30',sections,items});
 expect(formatClock(times.get(items[1].id)!.atMs)).toBe('11:00');expect(times.get(items[1].id)!.custom).toBe(true);
 expect(formatClock(times.get(items[2].id)!.atMs)).toBe('11:01');expect(times.get(items[2].id)!.estimated).toBe(true);
});
it('rates a start up to one minute late as on time',()=>{expect(targetStatus(0,60_000)).toBe('on-time');expect(targetStatus(0,61_000)).toBe('behind')});
