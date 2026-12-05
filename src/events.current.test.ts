import {afterEach,expect,it,vi} from 'vitest';
afterEach(()=>{delete window.desktop;vi.resetModules()});
it('lists current and upcoming effective events, including overnight activity and delayed starts, without past events',async()=>{
 vi.resetModules();const base={start_datum:'2026-12-05',start_uhrzeit:'09:00',ende_datum:'2026-12-05',ende_uhrzeit:'10:00',titel:'Termin'};
 const rows=[{...base,eventKey:'past'},{...base,eventKey:'running',ende_uhrzeit:'12:00'},{...base,eventKey:'overnight',start_datum:'2026-12-04',ende_uhrzeit:'12:00'},{...base,eventKey:'delayed',Verspaetungsanfangsuhrzeit:'12:00',Verspaetungsenduhrzeit:'13:00'},{...base,eventKey:'future',start_datum:'2026-12-06',ende_datum:'2026-12-06'},{...base,eventKey:'hidden',sichtbar:false},{...base,eventKey:'cancelled',cancelled:true}];
 window.desktop={community:{start:async()=>{},onEvents:(cb:(v:unknown)=>void)=>{queueMicrotask(()=>cb(rows));return()=>{}},onRooms:()=>()=>{}}} as any;
 const {listChurchEvents}=await import('./events');expect((await listChurchEvents(new Date('2026-12-05T11:00:00'))).map(e=>e.eventKey).sort()).toEqual(['running','overnight','delayed','future'].sort());
});
