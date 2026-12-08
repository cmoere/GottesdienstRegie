import {describe,expect,it,vi,afterEach,beforeEach} from 'vitest';
import {FirebaseGemeindeService,type CommunityRealtimeAdapter} from './FirebaseGemeindeService';

function fakeAdapter(){
  const handlers=new Map<string,any>();
  const counts={events:0,rooms:0,announcements:0};
  const adapter:CommunityRealtimeAdapter={
    watchChildren:(path,next)=>{counts[path==='veranstaltungen'?'events':path==='rooms'?'rooms':'announcements']+=1;handlers.set(path,next);return()=>{}},
    watchConnection:(listener)=>{listener(true);return()=>{}},
  };
  const emit=(path:'veranstaltungen'|'meldungen'|'rooms',action:'added'|'changed'|'removed',key:string,value?:unknown)=>handlers.get(path)[action](key,value);
  return {adapter,counts,emit,sync:(path:string,keys:string[])=>handlers.get(path).synced(keys)};
}

beforeEach(()=>vi.useFakeTimers());afterEach(()=>vi.useRealTimers());
describe('FirebaseGemeindeService',()=>{
 it('does not label a reconnect as a new data update',async()=>{
  vi.useFakeTimers();vi.setSystemTime(1000);
  const fake=fakeAdapter();let connection!:(connected:boolean)=>void;const seen:any[]=[];
  const service=new FirebaseGemeindeService({...fake.adapter,watchConnection:listener=>{connection=listener;listener(true);return()=>{}}},{write:async()=>{},read:async()=>({mode:'offline-cache',updatedAt:1000,events:[],rooms:[],announcements:[]})} as any);
  service.subscribeConnection(value=>seen.push(value));service.subscribeEvents(()=>{});service.subscribeRooms(()=>{});service.subscribeAnnouncements(()=>{});
  fake.sync('veranstaltungen',[]);fake.sync('rooms',[]);fake.sync('meldungen',[]);
  connection(false);await Promise.resolve();vi.setSystemTime(5000);connection(true);
  expect(seen.at(-1).updatedAt).toBe(1000);
 });
 it('does not overwrite the last valid offline snapshot with partially loaded startup data',()=>{
  const fake=fakeAdapter(),writes:any[]=[];
  const service=new FirebaseGemeindeService(fake.adapter,{write:async(value:unknown)=>{writes.push(value)}} as any);
  service.subscribeConnection(()=>{});service.subscribeEvents(()=>{});service.subscribeRooms(()=>{});service.subscribeAnnouncements(()=>{});
  fake.emit('veranstaltungen','added','event',{titel:'Neu'});
  fake.sync('veranstaltungen',['event']);fake.sync('rooms',[]);
  expect(writes).toEqual([]);
  fake.sync('meldungen',[]);vi.advanceTimersByTime(60);
  expect(writes.at(-1).events[0].eventKey).toBe('event');
 });
 it('reports the last synchronized data change rather than only connection time',()=>{
  vi.useFakeTimers();vi.setSystemTime(1000);
  const fake=fakeAdapter(),service=new FirebaseGemeindeService(fake.adapter),seen:any[]=[];
  service.subscribeConnection(value=>seen.push(value));service.subscribeEvents(()=>{});service.subscribeRooms(()=>{});service.subscribeAnnouncements(()=>{});
  fake.sync('veranstaltungen',[]);fake.sync('rooms',[]);fake.sync('meldungen',[]);
  vi.setSystemTime(5000);fake.emit('veranstaltungen','changed','event',{titel:'Neu'});vi.advanceTimersByTime(20);
  expect(seen.at(-1).updatedAt).toBe(5000);
 });
  it('replays online status and synchronized empty collections to a late preflight subscriber',()=>{
    const fake=fakeAdapter(),service=new FirebaseGemeindeService(fake.adapter);
    service.subscribeConnection(()=>{});
    service.subscribeEvents(()=>{});service.subscribeRooms(()=>{});service.subscribeAnnouncements(()=>{});
    fake.sync('veranstaltungen',[]);fake.sync('rooms',[]);fake.sync('meldungen',[]);
    const connections:any[]=[],events:any[]=[],rooms:any[]=[],messages:any[]=[];
    service.subscribeConnection(value=>connections.push(value));
    service.subscribeEvents(value=>events.push(value));
    service.subscribeRooms(value=>rooms.push(value));
    service.subscribeAnnouncements(value=>messages.push(value));
    expect(connections.at(-1)).toMatchObject({mode:'online',connected:true});
    expect(events).toEqual([[]]);expect(rooms).toEqual([[]]);expect(messages).toEqual([[]]);
  });
  it('reconciles removed records and preserves authoritative child ids',()=>{
    const fake=fakeAdapter(),service=new FirebaseGemeindeService(fake.adapter),seen:any[]=[];
    service.subscribeEvents(value=>seen.push(value));
    fake.emit('veranstaltungen','added','real',{eventKey:'wrong',titel:'Termin'});
    fake.sync('veranstaltungen',['real']);expect(seen.at(-1)[0].eventKey).toBe('real');
    fake.sync('veranstaltungen',[]);vi.advanceTimersByTime(20);
    expect(seen.at(-1)).toEqual([]);
  });
  it('shares one realtime subscription and preserves event child keys',()=>{
    const fake=fakeAdapter(),service=new FirebaseGemeindeService(fake.adapter),seen:any[]=[];
    service.subscribeEvents(value=>seen.push(value));
    service.subscribeEvents(()=>{});
    fake.emit('veranstaltungen','added','-Oabc123XYZ',{titel:'Gottesdienst'});
    fake.sync('veranstaltungen',['-Oabc123XYZ']);
    fake.emit('veranstaltungen','changed','-Oabc123XYZ',{titel:'Neuer Titel'});vi.advanceTimersByTime(20);
    expect(seen).toEqual([
      [{eventKey:'-Oabc123XYZ',titel:'Gottesdienst'}],
      [{eventKey:'-Oabc123XYZ',titel:'Neuer Titel'}],
    ]);
    expect(fake.counts.events).toBe(1);
  });

  it('applies room child updates without losing the canonical firebase key',()=>{
    const fake=fakeAdapter(),service=new FirebaseGemeindeService(fake.adapter),seen:any[]=[];
    service.subscribeRooms(value=>seen.push(value));
    fake.emit('rooms','added','-dieJsO8X',{raumname:'Eltern-Kind-Raum'});
    fake.sync('rooms',['-dieJsO8X']);
    fake.emit('rooms','changed','-dieJsO8X',{raumname:'Familienraum'});vi.advanceTimersByTime(20);
    fake.emit('rooms','removed','-dieJsO8X');vi.advanceTimersByTime(20);
    expect(seen).toEqual([
      [{roomId:'-dieJsO8X',raumname:'Eltern-Kind-Raum'}],
      [{roomId:'-dieJsO8X',raumname:'Familienraum'}],
      [],
    ]);
    expect(fake.counts.rooms).toBe(1);
  });

  it('applies child add, change and remove exactly once while preserving message ids',()=>{
    const fake=fakeAdapter(),service=new FirebaseGemeindeService(fake.adapter),seen:any[]=[];
    service.subscribeAnnouncements(value=>seen.push(value));
    fake.emit('meldungen','added','-Omsg123XYZ',{titel:'Alt'});
    fake.sync('meldungen',['-Omsg123XYZ']);
    fake.emit('meldungen','changed','-Omsg123XYZ',{titel:'Neu'});vi.advanceTimersByTime(20);
    fake.emit('meldungen','removed','-Omsg123XYZ');vi.advanceTimersByTime(20);
    expect(seen).toEqual([
      [{messageId:'-Omsg123XYZ',titel:'Alt'}],
      [{messageId:'-Omsg123XYZ',titel:'Neu'}],
      [],
    ]);
    expect(fake.counts.announcements).toBe(1);
  });
});

