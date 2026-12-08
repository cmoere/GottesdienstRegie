import {render} from '@testing-library/react';import {expect,it} from 'vitest';
import {readTextRuns,TextRunsContent} from './textRuns';
it('uses runs only while they spell the element text and renders their formatting',()=>{
 const runs=JSON.stringify([{text:'Gott ist '},{text:'treu',bold:true,color:'#c00000'},{text:' und gut',size:40,font:'Georgia',underline:true}]);
 expect(readTextRuns(runs,'Gott ist treu und gut')).toHaveLength(3);expect(readTextRuns(runs,'Gott ist gut')).toBeNull();
 expect(readTextRuns('kein json','x')).toBeNull();expect(readTextRuns(JSON.stringify([{text:'x',color:'red;background:url(x)'}]),'x')).toEqual([{text:'x'}]);
 const {container}=render(<TextRunsContent runs={readTextRuns(runs,'Gott ist treu und gut')!}/>);const spans=container.querySelectorAll('span');
 expect(spans[1].style.fontWeight).toBe('700');expect(spans[1].style.color).toBe('rgb(192, 0, 0)');expect(spans[2].style.textDecoration).toBe('underline');expect(spans[2].style.fontFamily).toContain('Georgia');
});
import {fontStack,usedPresentationFonts} from './fonts';
it('draws paragraphs as blocks with spacing, indent and their own alignment',()=>{
 const text='1. Eins\n2. Zwei';const runs=readTextRuns(JSON.stringify([{text:'1. Eins',paragraph:{indent:54,firstLine:-54}},{text:'\n',paragraph:{before:24,align:'center'}},{text:'2. Zwei'}]),text)!;
 const {container}=render(<TextRunsContent runs={runs}/>);const blocks=container.firstElementChild!.children as HTMLCollectionOf<HTMLElement>;
 expect(blocks).toHaveLength(2);expect(blocks[0].textContent).toBe('1. Eins');expect(blocks[1].textContent).toBe('2. Zwei');expect(blocks[1].style.textAlign).toBe('center');expect(blocks[1].style.marginTop).toContain('1.25');expect(blocks[0].style.textIndent).toContain('-2.8125');
});
it('falls back to a font of the same kind and checks fonts of single words',()=>{
 expect(fontStack('Garamond Premier')).toContain('serif');expect(fontStack('Garamond Premier')).not.toContain('sans-serif');expect(fontStack('Fira Code')).toContain('monospace');expect(fontStack('Montserrat')).toContain('sans-serif');expect(fontStack('Cera Pro')).toContain('Inter');
 const items=[{enabled:true,slides:[{enabled:true,elements:[{type:'text',visible:true,properties:{fontFamily:'Calibri',textRuns:JSON.stringify([{text:'a',font:'Gemeinde Sans'}])}}]}]}] as any;
 expect(usedPresentationFonts(items)).toEqual(['Calibri','Gemeinde Sans']);
});
