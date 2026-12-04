import {describe,it,expect} from 'vitest';
import {parseLosungPayload,losungEndpoint,losungSettings,losungPayloadCurrent,validLosungPayload,nextBerlinLosungBoundary} from './losung';
const now=Date.parse('2026-11-30T12:00:00Z');
const day={success:true,typ:'tag',datum:'2026-11-30',titel:'Tageslosung',text:'Gott ist unsere Zuversicht.',bibelstelle:'Psalm 46,2',uebersetzung:null,quelle:'Nicht anzeigen',quelleUrl:'https://example.org',lehrtext:{text:'Freut euch allezeit.',bibelstelle:'1. Thessalonicher 5,16',uebersetzung:'Lutherbibel 2017'}};
const month={success:true,typ:'monat',jahr:2026,monat:11,text:'Suche Frieden.',bibelstelle:'Psalm 34,15',uebersetzung:'Lutherbibel 2017'};
const year={success:true,jahr:2026,titel:'Jahreslosung 2026',text:'Siehe, ich mache alles neu!',bibelstelle:'Offenbarung 21,5'};
const request=(mode:'tag'|'monat'|'jahr'|'random'|'aktuell',annual:number|null=null)=>({kind:'losung' as const,mode,year:annual,excludeTag:false});
describe('Losungs-API public projection',()=>{
 it('renders actual headings and optional nested teaching text, never sources',()=>{
  const payload=parseLosungPayload(day,request('random'),now);
  expect(payload?.entries[0]).toMatchObject({type:'tag',title:'Tageslosung',translation:'',teaching:{text:'Freut euch allezeit.',reference:'1. Thessalonicher 5,16',translation:'Lutherbibel 2017'}});
  expect(JSON.stringify(payload)).not.toMatch(/quelle|example.org|Nicht anzeigen/);expect(validLosungPayload(payload,'losung:random:current:0')).toBe(true);
 });
 it('infers annual type when the annual endpoint omits typ and supports explicitly selected years',()=>{
  expect(parseLosungPayload(year,request('jahr'),now)?.entries[0].title).toBe('Jahreslosung 2026');
  expect(parseLosungPayload({...year,jahr:2027},request('jahr',2027),now)?.entries[0].title).toBe('Jahreslosung 2027');
  expect(parseLosungPayload({...year,jahr:2025},request('jahr'),now)).toBeNull();
 });
 it('uses the calendar in Berlin, fails closed for stale/unproven daily content and mismatched types',()=>{
  expect(parseLosungPayload({...day,datum:'2026-11-29'},request('tag'),now)).toBeNull();
  expect(parseLosungPayload({...day,datum:undefined,aktualisiert:new Date(now).toISOString()},request('tag'),now)).toBeNull();
  expect(parseLosungPayload(day,request('monat'),now)).toBeNull();
  expect(parseLosungPayload({...month,monat:10},request('monat'),now)).toBeNull();
  expect(parseLosungPayload({...day,success:false},request('tag'),now)).toBeNull();
  expect(parseLosungPayload({...day,text:' '},request('tag'),now)).toBeNull();
 });
 it('selects only available current entries from the aggregate, in day/month/year order',()=>{
  const payload=parseLosungPayload({success:true,tageslosung:day,monatsspruch:month,jahreslosung:year},request('aktuell'),now);
  expect(payload?.entries.map(x=>x.type)).toEqual(['tag','monat','jahr']);expect(payload?.entries[1].title).toBe('Monatsspruch November 2026');
  expect(parseLosungPayload({success:true,tageslosung:{...day,datum:'2020-01-01'},jahreslosung:year},request('aktuell'),now)?.entries.map(x=>x.type)).toEqual(['jahr']);
 });
 it('expires at the next Berlin midnight, including short/long DST days',()=>{
  const p=parseLosungPayload(day,request('tag'),now)!;const end=Date.parse('2026-11-30T23:00:00Z');
  expect(losungPayloadCurrent(p,end-1)).toBe(true);expect(losungPayloadCurrent(p,end)).toBe(false);
  expect(nextBerlinLosungBoundary(Date.parse('2026-03-28T23:00:00Z'))).toBe(Date.parse('2026-03-29T22:00:00Z'));
  expect(nextBerlinLosungBoundary(Date.parse('2026-10-24T22:00:00Z'))).toBe(Date.parse('2026-10-25T23:00:00Z'));
 });
 it('uses only fixed paths and normalizes per-element mode/year/exclusion',()=>{
  expect(losungEndpoint({...request('random'),excludeTag:true})).toBe('/api/random?exclude=tag');
  expect(losungEndpoint(request('jahr',2027))).toBe('/api?jahr=2027');
  expect(losungSettings({losungMode:'aktuell',losungYear:2027,losungExcludeTag:true})).toMatchObject({mode:'aktuell',year:null,excludeTag:false});
 });
 it('rejects injected extra fields at the output boundary',()=>{
  const p=parseLosungPayload(year,request('jahr'),now)!;
  expect(validLosungPayload({...p,quelle:'hidden'},'losung:jahr:current:0')).toBe(false);
  expect(validLosungPayload({...p,entries:[{...p.entries[0],source:'hidden'}]},'losung:jahr:current:0')).toBe(false);
  expect(validLosungPayload({...p,entries:[{...p.entries[0],validUntil:1e300}]},'losung:jahr:current:0')).toBe(false);
 });
});
