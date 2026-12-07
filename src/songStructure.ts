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
