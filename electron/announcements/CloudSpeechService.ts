import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {cloudSsml,cloudVoiceFor,validCloudKey,type CloudVoiceSettings} from '../../src/announcements/cloudVoices';
import type {AnnouncementLanguage} from '../../src/announcements/languages';
import type {SpeechReadingSettings} from '../../src/announcements/readingSettings';

type Crypto={available():boolean;encrypt(value:string):Buffer;decrypt(value:Buffer):string};
export type CloudSpeechStatus={configured:boolean;lastError:''|'offline'|'key'|'quota'|'failed'};
const MAX_CACHE_FILES=300;

/** Microsoft Azure Speech (free tier F0: 500,000 characters a month). The key is stored only encrypted with the
 *  operating system's protection and is never sent to a renderer. Spoken texts are cached on this PC, so a repeated
 *  announcement costs no quota and still plays offline. */
export class CloudSpeechService{
 private key:string|null|undefined;
 private lastError:CloudSpeechStatus['lastError']='';
 /** After a failure the bundled voice speaks for a while, so no announcement waits for a dead connection. */
 private pausedUntil=0;
 private fail(code:Exclude<CloudSpeechStatus['lastError'],''>,minutes:number):never{this.lastError=code;this.pausedUntil=this.now()+minutes*60_000;throw Error('CLOUD_'+code.toUpperCase())}
 constructor(private readonly keyFile:string,private readonly cacheDir:string,private readonly crypto:Crypto,private readonly fetcher:typeof fetch=fetch,private readonly now:()=>number=Date.now){}
 private async readKey(){
  if(this.key!==undefined)return this.key;
  try{if(!this.crypto.available())return this.key=null;const value=this.crypto.decrypt(await fs.readFile(this.keyFile));this.key=validCloudKey(value)?value:null}
  catch{this.key=null}
  return this.key;
 }
 async setKey(value:unknown){
  if(value===null){this.key=null;this.lastError='';await fs.rm(this.keyFile,{force:true});return this.status()}
  if(!validCloudKey(value))throw Error('Ungültiger Zugangsschlüssel.');
  if(!this.crypto.available())throw Error('Der Schlüssel kann auf diesem PC nicht sicher gespeichert werden.');
  await fs.mkdir(path.dirname(this.keyFile),{recursive:true});
  await fs.writeFile(this.keyFile,this.crypto.encrypt(value),{mode:0o600});this.key=value;this.lastError='';this.pausedUntil=0;
  return this.status();
 }
 /** A real request with a short text, ignoring the pause after an earlier failure (operator clicked „Testen“). */
 async test(settings:CloudVoiceSettings){this.pausedUntil=0;await this.synthesize('Verbindung erfolgreich.',settings,'de',{speed:1,paragraphPauseMs:800},undefined,true);return this.status()}
 async status():Promise<CloudSpeechStatus>{return {configured:Boolean(await this.readKey()),lastError:this.lastError}}
 async synthesize(text:string,settings:CloudVoiceSettings,language:AnnouncementLanguage,reading:Pick<SpeechReadingSettings,'speed'|'paragraphPauseMs'>,signal?:AbortSignal,fresh=false):Promise<Uint8Array>{
  const key=await this.readKey();if(!key)throw Error('CLOUD_KEY_MISSING');
  const voice=cloudVoiceFor(settings.voice,language),ssml=cloudSsml(text,voice,reading);
  const name=createHash('sha256').update(JSON.stringify([settings.region,voice.name,ssml])).digest('hex')+'.wav',file=path.join(this.cacheDir,name);
  if(!fresh)try{const cached=await fs.readFile(file);if(cached.length>44){const now=new Date();void fs.utimes(file,now,now).catch(()=>{});return new Uint8Array(cached)}}catch{/* not cached yet */}
  if(this.now()<this.pausedUntil)throw Error('CLOUD_PAUSED');
  let response:Response;
  try{
   response=await this.fetcher(`https://${settings.region}.tts.speech.microsoft.com/cognitiveservices/v1`,{method:'POST',headers:{'Ocp-Apim-Subscription-Key':key,'Content-Type':'application/ssml+xml','X-Microsoft-OutputFormat':'riff-24khz-16bit-mono-pcm','User-Agent':'GottesdienstRegie'},body:ssml,signal:signal?AbortSignal.any([signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000)});
  }catch(error){if(signal?.aborted)throw error;this.fail('offline',2)}
  if(response.status===401||response.status===403)this.fail('key',30);
  if(response.status===429)this.fail('quota',30);
  if(!response.ok)this.fail('failed',2);
  const audio=new Uint8Array(await response.arrayBuffer());
  if(audio.length<=44||audio.length>32*1024*1024||String.fromCharCode(...audio.slice(0,4))!=='RIFF')this.fail('failed',2);
  this.lastError='';
  void this.store(file,audio);
  return audio;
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
