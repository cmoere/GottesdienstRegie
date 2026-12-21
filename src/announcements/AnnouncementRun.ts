import type {SpokenAnnouncement} from './types';
import type {AnnouncementSettings} from './settings';
import {isBundledAnnouncementVoice} from './settings';
import {speakableText} from './textSelection';
import {guardedTranslation} from './translationGuard';
import {extraLanguage,type AnnouncementLanguage,type ExtraAnnouncementLanguage} from './languages';
export class EnglishAnnouncementError extends Error{constructor(){super('English announcement preparation failed');this.name='EnglishAnnouncementError'}}
export const englishAnnouncementPreparationHint='Die englische Fassung konnte nicht vorbereitet werden. Bitte einen englischen Text ergänzen oder die Internetverbindung für den ersten Modelldownload prüfen.';
export const announcementFailure=(reason:unknown,fallback:string)=>reason instanceof EnglishAnnouncementError?englishAnnouncementPreparationHint:fallback;
export interface AnnouncementRunIO{
 translate?(text:string,signal:AbortSignal,target?:'en'|ExtraAnnouncementLanguage):Promise<string>;
 synthesize(text:string,language?:AnnouncementLanguage):Promise<Uint8Array>;
 /** Enabled additional languages, read at start so a saved change applies to the next announcement. */
 extraLanguages?():readonly ExtraAnnouncementLanguage[];
 /** Whether German and English are spoken (both by default). */
 baseLanguages?():{german:boolean;english:boolean};
 /** Languages that could not be translated or spoken in this run. */
 extraFailed?(languages:readonly ExtraAnnouncementLanguage[]):void;
 cancelSynthesis():void;
 duck(percent:number|null):Promise<void>;
 play(kind:'gong'|'speech',data:Uint8Array,signal:AbortSignal,playing:()=>void):Promise<void>;
 indicator(active:boolean):void;
 /** Short, natural pause between two languages. */
 pause?(signal:AbortSignal):Promise<void>;
 /** Spoken texts of this announcement (all languages), e.g. for the preacher's web view. */
 texts?(texts:{language:string;text:string}[]):void;
}
/** One owner for preparation, audio and attenuation; cancellation cannot release a newer run. */
export class AnnouncementRun{
 busy=false;private controller:AbortController|null=null;
 /** Longest wait for a further language after the previous one has finished playing. */
 extraWaitMs=45_000;
 constructor(private io:AnnouncementRunIO){}
 cancel(){this.controller?.abort();this.io.cancelSynthesis()}
 async start(input:SpokenAnnouncement,percent:number,isCurrent:()=>boolean){
  if(this.busy)return;
  const row={...input,text:speakableText(input.text),...(input.englishText!==undefined?{englishText:speakableText(input.englishText)}:{})};
  this.busy=true;const controller=new AbortController();this.controller=controller;let ducked=false;
  const current=()=>!controller.signal.aborted&&isCurrent();
  try{
   const codes=[...(this.io.extraLanguages?.()??[])],base=this.io.baseLanguages?.()??{german:true,english:true};
   const speakEnglish=base.english,speakGerman=base.german||(!speakEnglish&&!codes.length);
   // English is also needed as the source of languages that are translated from English.
   const needEnglish=speakEnglish||codes.some(code=>extraLanguage(code).translation.source!=='de');
   let english:string|undefined,implausible=false;
   if(needEnglish){try{
     // English from the congregation data is used as written; otherwise a guarded, sentence-wise machine translation.
     const own=row.englishText?.trim(),translate=this.io.translate?.bind(this.io);
     const raw=own||(translate?await guardedTranslation(row.text,sentence=>translate(sentence,controller.signal)):undefined);
     english=raw===undefined?undefined:speakableText(raw);
     if(!own&&translate&&english===undefined)implausible=true;
    }catch{if(!current())return;throw new EnglishAnnouncementError()}
    if(!current())return;
    if(english!==undefined&&[...english].length>10000)english=undefined;
    // An implausible translation is left out: the announcement is spoken in German only.
    if(!english&&!implausible)throw new EnglishAnnouncementError();
    if(!english&&!speakGerman&&!codes.some(code=>extraLanguage(code).translation.source==='de'))throw new EnglishAnnouncementError();}
   const germanData=speakGerman?await this.io.synthesize(row.text,'de'):null;
   if(!current())return;
   const englishData=speakEnglish&&english?await this.io.synthesize(english,'en'):null;
   if(!current())return;
   // Extra languages are prepared one after another (one speech engine) while German and English play, and each is
   // played as soon as it is ready. A language that is not ready within the waiting time is skipped and reported,
   // so the announcement never hangs after English and the music is never left lowered.
   const spoken=[...(speakGerman?[{language:'de',text:row.text}]:[]),...(englishData?[{language:'en',text:english!}]:[])];if(spoken.length)this.io.texts?.(spoken);
   const failed:ExtraAnnouncementLanguage[]=[];
   const slots=codes.map(()=>{let resolve!:(value:Uint8Array|null)=>void;const promise=new Promise<Uint8Array|null>(done=>{resolve=done});return {promise,resolve}});
   void (async()=>{for(const [index,code] of codes.entries()){
    try{if(!current())break;const route=extraLanguage(code).translation;if(route.source!=='de'&&!english)throw Error('NO_ENGLISH_SOURCE');const translated=await this.io.translate?.(route.source==='de'?row.text:english!,controller.signal,code),text=translated===undefined?undefined:speakableText(translated);if(!current())break;if(text?.trim()&&[...text].length<=10000){spoken.push({language:code,text:text.trim()});this.io.texts?.([...spoken])}slots[index].resolve(text?.trim()&&[...text].length<=10000?await this.io.synthesize(text.trim(),code):null)}
    catch{slots[index].resolve(null)}
   }for(const slot of slots)slot.resolve(null)})();
   ducked=true;await this.io.duck(percent);
   if(!current())return;
   const playing=()=>{if(current())this.io.indicator(true);else controller.abort()};
   const first=germanData??englishData;let spokenBefore=false;
   await this.io.play('gong',first??new Uint8Array(),controller.signal,playing);
   if(!current())return;
   for(const audio of [germanData,englishData]){if(!audio)continue;if(spokenBefore){await this.io.pause?.(controller.signal);if(!current())return}await this.io.play('speech',audio,controller.signal,playing);spokenBefore=true;if(!current())return}
   for(const [index,code] of codes.entries()){
    if(!current())return;
    let timer:ReturnType<typeof setTimeout>|undefined;
    const audio=await Promise.race([slots[index].promise,new Promise<null>(done=>{timer=setTimeout(()=>done(null),this.extraWaitMs)})]);clearTimeout(timer);
    if(!current())return;
    if(!audio){failed.push(code);continue}
    if(spokenBefore){await this.io.pause?.(controller.signal);if(!current())return}
    await this.io.play('speech',audio,controller.signal,playing);spokenBefore=true;
   }
   if(failed.length)this.io.extraFailed?.(failed);
  }catch(error){if(!controller.signal.aborted)throw error}
  finally{
   try{if(ducked){this.io.indicator(false);await this.io.duck(null)}}
   finally{this.controller=null;this.busy=false}
  }
 }
}
export class AnnouncementScheduler{
 private context:string|null=null;private due=0;private lastId='';
 next({now,context,settings,rows,busy}:{now:number;context:string|null;settings:AnnouncementSettings;rows:SpokenAnnouncement[];busy:boolean}):SpokenAnnouncement|null{
  if(!context||!settings.enabled||!isBundledAnnouncementVoice(settings.voiceId)){this.context=null;this.lastId='';return null}
  if(context!==this.context){this.context=context;this.due=now+settings.intervalMinutes*60_000;this.lastId='';return null}
  if(busy||now<this.due)return null;
  this.due=now+settings.intervalMinutes*60_000;
  if(!rows.length)return null;
  const previous=rows.findIndex(row=>row.id===this.lastId),row=rows[(previous+1)%rows.length];this.lastId=row.id;return row;
 }
 /** The pause between two announcements counts from the end of the last one, however long it was. */
 finished(now:number,settings:Pick<AnnouncementSettings,'intervalMinutes'>){this.due=Math.max(this.due,now+settings.intervalMinutes*60_000)}
}
