import {defaultCcliSettings} from './songCcli';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { defaultKeyboardShortcuts, type KeyboardShortcuts, type ShortcutAction } from './shortcuts';
import { defaultAudioRouting, type AudioRoute, type AudioRouteConfig, type AudioRouting } from './audioRouting';
import { normalizeReleasedGermanRegion, type GermanRegionId } from '../shared/regional/catalog';

export type Language='de'|'gsw'|'en'|'nl'|'da'|'no'|'sv'|'fi'|'fr'|'it'|'es'|'uk'|'ru'|'tr'|'ar'|'pl'|'pt-BR';
export type ThemeMode='system'|'light'|'dark';
export type VideoFit='contain'|'cover'|'fill';
export type AudioEqualizerMode='standard'|'custom';
export interface AudioEqualizerSettings{mode:AudioEqualizerMode;bands:number[]}
export interface PublicInterestSettings{enabled:boolean;preLoop:boolean;postLoop:boolean;durationSeconds:number;interval:3|5|10;showQr:boolean;categories:string[]}
export interface VideoInputSource{id:string;deviceId:string;name:string;enabled:boolean;width:number;height:number;frameRate:number;audioEnabled:boolean;audioDeviceId:string;volume:number;monitoring:'off'|'operator'|'live';fit:VideoFit;crop:{left:number;right:number;top:number;bottom:number};brightness:number;contrast:number;saturation:number;hue:number}
export type QuickScreenType='logo'|'black'|'empty'|'noText'|'amen'|'countdown'|'bible'|'custom'|'quizJoin'|'screenTest'|'fireAlarm'|'amokAlarm';
export interface QuickScreenConfig{id:string;type:QuickScreenType;name:string;enabled:boolean;targets:string[];text?:string;background?:string;duration?:number;screenQuiz?:boolean;screenQuizTake?:{screenQuizQuestionsJson:string;screenQuizStartedAtMs:number};startedAtMs?:number;activatedAtMs?:number;technicalIssueEnglishText?:string;endText?:string;order:number;imageUrl?:string;joinUrl?:string;joinCode?:string;pages?:string[][];pageIndex?:number;reference?:string;translation?:string;osb?:import('./osb/types').OsbSettings;testPattern?:import('./screenTest').ScreenTestPatternId;testRunId?:string}
const screenTestQuickScreen:QuickScreenConfig={id:'screen-test',type:'screenTest',name:'Bildschirmtest',enabled:true,targets:['main'],testPattern:'bars',order:8};
const technicalIssueQuickScreen:QuickScreenConfig={id:'technical-issue',type:'custom',name:'Technische Störung',text:'Technische Störung\nWir bitten um etwas Geduld.',enabled:true,targets:['main'],background:'#000000',order:7};
/** Emergency screens for MAIN; texts stay editable in the quick screen settings. */
/** Evacuation screen as in venues: escape-route green with the emergency-exit pictogram, short steps.
 *  First line: headline; each further line: one step. */
