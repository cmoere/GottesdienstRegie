import {correctGermanAnnouncementText} from '../../shared/germanSpeechCorrections';
import {improveGermanPronunciation} from '../../shared/germanPronunciation';
const small=['null','eins','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf','zwölf','dreizehn','vierzehn','fünfzehn','sechzehn','siebzehn','achtzehn','neunzehn'];
const tens=['','','zwanzig','dreißig','vierzig','fünfzig','sechzig','siebzig','achtzig','neunzig'];
const months=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
function number(n:number):string{if(n<20)return small[n];if(n<100)return(n%10?(n%10===1?'ein':small[n%10])+'und':'')+tens[Math.floor(n/10)];if(n<1000)return(Math.floor(n/100)===1?'ein':number(Math.floor(n/100)))+'hundert'+(n%100?number(n%100):'');return(Math.floor(n/1000)===1?'ein':number(Math.floor(n/1000)))+'tausend'+(n%1000?number(n%1000):'')}
function day(n:number,inflected:boolean){const stem=({1:'erst',3:'dritt',7:'siebt',8:'acht'} as Record<number,string>)[n]??(number(n)+(n<20?'t':'st'));return stem+(inflected?'en':'e')}
function date(d:number,m:number,y:number|undefined,prefix:string){
 const year=y??2000,probe=new Date(Date.UTC(year,m-1,d));
 if(year<1900||year>2199||probe.getUTCFullYear()!==year||probe.getUTCMonth()!==m-1||probe.getUTCDate()!==d)return null;
 if(/(?:\bversion\s*|\bv)\s*$/i.test(prefix))return null;
 const inflected=/(?:\bam|\bvom|\bzum|\bab|\bseit|\bden)\s*$/i.test(prefix),until=/\bbis\s*$/i.test(prefix),article=inflected||/\bder\s*$/i.test(prefix)?'':until?'zum ':'der ';
 return article+day(d,inflected||until)+' '+months[m-1]+(y?' '+number(y):'');
}
const monthNames:Record<string,number>={januar:1,jan:1,februar:2,feb:2,'märz':3,'mär':3,mrz:3,april:4,apr:4,mai:5,juni:6,jun:6,juli:7,jul:7,august:8,aug:8,september:9,sept:9,sep:9,oktober:10,okt:10,november:11,nov:11,dezember:12,dez:12};
const monthPattern='(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Jan\\.|Feb\\.|Mär\\.|Mrz\\.|Apr\\.|Jun\\.|Jul\\.|Aug\\.|Sept?\\.|Okt\\.|Nov\\.|Dez\\.)';
const separatorPattern='\\s*(?:,|/|&|-|und|sowie|oder|bis(?:\\s+zum)?)\\s*';
const writtenDates=new RegExp('(?<![\\d.,])\\b(\\d{1,2})\\.((?:'+separatorPattern+'\\d{1,2}\\.)*)\\s*'+monthPattern+'(?:\\s+(\\d{4})(?![\\d.]\\d))?','g');
const yearAfterMonth=/\b(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\s+(\d{4})\b(?![.,]\d)/g;
const validDay=(d:number,m:number,y:number)=>{const probe=new Date(Date.UTC(y,m-1,d));return d>0&&probe.getUTCMonth()===m-1&&probe.getUTCDate()===d};
/** Speaks "25. und 26. Dezember 2026" or "vom 24. bis 26. Dez." with German ordinals, keeping the case of the leading preposition. */
function writtenDate(full:string,first:string,rest:string,monthText:string,yearText:string|undefined,prefix:string){
 const month=monthNames[monthText.replace('.','').toLowerCase()],year=yearText===undefined?undefined:+yearText;
 if(!month||(year!==undefined&&(year<1900||year>2199)))return full;
 const parts:{day:number,separator:string}[]=[{day:+first,separator:''}],pattern=new RegExp('('+separatorPattern+')(\\d{1,2})\\.','g');
 for(const match of rest.matchAll(pattern))parts.push({day:+match[2],separator:match[1].trim()});
 if(parts.some(part=>!validDay(part.day,month,year??2000)))return full;
 if(/(?:\bversion\s*|\bv|\b(?:vers|verse|kapitel|seite|nr|psalm|lied)\.?\s*\d*\s*,?)\s*$/i.test(prefix))return full;
 const inflected=/(?:\bam|\bvom|\bzum|\bab|\bseit|\bden|\bdem|\bdes|\ban|\bbis zum)\s*$/i.test(prefix),until=/\bbis\s*$/i.test(prefix),article=inflected||/\b(?:der|die)\s*$/i.test(prefix)?'':until?'zum ':'der ';
 const spoken=parts.map((part,index)=>{
  if(index===0)return article+day(part.day,inflected||until);
  const range=/^(?:bis|-)/.test(part.separator),joiner=range?' bis zum ':part.separator===','?', ':part.separator==='/'||part.separator==='&'?' und ':' '+part.separator+' ';
  return joiner.replace(/^ ,/,',')+day(part.day,range||inflected||until);
 }).join('');
 return spoken+' '+months[month-1]+(year!==undefined?' '+number(year):'');
}
/** Native speech-only preparation: source records and visible text are never rewritten. */
export function prepareGermanSpeech(text:string):string{
 let result=improveGermanPronunciation(correctGermanAnnouncementText(text)).replace(/(?<=[\d.])\s*[–—]\s*(?=\d)/g,' bis ');
 result=result.replace(writtenDates,(full,first,rest,month,year,offset)=>writtenDate(full,first,rest,month,year,result.slice(Math.max(0,offset-20),offset)));
 result=result.replace(yearAfterMonth,(_,month,year)=>month+' '+(+year>=1900&&+year<=2199?number(+year):year));
 result=result.replace(/(?<![\d.])\b(\d{1,2})\.(\d{1,2})\.(\d{4})(?!\d|\.\d)/g,(full,d,m,y,offset)=>date(+d,+m,+y,result.slice(Math.max(0,offset-20),offset))??full);
 result=result.replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g,(full,y,m,d,offset)=>date(+d,+m,+y,result.slice(Math.max(0,offset-20),offset))??full);
 result=result.replace(/(?<![\d.])\b(\d{1,2})\.(\d{1,2})\.(?!\d)/g,(full,d,m,offset)=>date(+d,+m,undefined,result.slice(Math.max(0,offset-20),offset))??full);
 const weekdays:Record<string,string>={Mo:'Montag',Di:'Dienstag',Mi:'Mittwoch',Do:'Donnerstag',Fr:'Freitag',Sa:'Samstag',So:'Sonntag'};
 result=result.replace(/\b(Mo|Di|Mi|Do|Fr|Sa|So)\.(?=\s|,|$)/g,(_,value)=>weekdays[value]);
 result=result.replace(/(?<![\d.])\b([01]?\d|2[0-3])\.([0-5]\d)\s*Uhr\b/g,(_,h,m)=>h+':'+m+' Uhr');
 result=result.replace(/\b([01]?\d|2[0-3]):([0-5]\d)(?:\s*Uhr)?\b/g,(_,h,m)=>number(+h)+' Uhr'+(+m?' '+number(+m):''));

 return result;
}
