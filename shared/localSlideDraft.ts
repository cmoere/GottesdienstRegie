export type SlideAudience='kids'|'youth'|'adults'|'mixed';
export type SlideTone='festive'|'casual'|'simple'|'joyful'|'reflective'|'comforting'|'encouraging'|'poetic'|'humorous';
/** Service context the model may pick up: date, church-year season, songs and the service title. */
export type SlideDraftContext={date?:string;season?:string;serviceTitle?:string;songs?:string[]};
export type SlideDraftRequest={topic:string;notes:string;count:number;design?:boolean;clarify?:true;answers?:string;
 /** Manuscript, notes or text from a Word/PDF file the slides are built from (instead of only key points). */
 source?:string;
 /** Bible passage as basis: reference and the text loaded through the Bible function. */
 bibleReference?:string;bibleText?:string;
 audience?:SlideAudience;tone?:SlideTone;context?:SlideDraftContext;
 /** Ask for speaker notes for every slide (shown on the stage display). */
 speakerNotes?:boolean;
 /** Second attempt after unusable output: a minimal prompt with an example, only title and body. */
 strict?:true};
export const DRAFT_COMPOSITIONS=['cover','split-left','split-right','quote','statement','points','band','photo'] as const;
export type DraftComposition=typeof DRAFT_COMPOSITIONS[number];
export const DRAFT_ACCENTS=['#699f3e','#608f9a','#b6bec3'] as const;
export type SlideDraftDesign={layout:DraftComposition;accent:typeof DRAFT_ACCENTS[number];imagePrompt?:string};
/** Kinds of slides the model mixes: title, key statement, Bible quote, points, question to reflect on, fill-in blanks. */
export const DRAFT_KINDS=['title','statement','scripture','points','question','cloze'] as const;
export type DraftKind=typeof DRAFT_KINDS[number];
export type SlideDraft={title:string;body:string;design?:SlideDraftDesign;kind?:DraftKind;notes?:string;reference?:string};
export const DRAFT_MAX_SLIDES=12;
/** Readability limits on the projector. */
export const DRAFT_MAX_LINES=6,DRAFT_MAX_LINE_CHARS=40;

