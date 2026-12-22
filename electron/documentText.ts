import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import JSZip from 'jszip';

/** Plain text from a manuscript: Word (.docx), PDF, text or Markdown. At most 16 000 characters go to the slide AI. */
export const DOCUMENT_TEXT_LIMIT=16000;
const decode=(value:string)=>value.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(_,code)=>String.fromCodePoint(Number(code))).replace(/&#x([0-9a-f]+);/gi,(_,code)=>String.fromCodePoint(parseInt(code,16))).replace(/&amp;/g,'&');
export function cleanDocumentText(text:string){
 return text.replace(/\r\n?/g,'\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').replace(/[ \t\u00a0]+/g,' ').replace(/ *\n */g,'\n').replace(/\n{3,}/g,'\n\n').trim();
}
/** Text of word/document.xml: paragraphs become lines, tabs and line breaks are kept. */
export function wordXmlText(xml:string){
 return decode(xml.replace(/<w:tab\/>/g,'\t').replace(/<w:br[^>]*\/>/g,'\n').replace(/<\/w:p>/g,'\n').replace(/<w:delText[\s\S]*?<\/w:delText>/g,'').replace(/<[^>]+>/g,''));
}
type PdfModule=typeof import('pdfjs-dist');
// pdf.js is an ES module; a real dynamic import keeps it out of the CommonJS require path.
let loadPdfModule=(href:string)=>(new Function('specifier','return import(specifier)') as (specifier:string)=>Promise<PdfModule>)(href);
/** Tests replace the loader because their module runner has no native dynamic import. */
export function setPdfModuleLoader(loader:(href:string)=>Promise<PdfModule>){loadPdfModule=loader}
async function pdfText(data:Uint8Array){
 const root=path.dirname(require.resolve('pdfjs-dist/package.json'));
 const pdfjs=await loadPdfModule(pathToFileURL(path.join(root,'legacy/build/pdf.mjs')).href);
 pdfjs.GlobalWorkerOptions.workerSrc=pathToFileURL(path.join(root,'legacy/build/pdf.worker.mjs')).href;
 const document=await pdfjs.getDocument({data,isEvalSupported:false,disableFontFace:true,useSystemFonts:false,verbosity:0}).promise;
 try{
  const pages:string[]=[];let length=0;
  for(let number=1;number<=Math.min(document.numPages,60)&&length<DOCUMENT_TEXT_LIMIT*1.5;number++){
   const page=await document.getPage(number),content=await page.getTextContent();
   const text=content.items.map(item=>'str' in item?item.str+(item.hasEOL?'\n':''):'').join('');pages.push(text);length+=text.length;
  }
  return pages.join('\n\n');
 }finally{await document.destroy()}
}
export async function readDocumentText(file:string):Promise<{name:string;text:string;truncated:boolean}>{
 const stat=await fs.stat(file);if(!stat.isFile()||stat.size>30*1024*1024)throw Error('DOCUMENT_TOO_LARGE');
 const extension=path.extname(file).toLowerCase(),data=await fs.readFile(file);let text='';
 if(extension==='.docx'){const zip=await JSZip.loadAsync(data);const xml=await zip.file('word/document.xml')?.async('string');if(!xml)throw Error('DOCUMENT_UNREADABLE');text=wordXmlText(xml)}
 else if(extension==='.pdf')text=await pdfText(new Uint8Array(data));
 else if(extension==='.txt'||extension==='.md')text=data.toString('utf8');
 else throw Error('DOCUMENT_UNSUPPORTED');
 const clean=cleanDocumentText(text);if(!clean)throw Error('DOCUMENT_EMPTY');
 return{name:path.basename(file),text:clean.slice(0,DOCUMENT_TEXT_LIMIT),truncated:clean.length>DOCUMENT_TEXT_LIMIT};
}
