import {describe,expect,it} from 'vitest';
import {communionByEvent,encodeCommunionGroupId,germanWeekdayDate,readCommunionRule,ruleSelects} from './communion';
const sunday=(day:string,extra:Record<string,unknown>={})=>({eventKey:'e'+day,titel:'Gottesdienst',gottesdienst:true,groupID:'G',start_datum:day,start_uhrzeit:'10:30',...extra});
const monthly={enabled:true,rhythmus:'monatlich',monatlich_wochentag:'erster',monatlich_wochentag_explizit:true,regel_anker_datum:'2026-11-01',beenden_ab:'',intervall_zahl:'',intervall_einheit:'',entfaellt:false,hinweis:''};
const series=['2026-11-01','2026-11-08','2026-11-15','2026-11-22','2026-11-29','2026-12-06','2026-12-13','2026-12-20','2026-12-27','2027-01-03'];
describe('Lord\'s Supper rules',()=>{
 it('plans the first Sunday of every month from the carrier rule, only on existing events',()=>{
  const events=series.map((day,index)=>sunday(day,index===0?{abendmahlRuleCarrier:true,abendmahl_serienregel:monthly}:{}));
  const result=communionByEvent(events);
  expect([...result.keys()]).toEqual(['e2026-11-01','e2026-12-06','e2027-01-03']);
  expect(result.get('e2026-12-06')).toEqual({state:'scheduled'});
 });
 it('applies cancellations, moves and make-up dates before the rule, and a cancelled service cancels the Lord\'s Supper',()=>{
  const events=series.map((day,index)=>sunday(day,{
   ...(index===0?{abendmahlRuleCarrier:true,abendmahl_serienregel:monthly}:{}),
   ...(day==='2026-12-06'?{abendmahl_ausnahme:{entfaellt:false,verschoben:true,verschoben_auf:'2026-12-13',nachgeholt:false,nachgeholt_von:''}}:{}),
   ...(day==='2026-11-01'?{abendmahl_ausnahme:{entfaellt:true}}:{}),
   ...(day==='2027-01-03'?{cancelled:true}:{}),
  }));
  const result=communionByEvent(events);
  expect(result.get('e2026-11-01')).toEqual({state:'cancelled'});
  expect(result.get('e2026-12-06')).toEqual({state:'moved',movedTo:'2026-12-13'});
  expect(result.get('e2026-12-13')).toEqual({state:'makeup',makeupFrom:'2026-12-06'});
  expect(result.get('e2027-01-03')).toEqual({state:'cancelled',serviceCancelled:true});
 });
 it('falls back to /abendmahlSerienregeln with the encoded group id and respects beenden_ab',()=>{
  const events=series.map(day=>sunday(day,{groupID:'G.1'}));
  expect(encodeCommunionGroupId('G.1')).toBe('G%2E1');
  const result=communionByEvent(events,{'G%2E1':{rule:{...monthly,beenden_ab:'2027-01-01'}}});
  expect([...result.keys()]).toEqual(['e2026-11-01','e2026-12-06']);
 });
 it('covers last weekday, quarterly, custom weeks, every event and single dates; titles never decide',()=>{
  const rule=(patch:Record<string,unknown>)=>readCommunionRule({...monthly,...patch})!;
  expect(ruleSelects(rule({monatlich_wochentag:'letzter'}),'2026-11-29','')).toBe(true);
  expect(ruleSelects(rule({monatlich_wochentag:'letzter'}),'2026-11-22','')).toBe(false);
  expect(ruleSelects(rule({rhythmus:'quartal'}),'2027-02-07','')).toBe(true);
  expect(ruleSelects(rule({rhythmus:'quartal'}),'2026-12-06','')).toBe(false);
  expect(ruleSelects(rule({rhythmus:'benutzerdefiniert',intervall_zahl:2,intervall_einheit:'wochen'}),'2026-11-15','')).toBe(true);
  expect(ruleSelects(rule({rhythmus:'benutzerdefiniert',intervall_zahl:2,intervall_einheit:'wochen'}),'2026-11-08','')).toBe(false);
  expect(ruleSelects(rule({rhythmus:'jede_veranstaltung'}),'2026-11-22','')).toBe(true);
  expect(ruleSelects(rule({rhythmus:'einmalig'}),'2026-11-01','')).toBe(true);
  expect(ruleSelects(rule({rhythmus:'einmalig'}),'2026-12-06','')).toBe(false);
  expect(communionByEvent([sunday('2026-11-01',{titel:'Abendmahlsgottesdienst',groupID:''})]).size).toBe(0);
  expect(germanWeekdayDate('2020-01-01')).toBe('Mi., 01.01.2020');
 });
});
