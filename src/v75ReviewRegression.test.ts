import {it,expect} from 'vitest';
import {RoomService} from './community/RoomService';
import {createServiceItem,usePresentation} from './store';
import {EventService} from './community/EventService';
import {PostProgramRoomNoticeController,PostProgramRoomNoticeService} from './community/PostProgramRoomNoticeService';

it('keeps Firebase room keys distinct despite conflicting legacy ids',()=>{
 const rooms=new RoomService([{roomId:'firebase-a',id:'duplicate',name:'Saal A'},{roomId:'firebase-b',id:'duplicate',name:'Saal B'}]);
 expect(rooms.resolve('firebase-a')?.name).toBe('Saal A');
 expect(rooms.resolve('firebase-b')?.name).toBe('Saal B');
 expect(rooms.resolve('duplicate')).toBeNull();
});
it('emits a new live transition even when a single loop retakes itself',()=>{
 const saved=usePresentation.getState(),item=createServiceItem('content',{id:'same',sectionId:'pre'});
 usePresentation.setState({items:[item],onAir:false});
 try{
  usePresentation.getState().goLive(item.id,item.slides[0].id);
  const first=usePresentation.getState().liveTransitionRevision;
  usePresentation.getState().goLive(item.id,item.slides[0].id);
  expect(usePresentation.getState().liveTransitionRevision).toBe(first+1);
 }finally{usePresentation.setState(saved,true)}
});
it('adopts pending data only on a new take and preserves notices on metadata resends',()=>{
 const events=new EventService([{eventKey:'current',titel:'Current',start_datum:'2026-10-04',start_uhrzeit:'10:00',ende_datum:'2026-10-04',ende_uhrzeit:'11:00',raum:'a',veranstaltungsort:'raum'}],new RoomService({a:{name:'Saal'}}));
 const controller=new PostProgramRoomNoticeController(new PostProgramRoomNoticeService(events));
 events.upsert({...events.getByKey('current')!,eventKey:'next',titel:'Next',start_uhrzeit:'10:30'});
 const now=new Date(2026,9,4,10,0);
 controller.prepare({linkedEventKey:'current'},now);
 const first=controller.outputForTake({id:'slide'},1);
 controller.prepare({linkedEventKey:'missing'},now);
 expect(controller.outputForTake({id:'slide',title:'changed'},1).postProgramRoomNotice).toEqual(first.postProgramRoomNotice);
 expect(first.postProgramRoomNotice?.notice.type).toBe('next-events');
 expect(controller.outputForTake({id:'slide'},2).postProgramRoomNotice?.notice).toEqual({type:'leave-room',text:'Wir bitten alle Besucher, den Raum zu verlassen.'});
});
