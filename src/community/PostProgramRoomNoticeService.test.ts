import {describe,expect,it} from 'vitest';
import {EventService,type ChurchEvent} from './EventService';
import {RoomService} from './RoomService';
import {PostProgramRoomNoticeController,PostProgramRoomNoticeService,withPostProgramRoomNotice,preparePostEventPresentation} from './PostProgramRoomNoticeService';

const now=new Date(2026,9,4,10,0,0);
const roomService=new RoomService([{roomId:'saal',raumname:'Gemeindesaal',etage:'EG'},{roomId:'neben',raumname:'Nebenraum',etage:'OG'}]);
const event=(eventKey:string,start:string,extra:Record<string,unknown>={}):ChurchEvent=>({eventKey,titel:eventKey,start_datum:'2026-10-04',start_uhrzeit:start,ende_datum:'2026-10-04',ende_uhrzeit:'13:00',veranstaltungsort:'raum',raum:'saal',...extra} as ChurchEvent);
const service=(events:ChurchEvent[])=>new PostProgramRoomNoticeService(new EventService(events,roomService));

describe('PostProgramRoomNoticeService',()=>{
 it.each([{}, {linkedEventKey:'deleted'}])('keeps the protected post-program notice available without events (%j)',presentation=>{
  const controller=new PostProgramRoomNoticeController(service([]));
  expect(controller.prepare(presentation,now)).toEqual({type:'leave-room',text:'Wir bitten alle Besucher, den Raum zu verlassen.'});
  expect(controller.outputForTake({},1).postProgramRoomNotice?.notice.type).toBe('leave-room');
 });
 it('previews the next room notice without changing the active post-program snapshot or session color',()=>{
  const controller=new PostProgramRoomNoticeController(service([event('current','09:00'),event('next','10:30')]),()=>.1);
  controller.prepare({linkedEventKey:'current'},now);const active=controller.beginTransition()!;
  const preview=controller.forkPreview();preview.prepare({linkedEventKey:'current'},now);const result=preview.outputForTake({id:'preview'},2);
  expect(result.postProgramRoomNotice?.headerColor).toBe(active.headerColor);expect(controller.current()).toBe(active);
 });
  it('prepares one complete overflow traversal and keeps the visible plan stable until a take',()=>{
    const events=new EventService([event('current','09:00'),...Array.from({length:20},(_,i)=>event(`event ${i}`,'10:30'))],roomService),controller=new PostProgramRoomNoticeController(new PostProgramRoomNoticeService(events));
    controller.prepare({linkedEventKey:'current'},now);
    const snapshot=controller.beginTransition()!;
    expect(snapshot.pages).toHaveLength(1);expect(snapshot.pages?.[0]).toHaveLength(20);
    expect(snapshot.scrollPlan?.distance).toBeCloseTo(1265.424);
    expect(snapshot.minDurationMs).toBe(60000);
    events.remove('event 19');controller.prepare({linkedEventKey:'current'},now);
    expect(controller.current()).toBe(snapshot);expect(controller.current()?.pages?.[0]).toHaveLength(20);
  });
  it('makes reduced-motion continuations preserve every character of long titles and rooms',()=>{
    const title='Sehr lange Veranstaltung '.repeat(30),room='Gemeindesaal '.repeat(25);
    const prepared=preparePostEventPresentation([{id:'long',title,room,start:now.toISOString()}]);
    expect(prepared.reducedMotionPages.flat().map(row=>row.title.replace(/\n/g,'')).join('')).toBe(title);
    expect(prepared.reducedMotionPages.flat().map(row=>row.room.replace(/\n/g,'')).join('')).toBe(room);
    expect(prepared.minDurationMs).toBe(60000);
  });
  it('compares Firebase wall-clock values with the local trusted app clock',()=>{
    const localNow=new Date(2026,9,4,10,0,0);
    expect(service([event('current','09:00'),event('next','10:30')]).compute({linkedEventKey:'current'},localNow)).toMatchObject({type:'next-events',events:[{id:'next',start:new Date(2026,9,4,10,30).toISOString()}]});
  });

  it('lists events in the same effective room starting within 120 minutes or begun at most 15 minutes ago, earliest first',()=>{
    const result=service([event('current','09:00'),event('later','12:00'),event('next','10:30'),event('running','09:46')]).compute({linkedEventKey:'current'},now);
    expect(result).toMatchObject({type:'next-events',events:[{id:'running'},{id:'next',title:'next',room:'Gemeindesaal'},{id:'later'}]});
  });

  it('excludes events begun more than 15 minutes ago, ending within 5 minutes, after 120 minutes, current, cancelled and trashed',()=>{
    const events=[event('current','09:00'),event('begun','09:44'),event('ending','09:50',{ende_uhrzeit:'10:04'}),event('after','12:01'),event('cancelled','10:20',{cancelled:true}),event('trash','10:25',{trash:true})];
    expect(service(events).compute({linkedEventKey:'current'},now)).toEqual({type:'leave-room',text:'Wir bitten alle Besucher, den Raum zu verlassen.'});
  });

  it('uses effective replacement rooms for the current event and candidates',()=>{
    const current=event('current','09:00',{ersatzortType:'raum',ersatzort:'neben'}),movedIn=event('moved','10:45',{raum:'saal',ersatzortType:'raum',ersatzort:'neben'}),movedOut=event('out','10:20',{raum:'neben',ersatzortType:'raum',ersatzort:'saal'});
    expect(service([current,movedOut,movedIn]).compute({linkedEventKey:'current'},now)).toMatchObject({type:'next-events',events:[{id:'moved',room:'Nebenraum'}]});
  });

  it('includes non-public room bookings and uses effective delayed start',()=>{
    const privateDelayed=event('internal','10:10',{sichtbar:false,Verspaetungsanfangsdatum:'2026-10-04',Verspaetungsanfangsuhrzeit:'10:40'});
    expect(service([event('current','09:00'),privateDelayed]).compute({linkedEventKey:'current'},now)).toMatchObject({events:[{id:'internal',start:new Date(2026,9,4,10,40).toISOString()}]});
  });

  it('falls back safely when the current room is unresolved without exposing its id',()=>{
    const result=service([event('current','09:00',{raum:'-secret'})]).compute({linkedEventKey:'current'},now);
    expect(JSON.stringify(result)).not.toContain('-secret');
    expect(result).toEqual({type:'leave-room',text:'Wir bitten alle Besucher, den Raum zu verlassen.'});
  });

  it('keeps a visible notice stable until the next safe transition',()=>{
    const events=new EventService([event('current','09:00'),event('next','10:30')],roomService),domain=new PostProgramRoomNoticeService(events),controller=new PostProgramRoomNoticeController(domain);
    controller.prepare({linkedEventKey:'current'},now);
    expect(controller.beginTransition()).toMatchObject({notice:{type:'next-events',events:[{id:'next'}]}});
    events.remove('next');
    controller.prepare({linkedEventKey:'current'},now);
    expect(controller.current()).toMatchObject({notice:{type:'next-events',events:[{id:'next'}]}});
    expect(controller.beginTransition()).toMatchObject({notice:{type:'leave-room',text:'Wir bitten alle Besucher, den Raum zu verlassen.'}});
  });

  it('adds a notice to an output snapshot without mutating the source slide',()=>{
    const slide={id:'slide',body:'Normal'} as any,notice={sessionId:1,headerColor:'#608F9A',page:0,pageCount:1,notice:{type:'leave-room',text:'Wir bitten alle Besucher, den Raum zu verlassen.'}} as const,result=withPostProgramRoomNotice(slide,notice);
    expect(result).not.toBe(slide);
    expect(result.postProgramRoomNotice).toBe(notice);
    expect(slide).not.toHaveProperty('postProgramRoomNotice');
  });
});

