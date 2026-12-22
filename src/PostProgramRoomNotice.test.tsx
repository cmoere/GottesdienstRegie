import {render,cleanup} from '@testing-library/react';
import {afterEach,it,expect,vi} from 'vitest';
import {PostProgramRoomNoticeView} from './PostProgramRoomNotice';
afterEach(cleanup);
it('renders the exact leave sentence in the colored header bar',()=>{
 const {container,getByText}=render(<PostProgramRoomNoticeView snapshot={{sessionId:1,headerColor:'#608F9A',page:0,pageCount:1,notice:{type:'leave-room',text:'Wir bitten alle Besucher, den Raum zu verlassen.'}}}/>);
 expect(getByText('Wir bitten alle Besucher, den Raum zu verlassen.')).toBeInTheDocument();expect(container.querySelector('header')?.textContent).toBe('Wir bitten alle Besucher, den Raum zu verlassen.');expect(container.querySelector('.ui-icon')).toBeNull();
 expect(container.querySelector('header')).toHaveStyle({background:'#608F9A'});
});
const future=(minutes:number)=>new Date(Date.now()+minutes*60000).toISOString();
function noticeDoc(container:HTMLElement){return (container.querySelector('iframe[title="Saalscreen"]') as HTMLIFrameElement).contentDocument!}
it('shows the next events with Saalscreen rows on one page: columns, full title, no status words and no cancelled events',async()=>{
 vi.useFakeTimers({toFake:['setTimeout','setInterval','clearTimeout','clearInterval']});
 try{
  const title='Sehr lange Veranstaltung '.repeat(8).trim();
  const {container}=render(<PostProgramRoomNoticeView snapshot={{sessionId:1,headerColor:'#699F3E',page:0,pageCount:1,startedAtMs:Date.now(),notice:{type:'next-events',events:[{id:'a',title:'Chorprobe',start:future(20),end:future(80),room:'Saal',status:'cancelled',cancelled:true},{id:'b',title,start:future(40),end:future(90),room:'Gemeindesaal'}]}}}/>);
  await vi.advanceTimersByTimeAsync(300);
  const doc=noticeDoc(container);
  expect(doc.querySelector('thead')!.textContent).toMatch(/Datum.*Uhrzeit.*Veranstaltung.*Raum/s);
  expect(doc.body.textContent).toContain(title);
  expect(doc.body.textContent).not.toMatch(/· Fällt aus|· Verspätung|Raum geändert/);
  await vi.advanceTimersByTimeAsync(1800);
  expect(doc.body.textContent).not.toContain('Chorprobe');expect(doc.body.textContent).not.toContain('entfällt');
  expect((doc.querySelector('.footer') as HTMLElement|null)?.textContent??'').not.toContain('Nächste Seite');
 }finally{cleanup();vi.useRealTimers()}
});
