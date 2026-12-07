import {expect,it} from 'vitest';
import {readServiceDelaySnapshot,serviceDelayText,serviceDelayLanguage,serviceDelayMinutes} from './serviceDelay';
const state={revision:1,plannedAtMs:Date.parse('2026-11-30T09:30:00Z'),effectiveAtMs:Date.parse('2026-11-30T09:45:00Z'),reason:'Technische Störung'};
it('never names a clock time for a confirmed or saved later start',()=>{const later='Unser Gottesdienst beginnt etwas später. Bitte haben Sie noch einen Moment Geduld.';expect(serviceDelayText(state,Date.parse('2026-11-30T09:20:00Z'))).toBe(later);expect(serviceDelayText(state,state.effectiveAtMs)).toBe(later);expect(serviceDelayText(state,Date.parse('2026-11-30T09:35:00Z'),'en')).toBe('Our service will begin a little later. Thank you for your patience.');expect(serviceDelayText({...state,effectiveAtMs:state.plannedAtMs+300000},state.plannedAtMs+60000)).not.toMatch(/\d\d:\d\d|Uhr/)});
it('shows an unplanned delay only at the original deadline and never invents a future time',()=>{expect(serviceDelayText({...state,effectiveAtMs:state.plannedAtMs},state.plannedAtMs-1)).toBeNull();expect(serviceDelayText({...state,effectiveAtMs:state.plannedAtMs},state.plannedAtMs)).toContain('etwas später')});
it('validates public-only protocol state and rejects private records or invalid times',()=>{expect(readServiceDelaySnapshot(state)).toEqual(state);expect(readServiceDelaySnapshot(null)).toBeNull();for(const value of [{...state,createdBy:'private'},{...state,plannedAtMs:NaN},{...state,plannedAtMs:1e19},{...state,reason:{}},{...state,revision:-1}])expect(readServiceDelaySnapshot(value)).toBeUndefined()});

it('alternates synchronized visitor languages for 60 and 25 seconds without changing the source',()=>{const value={...state,cycleStartedAtMs:1000,reasonEn:'Technical issue'};expect(serviceDelayLanguage(value,60999)).toBe('de');expect(serviceDelayLanguage(value,61000)).toBe('en');expect(serviceDelayLanguage(value,85999)).toBe('en');expect(serviceDelayLanguage(value,86000)).toBe('de');expect(serviceDelayText(value,value.effectiveAtMs,'en')).toContain('Our service');expect(readServiceDelaySnapshot(value)).toEqual(value)});
it('counts elapsed minutes as well as an explicitly postponed time',()=>{expect(serviceDelayMinutes({...state,effectiveAtMs:state.plannedAtMs},state.plannedAtMs+61000)).toBe(1);expect(serviceDelayMinutes(state,state.plannedAtMs)).toBe(15)});
import {serviceEarlyMinutes,serviceStartsEarly} from './serviceDelay';
it('announces an earlier start until it is reached and never calls it a delay',()=>{
 const planned=Date.parse('2026-12-13T10:30:00+01:00'),effective=planned-15*60000,state={revision:1,plannedAtMs:planned,effectiveAtMs:effective,reason:''};
 expect(serviceStartsEarly(state)).toBe(true);expect(serviceEarlyMinutes(state)).toBe(15);
 expect(serviceDelayText(state,effective-60000)).toContain('früher');expect(serviceDelayText(state,effective-60000,'en')).toContain('earlier');
 expect(serviceDelayText(state,effective+1000)).toBeNull();expect(serviceDelayText(state,planned+60000)).toBeNull();
});
