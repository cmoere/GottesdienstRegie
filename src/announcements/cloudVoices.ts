import type {AnnouncementLanguage} from './languages';
import type {SpeechReadingSettings} from './readingSettings';

/** Natural cloud voices: Microsoft Azure Speech (free tier F0) or ElevenLabs (free plan). The access key never
 *  leaves the main process; settings only name a provider, a voice and a region. Without internet or after an
 *  error the bundled voice speaks. */
export const cloudProviders=['azure','elevenlabs'] as const;
export type CloudProvider=typeof cloudProviders[number];
/** ElevenLabs premade voices with the multilingual model: the same voice speaks German, English and the others. */
export const elevenLabsVoices=[
 {id:'sarah',name:'Sarah',gender:'female',voice:'EXAVITQu4vr4xnSDxMaL'},
 {id:'matilda',name:'Matilda',gender:'female',voice:'XrExE9yKIg1WjnnlVkGX'},
 {id:'charlotte',name:'Charlotte',gender:'female',voice:'XB0fDUnXU5powFXDhCwa'},
 {id:'george',name:'George',gender:'male',voice:'JBFqnCBsd6RMkjVDRZzb'},
 {id:'daniel',name:'Daniel',gender:'male',voice:'onwK4e9ZLuTAKqWW03F9'},
 {id:'brian',name:'Brian',gender:'male',voice:'nPczCjzI2devNBz1zQrb'},
] as const;
export type ElevenLabsVoiceId=typeof elevenLabsVoices[number]['id'];
export const ELEVENLABS_MODEL='eleven_multilingual_v2';
export const cloudGermanVoices=[
 {id:'katja',name:'Katja',gender:'female',voice:'de-DE-KatjaNeural'},
 {id:'conrad',name:'Conrad',gender:'male',voice:'de-DE-ConradNeural'},
 {id:'seraphina',name:'Seraphina',gender:'female',voice:'de-DE-SeraphinaMultilingualNeural'},
 {id:'florian',name:'Florian',gender:'male',voice:'de-DE-FlorianMultilingualNeural'},
 {id:'amala',name:'Amala',gender:'female',voice:'de-DE-AmalaNeural'},
 {id:'killian',name:'Killian',gender:'male',voice:'de-DE-KillianNeural'},
] as const;
export type CloudVoiceId=typeof cloudGermanVoices[number]['id'];
export const cloudRegions=['germanywestcentral','westeurope','northeurope','swedencentral','francecentral','uksouth','switzerlandnorth','eastus','westus2'] as const;
export type CloudRegion=typeof cloudRegions[number];
export type CloudVoiceSettings={enabled:boolean;provider:CloudProvider;voice:CloudVoiceId|ElevenLabsVoiceId;region:CloudRegion};
export const defaultCloudVoice:CloudVoiceSettings={enabled:false,provider:'elevenlabs',voice:'sarah',region:'germanywestcentral'};
export const defaultVoiceFor=(provider:CloudProvider)=>provider==='elevenlabs'?'sarah' as const:'katja' as const;
export const voicesFor=(provider:CloudProvider)=>provider==='elevenlabs'?elevenLabsVoices:cloudGermanVoices;

