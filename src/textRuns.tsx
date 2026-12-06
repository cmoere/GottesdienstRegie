import {fontStack} from './fonts';
import {outputLength} from './slideOutputLayout';

/** A part of an imported text with formatting that differs from the element (for example one bold or coloured word). */
export type TextRun={text:string;size?:number;bold?:boolean;italic?:boolean;underline?:boolean;color?:string;font?:string};

/** Runs apply only while they still spell the element's text exactly; after any edit the element falls back to its own uniform style. */
export function readTextRuns(value:unknown,text:string):TextRun[]|null{
 if(typeof value!=='string'||value.length>200000)return null;
 let parsed:unknown;try{parsed=JSON.parse(value)}catch{return null}
 if(!Array.isArray(parsed)||!parsed.length||parsed.length>2000)return null;
 const runs:TextRun[]=[];
 for(const item of parsed){
  if(!item||typeof item!=='object'||typeof (item as TextRun).text!=='string')return null;const run=item as TextRun;
  runs.push({text:run.text,...(typeof run.size==='number'&&run.size>0&&run.size<2000?{size:run.size}:{}),...(typeof run.bold==='boolean'?{bold:run.bold}:{}),...(typeof run.italic==='boolean'?{italic:run.italic}:{}),...(typeof run.underline==='boolean'?{underline:run.underline}:{}),...(typeof run.color==='string'&&/^#[0-9a-f]{6}$/i.test(run.color)?{color:run.color}:{}),...(typeof run.font==='string'&&run.font.length<120?{font:run.font}:{})});
 }
 return runs.map(run=>run.text).join('')===text?runs:null;
}

export function TextRunsContent({runs}:{runs:TextRun[]}){
 return <>{runs.map((run,index)=><span key={index} style={{
  ...(run.size!==undefined?{fontSize:outputLength(run.size/19.2)}:{}),
  ...(run.bold!==undefined?{fontWeight:run.bold?700:400}:{}),
  ...(run.italic!==undefined?{fontStyle:run.italic?'italic':'normal'}:{}),
  ...(run.underline!==undefined?{textDecoration:run.underline?'underline':'none'}:{}),
  ...(run.color?{color:run.color}:{}),
  ...(run.font?{fontFamily:fontStack(run.font)}:{}),
 }}>{run.text}</span>)}</>;
}