const control=/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/;
const safeText=(value:unknown,max:number)=>typeof value==='string'&&value.trim().length>0&&value.length<=max&&!control.test(value)&&!/[<>]/.test(value);
const longText=(value:unknown,max:number)=>typeof value==='string'&&value.length<=max&&!control.test(value);
const AUDIENCES:SlideAudience[]=['kids','youth','adults','mixed'],TONES:SlideTone[]=['festive','casual','simple','joyful','reflective','comforting','encouraging','poetic','humorous'];
const REQUEST_KEYS=['topic','notes','count','design','clarify','answers','source','bibleReference','bibleText','audience','tone','context','speakerNotes','strict'];
function readContext(value:unknown):SlideDraftContext|null|undefined{
 if(value===undefined)return undefined;if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const data=value as Record<string,unknown>;if(Object.keys(data).some(key=>!['date','season','serviceTitle','songs'].includes(key)))return null;
 if(data.date!==undefined&&!(typeof data.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(data.date)))return null;
 if(data.season!==undefined&&!safeText(data.season,60))return null;
 if(data.serviceTitle!==undefined&&!safeText(data.serviceTitle,200))return null;
 if(data.songs!==undefined&&!(Array.isArray(data.songs)&&data.songs.length<=16&&data.songs.every(song=>safeText(song,160))))return null;
 return{...(data.date?{date:data.date as string}:{}),...(data.season?{season:(data.season as string).trim()}:{}),...(data.serviceTitle?{serviceTitle:(data.serviceTitle as string).trim()}:{}),...(Array.isArray(data.songs)&&data.songs.length?{songs:(data.songs as string[]).map(song=>song.trim())}:{})};
}
export function readSlideDraftRequest(value:unknown):SlideDraftRequest|null{
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const data=value as Record<string,unknown>;
 if(Object.keys(data).some(key=>!REQUEST_KEYS.includes(key))||!safeText(data.topic,400)||typeof data.notes!=='string'||data.notes.length>8000||control.test(data.notes)||typeof data.count!=='number'||!Number.isInteger(data.count)||data.count<1||data.count>DRAFT_MAX_SLIDES||(data.answers!==undefined&&!safeText(data.answers,1600))||(data.clarify!==undefined&&data.clarify!==true)||(data.design!==undefined&&typeof data.design!=='boolean'))return null;
 if(data.source!==undefined&&!longText(data.source,16000))return null;
 if(data.bibleReference!==undefined&&!safeText(data.bibleReference,300))return null;
 if(data.bibleText!==undefined&&!longText(data.bibleText,6000))return null;
 if(data.audience!==undefined&&!AUDIENCES.includes(data.audience as SlideAudience))return null;
 if(data.tone!==undefined&&!TONES.includes(data.tone as SlideTone))return null;
 if(data.speakerNotes!==undefined&&typeof data.speakerNotes!=='boolean')return null;
 if(data.strict!==undefined&&data.strict!==true)return null;
 const context=readContext(data.context);if(context===null)return null;
 return{topic:(data.topic as string).trim(),notes:data.notes.trim(),count:data.count,
  ...(typeof data.answers==='string'?{answers:data.answers.trim()}:{}),...(data.clarify===true?{clarify:true as const}:{}),...(data.design!==undefined?{design:data.design as boolean}:{}),
  ...(typeof data.source==='string'&&data.source.trim()?{source:data.source.trim()}:{}),
  ...(typeof data.bibleReference==='string'?{bibleReference:data.bibleReference.trim()}:{}),...(typeof data.bibleText==='string'&&data.bibleText.trim()?{bibleText:data.bibleText.trim()}:{}),
  ...(data.audience?{audience:data.audience as SlideAudience}:{}),...(data.tone?{tone:data.tone as SlideTone}:{}),...(context&&Object.keys(context).length?{context}:{}),
  ...(typeof data.speakerNotes==='boolean'?{speakerNotes:data.speakerNotes}:{}),...(data.strict===true?{strict:true as const}:{})};
}
function parseModelJson(text:string):unknown{
 if(typeof text!=='string'||text.length>24000)throw Error('SLIDE_DRAFT_INVALID');
 let source=text.trim();
 if(source.startsWith('<think>')){const end=source.indexOf('</think>');if(end<0)throw Error('SLIDE_DRAFT_INVALID');source=source.slice(end+8).trim()}
 const fenced=/^```(?:json)?\s*([\s\S]*?)\s*```$/.exec(source);if(fenced)source=fenced[1];
 try{return JSON.parse(source)}catch{
  // Small models sometimes add a sentence before or after the JSON: take the outermost object or array.
  const start=source.search(/[[{]/),end=Math.max(source.lastIndexOf('}'),source.lastIndexOf(']'));
  if(start>=0&&end>start){try{return JSON.parse(source.slice(start,end+1))}catch{/* fall through */}}
  throw Error('SLIDE_DRAFT_INVALID');
 }
}
export function parseSlideQuestions(text:string):string[]{
 const data=parseModelJson(text);
 if(!data||typeof data!=='object'||Object.keys(data).length!==1||!('questions' in data)||!Array.isArray(data.questions)||data.questions.length>3||!data.questions.every((question:unknown)=>safeText(question,200)))throw Error('SLIDE_DRAFT_INVALID');
 return [...new Set((data.questions as string[]).map(question=>question.trim()))];
}
const textOf=(value:unknown):string|undefined=>{
 if(typeof value==='string')return value;
 // Small models sometimes return points as an array of strings.
 if(Array.isArray(value)&&value.length&&value.length<=12&&value.every(entry=>typeof entry==='string'))return value.map(entry=>entry.trim()).filter(Boolean).join('\n');
 return undefined;
};
const firstText=(value:Record<string,unknown>,keys:string[])=>{for(const key of keys){const text=textOf(value[key]);if(text!==undefined&&text.trim())return text}return undefined};
/** One slide from model output; null when unusable (empty, too long, markup). Unknown fields are ignored and common
 *  variants (German field names, points as a list, "text" instead of "body") are accepted. */
export function readDraftSlide(slide:unknown):SlideDraft|null{
 if(typeof slide==='string'&&slide.trim()){const [first,...rest]=slide.trim().split('\n');slide={title:first,body:rest.join('\n')||first}}
 if(!slide||typeof slide!=='object'||Array.isArray(slide))return null;
 const value=slide as Record<string,unknown>;
 let body=firstText(value,['body','text','content','inhalt','Inhalt','Text','points','bullets','punkte']),title=firstText(value,['title','titel','Titel','heading','headline','ueberschrift','Überschrift']);
 if(!title&&body){const [first,...rest]=body.split('\n');if(rest.length){title=first;body=rest.join('\n')}else title=first.split(/\s+/).slice(0,6).join(' ')}
 if(!body&&title)body=title;
 if(!safeText(title,180)||!safeText(body,1400))return null;
 let design:SlideDraftDesign|undefined;
 const raw=value.design as Record<string,unknown>|undefined;
 if(raw&&typeof raw==='object'&&!Array.isArray(raw)&&DRAFT_COMPOSITIONS.includes(raw.layout as DraftComposition)){
  // A design with an unknown accent or a broken image brief keeps its layout; the rest falls back to safe defaults.
  const accent=DRAFT_ACCENTS.includes(raw.accent as SlideDraftDesign['accent'])?raw.accent as SlideDraftDesign['accent']:DRAFT_ACCENTS[1];
  design={layout:raw.layout as DraftComposition,accent,...(typeof raw.imagePrompt==='string'&&(raw.imagePrompt===''||safeText(raw.imagePrompt,900))?{imagePrompt:raw.imagePrompt.trim()}:{})};
 }
 const kindRaw=typeof value.kind==='string'?value.kind.toLowerCase():typeof value.type==='string'?value.type.toLowerCase():'';
 const kind=DRAFT_KINDS.includes(kindRaw as DraftKind)?kindRaw as DraftKind:undefined;
 const notesRaw=firstText(value,['notes','notizen','speakerNotes','speaker_notes']),notes=safeText(notesRaw,900)?notesRaw!.trim():undefined;
 const reference=safeText(value.reference,120)?(value.reference as string).trim():undefined;
 let text=body!.trim();
 if(kind==='cloze'&&!/\[\[[^\]\n]{1,40}\]\]/.test(text))return{title:title!.trim(),body:text,...(design?{design}:{}),kind:'statement',...(notes?{notes}:{}),...(reference?{reference}:{})};
 text=text.replace(/\[\[\s*\]\]/g,'');
 return{title:title!.trim(),body:text,...(design?{design}:{}),...(kind?{kind}:{}),...(notes?{notes}:{}),...(reference?{reference}:{})};
}
/** Lenient reading of a draft: every usable slide is kept in order; unusable ones come back as null so they can be
 *  generated again on their own. Throws only when the output is no slide list at all. */
export function parseSlideDraftLenient(text:string):(SlideDraft|null)[]{
 const data=parseModelJson(text);
 // Accept {"slides":[…]}, a bare array, or any single list in the object (e.g. {"Folien":[…]}); a single slide object too.
 const record=data&&typeof data==='object'&&!Array.isArray(data)?data as Record<string,unknown>:null;
 const lists=record?Object.values(record).filter(Array.isArray):[];
 const slides=Array.isArray(data)?data:record&&Array.isArray(record.slides)?record.slides as unknown[]:lists.length===1?lists[0] as unknown[]:record&&(record.title||record.body)?[record]:null;
 if(!slides||!slides.length||slides.length>DRAFT_MAX_SLIDES*2)throw Error('SLIDE_DRAFT_INVALID');
 return slides.map(readDraftSlide);
}
export function parseSlideDraft(text:string,count:number):SlideDraft[]{
 if(!Number.isInteger(count)||count<1||count>DRAFT_MAX_SLIDES*2)throw Error('SLIDE_DRAFT_INVALID');
 const slides=parseSlideDraftLenient(text);
 if(slides.length!==count||slides.some(slide=>!slide))throw Error('SLIDE_DRAFT_INVALID');
 return slides as SlideDraft[];
}

/** Lines as they appear on the slide: explicit lines, wrapped at about 40 characters at word boundaries. */
export function wrapDraftLines(body:string,width=DRAFT_MAX_LINE_CHARS){
 const lines:string[]=[];
 for(const raw of body.split(/\r?\n/)){
  const words=raw.trim().split(/\s+/).filter(Boolean);if(!words.length)continue;let line='';
  for(const word of words){if(line&&(line+' '+word).length>width){lines.push(line);line=word}else line=line?`${line} ${word}`:word}
  if(line)lines.push(line);
 }
 return lines;
}
/** Keeps every slide large and readable: at most six lines of about 40 characters. Longer slides are split at
 *  sentence or line boundaries into continuation slides with the same title ("… (2)"). */
const EMOJI=/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{1F000}-\u{1F2FF}]/gu;
/** Clean model output: no markdown, bullets, emojis or numbering; German typography; titles without a full stop.
 *  Bible quotations keep their words (only spacing is tidied). */
