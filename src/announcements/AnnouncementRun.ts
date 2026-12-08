import type {SpokenAnnouncement} from './types';
import type {AnnouncementSettings} from './settings';
import {isBundledAnnouncementVoice} from './settings';
import {extraLanguage,type AnnouncementLanguage,type ExtraAnnouncementLanguage} from './languages';
export class EnglishAnnouncementError extends Error{constructor(){super('English announcement preparation failed');this.name='EnglishAnnouncementError'}}
export const englishAnnouncementPreparationHint='Die englische Fassung konnte nicht vorbereitet werden. Bitte einen englischen Text ergänzen oder die Internetverbindung für den ersten Modelldownload prüfen.';
export const announcementFailure=(reason:unknown,fallback:string)=>reason instanceof EnglishAnnouncementError?englishAnnouncementPreparationHint:fallback;
export interface AnnouncementRunIO{
 translate?(text:string,signal:AbortSignal,target?:'en'|ExtraAnnouncementLanguage):Promise<string>;
 synthesize(text:string,language?:AnnouncementLanguage):Promise<Uint8Array>;
 /** Enabled additional languages, read at start so a saved change applies to the next announcement. */
 extraLanguages?():readonly ExtraAnnouncementLanguage[];
 /** Languages that could not be translated or spoken in this run. */
 extraFailed?(languages:readonly ExtraAnnouncementLanguage[]):void;
 cancelSynthesis():void;
 duck(percent:number|null):Promise<void>;
 play(kind:'gong'|'speech',data:Uint8Array,signal:AbortSignal,playing:()=>void):Promise<void>;
 indicator(active:boolean):void;
}
/** One owner for preparation, audio and attenuation; cancellation cannot release a newer run. */
export class AnnouncementRun{
 busy=false;private controller:AbortController|null=null;
 constructor(private io:AnnouncementRunIO){}
 cancel(){this.controller?.abort();this.io.cancelSynthesis()}
 async start(row:SpokenAnnouncement,percent:number,isCurrent:()=>boolean){
  if(this.busy)return;
  this.busy=true;const controller=new AbortController();this.controller=controller;let ducked=false;
  const current=()=>!controller.signal.aborted&&isCurrent();
  try{
   let english:string|undefined;try{english=(row.englishText?.trim()||await this.io.translate?.(row.text,controller.signal))?.trim()}catch{if(!current())return;throw new EnglishAnnouncementError()}
   if(!current())return;
   if(!english||[...english].length>10000)throw new EnglishAnnouncementError();
   const data=await this.io.synthesize(row.text,'de');
   if(!current())return;
   const englishData=await this.io.synthesize(english,'en');
   if(!current())return;
   // Extra languages are prepared while German and English play, one after another (one speech engine).
   // A missing model or voice for one language never silences the others; failures are reported once per run.
   const failed:ExtraAnnouncementLanguage[]=[];
   const extras=(async()=>{const ready:Uint8Array[]=[];for(const code of this.io.extraLanguages?.()??[]){
    try{const route=extraLanguage(code).translation,text=await this.io.translate?.(route.source==='de'?row.text:english!,controller.signal,code);if(!current())break;if(!text?.trim()||[...text].length>10000){failed.push(code);continue}ready.push(await this.io.synthesize(text.trim(),code))}
    catch{if(!current())break;failed.push(code)}
   }return ready})();
   ducked=true;await this.io.duck(percent);
   if(!current())return;
   const playing=()=>{if(current())this.io.indicator(true);else controller.abort()};
   await this.io.play('gong',data,controller.signal,playing);
   if(!current())return;
   await this.io.play('speech',data,controller.signal,playing);
   if(!current())return;
   await this.io.play('speech',englishData,controller.signal,playing);
   const prepared=await extras;if(failed.length)this.io.extraFailed?.(failed);
   for(const data of prepared){if(!current())return;await this.io.play('speech',data,controller.signal,playing)}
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
}
