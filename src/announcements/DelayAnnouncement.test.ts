import {describe,it,expect} from 'vitest';
import {DelayAnnouncementGate,buildDelayAnnouncement} from './DelayAnnouncement';
const now=new Date('2026-12-06T09:30:00Z').getTime();
const times={plannedAtMs:now,effectiveAtMs:now+15*60_000,reason:'Organisatorische Gründe'};
describe('automatic delay announcement',()=>{
 it('names no clock time and appends the literal reason without a Grund prefix',()=>{
  expect(buildDelayAnnouncement(times,now)?.text).toBe('Sehr geehrte Gäste, bitte beachten Sie: Der Beginn unseres Gottesdienstes verzögert sich heute um einige Minuten. Organisatorische Gründe. Wir bitten um Ihr Verständnis.');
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