export function polishSlideDraft(draft:SlideDraft):SlideDraft{
 const scripture=draft.kind==='scripture';
 const typography=(text:string)=>scripture?text:text
  .replace(/\.\.\./g,'…').replace(/ - /g,' – ').replace(/"([^"\n]{1,200})"/g,'„$1“').replace(/(\S)\s+([,.;:!?])(?=\s|$)/g,'$1$2');
 const line=(text:string)=>typography(text.replace(EMOJI,'').replace(/\*\*|__|`/g,'').replace(/^\s*(?:[-*•–·▪︎]|\d{1,2}[.)])\s+/,'').replace(/^#+\s*/,'').replace(/[ \t]{2,}/g,' ').trim());
 const body=draft.body.split(/\r?\n/).map(line).filter(Boolean).join('\n')||draft.body.trim();
 let title=line(draft.title.replace(/\n/g,' ')).replace(/^(?:folie|slide)\s*\d+\s*[:.–-]\s*/i,'').replace(/[.:;]+$/,'').trim();
 return{...draft,title:title||draft.title.trim(),body};
}
export function tidySlideDrafts(drafts:SlideDraft[],maxSlides=DRAFT_MAX_SLIDES*2):SlideDraft[]{
 const out:SlideDraft[]=[];
 drafts=drafts.map(polishSlideDraft);
 for(const draft of drafts){
  if(draft.kind==='scripture'||wrapDraftLines(draft.body).length<=DRAFT_MAX_LINES){out.push(draft);continue}
  const units=draft.body.includes('\n')?draft.body.split(/\r?\n/).map(line=>line.trim()).filter(Boolean):(draft.body.match(/[^.!?]+[.!?]+["“”»«)]*|[^.!?]+$/g)??[draft.body]).map(part=>part.trim()).filter(Boolean);
  const pages:string[]=[];let page='';
  for(const unit of units){const next=page?`${page}${draft.body.includes('\n')?'\n':' '}${unit}`:unit;if(page&&wrapDraftLines(next).length>DRAFT_MAX_LINES){pages.push(page);page=unit}else page=next}
  if(page)pages.push(page);
  pages.forEach((body,index)=>out.push({...draft,title:index?`${draft.title} (${index+1})`:draft.title,body,...(index&&draft.notes?{notes:undefined}:{})}));
 }
 return out.slice(0,maxSlides).map(draft=>{if(draft.notes===undefined){const {notes:_notes,...rest}=draft;return rest}return draft});
}

/** Revision of one slide (preview and editor): shorter, simpler, as a question, spelling, English, regenerate. */
export const REVISE_INSTRUCTIONS=['shorter','simpler','question','spelling','english','regenerate','festive'] as const;
export type ReviseInstruction=typeof REVISE_INSTRUCTIONS[number];
export type SlideReviseRequest={revise:true;title:string;body:string;instruction:ReviseInstruction;topic?:string;audience?:SlideAudience;tone?:SlideTone};
export function readSlideReviseRequest(value:unknown):SlideReviseRequest|null{
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const data=value as Record<string,unknown>;
 if(Object.keys(data).some(key=>!['revise','title','body','instruction','topic','audience','tone'].includes(key))||data.revise!==true)return null;
 if(!longText(data.title,180)||!safeText(data.body,1400)||!REVISE_INSTRUCTIONS.includes(data.instruction as ReviseInstruction))return null;
 if(data.topic!==undefined&&!longText(data.topic,400))return null;
 if(data.audience!==undefined&&!AUDIENCES.includes(data.audience as SlideAudience))return null;
 if(data.tone!==undefined&&!TONES.includes(data.tone as SlideTone))return null;
 return{revise:true,title:(data.title as string).trim(),body:(data.body as string).trim(),instruction:data.instruction as ReviseInstruction,...(typeof data.topic==='string'&&data.topic.trim()?{topic:data.topic.trim()}:{}),...(data.audience?{audience:data.audience as SlideAudience}:{}),...(data.tone?{tone:data.tone as SlideTone}:{})};
}
export function parseSlideRevision(text:string):{title:string;body:string}{
 const data=parseModelJson(text);
 const value=Array.isArray(data)?data[0]:data&&typeof data==='object'&&'slide' in data?(data as {slide:unknown}).slide:data;
 const slide=readDraftSlide(value&&typeof value==='object'?Object.fromEntries(Object.entries(value).filter(([key])=>key==='title'||key==='body')):value);
 if(!slide)throw Error('SLIDE_DRAFT_INVALID');
 return{title:slide.title,body:slide.body};
}
