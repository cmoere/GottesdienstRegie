import {expect,it,vi} from 'vitest';
import {LocalSlideService} from './LocalSlideService';
const pack={verifiedDirectory:async()=>'/models/text'};
it('regenerates broken slides on their own and retries a completely broken answer once',async()=>{
 const answers=['kein JSON',JSON.stringify({slides:[{title:'Eins',body:'Gott ist da.',kind:'title'},{title:'',body:''},{title:'Drei',body:'Wir gehen los.'}]}),JSON.stringify({slides:[{title:'Zwei',body:'Er hört uns.',kind:'statement'}]})];
 const run=vi.fn(async()=>answers.shift()!);
 const service=new LocalSlideService(pack,run,()=>false);
 const drafts=await service.generate({topic:'Gebet',notes:'',count:3});
 expect(drafts.map(draft=>draft.title)).toEqual(['Eins','Zwei','Drei']);
 expect(run).toHaveBeenCalledTimes(3);
 expect((run.mock.calls[2] as unknown[])[1]).toMatchObject({count:1});
});
it('revises one slide and retries once on broken output',async()=>{
 const answers=['?','{"title":"Kurz","body":"Gott hört."}'];
 const service=new LocalSlideService(pack,async()=>answers.shift()!,()=>false);
 expect(await service.revise({revise:true,title:'Lang',body:'Gott hört immer zu, wenn wir beten.',instruction:'shorter'})).toEqual({title:'Kurz',body:'Gott hört.'});
 await expect(service.revise({revise:true,title:'x',body:'y',instruction:'nope'})).rejects.toThrow('SLIDE_DRAFT_REQUEST_INVALID');
});
import {readSlideWorkerProgress} from './runSlideWorker';
import {readAiProgress} from '../../shared/aiProgress';
it('reports progress stages for the thinking lines without any generated text',async()=>{
 const answers=[JSON.stringify({slides:[{title:'Eins',body:'Gott ist da.'},{title:'',body:''}]}),JSON.stringify({slides:[{title:'Zwei',body:'Er hört.'}]})];
 const service=new LocalSlideService(pack,async(_directory,_request,_signal,onProgress)=>{onProgress?.({stage:'writing',items:1});return answers.shift()!},()=>false);
 const seen:unknown[]=[];service.onProgress=progress=>seen.push(progress);
 await service.generate({topic:'Gebet',notes:'',count:2});
 expect(seen).toEqual([{task:'draft',stage:'loading'},{task:'draft',stage:'writing',items:1,total:2},{task:'draft',stage:'checking',total:2},{task:'draft',stage:'repairing',slide:2,total:2},{task:'draft',stage:'repairing',slide:2,total:2}]);
 expect(readSlideWorkerProgress({type:'progress',stage:'writing',items:3,characters:120})).toEqual({stage:'writing',items:3,characters:120});
 expect(readSlideWorkerProgress({type:'progress',stage:'writing',text:'secret'})).toEqual({stage:'writing'});
 expect(readAiProgress({task:'draft',stage:'hacking'})).toBeNull();
});
it('uses a minimal prompt with an example for the second attempt after unusable output',async()=>{
 const run=vi.fn(async(_directory:string,request:any)=>request.strict?JSON.stringify({slides:[{title:'Gnade',body:'Geschenkt'},{title:'Halt',body:'Gott trägt'}]}):'Ich kann das leider nicht.');
 const drafts=await new LocalSlideService(pack,run as never,()=>false).generate({topic:'Gottes Gnade',notes:'',count:2,design:true});
 expect(drafts.map(draft=>draft.title)).toEqual(['Gnade','Halt']);
 expect((run.mock.calls[1] as any[])[1]).toMatchObject({strict:true,design:false,speakerNotes:false});
});
