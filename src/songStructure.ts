import type { ServiceItem, Slide } from './store';
import { splitLyrics } from './songLayout';

export interface SongSection { id: string; label: string; slides: Slide[] }
export interface SongStructure { sections: SongSection[]; order: string[] }

export interface StageChordRow { chords: string; lyrics: string }

/**
 * Keeps STAGE readable without changing MAIN: each lyric line gets one
 * optional chord line above it. Chord text is intentionally treated as
 * presentation metadata, never persisted into the lyric body.
 */
export function stageChordRows(body: string, chords: string): StageChordRow[] {
  const lyrics = body.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const chordLines = chords.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  return lyrics.map((line, index) => ({ chords: chordLines[index] || '', lyrics: line }));
}

export function autoSplitSongSection(section: SongSection, maxLines: number): SongSection {
  const template = section.slides[0];
  if (!template || section.slides.some(slide=>slide.translation?.text.trim())) return section; // Preserve manually aligned bilingual pages.
  const chunks = splitLyrics(section.slides.map(slide => slide.body).join('\n\n'), { maxLines });
  if (chunks.length <= 1) return section;
  return {
    ...section,
    slides: chunks.map((body, index) => {
      const slide = structuredClone(template);
      const id = `${section.id}:auto:${index + 1}`;
      slide.id = id;
      slide.title = section.label;
      slide.body = body;
      slide.elements = slide.elements.map((element, elementIndex) => elementIndex === 0 && element.type === 'text'
        ? { ...element, id: `${id}:element:${elementIndex}`, properties: { ...element.properties, text: body } }
        : { ...element, id: `${id}:element:${elementIndex}` });
      return slide;
    }),
  };
}
export function readSong(item: ServiceItem): SongStructure {
  try {
    const value = JSON.parse(String(item.metadata.songStructure || ''));
    if (Array.isArray(value.sections) && Array.isArray(value.order)) return value;
  } catch { /* Existing songs are migrated only when explicitly edited. */ }
  const sections: SongSection[] = [];
  const order: string[] = [];
  for (const slide of item.slides) {
    const existing = sections.find(section => section.label === slide.title && section.slides[0].body === slide.body && JSON.stringify(section.slides[0].translation)===JSON.stringify(slide.translation));
    if (existing) { order.push(existing.id); continue; }
    const section = { id: crypto.randomUUID(), label: slide.title || `Vers ${sections.length + 1}`, slides: [structuredClone(slide)] };
    sections.push(section); order.push(section.id);
  }
  return { sections, order };
}
export function songPatch(item: ServiceItem, structure: SongStructure): Partial<ServiceItem> {
  const slides: Slide[] = [];
  const occurrences = new Map<string, number>();
  for (const id of structure.order) {
    const section = structure.sections.find(section => section.id === id);
    if (!section) throw new Error('Unbekannter Songabschnitt');
    const occurrence = occurrences.get(id) || 0;
    occurrences.set(id, occurrence + 1);
    section.slides.forEach((template, part) => {
      const stableId = `${item.id}:song:${id}:${occurrence}:${part}`;
      slides.push({ ...structuredClone(template), id: stableId, itemId: item.id, order: slides.length,
        title: section.label, elements: template.elements.map((element, index) => ({ ...structuredClone(element), id: `${stableId}:element:${index}` })) });
    });
  }
  if (!slides.length) throw new Error('Bitte mindestens einen Abschnitt im Ablauf behalten.');
  return { slides, metadata: { ...item.metadata, songStructure: JSON.stringify(structure), songAdjusted: true,
    songOriginal: item.metadata.songOriginal || JSON.stringify({ slides: item.slides, metadata: item.metadata }) } };
}
export function shortSection(label: string) {
  return label.replace(/^(Verse?|Strophe)\s*/i, 'V').replace(/^(Chorus|Refrain)\s*/i, 'C').replace(/^Pre[- ]?Chorus/i, 'PC').replace(/^Bridge/i, 'B');
}
export function transposeChords(text: string, from: string, to: string) {
  from=from.split('/')[0];to=to.split('/')[0];
  const notes = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  const pitch = (note: string) => notes.indexOf(({Db:'C#',Eb:'D#',Gb:'F#',Ab:'G#',Bb:'A#'} as Record<string,string>)[note] || note);
  const shift = pitch(to) - pitch(from);
  if (pitch(from) < 0 || pitch(to) < 0) return text;
  return text.replace(/\[([A-G](?:#|b)?)([^\]]*)\]/g, (_, root, tail: string) => {
    const bass = tail.replace(/\/([A-G](?:#|b)?)/g, (_m, note) => '/' + notes[(pitch(note) + shift + 12) % 12]);
    return '[' + notes[(pitch(root) + shift + 12) % 12] + bass + ']';
  });
}

const NOTES=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const FLAT:Record<string,string>={Db:'C#',Eb:'D#',Gb:'F#',Ab:'G#',Bb:'A#',Cb:'B',Fb:'E'};
/** Moves every chord (in brackets or written plainly) by a number of semitones, e.g. for a band playing with capo. */
export function transposeChordLine(line:string,semitones:number){
  const shift=((Math.round(semitones)%12)+12)%12;if(!shift)return line;
  const move=(note:string)=>{const index=NOTES.indexOf(FLAT[note]??note);return index<0?note:NOTES[(index+shift)%12]};
  return line.replace(/(^|[\s\[(|/])([A-G](?:#|b)?)(?=(?:m|maj|min|dim|aug|sus|add|\d|\/|\]|\)|\s|$|[#b+°ø-]))/g,(_whole,lead:string,note:string)=>lead+move(note));
}
/** Chord lines for the stage. The chord text may be split into blocks headed by the section name ("Refrain:");
 *  then each page of a section gets the matching lines. Without headings the lines follow the slide lines. */
export function stageChordRowsForSlide(item:{slides:Slide[];metadata:Record<string,unknown>},slide:Slide,semitones=0):StageChordRow[]{
  const text=String(item.metadata.chords??'').replace(/\r\n?/g,'\n'),blocks=new Map<string,string[]>();let current:string[]|null=null;
  for(const raw of text.split('\n')){const line=raw.trim(),heading=/^([^\[\]]{1,40}):$/.exec(line);if(heading){current=[];blocks.set(heading[1].trim().toLowerCase(),current);continue}if(current&&line)current.push(line)}
  const clean=(line:string)=>transposeChordLine(line,semitones).replace(/\[([^\]]+)\]/g,'$1 ').replace(/\s+/g,' ').trim();
  const block=blocks.get((slide.title||'').trim().toLowerCase());
  if(!block)return stageChordRows(slide.body,text.split('\n').filter(line=>!/^[^\[\]]{1,40}:$/.test(line.trim())).join('\n')).map(row=>({...row,chords:clean(row.chords)}));
  // Pages of the same section before this one use up the first chord lines of the block.
  const enabled=item.slides.filter(entry=>entry.enabled!==false),index=enabled.findIndex(entry=>entry.id===slide.id);let offset=0;
  for(let i=index-1;i>=0&&enabled[i].title===slide.title;i--)offset+=enabled[i].body.split(/\r?\n/).filter(line=>line.trim()).length;
  const lyrics=slide.body.split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  return lyrics.map((line,position)=>({lyrics:line,chords:clean(block[offset+position]??'')}));
}

export type SongSectionKind='verse'|'chorus'|'prechorus'|'bridge'|'intro'|'outro'|'tag'|'other';
/** Section kind from its label (German and English names, short forms like V1, C, B). */
export function songSectionKind(label:string):SongSectionKind{
  const value=label.trim().toLowerCase();
  if(/^(pre[- ]?chorus|pre[- ]?refrain|vorrefrain|pc\b)/.test(value))return 'prechorus';
  if(/^(chorus|refrain|kehrvers|c\d*\b)/.test(value))return 'chorus';
  if(/^(verse?|strophe|vers|v\d*\b)/.test(value))return 'verse';
  if(/^(bridge|brücke|b\d*\b)/.test(value))return 'bridge';
  if(/^(intro|einleitung|vorspiel)/.test(value))return 'intro';
  if(/^(outro|schluss|ende|nachspiel|ending)/.test(value))return 'outro';
  if(/^(tag|coda|zwischenspiel|interlude)/.test(value))return 'tag';
  return 'other';
}
export interface ParsedLyricSheet{sections:Array<{key:string;label:string;body:string}>;order:string[]}
const headingPattern=/^\s*(?:\[([^\]]{1,40})\]|\(([^)]{1,40})\)|((?:strophe|vers|verse|refrain|chorus|kehrvers|pre[- ]?chorus|vorrefrain|bridge|brücke|intro|outro|schluss|ende|tag|coda|zwischenspiel|interlude)\s*\d*[a-z]?)\s*:?|((?:v|c|b|pc)\d{0,2})\s*:)\s*$/i;
/**
 * Splits a pasted song text into sections. Headings like "[Strophe 1]", "Refrain:", "Chorus 2" or "V1:" start a
 * section; a heading whose label was used before (or a chorus heading without text) repeats that section.
 * Text without any heading becomes one verse per blank-line paragraph.
 */
export function parseLyricSheet(text:string):ParsedLyricSheet{
  const lines=text.replace(/\r\n?/g,'\n').split('\n'),sections:ParsedLyricSheet['sections']=[],order:string[]=[];
  const normalized=(label:string)=>label.trim().replace(/\s+/g,' ').replace(/:$/,'');
  const keyOf=(label:string)=>normalized(label).toLowerCase();
  let current:{label:string;lines:string[]}|null=null;const blocks:Array<{label:string;lines:string[]}>=[];
  for(const line of lines){const match=line.match(headingPattern);if(match){current={label:normalized(match[1]??match[2]??match[3]??match[4]),lines:[]};blocks.push(current);continue}if(!current){current={label:'',lines:[]};blocks.push(current)}current.lines.push(line)}
  let verse=0;
  for(const block of blocks){
    const body=block.lines.join('\n').replace(/^\n+|\n+$/g,'').replace(/\n{3,}/g,'\n\n');
    if(!block.label){for(const paragraph of body.split(/\n\s*\n/).map(part=>part.trim()).filter(Boolean)){verse++;const label=`Strophe ${verse}`;sections.push({key:keyOf(label),label,body:paragraph});order.push(keyOf(label))}continue}
    const key=keyOf(block.label),existing=sections.find(section=>section.key===key);
    if(existing){if(!existing.body&&body)existing.body=body;order.push(key);continue}
    if(!body){const chorus=songSectionKind(block.label)==='chorus'?sections.find(section=>songSectionKind(section.label)==='chorus'):undefined;if(chorus){order.push(chorus.key);continue}}
    if(songSectionKind(block.label)==='verse')verse++;
    sections.push({key,label:block.label,body});order.push(key);
  }
  return{sections:sections.filter(section=>section.body.trim()),order:order.filter(key=>sections.some(section=>section.key===key&&section.body.trim()))};
}

const KIND_TOKENS:Record<string,SongSectionKind>={V:'verse',S:'verse',C:'chorus',R:'chorus',K:'chorus',PC:'prechorus',VR:'prechorus',B:'bridge',I:'intro',O:'outro',E:'outro',T:'tag'};
/** Short code of a section in its arrangement, e.g. V1, V2, C, B. */
export function sectionShortcut(structure:SongStructure,sectionId:string){
  const section=structure.sections.find(entry=>entry.id===sectionId);if(!section)return '?';
  const kind=songSectionKind(section.label),same=structure.sections.filter(entry=>songSectionKind(entry.label)===kind),prefix=Object.entries(KIND_TOKENS).find(([,value])=>value===kind)?.[0]??'X';
  if(kind==='other')return shortSection(section.label).replace(/\s+/g,'').slice(0,4)||'X';
  return same.length>1?`${prefix}${same.indexOf(section)+1}`:prefix;
}
/** Arrangement from short codes such as "V1 C V2 C B C C" (German "S1 R S2 R" works too). Returns the unknown codes. */
export function orderFromShortcuts(structure:SongStructure,text:string):{order:string[];unknown:string[]}{
  const order:string[]=[],unknown:string[]=[];
  for(const raw of text.toUpperCase().split(/[\s,;]+/).filter(Boolean)){
    const match=/^(PC|VR|[VSCRKBIOET])(\d{0,2})$/.exec(raw),byCode=structure.sections.find(section=>sectionShortcut(structure,section.id).toUpperCase()===raw);
    if(byCode){order.push(byCode.id);continue}
    if(!match){unknown.push(raw);continue}
    const kind=KIND_TOKENS[match[1]],same=structure.sections.filter(section=>songSectionKind(section.label)===kind),index=match[2]?Number(match[2])-1:0,section=same[index];
    if(section)order.push(section.id);else unknown.push(raw);
  }
  return{order,unknown};
}
