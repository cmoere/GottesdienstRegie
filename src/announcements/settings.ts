import {normalizeReadingSettings,validateReadingSettings,type SpeechReadingSettings} from './readingSettings';
import {bundledVoices,type BundledVoiceId} from './voices';
import {validateSpecialAnnouncements,type SpecialAnnouncement} from './specialTexts';
import {validateExtraLanguages,type AnnouncementLanguage,type ExtraAnnouncementLanguage} from './languages';
import {normalizeCloudVoice,validateCloudVoice,type CloudVoiceSettings} from './cloudVoices';
export const announcementGongPath = 'audio/announcement-gong.wav';
export const specialAnnouncementGongPath = 'audio/special-announcement-gong.wav';
/** Two-tone gong for automatic delay and early-start announcements in the pre-programme loop. */
export const delayAnnouncementGongPath = 'audio/delay-announcement-gong.wav';

export interface AnnouncementSettings {
  enabled:boolean;
  intervalMinutes:number;
  musicRemainingPercent:number;
  voiceId:string;
  speakerId:number|null;
  voiceAccepted:boolean;
  reading?:SpeechReadingSettings;
  specialAnnouncements?:SpecialAnnouncement[];
  delayAnnouncements?:boolean;
  /** Spoken after German and English, in fixed order. */
  extraLanguages?:ExtraAnnouncementLanguage[];
  /** German and English can be switched off; German only while at least one other language stays on. */
  germanEnabled?:boolean;
  englishEnabled?:boolean;
  /** Lower other programs (Spotify, browser …) during announcements; on unless switched off. */
  duckExternalAudio?:boolean;
  /** Background music during an announcement: lowered to musicRemainingPercent (default) or paused and resumed afterwards. */
  musicMode?:AnnouncementMusicMode;
  /** Automatic announcements wait for an audible video or audio slide to end, at most this long; otherwise it is paused. */
  mediaMaxWaitMinutes?:number;
  /** Natural Microsoft voice on this PC (the key is kept encrypted by the desktop app, never here). */
  cloudVoice?:CloudVoiceSettings;
}
export type AnnouncementMusicMode='duck'|'pause';
export const DEFAULT_MEDIA_MAX_WAIT_MINUTES=3;
export const announcementMusicMode=(settings:Pick<AnnouncementSettings,'musicMode'>):AnnouncementMusicMode=>settings.musicMode==='pause'?'pause':'duck';
export const announcementMediaMaxWaitMinutes=(settings:Pick<AnnouncementSettings,'mediaMaxWaitMinutes'>)=>settings.mediaMaxWaitMinutes??DEFAULT_MEDIA_MAX_WAIT_MINUTES;

export type SharedAnnouncementState={status:'synced'|'pending'|'offline'|'login-required'|'no-access'|'error';lastSyncAt?:string;repository:string};
export interface AnnouncementSettingsBridge {
  readSettings(): Promise<AnnouncementSettings>;
  writeSettings(value: AnnouncementSettings): Promise<AnnouncementSettings>;
  engineStatus?():Promise<{ready:boolean;name:string}>;
  chooseEngine?():Promise<{ready:boolean;name:string}>;
  synthesize?(text:string,language?:AnnouncementLanguage):Promise<Uint8Array>;
  prepareLanguage?(language:ExtraAnnouncementLanguage):Promise<{ready:boolean}>;
  cancel?():Promise<void>;
  setIndicator?(active:boolean):Promise<void>;
  getIndicator?():Promise<{revision:number;active:boolean}>;
  onIndicator?(callback:(state:{revision:number;active:boolean})=>void):()=>void;
  /** Shared settings (music level, further languages) changed on another PC. */
  onSettingsChanged?(callback:()=>void):()=>void;
  sharedState?():Promise<SharedAnnouncementState>;
  onSharedState?(callback:(state:SharedAnnouncementState)=>void):()=>void;
}

const fields=new Set(['enabled','intervalMinutes','musicRemainingPercent','voiceId','speakerId','voiceAccepted','reading','specialAnnouncements','delayAnnouncements','extraLanguages','germanEnabled','englishEnabled','duckExternalAudio','musicMode','mediaMaxWaitMinutes','cloudVoice']);
const modelId='de_DE-mls-medium';
const validSpeaker=(value:unknown):value is number=>typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<236;
export const bundledAnnouncementVoice='marytts:dfki-pavoque-neutral';
export const bundledFemaleAnnouncementVoice='marytts:bits1-hsmm';
export const isBundledAnnouncementVoice=(id:unknown):id is BundledVoiceId=>bundledVoices.some(voice=>voice.id===id);
const supportedVoice=(id:unknown)=>id===modelId||id==='espeak-ng:de'||isBundledAnnouncementVoice(id);
const validVoiceSpeaker=(id:unknown,value:unknown)=>id==='espeak-ng:de'||isBundledAnnouncementVoice(id)?value===0:validSpeaker(value);
/** A voice and speaker that belong together and can be used for announcements. */
export const validVoicePair=(id:unknown,speaker:unknown)=>supportedVoice(id)&&speaker!==null&&speaker!==undefined&&validVoiceSpeaker(id,speaker);
const inRange=(value:unknown,min:number,max:number):value is number=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max;

