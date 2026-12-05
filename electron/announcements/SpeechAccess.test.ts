import {describe,expect,it,vi,afterEach} from 'vitest';
import {SpeechAccess,SpeechIndicator,deviceSelectedSpeech} from './SpeechAccess';
afterEach(()=>vi.useRealTimers());
describe('speech control ownership and retained boolean-only indicator',()=>{
 it('resolves the latest device voice before each synthesis, independently of presentation and user',async()=>{
  let selected='marytts:dfki-pavoque-neutral';const synthesize=vi.fn(async()=>new Uint8Array([1]));
  const service=deviceSelectedSpeech({status:async()=>({ready:true,name:'ready'}),synthesize,cancel:()=>{}},{readAnnouncements:async()=>({voiceId:selected})});
  await service.synthesize('First');selected='marytts:bits1-hsmm';await service.synthesize('Second');
  expect(synthesize.mock.calls).toEqual([['First','marytts:dfki-pavoque-neutral'],['Second','marytts:bits1-hsmm']]);
 });
 it('rejects all output-renderer commands before any engine operation',async()=>{const engine={status:async()=>{throw Error('engine touched')},synthesize:async()=>{throw Error('engine touched')},cancel:()=>{throw Error('engine touched')}};const access=new SpeechAccess(engine,(event:boolean)=>event);for(const action of [()=>access.status(false),()=>access.synthesize(false,'Hallo'),()=>access.synthesize(false,'Hello','en'),()=>access.cancel(false)])await expect(async()=>action()).rejects.toThrow(/Steuerfenster/)});
 it('retains state for new outputs, ignores invalid payloads and expires a dead owner',()=>{vi.useFakeTimers();const states:unknown[]=[];const indicator=new SpeechIndicator(state=>states.push(state));expect(indicator.snapshot()).toEqual({active:false,revision:0});expect(()=>indicator.set('true')).toThrow();indicator.set(true);const first=indicator.snapshot();expect(first.active).toBe(true);vi.advanceTimersByTime(3000);indicator.set(true);vi.advanceTimersByTime(3000);expect(indicator.snapshot().active).toBe(true);vi.advanceTimersByTime(1000);expect(indicator.snapshot()).toEqual({active:false,revision:2});expect(states).toEqual([{active:true,revision:1},{active:false,revision:2}]);indicator.dispose()});
});

it('keeps the selected gender for English and rejects arbitrary language payloads before native synthesis',async()=>{
 const synthesize=vi.fn(async()=>new Uint8Array([1]));const service=deviceSelectedSpeech({status:async()=>({ready:true,name:'ready'}),synthesize,cancel:()=>{}},{readAnnouncements:async()=>({voiceId:'marytts:bits1-hsmm'})});await service.synthesize('Hello','en');expect(synthesize.mock.calls).toEqual([['Hello','marytts:bits1-hsmm',undefined,'en']]);await expect(service.synthesize('Hello','../../voice')).rejects.toThrow('Ansagensprache');expect(synthesize).toHaveBeenCalledOnce();
});
