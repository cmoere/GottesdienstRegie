import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {expect,it} from 'vitest';
const yaml=createRequire(import.meta.url)('js-yaml') as {load:(text:string)=>{jobs:Record<string,{'runs-on'?:string;needs?:string[];if?:string;steps:Array<{uses?:string;with?:{draft?:boolean;name?:string};run?:string}>}>}};
it('pins the Windows build environment and checks any reused platform artifacts before publication',()=>{
 const source=readFileSync('.github/workflows/release.yml','utf8'),workflow=yaml.load(source);
 expect(workflow.jobs.windows['runs-on']).toBe('windows-2022');
 expect(source).toContain('actions: read');
 expect(workflow.jobs.prepare.steps.some(step=>step.run?.includes('check-reusable-release.cjs'))).toBe(true);
 for(const name of ['release-macos','release-linux'])expect(workflow.jobs.publish.steps.some(step=>step.uses?.startsWith('actions/download-artifact@')&&step.with?.name===name)).toBe(true);
});
it('keeps assets in a draft until every requested platform has succeeded',()=>{
 const workflow=yaml.load(readFileSync('.github/workflows/release.yml','utf8'));
 for(const platform of ['windows','macos','linux']){
  expect(workflow.jobs[platform].steps.some(step=>step.uses?.startsWith('softprops/action-gh-release@'))).toBe(false);
  expect(workflow.jobs[platform].steps.some(step=>step.uses?.startsWith('actions/upload-artifact@'))).toBe(true);
 }
 const publish=workflow.jobs.publish;
 expect(publish.needs).toEqual(expect.arrayContaining(['prepare','verify','windows','macos','linux']));
 expect(publish.if).toContain("needs.verify.result == 'success'");
 expect(workflow.jobs.verify.steps.some(step=>step.run?.includes('test:unit'))).toBe(true);
 expect(publish.if).toContain("needs.windows.result == 'success'");
 for(const platform of ['macos','linux']){expect(publish.if).toContain("needs."+platform+".result == 'success'");expect(publish.if).toContain("needs."+platform+".result == 'skipped'")}
 expect(publish.steps.some(step=>step.run?.includes('--draft=false'))).toBe(true);
 expect(publish.steps.some(step=>step.uses?.startsWith('actions/download-artifact@'))).toBe(true);
 const script=publish.steps.map(step=>step.run??'').join('\n');
 expect(script.indexOf('check-release-assets.cjs')).toBeLessThan(script.indexOf('--draft=false'));
 expect(script).toContain('gh release create');
 expect(script).toContain('gh release upload');
 expect(script).toContain('scripts/current-release-notes.cjs');
 expect(script).toContain('--notes-file current-release-notes.md');
});
it('releases Windows and Linux as soon as they are verified and adds macOS afterwards, for every platform',async()=>{
 const workflow=yaml.load(readFileSync('.github/workflows/release.yml','utf8')),early=workflow.jobs['publish-early'];
 expect(early.needs).toEqual(['prepare','verify','windows','linux']);
 expect(early.if).toContain("needs.verify.result == 'success'");expect(early.if).toContain("needs.windows.result == 'success'");expect(early.if).toContain("needs.linux.result == 'success'");
 const names=early.steps.filter(step=>step.uses?.startsWith('actions/download-artifact@')).map(step=>step.with?.name);
 expect(names).toEqual(['release-windows','release-linux']);
 const script=early.steps.map(step=>step.run??'').join('\n');
 expect(script.indexOf('check-release-assets.cjs')).toBeLessThan(script.indexOf('--draft=false'));
 expect(script).toContain('--early');expect(script).toContain('latest-mac.yml');
 // The final job still uploads every platform, checks all assets and keeps the release as latest.
 expect(workflow.jobs.publish.needs).toEqual(expect.arrayContaining(['macos','publish-early']));
 const {assertEarlyReleaseAssets,assertReleaseAssets}=createRequire(import.meta.url)('../scripts/check-release-assets.cjs');
 const asset=(name:string)=>({name,size:10}),v='1.2.3',early1=['GottesdienstRegie-Setup-1.2.3.exe','GottesdienstRegie-Setup-1.2.3.exe.blockmap','latest.yml','latest-linux.yml','GottesdienstRegie-1.2.3-x86_64.AppImage','GottesdienstRegie-1.2.3-amd64.deb'].map(asset);
 expect(()=>assertEarlyReleaseAssets(early1,v)).not.toThrow();
 expect(()=>assertEarlyReleaseAssets(early1.slice(1),v)).toThrow();
 expect(()=>assertReleaseAssets(early1,v)).toThrow();
});
