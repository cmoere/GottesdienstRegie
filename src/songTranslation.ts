import type {Slide} from './store';

export type SongTranslationMode = 'off' | 'parentheses' | 'below' | 'belowSmall' | 'interleaved' | 'columns' | 'translationOnly';
export interface SongTranslation {language: string; text: string}
export const translationModes: {value: SongTranslationMode; label: string}[] = [
  {value:'off',label:'Aus'},
  {value:'parentheses',label:'Unter der Strophe in Klammern'},
  {value:'below',label:'Unter der Strophe ohne Klammern'},
  {value:'belowSmall',label:'Zweite Sprache kleiner darunter'},
  {value:'interleaved',label:'Zeilenweise im Wechsel'},
  {value:'columns',label:'Nebeneinander in zwei Spalten'},
  {value:'translationOnly',label:'Nur Übersetzung'},
];

/** Pure layout data shared by renderer and overflow check. Never alters source lyrics. */
export function translationBlocks(original: string, translation: SongTranslation | undefined, mode: SongTranslationMode): string[] {
  const translated = translation?.text?.trim();
  if (!translated || mode === 'off') return [original];
  if (mode === 'translationOnly') return [translated];
  if (mode === 'columns' || mode === 'belowSmall') return [original, translated];
  if (mode === 'parentheses') return [`${original}\n\n(${translated})`];
  if (mode === 'below') return [`${original}\n\n${translated}`];
  if (mode === 'interleaved') {
    const source=original.split(/\r?\n/), target=translated.split(/\r?\n/);
    return [Array.from({length:Math.max(source.length,target.length)},(_,index)=>[source[index],target[index]].filter(value=>value!==undefined).join('\n')).join('\n')];
  }
  return [original];
}

/** Derived render copy; coordinates and original text remain untouched in the document. */
export function translatedSlide(slide: Slide, fallback: SongTranslationMode): Slide {
  // The body text carries the second language; slides with a separate title keep the title untouched.
  const primary=slide.elements.find(element=>element.visible&&element.type==='text'&&element.properties.contentRole==='body')??slide.elements.find(element=>element.visible&&element.type==='text');
  if (!primary || !String(primary.properties.text??slide.body).trim() || !slide.translation?.text?.trim()) return slide;
  const blocks=translationBlocks(String(primary.properties.text??slide.body),slide.translation,slide.songTranslationMode??fallback);
  if (blocks.length===1 && blocks[0]===String(primary.properties.text??slide.body)) return slide;
  const mode=slide.songTranslationMode??fallback;
  if(mode==='belowSmall'&&blocks.length===2){
    // Original on top, the second language below in a smaller, slightly lighter type.
    const size=Number(primary.properties.fontSize)||72,top=primary.height*0.6;
    const elements=slide.elements.flatMap(element=>element.id!==primary.id?[element]:[
      {...element,height:top,properties:{...element.properties,text:blocks[0]}},
      {...element,id:`${element.id}:translation`,y:element.y+top,height:primary.height-top,opacity:(element.opacity??1)*0.82,properties:{...element.properties,text:blocks[1],fontSize:Math.round(size*0.62),fontWeight:400,fontStyle:'italic'}},
    ]);
    return {...slide,elements};
  }
  const width=blocks.length===2?primary.width*0.48:primary.width;
  const elements=slide.elements.flatMap(element=>element.id!==primary.id?[element]:blocks.map((text,index)=>({
    ...element,id:index===0?element.id:`${element.id}:translation`,x:element.x+(index?primary.width*0.52:0),width,
    properties:{...element.properties,text},
  })));
  return {...slide,elements};
}
