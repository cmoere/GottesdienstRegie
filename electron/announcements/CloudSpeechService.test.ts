import {afterEach,describe,expect,it,vi} from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {CloudSpeechService,pcmToWav} from './CloudSpeechService';
import {deviceSelectedSpeech} from './SpeechAccess';
import {cloudSsml,cloudVoiceFor,normalizeCloudVoice,validateCloudVoice} from '../../src/announcements/cloudVoices';

const crypto={available:()=>true,encrypt:(value:string)=>Buffer.from('enc:'+value),decrypt:(value:Buffer)=>value.toString().slice(4)};
const wav=()=>{const bytes=new Uint8Array(100);bytes.set([82,73,70,70]);return bytes};
const settings={enabled:true,provider:'azure' as const,voice:'katja' as const,region:'germanywestcentral' as const};
const eleven={enabled:true,provider:'elevenlabs' as const,voice:'george' as const,region:'germanywestcentral' as const};
const reading={speed:1,paragraphPauseMs:800};
let dir='';
const make=async(fetcher:typeof fetch,now=()=>1000)=>{dir=await fs.mkdtemp(path.join(os.tmpdir(),'cloud-voice-'));return new CloudSpeechService(dir,path.join(dir,'cache'),crypto,fetcher,now)};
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
  expect(validateCloudVoice(eleven)).toEqual(eleven);
  for(const bad of [{...settings,voice:'x'},{...settings,voice:'george'},{...eleven,voice:'katja'},{...settings,provider:'google'},{...settings,region:'mars'},{...settings,extra:1},{enabled:'yes',provider:'azure',voice:'katja',region:'westeurope'}])expect(()=>validateCloudVoice(bad)).toThrow();
  expect(normalizeCloudVoice({enabled:true,voice:'x',region:'y'})).toEqual({enabled:true,provider:'elevenlabs',voice:'sarah',region:'germanywestcentral'});
 });
 it('keeps the key encrypted, never returns it, sends it only to the regional Microsoft endpoint and caches the audio',async()=>{
  const fetcher=vi.fn(async()=>new Response(wav(),{status:200}));
  const service=await make(fetcher as never);
  expect(await service.status('azure')).toEqual({configured:false,lastError:''});
  await expect(service.setKey('azure','short')).rejects.toThrow();await expect(service.setKey('google',KEY)).rejects.toThrow();
  expect(await service.setKey('azure',KEY)).toEqual({configured:true,lastError:''});
  expect((await fs.readFile(path.join(dir,'cloud-voice-azure.bin'))).toString()).toBe('enc:'+KEY);
  expect(await service.status('elevenlabs')).toEqual({configured:false,lastError:''});
  const audio=await service.synthesize('Bitte Platz nehmen.',settings,'de',reading);
  expect(audio.length).toBe(100);
  const [url,init]=fetcher.mock.calls[0] as unknown as [string,RequestInit];
  expect(url).toBe('https://germanywestcentral.tts.speech.microsoft.com/cognitiveservices/v1');
  expect((init.headers as Record<string,string>)['Ocp-Apim-Subscription-Key']).toBe(KEY);
  expect(String(init.body)).toContain('de-DE-KatjaNeural');
  await new Promise(resolve=>setTimeout(resolve,50));
  await service.synthesize('Bitte Platz nehmen.',settings,'de',reading);
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(JSON.stringify(await service.status('azure'))).not.toContain(KEY);
  expect(await service.setKey('azure',null)).toEqual({configured:false,lastError:''});
  await expect(service.synthesize('Neu.',settings,'de',reading)).rejects.toThrow('CLOUD_KEY_MISSING');
 });
 it('reports a wrong key, an empty monthly quota and a missing connection, and pauses the cloud after it',async()=>{
  let now=1000;const answers=[new Response('',{status:401}),new Response('',{status:429})];
  const fetcher=vi.fn(async()=>{const next=answers.shift();if(!next)throw TypeError('fetch failed');return next});
  const service=await make(fetcher as never,()=>now);await service.setKey('azure',KEY);
  await expect(service.synthesize('Eins.',settings,'de',reading)).rejects.toThrow('CLOUD_KEY');expect((await service.status('azure')).lastError).toBe('key');
  await expect(service.synthesize('Zwei.',settings,'de',reading)).rejects.toThrow('CLOUD_PAUSED');expect(fetcher).toHaveBeenCalledTimes(1);
  now+=31*60_000;await expect(service.synthesize('Drei.',settings,'de',reading)).rejects.toThrow('CLOUD_QUOTA');expect((await service.status('azure')).lastError).toBe('quota');
  now+=31*60_000;await expect(service.synthesize('Vier.',settings,'de',reading)).rejects.toThrow('CLOUD_OFFLINE');expect((await service.status('azure')).lastError).toBe('offline');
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
 it('speaks through ElevenLabs with the multilingual model and turns its raw PCM into a WAV file',async()=>{
  const pcm=new Uint8Array(480).fill(1);
  const fetcher=vi.fn(async()=>new Response(pcm,{status:200}));
  const service=await make(fetcher as never);await service.setKey('elevenlabs','sk_'+'b'.repeat(48));
  const audio=await service.synthesize('Bitte nehmen Sie Platz.\n\nDanke.',eleven,'en',{speed:1.5,paragraphPauseMs:800});
  expect(String.fromCharCode(...audio.slice(0,4))).toBe('RIFF');expect(audio.length).toBe(44+480);
  const [url,init]=fetcher.mock.calls[0] as unknown as [string,RequestInit];
  expect(url).toBe('https://api.elevenlabs.io/v1/text-to-speech/JBFqnCBsd6RMkjVDRZzb?output_format=pcm_24000');
  expect((init.headers as Record<string,string>)['xi-api-key']).toBe('sk_'+'b'.repeat(48));
  expect(JSON.parse(String(init.body))).toMatchObject({text:'Bitte nehmen Sie Platz.\n\nDanke.',model_id:'eleven_multilingual_v2',voice_settings:{speed:1.2}});
  expect(pcmToWav(new Uint8Array([1,2])).length).toBe(46);
  const quota=await make((async()=>new Response(JSON.stringify({detail:{status:'quota_exceeded'}}),{status:401})) as never);await quota.setKey('elevenlabs','sk_'+'c'.repeat(48));
  await expect(quota.synthesize('Neu.',eleven,'de',reading)).rejects.toThrow('CLOUD_QUOTA');expect((await quota.status('elevenlabs')).lastError).toBe('quota');
 });
});
