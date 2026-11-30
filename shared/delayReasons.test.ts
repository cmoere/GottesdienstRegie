import {describe,it,expect,vi} from 'vitest';
import {parseDelayCatalog,readDelayReason,delayReasonFields,delayReasonPatch} from './delayReasons';
import {EventCommandService} from '../src/community/EventCommandService';
const row={id:'org',label_de:'Organisatorische Gründe',label_en:'Organizational reasons',announcement_text_de:'Die Veranstaltung verspätet sich.',announcement_text_en:'The event is delayed.',active:true,sort:20};
describe('existing delay reason contract',()=>{
 it('accepts active sorted bilingual entries and compatible legacy reads',()=>{
 const c=parseDelayCatalog({allowCustom:true,delayReasons:[row,{...row,id:'hidden',active:false},{...row,id:'first',sort:0}]});expect(c.reasons.map(r=>r.id)).toEqual(['first','org']);expect(readDelayReason({delayReason:'A',delayReasonDe:'B',delay:{reason:'C'}})).toBe('A');expect(readDelayReason({delay:{reason_de:'Alt'}})).toBe('Alt');
 });
 it('writes six flat string fields atomically with effective times, preserving planned fields',async()=>{
 const write=vi.fn(),reason=delayReasonFields(parseDelayCatalog({delayReasons:[row]}).reasons[0]);await new EventCommandService(write).updateEffectiveServiceTime('-event',{start:new Date('2026-11-30T11:00:00'),end:new Date('2026-11-30T12:30:00'),reason});expect(write).toHaveBeenCalledOnce();expect(write.mock.calls[0][1]).toMatchObject({...reason,Verspaetungsanfangsuhrzeit:'11:00',Verspaetungsenduhrzeit:'12:30'});expect(write.mock.calls[0][1]).not.toHaveProperty('delay');expect(write.mock.calls[0][1]).not.toHaveProperty('start_uhrzeit');expect(Object.values(delayReasonPatch(reason)).every(v=>typeof v==='string')).toBe(true);
 });
 it('clears the same flat fields without adding nested schemas',()=>{expect(Object.values(delayReasonPatch(null))).toEqual([null,null,null,null,null,null]);expect(()=>parseDelayCatalog({delayReasons:[]})).toThrow()});
});
