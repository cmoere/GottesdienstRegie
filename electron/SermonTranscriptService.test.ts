import {describe,expect,it,vi} from 'vitest';
vi.mock('electron',()=>({utilityProcess:{fork:vi.fn()}}));
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {SlideModelPack} from './localSlides/SlideModelPack';
import {readTranscriptProgress,SermonTranscriptService} from './SermonTranscriptService';
import model from '../shared/sermonTranscriptModel.json';

const readyPack=(directory='/models/whisper')=>({status:async()=>({state:'ready' as const,downloadedBytes:1,totalBytes:1}),download:async()=>{},cancel:()=>{},remove:async()=>{},verifiedDirectory:async()=>directory});
describe('sermon transcript service',()=>{
 it('pins a revision and verifies every model file',()=>{
  expect(model.revision).toMatch(/^[a-f0-9]{40}$/);
  expect(model.files.map(file=>file.name)).toEqual(expect.arrayContaining(['config.json','preprocessor_config.json','tokenizer.json','onnx/encoder_model_quantized.onnx','onnx/decoder_model_merged_quantized.onnx']));
  for(const file of model.files)expect(('sha256' in file&&/^[a-f0-9]{64}$/.test(String(file.sha256)))||('gitSha1' in file&&/^[a-f0-9]{40}$/.test(String(file.gitSha1)))).toBe(true);
 });
 it('verifies small git files by their blob id',async()=>{
  const bytes=Buffer.from('{"model_type":"whisper"}'),gitSha1=createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'regie-transcript-pack-'));
  const pack=new SlideModelPack(root,{model:'owned/whisper',revision:'b'.repeat(40),files:[{name:'config.json',size:bytes.length,gitSha1}]},async()=>new Response(bytes));
  await pack.download();expect((await pack.status()).state).toBe('ready');
  const directory=await pack.verifiedDirectory();await fs.writeFile(path.join(directory,'config.json'),Buffer.alloc(bytes.length));
  await expect(pack.verifiedDirectory()).rejects.toThrow('SLIDE_MODEL_CORRUPT');
  const bad=new SlideModelPack(root+'-bad',{model:'owned/whisper',revision:'b'.repeat(40),files:[{name:'config.json',size:bytes.length,gitSha1}]},async()=>new Response(Buffer.alloc(bytes.length)));
  await expect(bad.download()).rejects.toThrow();
 });
 it('transcribes with the verified model and reports progress',async()=>{
  const runner=vi.fn(async(_directory:string,_samples:Float32Array,_signal:AbortSignal,progress:(value:{stage:'transcribing';done:number;total:number})=>void)=>{progress({stage:'transcribing',done:1,total:1});return[{start:0,end:1,text:'Amen.'}]});
  const service=new SermonTranscriptService(readyPack(),runner),seen:unknown[]=[];
  await expect(service.transcribe(new Float32Array(16000),value=>seen.push(value))).resolves.toEqual([{start:0,end:1,text:'Amen.'}]);
  expect(runner.mock.calls[0][0]).toBe('/models/whisper');expect(seen).toEqual([{stage:'transcribing',done:1,total:1}]);expect(service.busy).toBe(false);
 });
 it('refuses ON AIR, missing audio, overlong audio and parallel runs; cancel aborts',async()=>{
  let onAir=true;const service=new SermonTranscriptService(readyPack(),async(_d,_s,signal)=>new Promise((_resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('TRANSCRIPT_CANCELLED')))),()=>onAir);
  await expect(service.transcribe(new Float32Array(16000),()=>{})).rejects.toThrow('TRANSCRIPT_ON_AIR');onAir=false;
  await expect(service.transcribe(new Float32Array(10),()=>{})).rejects.toThrow('TRANSCRIPT_NO_AUDIO');
  await expect(service.transcribe([1,2,3],()=>{})).rejects.toThrow('TRANSCRIPT_NO_AUDIO');
  await expect(service.transcribe(new Float32Array(3*3600*16000+1),()=>{})).rejects.toThrow('TRANSCRIPT_TOO_LONG');
  const pending=service.transcribe(new Float32Array(16000),()=>{});await Promise.resolve();
  await expect(service.transcribe(new Float32Array(16000),()=>{})).rejects.toThrow('TRANSCRIPT_BUSY');
  service.cancel();await expect(pending).rejects.toThrow('TRANSCRIPT_CANCELLED');expect(service.busy).toBe(false);
 });
 it('only accepts well-formed worker progress',()=>{
  expect(readTranscriptProgress({type:'progress',stage:'transcribing',done:2,total:5})).toEqual({stage:'transcribing',done:2,total:5});
  expect(readTranscriptProgress({type:'progress',stage:'transcribing',done:6,total:5})).toBeNull();
  expect(readTranscriptProgress({type:'result'})).toBeNull();
 });
});
