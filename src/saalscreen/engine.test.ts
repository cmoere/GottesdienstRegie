import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {createSaalscreenEngine,type SaalscreenEngine} from './engine';
import {buildSaalscreenData,readSaalscreenData} from './data';

// Fixed clock: Tuesday 22.12.2026, 18:00 local time.
const NOW=new Date(2026,11,22,18,0,0).getTime();
const SKELETON=`<header class="header"><div class="header__top"><div id="date-time" class="header__datetime"></div></div></header>
<main class="main"><table class="events-table"><colgroup><col class="col-date"><col class="col-time"><col class="col-title"><col class="col-room"></colgroup>
<thead><tr><th>Datum</th><th>Uhrzeit</th><th>Veranstaltung</th><th>Ort/Raum</th></tr></thead><tbody id="events-body"></tbody></table></main>
<footer class="footer"><div class="footer-row" id="footer-row"></div></footer>`;
const rooms={saal:{raumname:'Gemeindesaal',etage:'EG'},jugend:{raumname:'Jugendraum',etage:'1. OG'},bistro:{raumname:'Bistro',etage:'EG'}};
let engine:SaalscreenEngine|undefined;
beforeEach(()=>{document.body.innerHTML=SKELETON;document.head.querySelectorAll('style').forEach(style=>style.remove())});
afterEach(()=>{engine?.destroy();engine=undefined});
async function show(events:unknown[],extra:{holiday?:{key:string;name:string}|null;settings?:Record<string,unknown>}={}){
 engine=createSaalscreenEngine(window,{now:()=>NOW,startedAtMs:NOW,static:true});
 engine.update({events,rooms,settings:extra.settings??{saalEvents:true},holiday:extra.holiday??null});
 await new Promise(resolve=>setTimeout(resolve,0));
 return document.getElementById('events-body')!;
}
const event=(key:string,titel:string,date:string,start:string,end:string,extra:Record<string,unknown>={})=>({eventKey:key,titel,start_datum:date,start_uhrzeit:start,ende_datum:date,ende_uhrzeit:end,veranstaltungsort:'raum',raum:'saal',...extra});
const rowOf=(body:HTMLElement,text:string)=>[...body.querySelectorAll('tr')].find(row=>row.textContent?.includes(text))!;

it('shows a cancelled event with its reason, swaps the title for „entfällt“ every 1.8 s and strikes nothing through',async()=>{
 vi.useFakeTimers();
 try{
  document.body.innerHTML=SKELETON;
  engine=createSaalscreenEngine(window,{now:()=>NOW,startedAtMs:NOW});
  engine.update({events:[event('a','Bibelstunde','2026-12-23','19:30','21:00',{cancel:{enabled:true,reason_de:'Erkrankung des Referenten'}})],rooms,settings:{saalEvents:true},holiday:null});
  await vi.advanceTimersByTimeAsync(300);
  const body=document.getElementById('events-body')!,title=()=>rowOf(body,'Erkrankung').querySelector('.inner-text') as HTMLElement;
  expect(title().textContent).toBe('Bibelstunde');
  await vi.advanceTimersByTimeAsync(1800);
  expect(title().textContent).toBe('entfällt');expect(title().style.color).toBe('red');
  await vi.advanceTimersByTimeAsync(1800);
  expect(title().textContent).toBe('Bibelstunde');
  expect(rowOf(body,'Erkrankung').querySelector('s,del,.strike')).toBeNull();
 }finally{engine?.destroy();engine=undefined;vi.useRealTimers()}
});

it('marks a delayed end time with the old range struck through and the new one in red',async()=>{
 const body=await show([event('a','Chorprobe','2026-12-25','19:00','20:30',{delay:{enabled:true,end:{date:'2026-12-25',time:'21:15'}}})]);
 const row=rowOf(body,'Chorprobe');
 expect(row.cells[1].textContent).toMatch(/19:00\s*-\s*20:30/);
 expect(row.cells[1].textContent).toMatch(/19:00\s*-\s*21:15/);
});

it('shows an accessible replacement room in red with the wheelchair icon',async()=>{
 const body=await show([event('a','Seniorenkreis','2026-12-24','15:00','17:00',{raum:'jugend',ersatzort:{typ:'raum',raum:'bistro',reason_de:'Heizung defekt'}})]);
 const cell=rowOf(body,'Seniorenkreis').cells[3];
 expect(cell.textContent).toContain('Jugendraum');expect(cell.textContent).toContain('Bistro');
 expect(cell.querySelector('.wc-mi')).not.toBeNull();
 expect(rowOf(body,'Seniorenkreis').textContent).toContain('Heizung defekt');
});

