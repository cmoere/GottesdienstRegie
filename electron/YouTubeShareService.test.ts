import {describe,expect,it,vi} from 'vitest';
import {execFileSync} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sodium from 'libsodium-wrappers';
import {YOUTUBE_GRANTS_DIR,YOUTUBE_GRANT_SCRIPT_PATH,YOUTUBE_REQUESTS_DIR,YOUTUBE_SECRET_NAME,YOUTUBE_SHARE_ROOT,YOUTUBE_VAULT_PATH,YOUTUBE_WORKFLOW_PATH,YouTubeShareService,createDeviceKeys,openGrant,sealVault,signInFingerprint,youtubeGrantScript,youtubeGrantWorkflow} from './YouTubeShareService';

const signIn='{"client":{"client_id":"id.apps.googleusercontent.com","client_secret":"s"},"refreshToken":"r-1"}';

/** Runs the GitHub job script on a copy of the repository files, exactly like the hosted runner would. */
function runWorkflow(files:Map<string,string>,secret:string){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gdr-yt-'));
 for(const [name,text] of files){fs.mkdirSync(path.dirname(path.join(dir,name)),{recursive:true});fs.writeFileSync(path.join(dir,name),text)}
 fs.mkdirSync(path.join(dir,'.github'),{recursive:true});fs.writeFileSync(path.join(dir,YOUTUBE_GRANT_SCRIPT_PATH),youtubeGrantScript);
 execFileSync(process.execPath,[YOUTUBE_GRANT_SCRIPT_PATH],{cwd:dir,env:{...process.env,[YOUTUBE_SECRET_NAME]:secret},stdio:'pipe'});
 for(const name of [...files.keys()])if(name.startsWith(YOUTUBE_SHARE_ROOT)&&!fs.existsSync(path.join(dir,name)))files.delete(name);
 const walk=(folder:string):string[]=>fs.existsSync(folder)?fs.readdirSync(folder,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?walk(path.join(folder,entry.name)):[path.join(folder,entry.name)]):[];
 for(const file of walk(path.join(dir,YOUTUBE_SHARE_ROOT)))files.set(path.relative(dir,file).split(path.sep).join('/'),fs.readFileSync(file,'utf8'));
 fs.rmSync(dir,{recursive:true,force:true});
}

describe('YouTube hand-over job',()=>{
 it('encrypts the shared sign-in only for the requesting PC and removes the request',()=>{
  const key=crypto.randomBytes(32),keys=createDeviceKeys(),files=new Map<string,string>();
  const vault=sealVault(signIn,key,{updatedAt:'2026-12-08T20:00:00.000Z',updatedBy:'REGIE-1'});
  expect(JSON.stringify(vault)).not.toContain('r-1');expect(vault.fingerprint).toBe(signInFingerprint(signIn));
  files.set(YOUTUBE_VAULT_PATH,JSON.stringify(vault));
  files.set(`${YOUTUBE_REQUESTS_DIR}/regie-2-abcd.json`,JSON.stringify({version:1,device:'regie-2-abcd',publicKey:keys.publicKey}));
  files.set(`${YOUTUBE_REQUESTS_DIR}/Böse Datei.json`,JSON.stringify({device:'x'}));
  runWorkflow(files,key.toString('base64'));
  expect([...files.keys()].some(name=>name.startsWith(YOUTUBE_REQUESTS_DIR))).toBe(false);
  const grant=JSON.parse(files.get(`${YOUTUBE_GRANTS_DIR}/regie-2-abcd.json`)!);
  expect(JSON.stringify(grant)).not.toContain('r-1');expect(grant.vaultUpdatedAt).toBe(vault.updatedAt);
  expect(openGrant(grant,'regie-2-abcd',keys.privateKey)).toBe(signIn);
  expect(()=>openGrant(grant,'regie-2-abcd',createDeviceKeys().privateKey)).toThrow();
  expect(()=>openGrant({...grant,device:'other'},'other',keys.privateKey)).toThrow();
 });
 it('does nothing without a valid secret and keeps the workflow limited to requests',()=>{
  const files=new Map([[YOUTUBE_VAULT_PATH,JSON.stringify(sealVault(signIn,crypto.randomBytes(32),{updatedAt:'a',updatedBy:'b'}))],[`${YOUTUBE_REQUESTS_DIR}/regie-2-abcd.json`,JSON.stringify({version:1,device:'regie-2-abcd',publicKey:createDeviceKeys().publicKey})]]);
  runWorkflow(files,'');
  expect([...files.keys()].some(name=>name.startsWith(YOUTUBE_GRANTS_DIR))).toBe(false);
  expect(youtubeGrantWorkflow).toContain(`paths: ['${YOUTUBE_REQUESTS_DIR}/**']`);expect(youtubeGrantWorkflow).toContain(`secrets.${YOUTUBE_SECRET_NAME}`);
 });
});

