import {describe,it,expect} from 'vitest';
import {buildSermonSlots,expectedSermonDates,sermonSettings,nextSermonRefreshAt} from './sermons';
const now=Date.parse('2026-11-29T13:00:00+01:00');
const publicSermon={title:'Hoffnung',date:'2026-11-22',type:'predigt',status:'published'};
describe('public sermon projection',()=>{
 it('defaults absent access to public and reads legacy fields, speakers and multiple series',()=>{
  const [slot]=buildSermonSlots({a:{...publicSermon,title:undefined,titel:'Gnade',datum:'2026-11-22',prediger:[{first:'Anna',middle:'Maria',last:'Muster',extra:'Dr.',photo:'javascript:bad'},{first:'Paul',last:'Beispiel',photo:'https://example.org/p.jpg'}],bibelstelle:'Johannes 3,16',series:[{id:'s',position:2},{id:'t',position:3}]}},{s:{title:'Glaube',plannedCount:5},t:{name:'Hoffnung',plannedCount:6,plannedCountUncertain:true}},now,1);
  expect(slot.sermon).toMatchObject({title:'Gnade',speakers:'Anna Maria Muster Dr., Paul Beispiel',passage:'Johannes 3,16',series:['Glaube · 2/5','Hoffnung · 3/(6)'],isNew:true});
  expect(slot.sermon?.photos).toEqual(['https://example.org/p.jpg']);
 });
 it.each([{status:'draft'},{withheld:true},{access:{mode:'private'}},{type:'meeting'},{title:' '},{scheduledPublishAt:'2026-12-01'},{access:{expiresAt:'2026-11-28'}},{publishAt:'invalid'},{access:{expiresAt:'invalid'}},{scheduledPublishAt:'',publishAt:'2026-12-01'},{access:{expiresAt:''},expiresAt:'2026-11-28'}])('never exposes private details for %j',patch=>{
  const result=buildSermonSlots({secret:{...publicSermon,...patch,prediger:[{first:'Geheim'}],bibelstelle:'intern',series:[{id:'s'}]}},{s:{title:'Vertraulich'}},now,1);
  expect(result).toEqual([{date:'2026-11-22',sermon:null}]);expect(JSON.stringify(result)).not.toMatch(/Geheim|intern|Vertraulich|Hoffnung/);
 });
 it('chooses the newest public record per expected date and badges only the newest public sermon',()=>{
  const slots=buildSermonSlots({a:{...publicSermon,updatedAt:1000},b:{...publicSermon,title:'Neuere Fassung',updatedAt:2000},c:{...publicSermon,date:'2026-11-15'},secret:{...publicSermon,title:'Privat',updatedAt:3000,status:'draft'}},{},now,2);
  expect(slots[0].sermon?.title).toBe('Neuere Fassung');expect(slots[0].sermon?.isNew).toBe(true);expect(slots[1].sermon?.isNew).toBe(false);
 });
 it('supports unknown series totals and numeric object collections',()=>{
  const result=buildSermonSlots({a:{...publicSermon,prediger:{0:{first:'Eva'}},series:{0:{id:'s',position:2},1:{id:'t'}}}},{s:{titel:'Reihe',plannedCount:5,plannedCountUnknown:true},t:{name:'Andere Reihe'}},now,1);
  expect(result[0].sermon).toMatchObject({speakers:'Eva',series:['Reihe · Folge 2','Andere Reihe']});
 });
 it('expires exactly at the boundary, and marks no old sermon new',()=>{
  const record={...publicSermon,access:{mode:'public',expiresAt:now}};
  expect(buildSermonSlots({a:record},{},now,1)[0].sermon).toBeNull();
  expect(buildSermonSlots({a:publicSermon},{},now+15*86400000,4).some(s=>s.sermon?.isNew)).toBe(false);
  expect(nextSermonRefreshAt({a:{publishAt:now+100}},now)).toBe(now+100);
 });
 it('interprets offset-free publication times in Berlin, not the host timezone',()=>{
  const time=Date.parse('2026-11-29T09:00:00Z'),record={...publicSermon,publishAt:'2026-11-29T10:00'};
  expect(buildSermonSlots({a:record},{},time-1,1)[0].sermon).toBeNull();
  expect(buildSermonSlots({a:record},{},time,1)[0].sermon?.title).toBe('Hoffnung');
 });
 it('accepts the live database zero sentinel for unscheduled publication and no expiry',()=>{
  expect(buildSermonSlots({a:{...publicSermon,access:{mode:'public',expiresAt:0},scheduledPublishAt:0}},{},now,1)[0].sermon?.title).toBe('Hoffnung');
 });
 it('supports existing bibleData references and the explicit no-passage flag',()=>{
  const bibleData={items:[{bookDisplay:'1. Mose',chapter:22,verseStart:1,verseEnd:14},{bookDisplay:'Johannes',chapter:3,verseStart:16,followingVerses:true}],none:false};
  expect(buildSermonSlots({a:{...publicSermon,bibleData}},{},now,1)[0].sermon?.passage).toBe('1. Mose 22,1–14; Johannes 3,16 ff.');
  expect(buildSermonSlots({a:{...publicSermon,bibleData:{...bibleData,none:true},bibleFreeText:'Alter Text'}},{},now,1)[0].sermon?.passage).toBe('');
 });
});
describe('expected sermon calendar and settings',()=>{
 it('uses Berlin 13:30 independently of host timezone and includes Christmas Eve',()=>{
  expect(expectedSermonDates(Date.parse('2026-11-29T12:29:59Z'),1)).toEqual(['2026-11-22']);
  expect(expectedSermonDates(Date.parse('2026-11-29T12:30:00Z'),1)).toEqual(['2026-11-29']);
  expect(expectedSermonDates(Date.parse('2026-12-24T13:00:00Z'),2)).toEqual(['2026-12-24','2026-12-20']);
  expect(expectedSermonDates(Date.parse('2026-03-29T11:30:00Z'),1)).toEqual(['2026-03-29']);
 });
 it('bounds per-element settings',()=>{
  expect(sermonSettings({})).toEqual({layout:'single',count:4});
  expect(sermonSettings({sermonLayout:'overview',sermonCount:999})).toEqual({layout:'overview',count:12});
 });
});
import {sermonPreacherDisplayName} from './sermons';
it('names the preacher as "Nachname, Vorname" for recording files',()=>{
 expect(sermonPreacherDisplayName({a:{type:'predigt',date:'2026-12-07',prediger:{p1:{first:'Anna',last:'Müller'}}}},'2026-12-07')).toBe('Müller, Anna');
 expect(sermonPreacherDisplayName({a:{type:'predigt',date:'2026-12-07',prediger:'Hans Peter Schmidt'}},'2026-12-07')).toBe('Schmidt, Hans Peter');
 expect(sermonPreacherDisplayName({a:{type:'predigt',date:'2026-12-08',prediger:'X Y'}},'2026-12-07')).toBeUndefined();
});
