import {expect,it} from 'vitest';
import {remotePage} from './RemotePage';
import {nativeBaseTemplates} from '../shared/regional/nativeBase';
it('generates syntactically valid page scripts with theme button, more drawing tools and fullscreen keys',()=>{
 for(const kind of ['monitor','remote'] as const)for(const language of ['de','en'] as const){
  const html=remotePage(kind,'Test',language,'token',key=>nativeBaseTemplates[key]);
  const script=html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>'));
  expect(()=>new Function(script)).not.toThrow();
  expect(html).toContain('id="theme-toggle"');expect(html).toContain('value="highlighter"');expect(html).toContain("event.key==='F11'");
 }
});
