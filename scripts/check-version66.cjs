const fs=require('fs'),assert=require('assert');
const read=file=>fs.readFileSync(file,'utf8'),pkg=require('../package.json'),releases=require('../public/releases.json'),notes=read('RELEASE_NOTES.md'),main=read('electron/main.ts'),preload=read('electron/preload.ts'),workflow=read('.github/workflows/release.yml');
assert(Number(pkg.version.split('.')[1])>=66,'package must include V66 or newer');
assert(releases.versions.some(entry=>entry.builds?.some(build=>build.version==='0.66.0')),'V66 must remain in the release catalog');
assert(notes.includes('# GottesdienstRegie 0.66.0'),'notes must include V66');
assert(workflow.includes('check-version66.cjs'),'workflow must run V66 guard');
assert(main.includes("ipcMain.handle('updates:status',()=>lastUpdateStatus)"),'persistent update status IPC missing');
assert(preload.includes('status: () => ipcRenderer.invoke("updates:status")'),'update status bridge missing');
// Verify observable redirect/reconnect behavior instead of a particular source spelling.
const {spawnSync}=require('node:child_process'),path=require('node:path');
const result=spawnSync(process.execPath,[path.resolve(__dirname,'../node_modules/vitest/vitest.mjs'),'run','electron/RadioMetadataService.test.ts','--maxWorkers=1','--minWorkers=1'],{cwd:path.resolve(__dirname,'..'),stdio:'inherit'});
if(result.error)throw result.error;assert.equal(result.status,0,'radio redirect/reconnect behavior failed');
console.log('V66 release guard passed.');
