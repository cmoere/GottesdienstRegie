import {fontStack} from './fonts';
import {outputLength} from './slideOutputLayout';

/** A part of an imported text with formatting that differs from the element (for example one bold or coloured word). */
export type TextParagraph={before?:number;after?:number;indent?:number;firstLine?:number;align?:'left'|'center'|'right'|'justify'};
/** A run with `paragraph` starts a new paragraph (a paragraph break run keeps its "\n" in the text but is not drawn). */
export type TextRun={text:string;size?:number;bold?:boolean;italic?:boolean;underline?:boolean;color?:string;font?:string;paragraph?:TextParagraph};

/** Runs apply only while they still spell the element's text exactly; after any edit the element falls back to its own uniform style. */
export function readTextRuns(value:unknown,text:string):TextRun[]|null{
 if(typeof value!=='string'||value.length>200000)return null;
 let parsed:unknown;try{parsed=JSON.parse(value)}catch{return null}
 if(!Array.isArray(parsed)||!parsed.length||parsed.length>2000)return null;
 const runs:TextRun[]=[];
 for(const item of parsed){
  if(!item||typeof item!=='object'||typeof (item as TextRun).text!=='string')return null;const run=item as TextRun;
  runs.push({text:run.text,...(typeof run.size==='number'&&run.size>0&&run.size<2000?{size:run.size}:{}),...(typeof run.bold==='boolean'?{bold:run.bold}:{}),...(typeof run.italic==='boolean'?{italic:run.italic}:{}),...(typeof run.underline==='boolean'?{underline:run.underline}:{}),...(typeof run.color==='string'&&/^#[0-9a-f]{6}$/i.test(run.color)?{color:run.color}:{}),...(typeof run.font==='string'&&run.font.length<120?{font:run.font}:{}),...(run.paragraph&&typeof run.paragraph==='object'?{paragraph:readParagraph(run.paragraph)}:{})});
 }
 return runs.map(run=>run.text).join('')===text?runs:null;
}

function readParagraph(value:TextParagraph):TextParagraph{
 const length=(n:unknown)=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<2000?n:undefined;
 return{...(length(value.before)!==undefined?{before:value.before}:{}),...(length(value.after)!==undefined?{after:value.after}:{}),...(length(value.indent)!==undefined?{indent:value.indent}:{}),...(length(value.firstLine)!==undefined?{firstLine:value.firstLine}:{}),...(value.align&&['left','center','right','justify'].includes(value.align)?{align:value.align}:{})};
}
function RunSpan({run}:{run:TextRun}){
 return <span style={{
  ...(run.size!==undefined?{fontSize:outputLength(run.size/19.2)}:{}),
  ...(run.bold!==undefined?{fontWeight:run.bold?700:400}:{}),
  ...(run.italic!==undefined?{fontStyle:run.italic?'italic':'normal'}:{}),
  ...(run.underline!==undefined?{textDecoration:run.underline?'underline':'none'}:{}),
  ...(run.color?{color:run.color}:{}),
  ...(run.font?{fontFamily:fontStack(run.font)}:{}),
 }}>{run.text}</span>;
}
/** Paragraphs as blocks inside one wrapper, so the element's flex layout keeps them stacked and wrapping. */
export function TextRunsContent({runs}:{runs:TextRun[]}){
 const blocks:Array<{paragraph:TextParagraph;runs:TextRun[]}>=[{paragraph:runs[0]?.paragraph??{},runs:[]}];
 runs.forEach((run,index)=>{
  if(run.paragraph&&index>0){blocks.push({paragraph:run.paragraph,runs:[]});if(run.text==='\n')return;}
  blocks.at(-1)!.runs.push(run.text.startsWith('\n')&&run.paragraph&&index>0?{...run,text:run.text.slice(1)}:run);
 });
 const length=(n:number|undefined)=>n?outputLength(n/19.2):undefined;
 return <div style={{width:'100%'}}>{blocks.map((block,index)=><div key={index} style={{marginTop:length(block.paragraph.before),marginBottom:length(block.paragraph.after),paddingLeft:length(block.paragraph.indent),textIndent:length(block.paragraph.firstLine),textAlign:block.paragraph.align,minHeight:'1lh'}}>{block.runs.map((run,n)=><RunSpan key={n} run={run}/>)}</div>)}</div>;
}
