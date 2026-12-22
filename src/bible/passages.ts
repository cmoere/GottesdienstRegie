import {BIBLE_BOOKS} from './provider';
import {fullBibleBookName} from '../../shared/bibleBooks';

export type ParsedPassage={bookId:string;bookName:string;chapter:number;fromVerse:number;toVerse:number;label:string};
const squash=(value:string)=>value.toLocaleLowerCase('de').replace(/[.\s]/g,'');
/** Provider book for a German book name or abbreviation ("Joh", "Johannes", "1. Kor", "Psalm"). */
export function resolveBibleBook(token:string){
 const raw=token.trim();if(!raw)return undefined;
 const full=fullBibleBookName(raw)??raw,key=squash(full);
 return BIBLE_BOOKS.find(book=>squash(book.name)===key||squash(book.id)===key)
  ??(key.length>=3?BIBLE_BOOKS.find(book=>squash(book.name).startsWith(key)||key.startsWith(squash(book.name))):undefined);
}
const reference=/(^|[^\p{L}\d])((?:[1-5]\s?\.?\s?)?\p{Lu}[\p{Ll}]{1,15}\.?)\s?(\d{1,3})\s?[,:]\s?(\d{1,3})(?:\s?[-–]\s?(\d{1,3}))?/gu;
/** Every Bible reference written in a text, e.g. "Joh 3,16", "1. Kor 13,4–7", "Psalm 23,1". Unknown words are skipped. */
export function findBibleReferences(text:string):ParsedPassage[]{
 const found:ParsedPassage[]=[],seen=new Set<string>();
 for(const match of text.matchAll(reference)){
  const book=resolveBibleBook(match[2]);if(!book)continue;
  const chapter=Number(match[3]),fromVerse=Number(match[4]),toVerse=Math.max(fromVerse,Number(match[5]??match[4]));
  if(!chapter||!fromVerse)continue;
  const label=`${book.name} ${chapter},${fromVerse}${toVerse>fromVerse?`–${toVerse}`:''}`;
  if(seen.has(label))continue;seen.add(label);found.push({bookId:book.id,bookName:book.name,chapter,fromVerse,toVerse,label});
 }
 return found;
}
export function parseBiblePassage(text:string):ParsedPassage|undefined{return findBibleReferences(` ${text.trim()}`)[0]}

export type BibleSplitMode='verse'|'sentence'|'length';
export type BiblePage={text:string;fromVerse:number;toVerse:number};
type Verse={number:number;text:string};
const withNumber=(verse:Verse,numbers:boolean)=>numbers&&verse.number>0?`${verse.number} ${verse.text.trim()}`:verse.text.trim();
/** Splits a passage into slides: one verse per slide, whole sentences, or as many verses as fit a length. Every slide
 *  knows its verse range so a second translation can be placed beside exactly the same verses. */
export function splitBiblePassage(verses:Verse[],mode:BibleSplitMode,maxChars=320,numbers=true):BiblePage[]{
 const clean=verses.filter(verse=>verse.text.trim());if(!clean.length)return[];
 if(mode==='verse')return clean.map(verse=>({text:withNumber(verse,numbers),fromVerse:verse.number,toVerse:verse.number}));
 const limit=Math.max(80,Math.min(2000,maxChars)),pages:BiblePage[]=[],state:{current:BiblePage|null}={current:null};
 const push=(text:string,verse:number)=>{
  const current=state.current;
  if(current&&(current.text+' '+text).length>limit){pages.push(current);state.current=null}
  state.current=state.current?{text:`${state.current.text} ${text}`,fromVerse:state.current.fromVerse,toVerse:verse}:{text,fromVerse:verse,toVerse:verse};
 };
 for(const verse of clean){
  const text=withNumber(verse,numbers);
  if(mode==='length'&&text.length<=limit){push(text,verse.number);continue}
  // Sentence mode (and verses longer than the limit): break after sentence ends; a sentence may span verses.
  const sentences=text.match(/[^.!?;:]+[.!?;:]+["“”»«’)]*\s*|[^.!?;:]+$/g)??[text];
  for(const sentence of sentences){const part=sentence.trim();if(!part)continue;
   const current=state.current;
   if(mode==='sentence'&&current&&/[.!?]["“”»«’)]*$/.test(current.text)&&(current.text+' '+part).length>limit*0.6){pages.push(current);state.current=null}
   push(part,verse.number)}
 }
 if(state.current)pages.push(state.current);
 return pages;
}
/** Text of a second translation for the verse range of a page. */
export function versesInRange(verses:Verse[],from:number,to:number,numbers=true){return verses.filter(verse=>verse.number>=from&&verse.number<=to).map(verse=>withNumber(verse,numbers)).join(' ')}
