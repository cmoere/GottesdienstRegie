import type {EspeakService} from './EspeakService';
import type {BundledSpeechService} from './BundledSpeechService';
import {bundledAnnouncementVoice,isBundledAnnouncementVoice} from '../../src/announcements/settings';
import {normalizeReadingSettings,type SpeechReadingSettings} from '../../src/announcements/readingSettings';
import type {CloudVoiceSettings} from '../../src/announcements/cloudVoices';
import type {CloudSpeechService} from './CloudSpeechService';
import {prepareGermanSpeech} from './prepareGermanSpeech';
import {isAnnouncementLanguage,type AnnouncementLanguage} from '../../src/announcements/languages';
/** The native device repository owns the selection; renderer requests contain text only.
 *  With the natural cloud voice switched on, Microsoft speaks; on any cloud error the bundled voice takes over. */
export function deviceSelectedSpeech(engine:Pick<BundledSpeechService,'status'|'cancel'>&{synthesize:(text:unknown,voiceId:string,reading?:SpeechReadingSettings,language?:AnnouncementLanguage)=>Promise<Uint8Array>},repository:{readAnnouncements:()=>Promise<{voiceId:string;reading?:SpeechReadingSettings;cloudVoice?:CloudVoiceSettings}>},cloud?:Pick<CloudSpeechService,'synthesize'>){
 let controller:AbortController|null=null;
 const bundled=(text:unknown,voice:string,settings:{reading?:SpeechReadingSettings},language:AnnouncementLanguage)=>language!=='de'?engine.synthesize(text,voice,settings.reading,language):settings.reading?engine.synthesize(text,voice,settings.reading):engine.synthesize(text,voice);
 return {status:()=>engine.status(),cancel:()=>{controller?.abort();engine.cancel()},synthesize:async(text:unknown,language:unknown='de')=>{
  if(!isAnnouncementLanguage(language))throw Error('Ungültige Ansagensprache.');
  const settings=await repository.readAnnouncements(),voice=isBundledAnnouncementVoice(settings.voiceId)?settings.voiceId:bundledAnnouncementVoice;
  if(cloud&&settings.cloudVoice?.enabled&&typeof text==='string'&&text.trim()&&[...text].length<=10000&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text)){
   const prepared=language==='de'?prepareGermanSpeech(text):text,current=new AbortController();controller=current;
   try{if([...prepared].length<=10000)return await cloud.synthesize(prepared,settings.cloudVoice,language,normalizeReadingSettings(settings.reading),current.signal)}
   catch{if(current.signal.aborted)throw Error('Durchsage abgebrochen.')}
   finally{if(controller===current)controller=null}
  }
  return bundled(text,voice,settings,language);
 }};
}
export class SpeechAccess<Event>{
 constructor(private engine:Pick<EspeakService,'status'|'cancel'>&{synthesize:(text:unknown,language?:AnnouncementLanguage)=>Promise<Uint8Array>},private isControl:(event:Event)=>boolean){}
 authorize(event:Event){if(!this.isControl(event))throw Error('Sprachausgabe ist nur im Steuerfenster verfügbar.')}
 async status(event:Event){this.authorize(event);return this.engine.status()}
 async synthesize(event:Event,text:unknown,language:unknown='de'){this.authorize(event);if(!isAnnouncementLanguage(language))throw Error('Ungültige Ansagensprache.');return language!=='de'?this.engine.synthesize(text,language):this.engine.synthesize(text)}
 cancel(event:Event){this.authorize(event);this.engine.cancel()}
}
export class SpeechIndicator{
 private state={revision:0,active:false};private timer:ReturnType<typeof setTimeout>|undefined;
 constructor(private publish:(state:{revision:number;active:boolean})=>void){}
 snapshot(){return{...this.state}}
 set(value:unknown){
  if(typeof value!=='boolean')throw Error('Ungültiger Durchsagestatus.');
  clearTimeout(this.timer);
  if(value)this.timer=setTimeout(()=>this.set(false),4000);
  if(value!==this.state.active){this.state={revision:this.state.revision+1,active:value};this.publish(this.snapshot())}
 }
 dispose(){clearTimeout(this.timer);this.set(false)}
}