it('keeps the automatic header color for a presentation across sessions and controller restarts',()=>{
 const service=new PostProgramRoomNoticeService(new EventService()),first=new PostProgramRoomNoticeController(service,()=>0),second=new PostProgramRoomNoticeController(service,()=>.99);
 first.prepare({presentationId:'random-presentation-123'},new Date());const color=first.beginTransition()!.headerColor;first.leavePostProgram();first.prepare({presentationId:'random-presentation-123'},new Date());expect(first.beginTransition()!.headerColor).toBe(color);second.prepare({presentationId:'random-presentation-123'},new Date());expect(second.beginTransition()!.headerColor).toBe(color);expect(['#608F9A','#699F3E']).toContain(color);
});
describe('room notice change markers',()=>{
 it('keeps the planned time of a shifted event so it can be struck through like on the event slide',()=>{
  const notice=service([event('current','09:00'),event('later','10:20',{Verspaetungsanfangsdatum:'2026-10-04',Verspaetungsanfangsuhrzeit:'10:40',Verspaetungsenddatum:'2026-10-04',Verspaetungsenduhrzeit:'13:20'})]).compute({linkedEventKey:'current'},now);
  expect(notice?.type).toBe('next-events');
  const row=notice?.type==='next-events'?notice.events[0]:undefined;
  expect(row).toMatchObject({id:'later',status:'delayed'});expect(new Date(row!.plannedStart!).getHours()).toBe(10);expect(new Date(row!.plannedStart!).getMinutes()).toBe(20);expect(new Date(row!.start).getMinutes()).toBe(40);
 });
});
