import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {ELEVENLABS_MODEL,cloudProviders,cloudSsml,cloudVoiceFor,elevenLabsVoice,isCloudProvider,validCloudKey,type CloudProvider,type CloudVoiceId,type CloudVoiceSettings,type ElevenLabsVoiceId} from '../../src/announcements/cloudVoices';
import type {AnnouncementLanguage} from '../../src/announcements/languages';
import type {SpeechReadingSettings} from '../../src/announcements/readingSettings';

type Crypto={available():boolean;encrypt(value:string):Buffer;decrypt(value:Buffer):string};
type ErrorCode='offline'|'key'|'quota'|'failed';
export type CloudSpeechStatus={configured:boolean;lastError:''|ErrorCode};
const MAX_CACHE_FILES=300,SAMPLE_RATE=24000;

/** 16-bit mono PCM as a WAV file (ElevenLabs sends raw PCM). */
export function pcmToWav(pcm:Uint8Array,rate=SAMPLE_RATE){
 const out=new Uint8Array(44+pcm.length),view=new DataView(out.buffer),text=(offset:number,value:string)=>[...value].forEach((char,index)=>view.setUint8(offset+index,char.charCodeAt(0)));
 text(0,'RIFF');view.setUint32(4,36+pcm.length,true);text(8,'WAVE');text(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
 view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);text(36,'data');view.setUint32(40,pcm.length,true);out.set(pcm,44);
 return out;
}

/** Natural cloud voices: Microsoft Azure Speech (free tier F0, 500,000 characters a month) or ElevenLabs (free
 *  plan, 10,000 credits a month). Keys are stored only encrypted with the operating system's protection and are
 *  never sent to a renderer. Spoken texts are cached on this PC, so a repeated announcement costs no quota and
 *  still plays offline. */
