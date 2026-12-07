/** Additional announcement languages. Voices and models are fixed here; IPC only names a code. */
export const extraAnnouncementLanguages=[
 {code:'nl',label:'Niederländisch',native:'Nederlands',translation:{source:'en',model:'Xenova/opus-mt-en-nl'},voice:{path:'nl/nl_NL/pim/medium',file:'nl_NL-pim-medium.onnx'}},
 {code:'da',label:'Dänisch',native:'Dansk',translation:{source:'en',model:'Xenova/opus-mt-en-da'},voice:{path:'da/da_DK/talesyntese/medium',file:'da_DK-talesyntese-medium.onnx'}},
 {code:'es',label:'Spanisch',native:'Español',translation:{source:'de',model:'Xenova/opus-mt-de-es'},voice:{path:'es/es_ES/davefx/medium',file:'es_ES-davefx-medium.onnx'}},
 {code:'ru',label:'Russisch',native:'Русский',translation:{source:'en',model:'Xenova/opus-mt-en-ru'},voice:{path:'ru/ru_RU/irina/medium',file:'ru_RU-irina-medium.onnx'}},
 {code:'fr',label:'Französisch',native:'Français',translation:{source:'de',model:'Xenova/opus-mt-de-fr'},voice:{path:'fr/fr_FR/siwis/medium',file:'fr_FR-siwis-medium.onnx'}},
 {code:'tr',label:'Türkisch',native:'Türkçe',translation:{source:'en',model:'Xenova/opus-mt-en-mul',prefix:'>>tur<< '},voice:{path:'tr/tr_TR/dfki/medium',file:'tr_TR-dfki-medium.onnx'}},
 {code:'ar',label:'Arabisch',native:'العربية',translation:{source:'en',model:'Xenova/opus-mt-en-ar',prefix:'>>ara<< '},voice:{path:'ar/ar_JO/kareem/medium',file:'ar_JO-kareem-medium.onnx'}},
 {code:'it',label:'Italienisch',native:'Italiano',translation:{source:'en',model:'Xenova/opus-mt-en-it'},voice:{path:'it/it_IT/paola/medium',file:'it_IT-paola-medium.onnx'}},
 {code:'pl',label:'Polnisch',native:'Polski',translation:{source:'en',model:'Xenova/opus-mt-en-mul',prefix:'>>pol<< '},voice:{path:'pl/pl_PL/gosia/medium',file:'pl_PL-gosia-medium.onnx'}},
 {code:'uk',label:'Ukrainisch',native:'Українська',translation:{source:'en',model:'Xenova/opus-mt-en-uk'},voice:{path:'uk/uk_UA/lada/x_low',file:'uk_UA-lada-x_low.onnx'}},
] as const;
export type ExtraAnnouncementLanguage=typeof extraAnnouncementLanguages[number]['code'];
export type AnnouncementLanguage='de'|'en'|ExtraAnnouncementLanguage;
/** Same immutable revision as the bundled German and English voices. */
export const extraVoiceRevision='5041a7a49ae5b3a0f30e6837769eb03fdbb231bd';
export const isExtraAnnouncementLanguage=(value:unknown):value is ExtraAnnouncementLanguage=>extraAnnouncementLanguages.some(item=>item.code===value);
export const isAnnouncementLanguage=(value:unknown):value is AnnouncementLanguage=>value==='de'||value==='en'||isExtraAnnouncementLanguage(value);
export const extraLanguage=(code:ExtraAnnouncementLanguage)=>extraAnnouncementLanguages.find(item=>item.code===code)!;
export const extraVoiceUrls=(code:ExtraAnnouncementLanguage)=>{const {voice}=extraLanguage(code),base=`https://huggingface.co/rhasspy/piper-voices/resolve/${extraVoiceRevision}/${voice.path}/${voice.file}`;return{model:base,config:`${base}.json`,file:voice.file}};
/** Fixed order, no duplicates, only known codes. */
export function validateExtraLanguages(value:unknown):ExtraAnnouncementLanguage[]{
 if(!Array.isArray(value)||value.length>extraAnnouncementLanguages.length||value.some(item=>!isExtraAnnouncementLanguage(item))||new Set(value).size!==value.length)throw Error('Ungültige Ansagesprachen.');
 return extraAnnouncementLanguages.map(item=>item.code).filter(code=>value.includes(code));
}