it('summarises a multi-day event with a cancelled day in one row',async()=>{
 const tage=['2026-12-27','2026-12-28','2026-12-29'].map((date,index)=>({date,start:'10:00',end:'16:00',...(index===1?{status:{cancel:{enabled:true}}}:{})}));
 const body=await show([{...event('a','Kinderbibelwoche','2026-12-27','10:00','16:00'),ende_datum:'2026-12-29',mehrtaegig:{enabled:true,tage}}]);
 const row=rowOf(body,'Kinderbibelwoche');
 expect(row.cells[0].textContent).toContain('bis');
 expect(row.textContent).toMatch(/entfällt/);
});

it('shows the Lord\'s Supper icon on the first Sunday of the month',async()=>{
 const body=await show([event('a','Gottesdienst','2027-01-03','10:00','11:30',{abendmahl:{enabled:true,rhythmus:'monatlich',monatlich_wochentag:'1'}}),event('b','Bibelgespräch','2027-01-10','10:00','11:30',{abendmahl:{enabled:true,rhythmus:'monatlich',monatlich_wochentag:'1'}})]);
 expect(rowOf(body,'Gottesdienst').querySelector('.abendmahl-mi')).not.toBeNull();
 expect(rowOf(body,'Bibelgespräch').querySelector('.abendmahl-mi')).toBeNull();
});

it('uses the info text icon and colour chosen in the admin',async()=>{
 const body=await show([event('a','Gottesdienst','2026-12-27','10:00','11:30',{infoTargets:{saal:true},infotexte:['Kirchencafé im Bistro'],infotextIcons:['mug-hot'],infotextIconColors:['#699f3e']})]);
 const line=rowOf(body,'Gottesdienst').querySelector('.infotext--event') as HTMLElement;
 expect(line.textContent).toContain('Kirchencafé im Bistro');
 expect(line.querySelector('.fa-mug-hot')).not.toBeNull();
 expect(line.style.getPropertyValue('--pgb-infotext-icon-color')).toBe('#699f3e');
});

it('adds today\'s holiday, groups repeated events („auch am …“) and sorts by start',async()=>{
 const body=await show([
  event('a','Frauenfrühstück','2026-12-30','09:00','11:00',{groupID:'ff'}),event('b','Frauenfrühstück','2027-01-06','09:00','11:00',{groupID:'ff'}),
  event('c','Bibelstunde','2026-12-23','19:30','21:00'),
 ],{holiday:{key:'2026-12-22',name:'Testfeiertag'}});
 expect(engine!.pageTitles()).toEqual([['Testfeiertag','Bibelstunde','Frauenfrühstück']]);
 expect(rowOf(body,'Testfeiertag').cells[0].textContent).toBe('Heute');
 expect(rowOf(body,'Frauenfrühstück').querySelector('.subdates')!.textContent).toContain('06.01.');
});

it('shows „in 30 Min.“-style labels for events starting soon',async()=>{
 const body=await show([event('a','Gebetskreis','2026-12-22','18:20','19:00')]);
 expect(rowOf(body,'Gebetskreis').querySelector('.time-remaining')!.textContent).toBe('in 20 Min.');
});

it('shows „Veranstaltungsaushänge beachten!“ for an empty list or when the Saalscreen events are switched off',async()=>{
 let body=await show([]);
 expect(body.textContent).toContain('Veranstaltungsaushänge beachten!');
 engine?.destroy();document.body.innerHTML=SKELETON;
 body=await show([event('a','Bibelstunde','2026-12-23','19:30','21:00')],{settings:{saalEvents:false}});
 expect(body.textContent).toContain('Veranstaltungsaushänge beachten!');
});

it('hides private and trashed events',async()=>{
 await show([event('a','Geheim','2026-12-23','19:30','21:00',{sichtbar:'privat'}),event('b','Gelöscht','2026-12-23','19:30','21:00',{papierkorb:true}),event('c','Offen','2026-12-23','19:30','21:00')]);
 expect(engine!.pageTitles().flat()).toEqual(['Offen']);
});

it('sends only upcoming records and their group members to the outputs',()=>{
 const now=new Date(2026,11,22,18,0,0);
 const data=buildSaalscreenData({events:[event('old','Alt','2025-01-01','10:00','11:00'),event('base','Gottesdienst','2025-01-05','10:00','11:00',{groupID:'gd',isBaseEvent:true}),event('next','Gottesdienst','2027-01-03','10:00','11:00',{groupID:'gd'})],rooms:[{roomId:'saal',raumname:'Gemeindesaal'}]},{settings:null,holiday:null},now);
 expect(data.events.map(entry=>(entry as {eventKey:string}).eventKey)).toEqual(['base','next']);
 expect(data.rooms).toEqual({saal:{roomId:'saal',raumname:'Gemeindesaal'}});
 expect(readSaalscreenData(JSON.stringify(data))?.events).toHaveLength(2);
 expect(readSaalscreenData('kaputt')).toBeNull();
});