export class CloudSpeechService{
 private keys=new Map<CloudProvider,string|null>();
 private lastError=new Map<CloudProvider,''|ErrorCode>();
 /** After a failure the bundled voice speaks for a while, so no announcement waits for a dead connection. */
 private pausedUntil=new Map<CloudProvider,number>();
 constructor(private readonly keyDir:string,private readonly cacheDir:string,private readonly crypto:Crypto,private readonly fetcher:typeof fetch=fetch,private readonly now:()=>number=Date.now){}
 private keyFile(provider:CloudProvider){return path.join(this.keyDir,`cloud-voice-${provider}.bin`)}
 private fail(provider:CloudProvider,code:ErrorCode,minutes:number):never{this.lastError.set(provider,code);this.pausedUntil.set(provider,this.now()+minutes*60_000);throw Error('CLOUD_'+code.toUpperCase())}
 private async readKey(provider:CloudProvider){
  if(this.keys.has(provider))return this.keys.get(provider)!;
  let key:string|null=null;
  try{if(this.crypto.available()){const value=this.crypto.decrypt(await fs.readFile(this.keyFile(provider)));if(validCloudKey(value))key=value}}catch{/* no key yet */}
  this.keys.set(provider,key);return key;
 }
 async setKey(provider:unknown,value:unknown){
  if(!isCloudProvider(provider))throw Error('Ungültiger Anbieter.');
  if(value===null){this.keys.set(provider,null);this.lastError.set(provider,'');await fs.rm(this.keyFile(provider),{force:true});return this.status(provider)}
  if(!validCloudKey(value))throw Error('Ungültiger Zugangsschlüssel.');
  if(!this.crypto.available())throw Error('Der Schlüssel kann auf diesem PC nicht sicher gespeichert werden.');
  await fs.mkdir(this.keyDir,{recursive:true});
  await fs.writeFile(this.keyFile(provider),this.crypto.encrypt(value),{mode:0o600});
  this.keys.set(provider,value);this.lastError.set(provider,'');this.pausedUntil.set(provider,0);
  return this.status(provider);
 }
 async status(provider:unknown):Promise<CloudSpeechStatus>{
  if(!isCloudProvider(provider))throw Error('Ungültiger Anbieter.');
  return {configured:Boolean(await this.readKey(provider)),lastError:this.lastError.get(provider)??''};
 }
 /** A real request with a short text, ignoring the cache and the pause after an earlier failure (operator clicked „Testen“). */
 async test(settings:CloudVoiceSettings){
  this.pausedUntil.set(settings.provider,0);
  try{await this.synthesize('Verbindung erfolgreich.',settings,'de',{speed:1,paragraphPauseMs:800},undefined,true)}catch{/* reported through the status */}
  return this.status(settings.provider);
 }
 async synthesize(text:string,settings:CloudVoiceSettings,language:AnnouncementLanguage,reading:Pick<SpeechReadingSettings,'speed'|'paragraphPauseMs'>,signal?:AbortSignal,fresh=false):Promise<Uint8Array>{
  const provider=settings.provider;if(!cloudProviders.includes(provider))throw Error('CLOUD_PROVIDER');
  const key=await this.readKey(provider);if(!key)throw Error('CLOUD_KEY_MISSING');
  const request=provider==='azure'?this.azureRequest(text,settings,language,reading,key):this.elevenLabsRequest(text,settings.voice as ElevenLabsVoiceId,reading,key);
  const name=createHash('sha256').update(JSON.stringify([provider,request.cacheKey])).digest('hex')+'.wav',file=path.join(this.cacheDir,name);
  if(!fresh)try{const cached=await fs.readFile(file);if(cached.length>44){const now=new Date();void fs.utimes(file,now,now).catch(()=>{});return new Uint8Array(cached)}}catch{/* not cached yet */}
  if(this.now()<(this.pausedUntil.get(provider)??0))throw Error('CLOUD_PAUSED');
  let response:Response;
  try{response=await this.fetcher(request.url,{method:'POST',headers:request.headers,body:request.body,signal:signal?AbortSignal.any([signal,AbortSignal.timeout(20000)]):AbortSignal.timeout(20000)})}
  catch(error){if(signal?.aborted)throw error;this.fail(provider,'offline',2)}
  if(!response.ok){
   const detail=await response.text().catch(()=>'');
   if(response.status===429||response.status===402||/quota_exceeded|quota exceeded/i.test(detail))this.fail(provider,'quota',30);
   if(response.status===401||response.status===403)this.fail(provider,'key',30);
   this.fail(provider,'failed',2);
  }
  const body=new Uint8Array(await response.arrayBuffer());
  const audio=provider==='azure'?body:pcmToWav(body.length%2?body.slice(0,-1):body);
  if(audio.length<=44||audio.length>32*1024*1024||String.fromCharCode(...audio.slice(0,4))!=='RIFF')this.fail(provider,'failed',2);
  this.lastError.set(provider,'');
  void this.store(file,audio);
  return audio;
 }
 private azureRequest(text:string,settings:CloudVoiceSettings,language:AnnouncementLanguage,reading:Pick<SpeechReadingSettings,'speed'|'paragraphPauseMs'>,key:string){
  const voice=cloudVoiceFor(settings.voice as CloudVoiceId,language),ssml=cloudSsml(text,voice,reading);
  return {url:`https://${settings.region}.tts.speech.microsoft.com/cognitiveservices/v1`,headers:{'Ocp-Apim-Subscription-Key':key,'Content-Type':'application/ssml+xml','X-Microsoft-OutputFormat':'riff-24khz-16bit-mono-pcm','User-Agent':'GottesdienstRegie'},body:ssml,cacheKey:[settings.region,voice.name,ssml]};
 }
 private elevenLabsRequest(text:string,voice:ElevenLabsVoiceId,reading:Pick<SpeechReadingSettings,'speed'|'paragraphPauseMs'>,key:string){
  const speed=Math.max(.7,Math.min(1.2,Math.round(reading.speed*100)/100)),clean=text.trim().split(/\n\s*\n/).map(part=>part.replace(/\s+/g,' ').trim()).filter(Boolean).join('\n\n');
  const payload=JSON.stringify({text:clean,model_id:ELEVENLABS_MODEL,voice_settings:{stability:.55,similarity_boost:.75,style:0,use_speaker_boost:true,speed}});
  return {url:`https://api.elevenlabs.io/v1/text-to-speech/${elevenLabsVoice(voice)}?output_format=pcm_${SAMPLE_RATE}`,headers:{'xi-api-key':key,'Content-Type':'application/json',Accept:'audio/pcm'},body:payload,cacheKey:[voice,payload]};
 }
 private async store(file:string,audio:Uint8Array){
  try{
   await fs.mkdir(this.cacheDir,{recursive:true});await fs.writeFile(file,audio);
   const entries=(await fs.readdir(this.cacheDir)).filter(name=>/^[0-9a-f]{64}\.wav$/.test(name));
   if(entries.length<=MAX_CACHE_FILES)return;
   const dated=await Promise.all(entries.map(async name=>({name,at:(await fs.stat(path.join(this.cacheDir,name))).mtimeMs})));
   for(const old of dated.sort((a,b)=>a.at-b.at).slice(0,dated.length-MAX_CACHE_FILES))await fs.rm(path.join(this.cacheDir,old.name),{force:true});
  }catch{/* the cache is a convenience only */}
 }
}
