import {afterEach,expect,it,vi} from 'vitest';
import {sermonPreacherFor,useSermonPreacher} from './sermonPreacher';
import {serviceTimingContext} from './serviceTimingContext';
afterEach(()=>{delete window.desktop;useSermonPreacher.setState({byDate:{}})});
it('asks the main process once per date, keeps only a valid hash and refreshes when sermons change',async()=>{
 let notify=()=>{};const lookup=vi.fn(async()=>'sp-0123456789abcdef');window.desktop={community:{sermonPreacher:lookup,onSermons:(fn:()=>void)=>{notify=fn;return()=>{}}}} as any;
 expect(sermonPreacherFor('2026-12-06')).toBeUndefined();expect(sermonPreacherFor('2026-12-06')).toBeUndefined();await Promise.resolve();await Promise.resolve();
 expect(lookup).toHaveBeenCalledTimes(1);expect(sermonPreacherFor('2026-12-06')).toBe('sp-0123456789abcdef');
 notify();expect(useSermonPreacher.getState().byDate).toEqual({});
 lookup.mockResolvedValueOnce('Anna Meier' as any);sermonPreacherFor('2026-12-13');await Promise.resolve();await Promise.resolve();expect(useSermonPreacher.getState().byDate['2026-12-13']).toBeNull();expect(sermonPreacherFor('bad')).toBeUndefined();
});
it('uses the sermon preacher when the event has none',()=>{
 const event={eventKey:'e',titel:'Gottesdienst',start_datum:'2026-12-06',start_uhrzeit:'10:30',ende_datum:'2026-12-06',ende_uhrzeit:'11:30'};
 expect(serviceTimingContext('e',[event],'sp-0123456789abcdef')).toEqual({preacher:'sp-0123456789abcdef'});
 expect(serviceTimingContext('e',[{...event,prediger:'Eingetragen'}],'sp-0123456789abcdef')).toEqual({preacher:'Eingetragen'});
 expect(serviceTimingContext(undefined,[],'sp-0123456789abcdef')).toEqual({preacher:'sp-0123456789abcdef'});
});
