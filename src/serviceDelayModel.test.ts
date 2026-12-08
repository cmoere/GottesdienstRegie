import {describe,expect,it} from "vitest";import {serviceDelayTimes,localServiceTime} from './serviceDelayModel';
const input={date:'2026-11-30',serviceTime:'10:30',eventKey:'event'},event={eventKey:'event',titel:'Gottesdienst',start_datum:'2026-11-30',start_uhrzeit:'10:30',ende_datum:'2026-11-30',ende_uhrzeit:'12:00',Verspaetungsanfangsuhrzeit:'10:45',delayReasonDe:'Technische Störung'};
it('retains the original planned event time and compatible reason separately from the effective start',()=>{expect(serviceDelayTimes(input,[event])).toEqual({plannedAtMs:new Date('2026-11-30T10:30:00').getTime(),effectiveAtMs:new Date('2026-11-30T10:45:00').getTime(),reason:'Technische Störung'});expect(serviceDelayTimes(input,[{...event,delayReasonDe:'',delay:{reason_de:'Organisation'}}])?.reason).toBe('Organisation')});
it('ignores missing or cancelled linked records and preserves a local original plan when no event is linked',()=>{expect(serviceDelayTimes(input,[])).toBeNull();expect(serviceDelayTimes(input,[{...event,cancelled:true}])).toBeNull();const original=new Date('2026-11-30T10:30:00').getTime();expect(serviceDelayTimes({date:input.date,serviceTime:'10:45'},[],original)?.plannedAtMs).toBe(original)});
it('respects the effective date across midnight and a confirmed local override before the event echo arrives',()=>{expect(serviceDelayTimes(input,[{...event,Verspaetungsanfangsdatum:'2026-12-01',Verspaetungsanfangsuhrzeit:'00:10'}])?.effectiveAtMs).toBe(new Date('2026-12-01T00:10:00').getTime());const override=new Date('2026-11-30T11:00:00').getTime();expect(serviceDelayTimes(input,[event],undefined,override)?.effectiveAtMs).toBe(override)});

it('accepts legacy single-digit hours but rejects impossible local dates rather than rolling them into another day',()=>{expect(localServiceTime('2026-11-30','9:30')).toBe(new Date('2026-11-30T09:30:00').getTime());expect(localServiceTime('2026-02-30','10:30')).toBeUndefined();expect(localServiceTime('2026-11-30','25:00')).toBeUndefined()});

describe('admin delays of the linked event',()=>{
 it('treats a moved start of the linked event as a delay against the linked time',()=>{
  const times=serviceDelayTimes({date:'2026-12-13',serviceTime:'10:00',eventKey:'e1',linkedTime:'10:00'},[{eventKey:'e1',titel:'Gottesdienst',start_datum:'2026-12-13',start_uhrzeit:'10:20',ende_datum:'2026-12-13',ende_uhrzeit:'11:30'}]);
  expect(times&&(times.effectiveAtMs-times.plannedAtMs)/60000).toBe(20);
 });
 it('reads admin delay minutes written with a unit and a nested Verspätung entry',()=>{
  const base={eventKey:'e1',titel:'Gottesdienst',start_datum:'2026-12-13',start_uhrzeit:'10:00',ende_datum:'2026-12-13',ende_uhrzeit:'11:30'};
  const a=serviceDelayTimes({date:'2026-12-13',serviceTime:'10:00',eventKey:'e1'},[{...base,Verspaetungsminuten:'15 Min.'}]);
  expect(a&&(a.effectiveAtMs-a.plannedAtMs)/60000).toBe(15);
  const b=serviceDelayTimes({date:'2026-12-13',serviceTime:'10:00',eventKey:'e1'},[{...base,verspaetung:{aktiv:true,anfang:'10:25'}}]);
  expect(b&&(b.effectiveAtMs-b.plannedAtMs)/60000).toBe(25);
 });
});
