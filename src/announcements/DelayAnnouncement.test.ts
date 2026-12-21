import {describe,it,expect} from 'vitest';
import {DelayAnnouncementGate,buildDelayAnnouncement} from './DelayAnnouncement';
const now=new Date('2026-12-06T09:30:00Z').getTime();
const times={plannedAtMs:now,effectiveAtMs:now+15*60_000,reason:'Organisatorische Gründe'};
describe('automatic delay announcement',()=>{
 it('names no clock time and appends the literal reason without a Grund prefix',()=>{
  expect(buildDelayAnnouncement(times,now)?.text).toBe('Sehr geehrte Gäste, bitte beachten Sie: Der Beginn unseres Gottesdienstes verzögert sich heute um circa 15 Minuten. Organisatorische Gründe. Wir bitten um Ihr Verständnis.');
  expect(buildDelayAnnouncement({...times,reason:''},now)?.text).not.toContain('Grund');
 });
 it('detects an overdue planned start but does not announce an on-time future service',()=>{
  expect(buildDelayAnnouncement({...times,effectiveAtMs:now},now-1)).toBeNull();
  expect(buildDelayAnnouncement({...times,effectiveAtMs:now},now)?.text).toContain('Wir bitten um Ihr Verständnis');
 });
 it('settles for two seconds, waits behind another announcement and repeats only after the three-minute interval',()=>{
  const gate=new DelayAnnouncementGate();
  expect(gate.next('session',times,now,false)).toBeNull();
  expect(gate.next('session',times,now+2000,true)).toBeNull();
  expect(gate.next('session',times,now+3000,false)).not.toBeNull();
  expect(gate.next('session',times,now+120_000,false)).toBeNull();
  expect(gate.next('session',times,now+20*60_000,false)).not.toBeNull();
 });
 it('announces a new reason/time once and resets only for another live session',()=>{
  const gate=new DelayAnnouncementGate();gate.next('a',times,now,false);gate.next('a',times,now+2000,false);
  const changed={...times,reason:'Technische Störung'};
  expect(gate.next('a',changed,now+3000,false)).toBeNull();expect(gate.next('a',changed,now+5000,false)).not.toBeNull();
  expect(gate.next(null,null,now+6000,false)).toBeNull();
  gate.next('b',times,now+7000,false);expect(gate.next('b',times,now+9000,false)).not.toBeNull();
 });
});

it('does not repeat spoken lateness for each observed minute saved to the event',()=>{const gate=new DelayAnnouncementGate(),base={...times,effectiveAtMs:now};gate.next('a',base,now+60000,false);expect(gate.next('a',base,now+62000,false)).not.toBeNull();const minute={...base,effectiveAtMs:now+120000};gate.next('a',minute,now+120000,false);expect(gate.next('a',minute,now+122000,false)).toBeNull();const changed={...minute,reason:'Technische Störung'};gate.next('a',changed,now+123000,false);expect(gate.next('a',changed,now+125000,false)).not.toBeNull()});
it('speaks the approximate shift rounded to five minutes, always with circa',()=>{
 const planned=Date.parse('2026-12-13T10:30:00+01:00');
 const late=buildDelayAnnouncement({plannedAtMs:planned,effectiveAtMs:planned+43*60000,reason:''},planned-60000)!;
 expect(late.text).toContain('verzögert sich heute um circa 45 Minuten.');expect(late.englishText).toContain('delayed by about 45 minutes.');
 const early=buildDelayAnnouncement({plannedAtMs:planned,effectiveAtMs:planned-12*60000,reason:''},planned-30*60000)!;
 expect(early.text).toContain('beginnt heute circa 10 Minuten früher');expect(early.englishText).toContain('about 10 minutes earlier');
 expect(buildDelayAnnouncement({plannedAtMs:planned,effectiveAtMs:planned,reason:''},planned+60000)!.text).toContain('um einige Minuten');
});

import {buildDelayAnnouncement as buildV57} from './DelayAnnouncement';
it('speaks long delays in hours and minutes',()=>{const planned=Date.UTC(2026,11,20,9,30);const row=buildV57({plannedAtMs:planned,effectiveAtMs:planned+85*60000,reason:''},planned-60000)!;expect(row.text).toContain('circa eine Stunde und 25 Minuten');expect(row.englishText).toContain('about one hour and 25 minutes')});
