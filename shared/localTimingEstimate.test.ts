import {expect,it} from 'vitest';
import {parseTimingEstimate,readTimingEstimateRequest,timingEstimateMessages,TIMING_ESTIMATE_BATCH} from './localTimingEstimate';
const slide=(n:number,extra:Record<string,unknown>={})=>({key:'v1:'+String(n).padStart(16,'0'),type:'song',title:'Lied',text:'Großer Gott, wir loben dich',...extra});
it('accepts only bounded, well-formed batches and strips markup characters',()=>{
 expect(readTimingEstimateRequest({timingEstimate:true,slides:[slide(1,{text:'a<b>c'})]})?.slides[0].text).toBe('a b c');
 expect(readTimingEstimateRequest({timingEstimate:true,slides:[]})).toBeNull();
 expect(readTimingEstimateRequest({timingEstimate:true,slides:Array.from({length:TIMING_ESTIMATE_BATCH+1},(_,i)=>slide(i))})).toBeNull();
 expect(readTimingEstimateRequest({timingEstimate:true,slides:[slide(1),slide(1)]})).toBeNull();
 expect(readTimingEstimateRequest({timingEstimate:true,slides:[slide(1,{key:'bad'})]})).toBeNull();
 expect(readTimingEstimateRequest({timingEstimate:true,slides:[slide(1)],extra:1})).toBeNull();
 expect(readTimingEstimateRequest({topic:'x'})).toBeNull();
});
it('sends short ids instead of storage keys to the model',()=>{
 const request=readTimingEstimateRequest({timingEstimate:true,slides:[slide(1),slide(2)]})!,messages=timingEstimateMessages(request);
 expect(messages[0].role).toBe('system');expect(JSON.parse(messages[1].content).map((s:{id:string})=>s.id)).toEqual(['s1','s2']);expect(messages[1].content).not.toContain('v1:');
});
it('maps a JSON answer back to keys and drops implausible values',()=>{
 const request=readTimingEstimateRequest({timingEstimate:true,slides:[slide(1),slide(2),slide(3)]})!;
 expect(parseTimingEstimate('Hier: {"s1":40.4,"s2":"95","s3":2,"s9":60} fertig',request)).toEqual({[slide(1).key]:40,[slide(2).key]:95});
 expect(()=>parseTimingEstimate('keine Ahnung',request)).toThrow('TIMING_ESTIMATE_INVALID');
 expect(()=>parseTimingEstimate('{"s1":"viel"}',request)).toThrow('TIMING_ESTIMATE_INVALID');
});
const facts={words:4,lines:1,noteWords:120,images:1,videos:0,qrCodes:0,songParts:0,hasChorus:false,bibleReference:false};
it('passes notes and content facts to the model and rejects malformed facts',()=>{
 const request=readTimingEstimateRequest({timingEstimate:true,slides:[slide(1,{notes:'Ich erzähle von <Abraham>',facts})]})!;
 expect(request.slides[0]).toMatchObject({notes:'Ich erzähle von  Abraham ',facts});
 const sent=JSON.parse(timingEstimateMessages(request)[1].content)[0];expect(sent.notes).toContain('Abraham');expect(sent.facts.noteWords).toBe(120);
 expect(timingEstimateMessages(request)[0].content).toContain('notes are what the preacher');
 expect(readTimingEstimateRequest({timingEstimate:true,slides:[slide(1,{facts:{...facts,words:-1}})]})).toBeNull();
 expect(readTimingEstimateRequest({timingEstimate:true,slides:[slide(1,{facts:{...facts,extra:1}})]})).toBeNull();
 expect(readTimingEstimateRequest({timingEstimate:true,slides:[slide(1,{notes:'x'.repeat(1501)})]})).toBeNull();
 expect(readTimingEstimateRequest({timingEstimate:true,slides:[slide(1,{other:1})]})).toBeNull();
});
