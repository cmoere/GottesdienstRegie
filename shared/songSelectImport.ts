/** SongSelect (CCLI) downloads: the lyrics text file, the classic .usr file and ChordPro. Returns title, authors,
 *  copyright, CCLI song number and the song parts; chords are removed from the lyrics. */
export type SongSelectSong={title:string;author:string;copyright:string;ccli:string;sections:{title:string;body:string}[]};
const PART=/^(verse|vers|strophe|chorus|refrain|pre-?chorus|bridge|tag|ending|intro|outro|interlude|instrumental|misc|zwischenspiel|coda|vamp)(\s+\d+[a-z]?)?\s*$/i;
const GERMAN:Record<string,string>={verse:'Strophe',vers:'Strophe',strophe:'Strophe',chorus:'Refrain',refrain:'Refrain','pre-chorus':'Pre-Chorus',prechorus:'Pre-Chorus',bridge:'Bridge',tag:'Tag',ending:'Schluss',intro:'Intro',outro:'Outro',interlude:'Zwischenspiel',instrumental:'Zwischenspiel',zwischenspiel:'Zwischenspiel',misc:'Teil',coda:'Coda',vamp:'Vamp'};
const partTitle=(raw:string)=>{const match=raw.trim().match(PART);if(!match)return raw.trim();return `${GERMAN[match[1].toLowerCase()]??match[1]}${match[2]??''}`.trim()};
const stripChords=(line:string)=>line.replace(/\[[^\]\n]{1,12}\]/g,'').replace(/\s{2,}/g,' ').trimEnd();
const chordLine=/^\s*([A-H](#|b)?(m|maj|min|sus|dim|aug|add)?\d*(\/[A-H](#|b)?)?\s*)+$/;
export function isSongSelectFile(raw:string,extension:string){
 const text=raw.replace(/^\uFEFF/,'');
 return extension==='.usr'||/^\[File\]/m.test(text)||extension==='.cho'||extension==='.chordpro'||extension==='.chopro'||/\{(title|t):/i.test(text)||/CCLI Song\s*(#|Nr\.?)\s*\d+/i.test(text);
}
export function parseSongSelect(raw:string,extension:string,fallbackTitle:string):SongSelectSong{
 const text=raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();
 if(extension==='.usr'||/^\[File\]/m.test(text))return parseUsr(text,fallbackTitle);
 if(extension==='.cho'||extension==='.chordpro'||extension==='.chopro'||/\{(title|t):/i.test(text))return parseChordPro(text,fallbackTitle);
 return parseLyricsText(text,fallbackTitle);
}
function parseLyricsText(text:string,fallbackTitle:string):SongSelectSong{
 const lines=text.split('\n');let ccli='',copyright='',author='';
 const footerStart=lines.findIndex(line=>/^CCLI Song\s*(#|Nr\.?)/i.test(line.trim()));
 const body=footerStart>=0?lines.slice(0,footerStart):lines,footer=footerStart>=0?lines.slice(footerStart):[];
 for(const line of footer){const value=line.trim();const song=value.match(/^CCLI Song\s*(?:#|Nr\.?)\s*(\d+)/i);if(song){ccli=song[1];continue}
  if(/^CCLI (License|Lizenz)/i.test(value)||/^For use solely|^Nur zur Verwendung|^Note:/i.test(value)||!value)continue;
  if(/©|\(c\)|Copyright|Words|Music|Admin/i.test(value)&&!copyright)copyright=value;else if(!author)author=value.replace(/\s*\|\s*/g,', ');}
 const title=body.find(line=>line.trim())?.trim()||fallbackTitle;
 const sections:{title:string;body:string}[]=[];let current:{title:string;lines:string[]}|null=null;
 for(const line of body.slice(body.findIndex(entry=>entry.trim())+1)){
  if(PART.test(line.trim())){if(current?.lines.some(entry=>entry.trim()))sections.push({title:current.title,body:current.lines.join('\n').trim()});current={title:partTitle(line),lines:[]};continue}
  if(chordLine.test(line)&&line.trim())continue;
  if(!current)current={title:'Teil 1',lines:[]};
  current.lines.push(stripChords(line));
 }
 if(current?.lines.some(entry=>entry.trim()))sections.push({title:current.title,body:current.lines.join('\n').trim()});
 return{title,author,copyright,ccli,sections:splitEmpty(sections)};
}
function parseUsr(text:string,fallbackTitle:string):SongSelectSong{
 const field=(name:string)=>text.match(new RegExp(`^${name}=(.*)$`,'mi'))?.[1]?.trim()??'';
 const titles=field('Fields').split(/\/t/).map(entry=>entry.trim()).filter(Boolean),words=field('Words').split(/\/t/);
 const sections=titles.map((title,index)=>({title:partTitle(title),body:(words[index]??'').split('/n').map(stripChords).join('\n').trim()})).filter(part=>part.body);
 return{title:field('Title')||fallbackTitle,author:field('Author').replace(/\s*\|\s*/g,', '),copyright:field('Copyright'),ccli:(field('\\[S A(\\d+)\\]')||text.match(/^\[S A?(\d+)\]/m)?.[1]||field('CCLI')).replace(/\D/g,''),sections};
}
function parseChordPro(text:string,fallbackTitle:string):SongSelectSong{
 const directive=(...names:string[])=>{for(const name of names){const match=text.match(new RegExp(`\\{${name}:\\s*([^}]*)\\}`,'i'));if(match)return match[1].trim()}return ''};
 const sections:{title:string;body:string}[]=[];let current:{title:string;lines:string[]}|null=null;let count=0;
 const flush=()=>{if(current?.lines.some(entry=>entry.trim()))sections.push({title:current.title,body:current.lines.join('\n').trim()});current=null};
 for(const line of text.split('\n')){
  const value=line.trim(),start=value.match(/^\{(?:start_of_|so)(chorus|verse|bridge|tab|grid)?(?::\s*([^}]*))?\}$/i),comment=value.match(/^\{(?:comment|c|ci|cb):\s*([^}]*)\}$/i);
  if(start){flush();count++;current={title:start[2]?partTitle(start[2]):start[1]?partTitle(start[1]):`Teil ${count}`,lines:[]};continue}
  if(/^\{(?:end_of_|eo)/i.test(value)){flush();continue}
  if(comment&&PART.test(comment[1].trim())){flush();current={title:partTitle(comment[1]),lines:[]};continue}
  if(/^\{.*\}$/.test(value)||value.startsWith('#'))continue;
  if(!value){if(current&&current.lines.length){flush()}continue}
  if(!current){count++;current={title:`Teil ${count}`,lines:[]}}
  current.lines.push(stripChords(line));
 }
 flush();
 return{title:directive('title','t')||fallbackTitle,author:directive('artist','author','composer','lyricist').replace(/\s*\|\s*/g,', '),copyright:directive('copyright'),ccli:directive('ccli','ccli_song_number').replace(/\D/g,''),sections:splitEmpty(sections)};
}
const splitEmpty=(sections:{title:string;body:string}[])=>sections.flatMap(part=>{const blocks=part.body.split(/\n\s*\n/).map(entry=>entry.trim()).filter(Boolean);return blocks.length<=1?[part]:blocks.map((body,index)=>({title:index?`${part.title} (${index+1})`:part.title,body}))});
