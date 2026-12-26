import {afterEach,describe,expect,it,vi} from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {CloudSpeechService} from './CloudSpeechService';
import {deviceSelectedSpeech} from './SpeechAccess';
import {cloudSsml,cloudVoiceFor,normalizeCloudVoice,validateCloudVoice} from '../../src/announcements/cloudVoices';

const crypto={available:()=>true,encrypt:(value:string)=>Buffer.from('enc:'+value),decrypt:(value:Buffer)=>value.toString().slice(4)};
const wav=()=>{const bytes=new Uint8Array(100);bytes.set([82,73,70,70]);return bytes};
const settings={enabled:true,voice:'katja' as const,region:'germanywestcentral' as const};
const reading={speed:1,paragraphPauseMs:800};
let dir='';
const make=async(fetcher:typeof fetch,now=()=>1000)=>{dir=await fs.mkdtemp(path.join(os.tmpdir(),'cloud-voice-'));return new CloudSpeechService(path.join(dir,'key.bin'),path.join(dir,'cache'),crypto,fetcher,now)};
afterEach(async()=>{if(dir)await fs.rm(dir,{recursive:true,force:true});dir=''});
const KEY='a'.repeat(32);

describe('natural cloud voice',()=>{
 it('builds escaped SSML with the chosen voice, the matching voice for other languages and the reading speed',()=>{
  expect(cloudVoiceFor('katja','de')).toEqual({locale:'de-DE',name:'de-DE-KatjaNeural'});
  expect(cloudVoiceFor('conrad','en')).toEqual({locale:'en-GB',name:'en-GB-RyanNeural'});
  expect(cloudVoiceFor('seraphina','fr')).toEqual({locale:'fr-FR',name:'fr-FR-DeniseNeural'});
  const ssml=cloudSsml('Bitte <Platz> & "Ruhe".\n\nDanke.',{locale:'de-DE',name:'de-DE-KatjaNeural'},{speed:.9,paragraphPauseMs:700});
  expect(ssml).toContain('<voice name="de-DE-KatjaNeural"><prosody rate="-10%">Bitte &lt;Platz&gt; &amp; &quot;Ruhe&quot;.<break time="700ms"/>Danke.</prosody>');
  expect(ssml).not.toContain('<Platz>');
  expect(validateCloudVoice(settings)).toEqual(settings);
  for(const bad of [{...settings,voice:'x'},{...settings,region:'mars'},{...settings,extra:1},{enabled:'yes',voice:'katja',region:'westeurope'}])expect(()=>validateCloudVoice(bad)).toThrow();
  expect(normalizeCloudVoice({enabled:true,voice:'x',region:'y'})).toEqual({enabled:true,voice:'katja',region:'germanywestcentral'});
 });
 it('keeps the key encrypted, never returns it, sends it only to the regional Microsoft endpoint and caches the audio',async()=>{
  const fetcher=vi.fn(async()=>new Response(wav(),{status:200}));
  const service=await make(fetcher as never);
  expect(await service.status()).toEqual({configured:false,lastError:''});
  await expect(service.setKey('short')).rejects.toThrow();
  expect(await service.setKey(KEY)).toEqual({configured:true,lastError:''});
  expect((await fs.readFile(path.join(dir,'key.bin'))).toString()).toBe('enc:'+KEY);
  const audio=await service.synthesize('Bitte Platz nehmen.',settings,'de',reading);
  expect(audio.length).toBe(100);
  const [url,init]=fetcher.mock.calls[0] as unknown as [string,RequestInit];
  expect(url).toBe('https://germanywestcentral.tts.speech.microsoft.com/cognitiveservices/v1');
  expect((init.headers as Record<string,string>)['Ocp-Apim-Subscription-Key']).toBe(KEY);
  expect(String(init.body)).toContain('de-DE-KatjaNeural');
  await new Promise(resolve=>setTimeout(resolve,50));
  await service.synthesize('Bitte Platz nehmen.',settings,'de',reading);
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(JSON.stringify(await service.status())).not.toContain(KEY);
  expect(await service.setKey(null)).toEqual({configured:false,lastError:''});
  await expect(service.synthesize('Neu.',settings,'de',reading)).rejects.toThrow('CLOUD_KEY_MISSING');
 });
 it('reports a wrong key, an empty monthly quota and a missing connection, and pauses the cloud after it',async()=>{
  let now=1000;const answers=[new Response('',{status:401}),new Response('',{status:429})];
  const fetcher=vi.fn(async()=>{const next=answers.shift();if(!next)throw TypeError('fetch failed');return next});
  const service=await make(fetcher as never,()=>now);await service.setKey(KEY);
  await expect(service.synthesize('Eins.',settings,'de',reading)).rejects.toThrow('CLOUD_KEY');expect((await service.status()).lastError).toBe('key');
  await expect(service.synthesize('Zwei.',settings,'de',reading)).rejects.toThrow('CLOUD_PAUSED');expect(fetcher).toHaveBeenCalledTimes(1);
  now+=31*60_000;await expect(service.synthesize('Drei.',settings,'de',reading)).rejects.toThrow('CLOUD_QUOTA');expect((await service.status()).lastError).toBe('quota');
  now+=31*60_000;await expect(service.synthesize('Vier.',settings,'de',reading)).rejects.toThrow('CLOUD_OFFLINE');expect((await service.status()).lastError).toBe('offline');
 });
 it('speaks with the cloud voice when switched on and falls back to the bundled voice on any cloud error',async()=>{
  const engine={status:async()=>({ready:true,name:''}),cancel:vi.fn(),synthesize:vi.fn(async()=>new Uint8Array([9]))};
  let cloudSettings:typeof settings|undefined=settings;
  const repository={readAnnouncements:async()=>({voiceId:'piper:de_DE-karlsson-low',cloudVoice:cloudSettings})};
  const cloud={synthesize:vi.fn(async()=>new Uint8Array([1]))};
  const speech=deviceSelectedSpeech(engine as never,repository,cloud as never);
  expect(await speech.synthesize('Am 25. Dezember','de')).toEqual(new Uint8Array([1]));
  expect(cloud.synthesize.mock.calls[0][0]).toContain('fünfundzwanzigsten Dezember');expect(engine.synthesize).not.toHaveBeenCalled();
  cloud.synthesize.mockRejectedValueOnce(Error('CLOUD_OFFLINE'));
  expect(await speech.synthesize('Hallo','en')).toEqual(new Uint8Array([9]));expect(engine.synthesize).toHaveBeenCalledWith('Hallo','piper:de_DE-karlsson-low',undefined,'en');
  cloudSettings={...settings,enabled:false};
  await speech.synthesize('Aus','de');expect(cloud.synthesize).toHaveBeenCalledTimes(2);
 });
});
