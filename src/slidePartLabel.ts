/** Proclaim-style part badge for a slide: song parts get a letter and colour (S = Strophe, R = Refrain, B = Bridge …),
 *  other slides their number. */
export type SlidePartBadge={label:string;kind:'verse'|'chorus'|'bridge'|'prechorus'|'intro'|'outro'|'tag'|'number'};
const PARTS:[RegExp,string,SlidePartBadge['kind']][]=[
 [/^(strophe|vers|verse|str\.?)\b/i,'S','verse'],[/^(refrain|chorus|kehrvers|ref\.?)\b/i,'R','chorus'],[/^(bridge|zwischenteil)\b/i,'B','bridge'],
 [/^(pre-?chorus|vor-?refrain|prechorus)\b/i,'P','prechorus'],[/^(intro|vorspiel)\b/i,'I','intro'],[/^(outro|nachspiel|ende|schluss)\b/i,'O','outro'],[/^(tag|coda)\b/i,'T','tag'],
];
export function slidePartBadge(title:string,index:number,isSong:boolean):SlidePartBadge{
 const value=title.trim();
 if(isSong)for(const [pattern,letter,kind] of PARTS)if(pattern.test(value)){const number=value.match(/(\d+)\s*$/)?.[1];return{label:letter+(number??''),kind}}
 return{label:String(index+1),kind:'number'};
}
