import {expect,it} from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import JSZip from 'jszip';
import {readDocumentText,wordXmlText,cleanDocumentText,setPdfModuleLoader} from './documentText';
setPdfModuleLoader(()=>import('pdfjs-dist/legacy/build/pdf.mjs') as never);
const pdf=`%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length 58>>stream
BT /F1 24 Tf 72 720 Td (Gnade sei mit euch.) Tj ET
endstream endobj
5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
trailer<</Root 1 0 R>>
%%EOF`;
it('reads Word, PDF and text manuscripts',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'manuscript-'));
 const zip=new JSZip();zip.file('word/document.xml','<w:document><w:body><w:p><w:r><w:t>Liebe Gemeinde,</w:t></w:r></w:p><w:p><w:r><w:t>Gott &amp; Welt</w:t><w:tab/><w:t>heute</w:t></w:r></w:p></w:body></w:document>');
 await fs.writeFile(path.join(dir,'predigt.docx'),await zip.generateAsync({type:'nodebuffer'}));
 expect((await readDocumentText(path.join(dir,'predigt.docx'))).text).toBe('Liebe Gemeinde,\nGott & Welt heute');
 await fs.writeFile(path.join(dir,'predigt.pdf'),pdf,'latin1');
 expect((await readDocumentText(path.join(dir,'predigt.pdf'))).text).toContain('Gnade sei mit euch.');
 await fs.writeFile(path.join(dir,'notizen.txt'),'Punkt 1\r\n\r\n\r\n\r\nPunkt 2');
 expect(await readDocumentText(path.join(dir,'notizen.txt'))).toEqual({name:'notizen.txt',text:'Punkt 1\n\nPunkt 2',truncated:false});
 await expect(readDocumentText(path.join(dir,'x.exe'))).rejects.toThrow();
 expect(wordXmlText('<w:p><w:delText>alt</w:delText><w:t>neu</w:t></w:p>')).toBe('neu\n');
 expect(cleanDocumentText('a\u0007  b')).toBe('a b');
});
