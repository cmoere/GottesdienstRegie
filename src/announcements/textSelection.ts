import type {RawAnnouncement} from '../community/AnnouncementService';
import {announcementRuns,announcementRunsText} from '../announcementRichText';

export type SpeechSelection={text:string}|{reason:string};
const modes=new Set(['title_description','description','title']);

export function speechPlainText(value:unknown):string {
  if(typeof value!=='string'||value.length>200_000)return '';
  return announcementRunsText(announcementRuns(value))
    .replace(/\[\[|\]\]/g,'')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g,'')
    .replace(/\r\n?/g,'\n').replace(/[^\S\n]+/g,' ')
    .replace(/ *\n */g,'\n').replace(/\n{3,}/g,'\n\n').trim();
}

/** English announcement text maintained in the congregation data (Firebase), if any. Accepts the usual field names
 *  of the administration (flat "…En" fields or nested language maps). Machine translation is used only without it. */
const englishFields=['textDurchsageSaalscreenEn','textDurchsageManualEn','textDurchsageEn','durchsageTextEn','textDurchsageEnglish','textEn','textEnglish','englishText'];
export function selectEnglishSpeechText(raw:RawAnnouncement):string|undefined{
  for(const field of englishFields){const text=speechPlainText(raw[field]);if(text&&[...text].length<=10_000)return text}
  for(const field of ['translations','textDurchsageTranslations','durchsageTranslations','textDurchsage']){
    const map=raw[field];if(!map||typeof map!=='object'||Array.isArray(map))continue;
    const value=(map as Record<string,unknown>).en??(map as Record<string,unknown>).english;
    const text=typeof value==='string'?speechPlainText(value):value&&typeof value==='object'?speechPlainText((value as Record<string,unknown>).saalscreen??(value as Record<string,unknown>).text):'';
    if(text&&[...text].length<=10_000)return text;
  }
  return undefined;
}

/** Modes come from admin-meldungen.js; the writer already materializes the text. */
export function selectSpeechText(raw:RawAnnouncement):SpeechSelection {
  const nested=raw.durchsageTextMode;
  const nestedMode=nested&&typeof nested==='object'&&!Array.isArray(nested)
    ? (nested as Record<string,unknown>).saalscreen : undefined;
  const value=nestedMode??raw.durchsageTextModeSaalscreen;
  const missing=value===undefined||value===null||value==='';
  if(!missing&&(typeof value!=='string'||!modes.has(value.trim())))
    return {reason:'Die gespeicherte Durchsage-Textauswahl wird nicht unterstützt.'};
  const manual=speechPlainText(raw.textDurchsageManual);
  const hall=speechPlainText(raw.textDurchsageSaalscreen);
  // Current writer: a custom text overrides the selected title/description mode.
  // Legacy records without a mode keep the spec's hall-first compatibility rule.
  const text=missing?(hall||manual):(manual||hall);
  if(!text)return {reason:'Kein gültiger Durchsagetext für den Saal vorhanden.'};
  if([...text].length>10_000)return {reason:'Der Durchsagetext überschreitet 10.000 Zeichen.'};
  return {text};
}

const entities:Record<string,string>={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',shy:'',ndash:'–',mdash:'—',hellip:'…',euro:'€',bdquo:'„',ldquo:'“',rdquo:'”',lsquo:'‘',rsquo:'’',auml:'ä',ouml:'ö',uuml:'ü',Auml:'Ä',Ouml:'Ö',Uuml:'Ü',szlig:'ß'};
const decodeEntities=(text:string)=>text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(match,code:string)=>{
  if(code[0]==='#'){const point=code[1]==='x'||code[1]==='X'?parseInt(code.slice(2),16):parseInt(code.slice(1),10);return Number.isFinite(point)&&point>0&&point<0x110000?String.fromCodePoint(point):''}
  return entities[code]??entities[code.toLowerCase()]??match;
});
/** Last cleanup right before a text is spoken (every language): no tags, entities, markdown or escape sequences are read aloud. */
export function speakableText(value:string):string{
  let text=value;
  for(let round=0;round<3;round++){const next=decodeEntities(text);if(next===text)break;text=next}
  return text
    .replace(/\\[nrt]/g,' ')
    .replace(/<\s*br\s*\/?\s*>/gi,'\n')
    .replace(/<\s*\/?\s*(p|div|li|ul|ol|h[1-6]|tr|section|article)\b[^>]*>/gi,'\n')
    .replace(/<\/?[a-z][^<>]*>/gi,' ')
    .replace(/<\s*\/?\s*[a-z]*\s*\/?\s*>/gi,' ')
    .replace(/\b(?:br|nbsp)\s*\/?>/gi,' ')
    .replace(/(\*\*|__|~~|`+)/g,'')
    .replace(/^\s{0,3}(#{1,6}|>|[-*•]|\d+[.)])\s+/gm,'')
    .replace(/\[(.*?)\]\((?:https?:)?[^)]*\)/g,'$1')
    .replace(/[<>{}|\\^]/g,' ')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g,'')
    .replace(/[^\S\n]+/g,' ').replace(/ *\n */g,'\n').replace(/\n{2,}/g,'\n').trim()
    .replace(/([^.!?:;,\n])\n/g,'$1.\n').replace(/\n/g,' ').replace(/ {2,}/g,' ').trim();
}
