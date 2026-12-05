/** Preserve dates and all words while bounding individual model inputs. */
export function splitAnnouncementTranslationText(text:string):string[]{
 const chunks:string[]=[];for(const sentence of text.split(/(?<=[.!?])\s+|\n+/)){let pending='';for(const word of sentence.match(/\S+/g)??[]){if(pending.length+word.length+1>600&&pending){chunks.push(pending);pending=''}let rest=word;while(rest.length>600){chunks.push(rest.slice(0,600));rest=rest.slice(600)}pending+=(pending?' ':'')+rest}if(pending)chunks.push(pending)}return chunks;
}