/** Read old/corrupt settings safely, but never activate an unchosen voice. */
export function normalizeAnnouncementSettings(value:unknown):AnnouncementSettings {
  const raw=value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
  const supported=supportedVoice(raw.voiceId);
  const speakerId=supported&&validVoiceSpeaker(raw.voiceId,raw.speakerId)?raw.speakerId as number:null;
  const voiceAccepted=raw.voiceAccepted===true&&speakerId!==null;
  let specialAnnouncements:SpecialAnnouncement[]=[];
  try{specialAnnouncements=validateSpecialAnnouncements(raw.specialAnnouncements)}catch{/* Invalid stored libraries stay silent. */}
  return {
    ...(raw.specialAnnouncements!==undefined?{specialAnnouncements}:{}),
    ...(typeof raw.delayAnnouncements==='boolean'?{delayAnnouncements:raw.delayAnnouncements}:{}),
    ...(raw.extraLanguages!==undefined?{extraLanguages:(()=>{try{return validateExtraLanguages(raw.extraLanguages)}catch{return []}})()}:{}),
    ...(raw.reading!==undefined?{reading:normalizeReadingSettings(raw.reading)}:{}),
    ...(raw.englishEnabled===false?{englishEnabled:false}:{}),
    ...(raw.duckExternalAudio===false?{duckExternalAudio:false}:{}),
    // Stored explicitly once chosen, so switching back to the default also reaches the other control PCs.
    ...(raw.musicMode==='pause'||raw.musicMode==='duck'?{musicMode:raw.musicMode}:{}),
    ...(normalizeCloudVoice(raw.cloudVoice)?{cloudVoice:normalizeCloudVoice(raw.cloudVoice)}:{}),
    ...(Number.isInteger(raw.mediaMaxWaitMinutes)&&inRange(raw.mediaMaxWaitMinutes,0,15)?{mediaMaxWaitMinutes:raw.mediaMaxWaitMinutes as number}:{}),
    ...(raw.germanEnabled===false&&(raw.englishEnabled!==false||(Array.isArray(raw.extraLanguages)&&raw.extraLanguages.length>0))?{germanEnabled:false}:{}),
    enabled:raw.enabled===true&&voiceAccepted,
    intervalMinutes:inRange(raw.intervalMinutes,1,120)?raw.intervalMinutes:5,
    musicRemainingPercent:inRange(raw.musicRemainingPercent,0,100)?raw.musicRemainingPercent:20,
    voiceId:isBundledAnnouncementVoice(raw.voiceId)?raw.voiceId:raw.voiceId==='espeak-ng:de'?'espeak-ng:de':modelId,speakerId,voiceAccepted,
  };
}

/** Strict persistence/IPC boundary: no coercion, arbitrary model path or extra data. */
export function validateAnnouncementSettings(value:unknown):AnnouncementSettings {
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Ungültige Ansageneinstellungen.');
  const raw=value as Record<string,unknown>;
  if(raw.reading!==undefined)validateReadingSettings(raw.reading);
  if(raw.specialAnnouncements!==undefined)validateSpecialAnnouncements(raw.specialAnnouncements);
  if(raw.extraLanguages!==undefined)validateExtraLanguages(raw.extraLanguages);
  if(raw.duckExternalAudio!==undefined&&typeof raw.duckExternalAudio!=='boolean')throw Error('Ungültige Einstellung für die Absenkung anderer Programme.');
  if(raw.cloudVoice!==undefined)validateCloudVoice(raw.cloudVoice);
  if(raw.musicMode!==undefined&&raw.musicMode!=='duck'&&raw.musicMode!=='pause')throw Error('Ungültige Einstellung für die Musik während einer Durchsage.');
  if(raw.mediaMaxWaitMinutes!==undefined&&!(Number.isInteger(raw.mediaMaxWaitMinutes)&&inRange(raw.mediaMaxWaitMinutes,0,15)))throw Error('Bitte eine Wartezeit für Videos von 0 bis 15 Minuten wählen.');
  if(raw.delayAnnouncements!==undefined&&typeof raw.delayAnnouncements!=='boolean')throw Error('Ungültige Einstellung für Verspätungsansagen.');
  if((raw.germanEnabled!==undefined&&typeof raw.germanEnabled!=='boolean')||(raw.englishEnabled!==undefined&&typeof raw.englishEnabled!=='boolean'))throw Error('Ungültige Ansagesprachen.');
  if(Object.keys(raw).some(key=>!fields.has(key))
    ||typeof raw.enabled!=='boolean'||typeof raw.voiceAccepted!=='boolean'
    ||!inRange(raw.intervalMinutes,1,120)||!inRange(raw.musicRemainingPercent,0,100)
    ||!supportedVoice(raw.voiceId)||(raw.speakerId!==null&&!validVoiceSpeaker(raw.voiceId,raw.speakerId))
    ||(raw.voiceAccepted===true&&raw.speakerId===null)
    ||(raw.enabled===true&&(raw.voiceAccepted!==true||raw.speakerId===null)))
      throw Error('Bitte Intervall, Musikpegel und eine bewusst gewählte Stimme prüfen.');
  return normalizeAnnouncementSettings(raw);
}

/** Languages that are spoken, in order: German (if on), English (if on), then the further languages. */
export function spokenAnnouncementLanguages(settings:Pick<AnnouncementSettings,'germanEnabled'|'englishEnabled'|'extraLanguages'>){
 const extra=settings.extraLanguages??[],english=settings.englishEnabled!==false,german=settings.germanEnabled!==false||(!english&&!extra.length);
 return {german,english,extra};
}