it('delivers an initial catalog once instead of broadcasting the growing collection for every child',()=>{const f=fakeAdapter(),s=new FirebaseGemeindeService(f.adapter),seen:any[]=[];s.subscribeEvents(v=>seen.push(v));for(let i=0;i<1000;i++)f.emit('veranstaltungen','added',String(i),{titel:'Termin',payload:'x'.repeat(1000)});expect(seen).toHaveLength(0);f.sync('veranstaltungen',Array.from({length:1000},(_,i)=>String(i)));expect(seen).toHaveLength(1);expect(seen[0]).toHaveLength(1000);s.dispose()});
it('coalesces a live burst and reports deletions within one frame',async()=>{vi.useFakeTimers();const f=fakeAdapter(),s=new FirebaseGemeindeService(f.adapter),seen:any[]=[];s.subscribeEvents(v=>seen.push(v));f.sync('veranstaltungen',[]);seen.length=0;for(let i=0;i<100;i++)f.emit('veranstaltungen','added',String(i),{titel:'Termin'});f.emit('veranstaltungen','removed','0');expect(seen).toHaveLength(0);await vi.advanceTimersByTimeAsync(20);expect(seen).toHaveLength(1);expect(seen[0]).toHaveLength(99);s.dispose();vi.useRealTimers()});
it('loads valid cached records while online synchronization is still pending',async()=>{const f=fakeAdapter(),seen:any[]=[];const s=new FirebaseGemeindeService(f.adapter,{read:async()=>({mode:'offline-cache',updatedAt:123,events:[{eventKey:'cached',titel:'Gespeichert'}],rooms:[],announcements:[]}),write:async()=>{}} as any);s.subscribeEvents(v=>seen.push(v));s.subscribeConnection(()=>{});await Promise.resolve();await Promise.resolve();expect(seen.at(-1)?.[0].eventKey).toBe('cached');f.sync('veranstaltungen',[]);expect(seen.at(-1)).toEqual([]);s.dispose()});
it('never lets an older asynchronous cache read overwrite newer online connection status',async()=>{let finish!:(v:any)=>void,connection!:(v:boolean)=>void;const f=fakeAdapter(),seen:any[]=[];const s=new FirebaseGemeindeService({...f.adapter,watchConnection:fn=>{connection=fn;fn(false);return()=>{}}},{read:()=>new Promise(resolve=>finish=resolve),write:async()=>{}} as any);s.subscribeConnection(v=>seen.push(v));connection(true);finish({mode:'offline-cache',updatedAt:100,events:[],rooms:[],announcements:[]});await Promise.resolve();await Promise.resolve();expect(seen.at(-1)).toMatchObject({connected:true,mode:'online'});s.dispose()});