export const fireAlarmQuickScreen:QuickScreenConfig={id:'fire-alarm',type:'fireAlarm',name:'Feueralarm',text:'Bitte verlassen Sie jetzt das Gebäude\nRuhig zum nächsten Notausgang gehen – den grünen Schildern folgen\nAufzüge nicht benutzen\nKindern und Menschen mit Einschränkungen helfen\nTreffpunkt: Sammelstelle vor dem Gebäude\nDen Anweisungen der Ordner folgen',technicalIssueEnglishText:'Please leave the building now\nWalk calmly to the nearest emergency exit – follow the green signs\nDo not use the lifts\nHelp children and people with disabilities\nMeet at the assembly point outside\nFollow the stewards’ instructions',enabled:true,targets:['main'],background:'#00804a',order:9};
/** Threat situation as police guidance recommends: plain words, no code word, dark and calm screen. */
export const amokAlarmQuickScreen:QuickScreenConfig={id:'amok-alarm',type:'amokAlarm',name:'Amokalarm',text:'Bleiben Sie im Raum. Die Polizei ist alarmiert.\nTüren schließen, abschließen und verbarrikadieren\nVon Türen und Fenstern fernhalten, flach auf den Boden legen\nRuhig sein, Licht und Ton von Geräten aus, Handys lautlos\nDen Raum erst verlassen, wenn die Polizei es sagt',technicalIssueEnglishText:'Stay in the room. The police have been alerted.\nClose, lock and barricade the doors\nKeep away from doors and windows, lie flat on the floor\nStay quiet, switch off lights and sound of devices, silence phones\nOnly leave when the police tell you to',enabled:true,targets:['main'],background:'#111214',order:10};
const previousAlarmTexts:Record<string,string[]>={'fire-alarm':['FEUERALARM\nBitte verlassen Sie das Gebäude ruhig über die gekennzeichneten Notausgänge. Folgen Sie den Anweisungen der Ordner.','FIRE ALARM\nPlease leave the building calmly through the marked emergency exits. Follow the stewards’ instructions.','#c8102e'],'amok-alarm':['AMOKALARM\nRuhe bewahren. Türen schließen und verriegeln, von Türen und Fenstern fernhalten, in Deckung gehen. Handys lautlos. Den Raum erst auf Anweisung der Polizei verlassen.','LOCKDOWN ALERT\nStay calm. Close and lock the doors, keep away from doors and windows, take cover. Silence your phones. Only leave when the police tell you to.','#0b1f4d']};
/** Saved alarm screens that still carry the former default texts get the new ones; own texts stay untouched. */
function upgradeAlarmTexts(quick:unknown):unknown{
 if(!quick||typeof quick!=='object')return quick;const value=quick as QuickScreenConfig,previous=previousAlarmTexts[value.id];if(!previous)return quick;
 const current=value.id==='fire-alarm'?fireAlarmQuickScreen:amokAlarmQuickScreen;
 return{...value,...(value.text===previous[0]?{text:current.text}:{}),...(value.technicalIssueEnglishText===previous[1]?{technicalIssueEnglishText:current.technicalIssueEnglishText}:{}),...(value.background===previous[2]?{background:current.background}:{})};
}
const defaultQuickScreens:QuickScreenConfig[]=[
  {id:'logo',type:'logo',name:'Logo',enabled:true,targets:['main'],background:'#000000',order:0},
  {id:'black',type:'black',name:'Schwarz',enabled:true,targets:['main'],order:1},
  {id:'empty',type:'empty',name:'Leer',enabled:true,targets:['main'],background:'#000000',order:2},
  {id:'no-text',type:'noText',name:'Ohne Text',enabled:true,targets:['main'],order:3},
  {id:'amen',type:'amen',name:'Amen',enabled:true,targets:['main'],text:'Amen!',background:'#162d36',duration:6,order:4},
  {id:'countdown',type:'countdown',name:'Countdown',enabled:true,targets:['main'],duration:300,endText:'Wir beginnen gleich',background:'#000000',order:5},
  {id:'bible',type:'bible',name:'Bibel einblenden',enabled:true,targets:['main'],order:6},
  technicalIssueQuickScreen,screenTestQuickScreen,fireAlarmQuickScreen,amokAlarmQuickScreen
];

