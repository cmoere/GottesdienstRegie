import {render,cleanup} from '@testing-library/react';
import {afterEach,it,expect} from 'vitest';
import {PostProgramRoomNoticeView} from './PostProgramRoomNotice';
afterEach(cleanup);
it('marks cancelled test rows like the event slide, without status words behind the title',()=>{
 const {getAllByText,queryByText}=render(<PostProgramRoomNoticeView snapshot={{sessionId:1,headerColor:'#608F9A',page:0,pageCount:1,notice:{type:'next-events',events:[{id:'a',title:'Test (Beispieldaten)',room:'Saal',start:'2026-10-10T10:00:00Z',status:'cancelled'},{id:'b',title:'Test 2',room:'Saal',start:'2026-10-10T10:05:00Z',status:'delayed'}]}}}/>);
 expect(getAllByText('Entfällt').length).toBeGreaterThan(0);expect(document.querySelector('.post-program-cancelled')).toBeNull();expect(queryByText(/· Fällt aus|Verspätung \(|Raum geändert/)).toBeNull();
});
it('shows column labels and keeps long titles intact without images',()=>{
 const title='Sehr lange Veranstaltung '.repeat(20);
 const {container,getByText}=render(<PostProgramRoomNoticeView snapshot={{sessionId:1,headerColor:'#608F9A',page:0,pageCount:1,notice:{type:'next-events',events:[{id:'a',title,room:'Gemeindesaal',start:'2026-10-10T10:00:00Z'}]}}}/>);
 for(const label of ['Datum','Uhrzeit','Veranstaltung','Raum'])expect(getByText(label)).toBeInTheDocument();
 expect(container.querySelector('.post-program-row .post-program-title')?.textContent).toBe(title);
 expect(container.querySelectorAll('img')).toHaveLength(0);
});
it('renders the exact leave sentence in the colored header bar',()=>{
 const {container,getByText}=render(<PostProgramRoomNoticeView snapshot={{sessionId:1,headerColor:'#608F9A',page:0,pageCount:1,notice:{type:'leave-room',text:'Wir bitten alle Besucher, den Raum zu verlassen.'}}}/>);
 expect(getByText('Wir bitten alle Besucher, den Raum zu verlassen.')).toBeInTheDocument();expect(container.querySelector('header')?.textContent).toBe('Wir bitten alle Besucher, den Raum zu verlassen.');expect(container.querySelector('.ui-icon')).toBeNull();
 expect(container.querySelector('header')).toHaveStyle({background:'#608F9A'});
});
it('shows the plain title like the event slide, without a status suffix',()=>{
 render(<PostProgramRoomNoticeView snapshot={{sessionId:1,headerColor:'#699F3E',page:0,pageCount:1,notice:{type:'next-events',events:[{id:'a',title:'Chorprobe',start:'2030-01-01T18:00:00+01:00',room:'Saal',status:'cancelled',cancelled:true},{id:'b',title:'Hauskreis',start:'2030-01-01T19:00:00+01:00',plannedStart:'2030-01-01T18:30:00+01:00',room:'Saal',status:'delayed'}]}} as never}/>);
 expect(document.body.textContent).not.toMatch(/· Fällt aus|· Verspätung/);
 expect(document.body.textContent).toContain('Chorprobe');expect(document.body.textContent).toContain('Hauskreis');
});
