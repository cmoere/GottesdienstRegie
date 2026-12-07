/**
 * Speech-only pronunciation help for the German voices (Piper/eSpeak). Visible texts are never changed.
 * Abbreviations are written out, Latin and English loanwords are respelled the way they are said in German,
 * and consonant-only acronyms are spelled letter by letter.
 */
const abbreviations:Array<[RegExp,string]>=[
 [/\b(?:circa|zirka|ca\.)(?=\s|$)/gi,'zirka'],
 [/\bz\.\s?B\./g,'zum Beispiel'],[/\bu\.\s?a\./g,'unter anderem'],[/\bd\.\s?h\./g,'das heißt'],[/\bu\.\s?U\./g,'unter Umständen'],
 [/\bbzw\./g,'beziehungsweise'],[/\busw\./g,'und so weiter'],[/\bggf\./g,'gegebenenfalls'],[/\binkl\./g,'inklusive'],[/\bevtl\./g,'eventuell'],
 [/\bvgl\./g,'vergleiche'],[/\bsog\./g,'sogenannte'],[/\bgem\./g,'gemäß'],[/\bNr\./g,'Nummer'],[/\bStr\./g,'Straße'],[/\bMin\./g,'Minuten'],[/\bStd\./g,'Stunden'],
 [/\bTel\./g,'Telefon'],[/\be\.\s?V\./g,'eingetragener Verein'],[/\bEv\.(?=\s)/g,'Evangelische'],[/\bJh\./g,'Jahrhundert'],
 [/\bOG\s?(\d)\b/g,'Obergeschoss $1'],[/\bOG\b/g,'Obergeschoss'],[/\bEG\b/g,'Erdgeschoss'],[/\bUG\b/g,'Untergeschoss'],[/\bKG\b/g,'Kellergeschoss'],
 [/\s&\s/g,' und '],[/(\d)\s?%/g,'$1 Prozent'],[/(\d)\s?€/g,'$1 Euro'],[/€\s?(\d)/g,'$1 Euro'],[/(\d)\s?°C\b/g,'$1 Grad'],[/(\d)\s?km\/h\b/g,'$1 Kilometer pro Stunde'],
];
/** Word (lower case) → German respelling. Matched as whole words; compounds ending in a listed word are handled too. */
const respell:Record<string,string>={
 café:'kaffee',cafe:'kaffee',team:'tiem',teams:'tiems',teens:'tiens',teenie:'tieni',teenies:'tienis',kids:'kidds',youth:'juhs',
 worship:'wörschipp',livestream:'leifstriem',stream:'striem',streaming:'striehming',online:'onlain',offline:'offlain',
 youtube:'juhtjuhb',vimeo:'wimmeo',smartphone:'smartfohn',email:'ihmejl','e-mail':'ihmejl',event:'iwent',events:'iwents',
 workshop:'wörkschopp',update:'appdejt',download:'daunlohd',playlist:'plejlist',song:'ssong',songs:'ssongs',
 royal:'reuel',rangers:'rejndschers',ranger:'rejndscher',wlan:'weh lahn',wifi:'waifai',
};
const letters:Record<string,string>={A:'A',B:'Be',C:'Ze',D:'De',E:'E',F:'Ef',G:'Ge',H:'Ha',I:'I',J:'Jott',K:'Ka',L:'El',M:'Em',N:'En',O:'O',P:'Pe',Q:'Ku',R:'Er',S:'Es',T:'Te',U:'U',V:'Fau',W:'We',X:'Iks',Y:'Üpsilon',Z:'Zett'};
const keepCase=(source:string,replacement:string)=>source[0]===source[0].toLocaleUpperCase('de-DE')?replacement[0].toLocaleUpperCase('de-DE')+replacement.slice(1):replacement;
export function improveGermanPronunciation(text:string):string{
 // Links and e-mail addresses stay untouched.
 return text.split(/(https?:\/\/\S+|[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,})/iu).map((part,index)=>{
  if(index%2)return part;
  let result=part;
  for(const [pattern,replacement] of abbreviations)result=result.replace(pattern,replacement);
  result=result.replace(/\bQR-Code/g,'Ku Er Kohd');
  result=result.replace(/[\p{L}-]+/gu,word=>{
   const lower=word.toLocaleLowerCase('de-DE');
   if(respell[lower])return keepCase(word,respell[lower]);
   // Compounds like "Gemeindecafé" or "Technikteam": respell only the known final part.
   for(const [ending,replacement] of Object.entries(respell))if(ending.length>=4&&lower.length>ending.length+2&&lower.endsWith(ending)&&!lower.endsWith('-'+ending))return word.slice(0,word.length-ending.length)+replacement;
   // Consonant-only acronyms (PGB, DRK, WC) are spelled out.
   if(/^[A-Z]{2,5}$/.test(word)&&!/[AEIOUY]/.test(word))return [...word].map(letter=>letters[letter]).join(' ');
   return word;
  });
  return result;
 }).join('');
}