/** The other languages use a native voice of the same gender as the chosen German voice. */
const otherLanguages:Record<Exclude<AnnouncementLanguage,'de'>,{locale:string;female:string;male:string}>={
 en:{locale:'en-GB',female:'en-GB-SoniaNeural',male:'en-GB-RyanNeural'},
 nl:{locale:'nl-NL',female:'nl-NL-ColetteNeural',male:'nl-NL-MaartenNeural'},
 da:{locale:'da-DK',female:'da-DK-ChristelNeural',male:'da-DK-JeppeNeural'},
 es:{locale:'es-ES',female:'es-ES-ElviraNeural',male:'es-ES-AlvaroNeural'},
 ru:{locale:'ru-RU',female:'ru-RU-SvetlanaNeural',male:'ru-RU-DmitryNeural'},
 fr:{locale:'fr-FR',female:'fr-FR-DeniseNeural',male:'fr-FR-HenriNeural'},
 tr:{locale:'tr-TR',female:'tr-TR-EmelNeural',male:'tr-TR-AhmetNeural'},
 ar:{locale:'ar-SA',female:'ar-SA-ZariyahNeural',male:'ar-SA-HamedNeural'},
 it:{locale:'it-IT',female:'it-IT-ElsaNeural',male:'it-IT-DiegoNeural'},
 pl:{locale:'pl-PL',female:'pl-PL-ZofiaNeural',male:'pl-PL-MarekNeural'},
 uk:{locale:'uk-UA',female:'uk-UA-PolinaNeural',male:'uk-UA-OstapNeural'},
};
export const isCloudVoiceId=(value:unknown):value is CloudVoiceId=>cloudGermanVoices.some(voice=>voice.id===value);
export const isElevenLabsVoiceId=(value:unknown):value is ElevenLabsVoiceId=>elevenLabsVoices.some(voice=>voice.id===value);
export const isCloudProvider=(value:unknown):value is CloudProvider=>cloudProviders.includes(value as CloudProvider);
const voiceMatches=(provider:CloudProvider,voice:unknown)=>provider==='elevenlabs'?isElevenLabsVoiceId(voice):isCloudVoiceId(voice);
export const isCloudRegion=(value:unknown):value is CloudRegion=>cloudRegions.includes(value as CloudRegion);
export function normalizeCloudVoice(value:unknown):CloudVoiceSettings|undefined{
 if(!value||typeof value!=='object'||Array.isArray(value))return undefined;
 const raw=value as Record<string,unknown>;
 const provider=isCloudProvider(raw.provider)?raw.provider:defaultCloudVoice.provider;
 return {enabled:raw.enabled===true,provider,voice:voiceMatches(provider,raw.voice)?raw.voice as CloudVoiceSettings['voice']:defaultVoiceFor(provider),region:isCloudRegion(raw.region)?raw.region:defaultCloudVoice.region};
}
export function validateCloudVoice(value:unknown):CloudVoiceSettings{
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Ungültige Cloud-Stimme.');
 const raw=value as Record<string,unknown>;
 if(Object.keys(raw).length!==4||typeof raw.enabled!=='boolean'||!isCloudProvider(raw.provider)||!voiceMatches(raw.provider,raw.voice)||!isCloudRegion(raw.region))throw Error('Ungültige Cloud-Stimme.');
 return {enabled:raw.enabled,provider:raw.provider,voice:raw.voice as CloudVoiceSettings['voice'],region:raw.region};
}
export function cloudVoiceFor(voice:CloudVoiceId,language:AnnouncementLanguage){
 const german=cloudGermanVoices.find(item=>item.id===voice)!;
 if(language==='de')return {locale:'de-DE',name:german.voice};
 const other=otherLanguages[language];return {locale:other.locale,name:other[german.gender]};
}
/** Azure keys are letters and digits; ElevenLabs keys start with sk_. */
export const validCloudKey=(value:unknown):value is string=>typeof value==='string'&&/^[A-Za-z0-9_]{20,120}$/.test(value);
export const elevenLabsVoice=(voice:ElevenLabsVoiceId)=>elevenLabsVoices.find(item=>item.id===voice)!.voice;

const xml=(value:string)=>value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
/** SSML with the reading settings: speed as speaking rate, paragraph pauses as breaks. Sentence pauses are the
 *  voice's own natural ones; text is escaped, so it can never become markup. */
export function cloudSsml(text:string,voice:{locale:string;name:string},reading:Pick<SpeechReadingSettings,'speed'|'paragraphPauseMs'>){
 const rate=Math.round((reading.speed-1)*100),pause=Math.max(0,Math.min(2000,Math.round(reading.paragraphPauseMs)));
 const body=text.trim().split(/\n\s*\n/).map(part=>xml(part.replace(/\s+/g,' ').trim())).filter(Boolean).join(`<break time="${pause}ms"/>`);
 return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${voice.locale}"><voice name="${voice.name}"><prosody rate="${rate>=0?'+':''}${rate}%">${body}</prosody></voice></speak>`;
}