export interface PreferencesState {
  songTranslationMode:import('./songTranslation').SongTranslationMode;
  setSongTranslationMode:(mode:import('./songTranslation').SongTranslationMode)=>void;
  language:Language;
  germanRegion:GermanRegionId|null;
  theme:ThemeMode;
  blackWhite:boolean;
  reduceMotion:boolean;
  compactMode:boolean;
  showLoginBackgrounds:boolean;
  reopenLastPresentation:boolean;
  highContrast:boolean;
  largeText:boolean;
  operatorScale:0|1|2|3|4;
  strongFocus:boolean;
  dyslexiaFriendly:boolean;
  canvasGridSize:number;
  canvasSnapEnabled:boolean;
  canvasSnapGuides:boolean;
  audioOutputDevice:string;
  audioInputDevice:string;
  outputVolume:number;
  inputGain:number;
  noiseSuppression:boolean;
  echoCancellation:boolean;
  playAudioInPreview:boolean;
  /** Show the running announcement text in the web control (on unless switched off). */
  remoteAnnouncementTicker?:boolean;
  setRemoteAnnouncementTicker:(value:boolean)=>void;
  operatorSoundsEnabled:boolean;
  audioEqualizer:AudioEqualizerSettings;
  audioRouting:AudioRouting;
  timelineThumbnails:boolean;
  videoInputSources:VideoInputSource[];
  quickScreens:QuickScreenConfig[];
  showServiceCountdown:boolean;
  /** Single click in the running order while ON AIR: only jump to the element (Proclaim default) or show its first slide at once (old behaviour). */
  orderOfServiceClick:'scroll'|'present';
  /** Slide strip at the bottom: every slide of the service (Proclaim) or only the selected element. */
  filmstripScope?:'service'|'item';
  setFilmstripScope:(value:'service'|'item')=>void;
  /** Show expected start times in the running order (Proclaim "Target Start Times"). */
  showTargetTimes?:boolean;
  setShowTargetTimes:(value:boolean)=>void;
  setOrderOfServiceClick:(value:'scroll'|'present')=>void;
  weatherWarningsEnabled:boolean;
  /** CCLI mode: song credits (title, authors, copyright, CCLI song and licence number) on song slides. */
  ccli?:import('./songCcli').CcliSettings;
  /** Visitors read along on their phones in the church Wi-Fi (off by default). */
  followAlongEnabled?:boolean;
  lowerThirds?:import('./lowerThird').LowerThirdSettings;
  /** Stage display built from blocks (see stageLayout.tsx). */
  stageLayout?:import('./stageLayout').StageLayout;
  setStageLayout:(value:import('./stageLayout').StageLayout)=>void;
  setLowerThirds:(value:import('./lowerThird').LowerThirdSettings)=>void;
  setFollowAlongEnabled:(value:boolean)=>void;
  setCcli:(patch:Partial<import('./songCcli').CcliSettings>)=>void;
  setWeatherWarningsEnabled:(value:boolean)=>void;
  /** Adds a local English translation below official German warnings. */
  weatherWarningsEnglish?:boolean;
  setWeatherWarningsEnglish:(value:boolean)=>void;
  setShowServiceCountdown:(value:boolean)=>void;
  keyboardShortcuts:KeyboardShortcuts;
  defaultFont:string;
  defaultFontSize:number;
  defaultFontWeight:number;
  defaultFontStyle:'normal'|'italic';
  ceraProFileName:string;
  unsplashAccessKey:string;
  aiEnabled:boolean;
  publicInterest:PublicInterestSettings;
  sharedDeviceAutoLogout:boolean;
  sharedDeviceTimeoutMinutes:number;
  logoutAfterOffAir:boolean;
  logoutAfterOffAirMinutes:number;
  setLanguage:(language:Language)=>void;
  setGermanRegion:(region:GermanRegionId|null)=>void;
  setTheme:(theme:ThemeMode)=>void;
  setBlackWhite:(blackWhite:boolean)=>void;
  setReduceMotion:(reduceMotion:boolean)=>void;
  setCompactMode:(compactMode:boolean)=>void;
  setShowLoginBackgrounds:(showLoginBackgrounds:boolean)=>void;
  setReopenLastPresentation:(value:boolean)=>void;
  setHighContrast:(value:boolean)=>void;
  setLargeText:(value:boolean)=>void;
  setOperatorScale:(value:0|1|2|3|4)=>void;
  setStrongFocus:(value:boolean)=>void;
  setDyslexiaFriendly:(value:boolean)=>void;
  setCanvasGridSize:(value:number)=>void;
  setCanvasSnapEnabled:(value:boolean)=>void;
  setCanvasSnapGuides:(value:boolean)=>void;
  setAudioOutputDevice:(value:string)=>void;
  setAudioInputDevice:(value:string)=>void;
  setOutputVolume:(value:number)=>void;
  setInputGain:(value:number)=>void;
  setNoiseSuppression:(value:boolean)=>void;
  setEchoCancellation:(value:boolean)=>void;
  setPlayAudioInPreview:(value:boolean)=>void;
  setOperatorSoundsEnabled:(value:boolean)=>void;
  setAudioEqualizer:(patch:Partial<AudioEqualizerSettings>)=>void;
  setAudioDefaultOutput:(deviceId:string)=>void;
  setAudioRoute:(route:AudioRoute,patch:Partial<AudioRouteConfig>)=>void;
  setTimelineThumbnails:(value:boolean)=>void;
  setVideoInputSources:(value:VideoInputSource[])=>void;
  setQuickScreens:(value:QuickScreenConfig[])=>void;
  setKeyboardShortcut:(action:ShortcutAction,value:string)=>void;
  resetKeyboardShortcuts:()=>void;
  setDefaultFont:(value:string)=>void;
  setDefaultFontSize:(value:number)=>void;
  setDefaultFontWeight:(value:number)=>void;
  setDefaultFontStyle:(value:'normal'|'italic')=>void;
  setCeraProFileName:(value:string)=>void;
  setUnsplashAccessKey:(value:string)=>void;
  setAiEnabled:(value:boolean)=>void;
  setPublicInterest:(patch:Partial<PublicInterestSettings>)=>void;
  setSharedDeviceSecurity:(patch:Partial<Pick<PreferencesState,'sharedDeviceAutoLogout'|'sharedDeviceTimeoutMinutes'|'logoutAfterOffAir'|'logoutAfterOffAirMinutes'>>)=>void;
}

