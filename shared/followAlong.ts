/** What visitors see on their phones while reading along (only public slide text). */
export type FollowAlongPart={label:string;lines:string[]};
export type FollowAlongSnapshot={onAir:boolean;revision:number;kind?:'text'|'song'|'bible';itemTitle?:string;title?:string;lines?:string[];parts?:FollowAlongPart[];current?:number;source?:string};
const text=(value:unknown,max=300)=>typeof value==='string'?value.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g,'').trim().slice(0,max):'';
const lines=(value:unknown)=>Array.isArray(value)?value.slice(0,80).map(line=>text(line,600)).filter(Boolean):[];
export function readFollowAlongSnapshot(value:unknown):FollowAlongSnapshot{
 const raw=value&&typeof value==='object'?value as Record<string,unknown>:{};
 if(raw.onAir!==true)return{onAir:false,revision:0};
 const kind=raw.kind==='song'||raw.kind==='bible'?raw.kind:'text';
 const parts=Array.isArray(raw.parts)?raw.parts.slice(0,60).map(part=>{const entry=part&&typeof part==='object'?part as Record<string,unknown>:{};return{label:text(entry.label,80),lines:lines(entry.lines)}}).filter(part=>part.lines.length):undefined;
 const current=Number.isInteger(raw.current)&&parts&&(raw.current as number)>=0&&(raw.current as number)<parts.length?raw.current as number:undefined;
 return{onAir:true,revision:0,kind,itemTitle:text(raw.itemTitle),title:text(raw.title),lines:lines(raw.lines),...(parts?.length?{parts}:{}),...(current!==undefined?{current}:{}),...(text(raw.source)?{source:text(raw.source)}:{})};
}
/** Hidden fill-in blanks are shown as a gap on the phone too; revealed ones as plain words. */
export function followAlongCloze(value:string,revealed:number){let index=0;return value.replace(/\[\[([^\[\]\n]{1,200})\]\]/g,(_,word:string)=>index++<revealed?word:'_'.repeat(Math.max(4,Math.min(16,word.length))))}