it('keeps cached records valid through their actual end today rather than expiring them at midnight',async()=>{vi.setSystemTime(new Date('2026-12-05T10:00:00'));const checked:boolean[]=[],f=fakeAdapter(),s=new FirebaseGemeindeService(f.adapter,{read:async(valid:(r:any)=>boolean)=>{checked.push(valid({messageId:'today',giltBis:'2026-12-05'}),valid({eventKey:'today',ende_datum:'2026-12-05',ende_uhrzeit:'12:00'}),valid({eventKey:'ended',ende_datum:'2026-12-05',ende_uhrzeit:'09:00'}));return{mode:'empty',events:[],rooms:[],announcements:[]}},write:async()=>{}} as any);s.subscribeConnection(()=>{});await Promise.resolve();expect(checked).toEqual([true,true,false]);s.dispose()});
it('does not resurrect cached records after an authoritative empty snapshot has arrived',async()=>{let finish!:(v:any)=>void;const f=fakeAdapter(),seen:any[]=[],s=new FirebaseGemeindeService(f.adapter,{read:()=>new Promise(resolve=>finish=resolve),write:async()=>{}} as any);s.subscribeEvents(v=>seen.push(v));s.subscribeConnection(()=>{});f.sync('veranstaltungen',[]);finish({mode:'offline-cache',updatedAt:1,events:[{eventKey:'deleted'}],rooms:[],announcements:[]});await Promise.resolve();await Promise.resolve();expect(seen).toEqual([[]]);s.dispose()});
it('preserves fresh child values when the initial disk cache completes later',async()=>{let finish!:(v:any)=>void;const f=fakeAdapter(),seen:any[]=[],s=new FirebaseGemeindeService(f.adapter,{read:()=>new Promise(resolve=>finish=resolve),write:async()=>{}} as any);s.subscribeEvents(v=>seen.push(v));s.subscribeConnection(()=>{});f.emit('veranstaltungen','added','a',{titel:'Neu'});finish({mode:'offline-cache',updatedAt:1,events:[{eventKey:'a',titel:'Alt'},{eventKey:'b',titel:'Gespeichert'}],rooms:[],announcements:[]});await Promise.resolve();await Promise.resolve();expect(seen.at(-1)).toEqual([{eventKey:'a',titel:'Neu'},{eventKey:'b',titel:'Gespeichert'}]);f.sync('veranstaltungen',['a']);expect(seen.at(-1)).toEqual([{eventKey:'a',titel:'Neu'}]);s.dispose()});
it('persists a complete burst once and cancels outstanding delivery when disposed',async()=>{const f=fakeAdapter(),write=vi.fn(async(_value:{events:unknown[]})=>{}),s=new FirebaseGemeindeService(f.adapter,{write,read:async()=>({mode:'empty',events:[],rooms:[],announcements:[]})} as any),seen=vi.fn();s.subscribeConnection(()=>{});s.subscribeEvents(seen);s.subscribeRooms(()=>{});s.subscribeAnnouncements(()=>{});f.sync('veranstaltungen',[]);f.sync('rooms',[]);f.sync('meldungen',[]);for(let i=0;i<100;i++)f.emit('veranstaltungen','added',String(i),{titel:'Neu'});await vi.advanceTimersByTimeAsync(70);expect(write).toHaveBeenCalledOnce();expect(write.mock.calls[0][0].events).toHaveLength(100);f.emit('veranstaltungen','removed','0');const n=seen.mock.calls.length;s.dispose();await vi.advanceTimersByTimeAsync(70);expect(seen).toHaveBeenCalledTimes(n)});

