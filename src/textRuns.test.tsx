import {render} from '@testing-library/react';import {expect,it} from 'vitest';
import {readTextRuns,TextRunsContent} from './textRuns';
it('uses runs only while they spell the element text and renders their formatting',()=>{
 const runs=JSON.stringify([{text:'Gott ist '},{text:'treu',bold:true,color:'#c00000'},{text:' und gut',size:40,font:'Georgia',underline:true}]);
 expect(readTextRuns(runs,'Gott ist treu und gut')).toHaveLength(3);expect(readTextRuns(runs,'Gott ist gut')).toBeNull();
 expect(readTextRuns('kein json','x')).toBeNull();expect(readTextRuns(JSON.stringify([{text:'x',color:'red;background:url(x)'}]),'x')).toEqual([{text:'x'}]);
 const {container}=render(<TextRunsContent runs={readTextRuns(runs,'Gott ist treu und gut')!}/>);const spans=container.querySelectorAll('span');
 expect(spans[1].style.fontWeight).toBe('700');expect(spans[1].style.color).toBe('rgb(192, 0, 0)');expect(spans[2].style.textDecoration).toBe('underline');expect(spans[2].style.fontFamily).toContain('Georgia');
});