function detectedLanguage():Language{
  const code=typeof navigator==='undefined'?'de':navigator.language.toLowerCase().split('-')[0];
  if(code==='de'&&navigator.language.toLowerCase().includes('-ch'))return 'gsw';
  if(navigator.language.toLowerCase()==='pt-br')return 'pt-BR';
  if(code==='en'||code==='nl'||code==='da'||code==='no'||code==='nb'||code==='nn'||code==='sv'||code==='fi'||code==='fr'||code==='it'||code==='es'||code==='uk'||code==='ru'||code==='tr'||code==='ar'||code==='pl')return code==='nb'||code==='nn'?'no':code;
  return 'de';
}

export function migratePreferencesForV44(persisted:unknown){
  return {playAudioInPreview:true,...(persisted&&typeof persisted==='object'?persisted:{}),operatorScale:3 as const};
}

export function migratePreferencesForV60(persisted:unknown){
  return migratePreferencesForV44(persisted);
}

export function migratePreferencesForV61(persisted:unknown){const previous=migratePreferencesForV60(persisted),operatorSoundsEnabled=(previous as Record<string,unknown>).operatorSoundsEnabled;return{...previous,operatorSoundsEnabled:typeof operatorSoundsEnabled==='boolean'?operatorSoundsEnabled:true}}

export function migratePreferencesForV63(persisted:unknown){
  const previous=migratePreferencesForV61(persisted) as Record<string,unknown>;
  const {aiAssistant: _removedAssistantPreferences, ...remaining}=previous;
  return remaining;
}

export function migratePreferencesForV84(persisted:unknown){
  const previous=persisted&&typeof persisted==='object'&&!Array.isArray(persisted)
    ? persisted as Record<string,unknown> : {};
  const quickScreens=Array.isArray(previous.quickScreens)?previous.quickScreens:undefined;
  const normalized=quickScreens?quickScreens.map(upgradeAlarmTexts) as typeof quickScreens:undefined;
  if(normalized)for(const item of [technicalIssueQuickScreen,screenTestQuickScreen,fireAlarmQuickScreen,amokAlarmQuickScreen])if(!normalized.some(quick=>(quick as QuickScreenConfig|null)?.id===item.id))normalized.push({...item,order:normalized.length});
  // Slides now use Inter: the former default font Cera Pro becomes Inter.
  return {...previous,germanRegion:normalizeReleasedGermanRegion(previous.germanRegion),...(normalized?{quickScreens:normalized}:{}),...(previous.defaultFont==='Cera Pro'?{defaultFont:'Inter'}:{})};
}

