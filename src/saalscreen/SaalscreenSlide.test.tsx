import {cleanup,render} from '@testing-library/react';
import {afterEach,expect,it} from 'vitest';
import {SlideRenderer} from '../SlideRenderer';
import type {Slide,SlideElement} from '../store';

afterEach(cleanup);
const slide=(loopType:string):Slide=>{
 const element:SlideElement={id:'events',type:'loop',name:'Veranstaltungen',x:0,y:0,width:1920,height:1080,rotation:0,opacity:1,locked:false,visible:true,zIndex:0,properties:{loopType,eventDesign:'table',saalscreenJson:JSON.stringify({events:[{eventKey:'a',titel:'Bibelstunde',start_datum:'2099-01-07',start_uhrzeit:'19:30',ende_datum:'2099-01-07',ende_uhrzeit:'21:00',veranstaltungsort:'raum',raum:'saal'}],rooms:{saal:{raumname:'Gemeindesaal',etage:'EG'}}}),eventStartedAtMs:Date.now()}};
 return {id:'s',itemId:'i',order:0,enabled:true,title:'',body:'',background:'#fff',transition:'none',transitionDuration:0,notes:'',elements:[element]};
};
it('renders „Veranstaltungen“ as the Saalscreen in a script-free sandboxed frame',()=>{
 const {container}=render(<SlideRenderer slide={slide('event')} mode="live"/>);
 const frame=container.querySelector('iframe[title="Saalscreen"]') as HTMLIFrameElement;
 expect(frame).not.toBeNull();
 expect(frame.getAttribute('sandbox')).toBe('allow-same-origin');
 const doc=frame.contentDocument!;
 expect(doc.querySelector('.events-table thead')!.textContent).toMatch(/Datum.*Uhrzeit.*Veranstaltung.*Ort\/Raum/s);
 expect(doc.querySelector('#durchsage-live-icon,.header__ticker,#ad-container')).toBeNull();
 // messages run in the app's own message band below the slide, never inside it
 expect((doc.getElementById('meldung-banner-footer') as HTMLElement).hidden).toBe(true);expect((doc.getElementById('meldung-banner-extra') as HTMLElement).hidden).toBe(true);
});
it('shows „Nächste Termine“ as the Saalscreen too, but keeps „Heute“ on its own layout',()=>{
 const {container}=render(<SlideRenderer slide={slide('nextEvents')} mode="live"/>);
 expect(container.querySelector('iframe[title="Saalscreen"]')).not.toBeNull();
 cleanup();
 const other=render(<SlideRenderer slide={slide('today')} mode="live"/>);
 expect(other.container.querySelector('iframe[title="Saalscreen"]')).toBeNull();
});

it('shows the room notice rows like the Saalscreen in the notice look (black, white, coloured header)',async()=>{
 const {PostProgramRoomNoticeView}=await import('../PostProgramRoomNotice');
 const start=new Date(Date.now()+20*60000).toISOString(),end=new Date(Date.now()+80*60000).toISOString();
 const {container}=render(<PostProgramRoomNoticeView snapshot={{sessionId:1,headerColor:'#608F9A',page:0,pageCount:1,startedAtMs:Date.now(),notice:{type:'next-events',events:[{id:'a',title:'Jugendkreis',start,end,room:'Bistro',status:'room-changed',plannedRoom:'Jugendraum'}]}}}/>);
 const doc=(container.querySelector('iframe[title="Saalscreen"]') as HTMLIFrameElement).contentDocument!;
 expect(doc.body.classList.contains('room-notice')).toBe(true);
 const header=doc.querySelector('.notice-header') as HTMLElement;
 expect(header.textContent).toContain('Ihre nächsten Veranstaltungen');expect(header.style.background).toMatch(/96, 143, 154|#608f9a/i);
 expect(doc.querySelector('.events-table thead')!.textContent).toContain('Raum');
 await new Promise(resolve=>setTimeout(resolve,300));
 const row=[...doc.querySelectorAll('#events-body tr')].find(entry=>entry.textContent?.includes('Jugendkreis'))!;
 expect(row.textContent).toContain('Jugendraum');expect(row.querySelector('.replacement')?.textContent).toContain('Bistro');
});
it('keeps „Raum verlassen“ as before',async()=>{
 const {PostProgramRoomNoticeView}=await import('../PostProgramRoomNotice');
 const {container}=render(<PostProgramRoomNoticeView snapshot={{sessionId:1,headerColor:'#608F9A',page:0,pageCount:1,notice:{type:'leave-room',text:'Wir bitten alle Besucher, den Raum zu verlassen.'}}}/>);
 expect(container.querySelector('iframe')).toBeNull();expect(container.textContent).toContain('Raum zu verlassen');
});

it('sizes the Saalscreen page to its frame, so a frame shortened by delay notice or message band paginates for the visible height',()=>{
 const {container}=render(<SlideRenderer slide={slide('event')} mode="live"/>);
 const doc=(container.querySelector('iframe[title="Saalscreen"]') as HTMLIFrameElement).contentDocument!;
 const css=[...doc.querySelectorAll('style')].map(style=>style.textContent).join('\n');
 expect(css).toContain('html,body{width:100%;height:100%;overflow:hidden}');
 expect(css).not.toMatch(/html,body\{width:\d+px;height:\d+px/);
});
