import type {AnnouncementLanguage} from './languages';
import type {SpeechReadingSettings} from './readingSettings';

/** Natural cloud voices (Microsoft Azure Speech, free tier). The access key never leaves the main process;
 *  settings only name a voice and a region. Without internet or after an error the bundled voice speaks. */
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
export type CloudVoiceSettings={enabled:boolean;voice:CloudVoiceId;region:CloudRegion};
export const defaultCloudVoice:CloudVoiceSettings={enabled:false,voice:'katja',region:'germanywestcentral'};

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
export const isCloudRegion=(value:unknown):value is CloudRegion=>cloudRegions.includes(value as CloudRegion);
export function normalizeCloudVoice(value:unknown):CloudVoiceSettings|undefined{
 if(!value||typeof value!=='object'||Array.isArray(value))return undefined;
 const raw=value as Record<string,unknown>;
 return {enabled:raw.enabled===true,voice:isCloudVoiceId(raw.voice)?raw.voice:defaultCloudVoice.voice,region:isCloudRegion(raw.region)?raw.region:defaultCloudVoice.region};
}
export function validateCloudVoice(value:unknown):CloudVoiceSettings{
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Ungültige Cloud-Stimme.');
 const raw=value as Record<string,unknown>;
 if(Object.keys(raw).length!==3||typeof raw.enabled!=='boolean'||!isCloudVoiceId(raw.voice)||!isCloudRegion(raw.region))throw Error('Ungültige Cloud-Stimme.');
 return {enabled:raw.enabled,voice:raw.voice,region:raw.region};
}
export function cloudVoiceFor(voice:CloudVoiceId,language:AnnouncementLanguage){
 const german=cloudGermanVoices.find(item=>item.id===voice)!;
 if(language==='de')return {locale:'de-DE',name:german.voice};
 const other=otherLanguages[language];return {locale:other.locale,name:other[german.gender]};
}
export const validCloudKey=(value:unknown):value is string=>typeof value==='string'&&/^[A-Za-z0-9]{20,100}$/.test(value);

const xml=(value:string)=>value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
/** SSML with the reading settings: speed as speaking rate, paragraph pauses as breaks. Sentence pauses are the
 *  voice's own natural ones; text is escaped, so it can never become markup. */
export function cloudSsml(text:string,voice:{locale:string;name:string},reading:Pick<SpeechReadingSettings,'speed'|'paragraphPauseMs'>){
 const rate=Math.round((reading.speed-1)*100),pause=Math.max(0,Math.min(2000,Math.round(reading.paragraphPauseMs)));
 const body=text.trim().split(/\n\s*\n/).map(part=>xml(part.replace(/\s+/g,' ').trim())).filter(Boolean).join(`<break time="${pause}ms"/>`);
 return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${voice.locale}"><voice name="${voice.name}"><prosody rate="${rate>=0?'+':''}${rate}%">${body}</prosody></voice></speak>`;
}