export const usePreferences=create<PreferencesState>()(persist(set=>({
  songTranslationMode:'parentheses',
  setSongTranslationMode:songTranslationMode=>set({songTranslationMode}),
  language:detectedLanguage(),
  germanRegion:null,
  theme:'dark',
  blackWhite:false,
  reduceMotion:false,
  compactMode:false,
  showLoginBackgrounds:true,
  reopenLastPresentation:true,
  highContrast:false,
  largeText:false,
  operatorScale:3,
  strongFocus:true,
  dyslexiaFriendly:false,
  canvasGridSize:16,
  canvasSnapEnabled:true,
  canvasSnapGuides:true,
  audioOutputDevice:'default',
  audioInputDevice:'default',
  outputVolume:80,
  inputGain:100,
  noiseSuppression:true,
  echoCancellation:true,
  playAudioInPreview:true,
  operatorSoundsEnabled:true,
  audioEqualizer:{mode:'standard',bands:[0,0,0,0,0,0,0,0,0,0]},
  audioRouting:defaultAudioRouting,
  timelineThumbnails:true,
  videoInputSources:[],
  quickScreens:defaultQuickScreens,
  showServiceCountdown:false,
  orderOfServiceClick:'scroll',
  filmstripScope:'service',
  showTargetTimes:false,
  weatherWarningsEnabled:true,
  setFollowAlongEnabled:followAlongEnabled=>set({followAlongEnabled}),
  setLowerThirds:lowerThirds=>set({lowerThirds}),
  setStageLayout:stageLayout=>set({stageLayout}),
  setCcli:patch=>set(state=>({ccli:{...defaultCcliSettings,...state.ccli,...patch}})),
  setWeatherWarningsEnabled:weatherWarningsEnabled=>set({weatherWarningsEnabled}),
  setWeatherWarningsEnglish:weatherWarningsEnglish=>set({weatherWarningsEnglish}),
  setShowServiceCountdown:showServiceCountdown=>set({showServiceCountdown}),
  setFilmstripScope:filmstripScope=>set({filmstripScope:filmstripScope==='item'?'item':'service'}),
  setShowTargetTimes:showTargetTimes=>set({showTargetTimes}),
  setOrderOfServiceClick:orderOfServiceClick=>set({orderOfServiceClick:orderOfServiceClick==='present'?'present':'scroll'}),
  keyboardShortcuts:defaultKeyboardShortcuts,
  defaultFont:'Inter',
  defaultFontSize:72,
  defaultFontWeight:600,
  defaultFontStyle:'normal',
  ceraProFileName:'',
  unsplashAccessKey:'',
  aiEnabled:true,
  publicInterest:{enabled:false,preLoop:true,postLoop:true,durationSeconds:12,interval:5,showQr:true,categories:['blood','volunteering','inclusion','civil-protection','health']},
  sharedDeviceAutoLogout:true,
  sharedDeviceTimeoutMinutes:30,
  logoutAfterOffAir:false,
  logoutAfterOffAirMinutes:15,
  setLanguage:language=>set({language}),
  setGermanRegion:germanRegion=>set({germanRegion:normalizeReleasedGermanRegion(germanRegion)}),
  setTheme:theme=>set({theme}),
  setBlackWhite:blackWhite=>set({blackWhite}),
  setReduceMotion:reduceMotion=>set({reduceMotion}),
  setCompactMode:compactMode=>set({compactMode}),
  setShowLoginBackgrounds:showLoginBackgrounds=>set({showLoginBackgrounds}),
  setReopenLastPresentation:reopenLastPresentation=>set({reopenLastPresentation}),
  setHighContrast:highContrast=>set({highContrast}),
  setLargeText:largeText=>set({largeText}),
  setOperatorScale:operatorScale=>set({operatorScale}),
  setStrongFocus:strongFocus=>set({strongFocus}),
  setDyslexiaFriendly:dyslexiaFriendly=>set({dyslexiaFriendly}),
  setCanvasGridSize:canvasGridSize=>set({canvasGridSize:Math.max(4,Math.min(128,Math.round(canvasGridSize)))}),
  setCanvasSnapEnabled:canvasSnapEnabled=>set({canvasSnapEnabled}),
  setCanvasSnapGuides:canvasSnapGuides=>set({canvasSnapGuides}),
  setAudioOutputDevice:audioOutputDevice=>set({audioOutputDevice}),
  setAudioInputDevice:audioInputDevice=>set({audioInputDevice}),
  setOutputVolume:outputVolume=>set({outputVolume}),
  setInputGain:inputGain=>set({inputGain}),
  setNoiseSuppression:noiseSuppression=>set({noiseSuppression}),
  setEchoCancellation:echoCancellation=>set({echoCancellation}),
  setPlayAudioInPreview:playAudioInPreview=>set({playAudioInPreview}),
  setRemoteAnnouncementTicker:remoteAnnouncementTicker=>set({remoteAnnouncementTicker}),
  setOperatorSoundsEnabled:operatorSoundsEnabled=>set({operatorSoundsEnabled}),
  setAudioEqualizer:patch=>set(state=>{const current=state.audioEqualizer??{mode:'standard' as AudioEqualizerMode,bands:[0,0,0,0,0,0,0,0,0,0]};return{audioEqualizer:{...current,...patch,bands:patch.bands??current.bands}}}),
  setAudioDefaultOutput:deviceId=>set(state=>({audioRouting:{...defaultAudioRouting,...state.audioRouting,defaultOutputDeviceId:deviceId}})),
  setAudioRoute:(route,patch)=>set(state=>({audioRouting:{...defaultAudioRouting,...state.audioRouting,[route]:{...defaultAudioRouting[route],...state.audioRouting?.[route],...patch}}})),
  setTimelineThumbnails:timelineThumbnails=>set({timelineThumbnails}),
  setVideoInputSources:videoInputSources=>set({videoInputSources}),
  setQuickScreens:quickScreens=>set({quickScreens}),
  setKeyboardShortcut:(action,value)=>set(state=>({keyboardShortcuts:{...defaultKeyboardShortcuts,...state.keyboardShortcuts,[action]:value}})),
  resetKeyboardShortcuts:()=>set({keyboardShortcuts:{...defaultKeyboardShortcuts}}),
  setDefaultFont:defaultFont=>set({defaultFont}),
  setDefaultFontSize:defaultFontSize=>set({defaultFontSize:Math.max(12,Math.min(240,defaultFontSize))}),
  setDefaultFontWeight:defaultFontWeight=>set({defaultFontWeight}),
  setDefaultFontStyle:defaultFontStyle=>set({defaultFontStyle}),
  setCeraProFileName:ceraProFileName=>set({ceraProFileName}),
  setUnsplashAccessKey:unsplashAccessKey=>set({unsplashAccessKey}),
  setAiEnabled:aiEnabled=>set({aiEnabled}),
  setPublicInterest:patch=>set(state=>({publicInterest:{...state.publicInterest,...patch,durationSeconds:Math.max(8,Math.min(30,patch.durationSeconds??state.publicInterest.durationSeconds))}})),
  setSharedDeviceSecurity:patch=>set(patch)
}),{name:'gottesdienstregie.preferences',version:84,
  migrate:(persisted,version)=>migratePreferencesForV84(version<63?migratePreferencesForV63(persisted):persisted),
  merge:(persisted,current)=>({...current,...migratePreferencesForV84(persisted),setGermanRegion:current.setGermanRegion})
}));