/** Minimal in-memory GitHub: contents API and Actions secrets of one private repository. */
async function fakeGitHub(){
 await sodium.ready;const box=sodium.crypto_box_keypair(),files=new Map<string,string>(),secrets=new Map<string,string>(),sha=(file:string)=>crypto.createHash('sha1').update(files.get(file)??'').digest('hex');
 const fetcher=vi.fn(async(url:string,init:RequestInit={})=>{
  const route=new URL(url).pathname.replace('/repos/cmoere/GottesdienstRegie-Media',''),method=init.method??'GET',body=init.body?JSON.parse(String(init.body)):null;
  const json=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json'}});
  if(route==='/actions/secrets/public-key')return json({key_id:'k1',key:sodium.to_base64(box.publicKey,sodium.base64_variants.ORIGINAL)});
  if(route.startsWith('/actions/secrets/')){const name=route.split('/').pop()!;if(method==='PUT'){secrets.set(name,sodium.to_string(sodium.crypto_box_seal_open(sodium.from_base64(body.encrypted_value,sodium.base64_variants.ORIGINAL),box.publicKey,box.privateKey)));return new Response(null,{status:201})}secrets.delete(name);return new Response(null,{status:204})}
  const file=decodeURIComponent(route.replace('/contents/',''));
  if(method==='GET')return files.has(file)?json({sha:sha(file),content:Buffer.from(files.get(file)!).toString('base64')}):json({message:'Not Found'},404);
  if(files.has(file)&&body.sha!==sha(file))return json({message:'conflict'},409);
  if(method==='PUT'){files.set(file,Buffer.from(body.content,'base64').toString('utf8'));return json({})}
  if(method==='DELETE'){files.delete(file);return json({})}
  return json({},400);
 });
 return {files,secrets,fetcher};
}
function pc(name:string,github:Awaited<ReturnType<typeof fakeGitHub>>,initial:string|null){
 let current=initial;const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gdr-pc-'));
 const account={exportShared:()=>current,importShared:vi.fn(async(value:string)=>{current=value})};
 const service=new YouTubeShareService({token:async()=>'test-token',account,stateFile:path.join(dir,'device.bin'),deviceName:name,protect:{available:()=>true,encrypt:value=>Buffer.from(value),decrypt:value=>value.toString()},fetcher:github.fetcher as never});
 return {service,account,get signIn(){return current}};
}

describe('YouTube sign-in for all control PCs',()=>{
 it('hands one sign-in to a new PC through the GitHub job while the first PC is offline',async()=>{
  const github=await fakeGitHub(),first=pc('REGIE-1',github,signIn),second=pc('REGIE-2',github,null);
  await first.service.publish();
  expect(first.service.current().state).toBe('shared');
  expect(github.files.get(YOUTUBE_WORKFLOW_PATH)).toBe(youtubeGrantWorkflow);
  expect(github.files.get(YOUTUBE_GRANT_SCRIPT_PATH)).toBe(youtubeGrantScript);
  expect(github.files.get(YOUTUBE_VAULT_PATH)).not.toContain('r-1');
  expect(Buffer.from(github.secrets.get(YOUTUBE_SECRET_NAME)!,'base64')).toHaveLength(32);
  await second.service.check();
  expect(second.service.current().state).toBe('waiting');
  expect([...github.files.keys()].filter(name=>name.startsWith(YOUTUBE_REQUESTS_DIR))).toHaveLength(1);
  runWorkflow(github.files,github.secrets.get(YOUTUBE_SECRET_NAME)!);
  await second.service.check();
  expect(second.account.importShared).toHaveBeenCalledWith(signIn);
  expect(second.service.current()).toMatchObject({state:'shared',updatedBy:'REGIE-1'});
  expect([...github.files.keys()].some(name=>name.startsWith(YOUTUBE_GRANTS_DIR)||name.startsWith(YOUTUBE_REQUESTS_DIR))).toBe(false);
  await first.service.check();expect(first.service.current().state).toBe('shared');
 });
 it('follows a new sign-in on another PC and stops sharing on request',async()=>{
  const github=await fakeGitHub(),first=pc('REGIE-1',github,signIn),second=pc('REGIE-2',github,null);
  await first.service.publish();await second.service.check();runWorkflow(github.files,github.secrets.get(YOUTUBE_SECRET_NAME)!);await second.service.check();
  const renewed=signIn.replace('r-1','r-2');(second as {signIn:string|null});second.account.importShared.mockClear();
  const third=pc('REGIE-3',github,renewed);await new Promise(resolve=>setTimeout(resolve,5));await third.service.publish();
  await second.service.check();expect(second.service.current().state).toBe('waiting');
  runWorkflow(github.files,github.secrets.get(YOUTUBE_SECRET_NAME)!);await second.service.check();
  expect(second.account.importShared).toHaveBeenCalledWith(renewed);
  await first.service.unshare();expect(github.files.has(YOUTUBE_VAULT_PATH)).toBe(false);expect(github.secrets.has(YOUTUBE_SECRET_NAME)).toBe(false);
  await second.service.check();expect(second.service.current().state).toBe('missing');expect(second.signIn).toBe(renewed);
 });
 it('reports missing GitHub access instead of failing silently',async()=>{
  const service=new YouTubeShareService({token:async()=>null,account:{exportShared:()=>null,importShared:async()=>{}},stateFile:path.join(os.tmpdir(),'x.bin'),deviceName:'A',protect:{available:()=>true,encrypt:v=>Buffer.from(v),decrypt:v=>v.toString()}});
  await service.check();expect(service.current().state).toBe('login-required');
 });
});
