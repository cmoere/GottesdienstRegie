/** Machine translation can "hallucinate" on short or unusual input: whole encyclopedia fragments with wiki markup
 *  ("==References==", "* Official website") appear before the real sentence. Announcements are therefore translated
 *  sentence by sentence, cleaned, and checked for plausibility; an implausible English text is not spoken at all. */
const MARKUP=/==|\{\{|\}\}|\[\[|\]\]|^\s*[*#]\s|\bReferences\b|\bExternal links\b|\bOfficial website\b|\bSee also\b|https?:\/\//im;
export function splitSentences(text:string):string[]{
 return text.replace(/\s+/g,' ').trim().split(/(?<=[.!?…])\s+(?=[„"'(]?[A-ZÄÖÜ0-9])/).map(part=>part.trim()).filter(Boolean);
}
const letters=(value:string)=>value.replace(/[^\p{L}\p{N}]/gu,'').length;
/** A translated sentence is plausible when it carries no markup and has a length comparable to the German source. */
export function plausibleTranslation(source:string,output:string){
 const out=output.trim();if(!out||MARKUP.test(out))return false;
 const ratio=letters(out)/Math.max(1,letters(source));
 return ratio>=.35&&ratio<=1.8;
}
export async function guardedTranslation(text:string,translate:(text:string)=>Promise<string>):Promise<string|undefined>{
 const sentences=splitSentences(text);if(!sentences.length)return undefined;
 const result:string[]=[];
 for(const sentence of sentences){
  const output=(await translate(sentence)).replace(/\s+/g,' ').trim();
  if(!plausibleTranslation(sentence,output))return undefined;
  result.push(output);
 }
 return result.join(' ');
}
