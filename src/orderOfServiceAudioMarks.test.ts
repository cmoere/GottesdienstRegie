import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
it('keeps audio marks and their badges inside their own row',()=>{
 const css=readFileSync('src/order-of-service-proclaim.css','utf8');
 const rule=css.split('\n').find(line=>line.includes('.item-audio-button:is(.configured,.audio-stop-cue'))!;
 expect(rule).toContain('position:relative!important');expect(rule).toContain('top:auto');expect(rule).not.toContain('position:static');
 expect(css).toMatch(/audio-header-button:is\(\.configured[^{]*\{width:26px!important;height:22px!important/);
});
it('keeps the Edit/Preview words plain and the switch track visible over older segment styles',()=>{
 const css=readFileSync('src/order-of-service-proclaim.css','utf8');
 expect(css).toMatch(/\.mode-switch\.editor-mode-toggle>button\.mode-word\.active\{[^}]*background:none!important;box-shadow:none!important/);
 expect(css).toMatch(/\.mode-switch\.editor-mode-toggle>button\.mode-toggle\{[^}]*width:40px!important[^}]*padding:0!important[^}]*background:/);
});
