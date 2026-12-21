import type {ReactNode} from 'react';
import type {Slide} from './store';
/** Sermon notes with fill-in blanks (Lückentext): text in [[double brackets]] is shown as an empty line on the outputs
 *  and revealed one by one with every "next" before the presentation moves on to the following slide. */
const BLANK=/\[\[([^\[\]\n]{1,200})\]\]/g;
export const clozeCount=(text:unknown)=>typeof text==='string'?(text.match(BLANK)?.length??0):0;
const textElements=(slide:Pick<Slide,'elements'>)=>slide.elements.filter(element=>element.type==='text'&&element.visible!==false).slice().sort((a,b)=>a.y-b.y||a.x-b.x);
/** Number of blanks on a slide, in reading order: text objects from top to bottom, then the plain slide text. */
export function slideClozeCount(slide:Pick<Slide,'elements'|'body'>|undefined){if(!slide)return 0;const elements=textElements(slide);return elements.reduce((sum,element)=>sum+clozeCount(element.properties.text),0)+(elements.length?0:clozeCount(slide.body))}
/** Prepares the outgoing slide: every text object learns how many of its own blanks are already revealed. */
export function withClozeReveal(slide:Slide,revealed:number):Slide{
 if(!slideClozeCount(slide))return slide;
 let remaining=Math.max(0,revealed);const ids=new Map<string,number>();
 for(const element of textElements(slide)){const count=clozeCount(element.properties.text);ids.set(element.id,Math.min(count,remaining));remaining=Math.max(0,remaining-count)}
 return{...slide,clozeRevealed:textElements(slide).length?undefined:Math.max(0,revealed),elements:slide.elements.map(element=>ids.has(element.id)?{...element,properties:{...element.properties,clozeRevealed:ids.get(element.id)!}}:element)} as Slide;
}
/** Text with blanks: revealed words are highlighted, hidden ones keep their width as an empty underline.
 *  Without a reveal count (editor, previews) all words are shown, marked as blanks. */
export function renderClozeText(text:string,revealed:number|undefined):ReactNode{
 if(!text.includes('[['))return text;
 const parts:ReactNode[]=[];let last=0,index=0;
 for(const match of text.matchAll(BLANK)){
  parts.push(text.slice(last,match.index));
  const shown=revealed===undefined||index<revealed;
  parts.push(<span key={index} className={`cloze-blank${shown?' revealed':''}`} data-preview={revealed===undefined||undefined}><span className="cloze-word">{match[1]}</span></span>);
  last=(match.index??0)+match[0].length;index++;
 }
 parts.push(text.slice(last));return parts;
}