it('retains the synchronized freshness time when connection observation starts after the catalogs',()=>{vi.setSystemTime(1500);const f=fakeAdapter(),s=new FirebaseGemeindeService(f.adapter),seen:any[]=[];s.subscribeEvents(()=>{});s.subscribeRooms(()=>{});s.subscribeAnnouncements(()=>{});f.sync('veranstaltungen',[]);f.sync('rooms',[]);f.sync('meldungen',[]);s.subscribeConnection(v=>seen.push(v));expect(seen.at(-1)).toMatchObject({connected:true,updatedAt:1500,loaded:{events:true,rooms:true,announcements:true}});s.dispose()});
it('delivers local test events with the real ones, updates them only locally and never writes them to Firebase',async()=>{
  const fake=fakeAdapter(),updates:unknown[]=[];fake.adapter.updateEvent=async(key,patch)=>{updates.push([key,patch])};
  const service=new FirebaseGemeindeService(fake.adapter),seen:any[][]=[];service.subscribeEvents(values=>seen.push([...values]));fake.sync('veranstaltungen',[]);
  fake.emit('veranstaltungen','added','real',{titel:'Echt'});service.setLocalTestEvents([{eventKey:'gdr-local-test-gottesdienst',titel:'Test'} as any]);vi.advanceTimersByTime(20);
  expect(seen.at(-1)!.map(event=>event.titel)).toEqual(['Echt','Test']);
  await service.updateEvent('gdr-local-test-gottesdienst',{Verspaetungsminuten:10});vi.advanceTimersByTime(20);
  expect(updates).toEqual([]);expect(seen.at(-1)!.find(event=>event.titel==='Test').Verspaetungsminuten).toBe(10);
  service.setLocalTestEvents([]);vi.advanceTimersByTime(20);expect(seen.at(-1)!.map(event=>event.titel)).toEqual(['Echt']);
 });
