const fs=require('fs'),assert=require('assert');
const read=file=>fs.readFileSync(file,'utf8'),pkg=require('../package.json'),releases=require('../public/releases.json'),notes=read('RELEASE_NOTES.md'),workflow=read('.github/workflows/release.yml'),model=read('src/nowPlayingModel.ts'),designer=read('src/NowPlayingDesigner.tsx'),renderer=read('src/SlideRenderer.tsx'),radio=read('src/RadioStationBrowser.tsx'),app=read('src/App.tsx');
assert(Number(pkg.version.split('.')[1])>=70,'package must be V70 or newer');
assert(releases.versions.some(line=>line.builds?.some(build=>build.version==='0.70.0')),'V70 must remain in the release catalog');
assert(notes.includes('# GottesdienstRegie 0.70.0'),'notes must include V70');
assert(workflow.includes('check-version70.cjs'),'workflow must run V70 guard');
assert(model.includes('NOW_PLAYING_ANIMATIONS')&&designer.includes('now-playing-animation-cards'),'ten now-playing animations missing');
assert(renderer.includes('EventLoopElement')&&renderer.includes('community-event'),'dynamic event slide missing');
assert(radio.includes('startRadioPreview'),'radio playback ordering fix missing');
// Exercise actual source actions; their captions intentionally use normal casing.
const {spawnSync}=require('node:child_process'),path=require('node:path');
const result=spawnSync(process.execPath,[path.resolve(__dirname,'../node_modules/vitest/vitest.mjs'),'run','src/BackgroundAudioPanel.test.tsx','--maxWorkers=1','--minWorkers=1'],{cwd:path.resolve(__dirname,'..'),stdio:'inherit'});
if(result.error)throw result.error;assert.equal(result.status,0,'audio source actions failed');
assert(app.includes("state.setMode('preview')")||app.includes('state.setMode("preview")'),'ON AIR preview switch missing');
console.log('V70 release guard passed.');
