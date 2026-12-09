import {afterEach,describe,expect,it,vi} from 'vitest';
import {mkdtemp,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {YOUTUBE_SCOPE,YouTubeAccount,readGoogleClient,youtubeTitle} from './YouTubeUpload';
import {SermonRecordingService} from './SermonRecordingService';
const box={available:()=>true,encrypt:(value:string)=>Buffer.from('enc:'+value),decrypt:(value:Buffer)=>{const text=value.toString();if(!text.startsWith('enc:'))throw Error('bad');return text.slice(4)}};
const clientJson={installed:{client_id:'1234567890-abc.apps.googleusercontent.com',client_secret:'GOCSPX-testsecret12'}};
const services:SermonRecordingService[]=[];afterEach(()=>services.splice(0).forEach(service=>service.dispose()));
function tokenResponse(){return new Response(JSON.stringify({access_token:'access',expires_in:3600,refresh_token:'refresh'}),{status:200})}
async function account(options:{put?:any;request?:any}={}){
 const dir=await mkdtemp(path.join(tmpdir(),'yt-'));const file=path.join(dir,'account.bin');
 const opened:string[]=[];const request=options.request??vi.fn(async()=>tokenResponse());
 const result=new YouTubeAccount(file,box,async url=>{opened.push(url)},request,options.put??vi.fn());return {dir,file,opened,request,account:result};
}
describe('YouTube account',()=>{
 it('reads only Google desktop client files and builds a title without topic or preacher',()=>{
  expect(readGoogleClient(clientJson)).toEqual({clientId:clientJson.installed.client_id,clientSecret:clientJson.installed.client_secret});
  expect(readGoogleClient({installed:{client_id:'x',client_secret:'y'}})).toBeNull();expect(youtubeTitle('2026-12-06')).toBe('Predigt vom So., 06.12.2026');
 });
 it('imports the downloaded client file, signs in once in the browser and stores everything encrypted',async()=>{
  const {dir,file,opened,request,account:yt}=await account();
  await writeFile(path.join(dir,'client_secret_1234567890-abc.apps.googleusercontent.com.json'),JSON.stringify(clientJson));
  await yt.initialize([dir]);expect(yt.status()).toEqual({client:true,connected:false});
  const connecting=yt.connect();await vi.waitFor(()=>expect(opened).toHaveLength(1));
  const auth=new URL(opened[0]);expect(auth.searchParams.get('scope')).toBe(YOUTUBE_SCOPE);expect(auth.searchParams.get('access_type')).toBe('offline');expect(auth.searchParams.get('code_challenge_method')).toBe('S256');
  const callback=new URL(auth.searchParams.get('redirect_uri')!);expect(callback.hostname).toBe('127.0.0.1');
  callback.searchParams.set('code','abc');callback.searchParams.set('state',auth.searchParams.get('state')!);
  expect((await fetch(callback)).status).toBe(200);await connecting;
  expect(yt.status().connected).toBe(true);const body=new URLSearchParams((request.mock.calls[0][1] as any).body);expect(body.get('grant_type')).toBe('authorization_code');expect(body.get('code_verifier')).toBeTruthy();
  const raw=(await readFile(file)).toString();expect(raw.startsWith('enc:')).toBe(true);
  const again=new YouTubeAccount(file,box,async()=>{},request);await again.initialize();expect(again.status().connected).toBe(true);
 });
 it('rejects a callback with the wrong state',async()=>{
  const {dir,opened,account:yt}=await account();await writeFile(path.join(dir,'client_secret_1234567890-abc.apps.googleusercontent.com.json'),JSON.stringify(clientJson));await yt.initialize([dir]);
  const connecting=yt.connect();await vi.waitFor(()=>expect(opened).toHaveLength(1));const callback=new URL(new URL(opened[0]).searchParams.get('redirect_uri')!);callback.searchParams.set('code','abc');callback.searchParams.set('state','wrong');
  const failed=expect(connecting).rejects.toThrow('YOUTUBE_CONNECT_FAILED');expect((await fetch(callback)).status).toBe(400);await failed;expect(yt.status().connected).toBe(false);
 });
});
describe('YouTube upload',()=>{
 async function connected(put:any,uploadStatus=200){
  const calls:Array<{url:string;init:any}>=[];
  const request=vi.fn(async(url:any,init:any={})=>{calls.push({url:String(url),init});if(String(url).includes('oauth2'))return tokenResponse();return new Response('',{status:uploadStatus,headers:{location:'https://www.googleapis.com/upload/youtube/v3/videos?upload_id=S1'}})});
  const {dir,file,account:yt}=await account({request,put});await writeFile(file,box.encrypt(JSON.stringify({client:clientJson,refreshToken:'refresh'})));await yt.initialize();return {dir,yt,calls};
 }
 it('creates a private video and remembers the session before sending bytes',async()=>{
  const put=vi.fn(async()=>({status:200,headers:{},body:JSON.stringify({id:'vid1'})}));const {yt,calls}=await connected(put);const sessions:Array<string|undefined>=[];
  expect(await yt.upload({file:'/x/a.webm',date:'2026-12-06',size:10},async session=>{sessions.push(session)})).toBe('vid1');
  const init=calls.find(call=>call.url.includes('uploadType=resumable'))!;const meta=JSON.parse(init.init.body);
  expect(meta.status.privacyStatus).toBe('private');expect(meta.snippet.title).toBe('Predigt vom So., 06.12.2026');expect(init.init.headers['x-upload-content-length']).toBe('10');
  expect(sessions).toEqual(['https://www.googleapis.com/upload/youtube/v3/videos?upload_id=S1',undefined]);expect((put.mock.calls[0] as any)[0]).toMatchObject({start:0,size:10});
 });
 it('continues an interrupted upload from the byte Google already has',async()=>{
  const put=vi.fn().mockResolvedValueOnce({status:308,headers:{range:'bytes=0-3'},body:''}).mockResolvedValueOnce({status:201,headers:{},body:JSON.stringify({id:'vid2'})});const {yt,calls}=await connected(put);
  expect(await yt.upload({file:'/x/a.webm',date:'2026-12-06',size:10,session:'https://www.googleapis.com/upload/youtube/v3/videos?upload_id=OLD'},async()=>{})).toBe('vid2');
  expect(calls.some(call=>call.url.includes('uploadType=resumable'))).toBe(false);expect((put.mock.calls[1] as any)[0]).toMatchObject({start:4,url:'https://www.googleapis.com/upload/youtube/v3/videos?upload_id=OLD'});
 });
 it('needs a new sign-in only when Google revoked the access',async()=>{
  const request=vi.fn(async()=>new Response(JSON.stringify({error:'invalid_grant'}),{status:400}));const {file,account:yt}=await account({request});await writeFile(file,box.encrypt(JSON.stringify({client:clientJson,refreshToken:'refresh'})));await yt.initialize();
  await expect(yt.accessToken()).rejects.toThrow('YOUTUBE_LOGIN_REQUIRED');expect(yt.status().connected).toBe(false);
 });
 it('is used by the recording service outside ON AIR and keeps the session in the queue',async()=>{
  const dir=await mkdtemp(path.join(tmpdir(),'yt-svc-'));let onAir=true;const upload=vi.fn(async(_video:any,save:any):Promise<string>=>{await save('https://www.googleapis.com/upload/youtube/v3/videos?upload_id=Q');throw Error('NET')});
  const service=new SermonRecordingService({settings:path.join(dir,'s.json'),queue:path.join(dir,'q.json')},{enabled:true,folder:path.join(dir,'A'),destination:'both',target:'youtube',repository:'a/b',audioDeviceId:''},async()=>null,()=>onAir,fetch,vi.fn(),{status:()=>({client:true,connected:true}),upload});services.push(service);await service.initialize();
  await service.begin({date:'2026-12-06',startedAtMs:0});await service.append(new Uint8Array([1]));await service.finish();await service.processQueue();expect(upload).not.toHaveBeenCalled();
  onAir=false;await service.processQueue();expect(upload).toHaveBeenCalledTimes(1);expect((upload.mock.calls[0] as any)[0]).toMatchObject({date:'2026-12-06',size:1});
  const queue=JSON.parse(await readFile(path.join(dir,'q.json'),'utf8'));expect(queue[0].session).toContain('upload_id=Q');expect(service.status()).toMatchObject({pending:1,lastError:'NET',youtube:{connected:true}});
  upload.mockImplementationOnce(async(video:any)=>{expect(video.session).toContain('upload_id=Q');return 'vid'});service.retryNow();await service.processQueue();expect(service.status().pending).toBe(0);
 });
 it('follows the chosen destination: only the PC, only the cloud (local file removed after the confirmed upload) or both',async()=>{
  const {existsSync}=await import('node:fs');
  for(const destination of ['local','cloud','both'] as const){
   const dir=await mkdtemp(path.join(tmpdir(),'yt-dest-'));const upload=vi.fn(async()=>'vid');
   const service=new SermonRecordingService({settings:path.join(dir,'s.json'),queue:path.join(dir,'q.json')},{enabled:true,folder:path.join(dir,'A'),destination,target:'youtube',repository:'a/b',audioDeviceId:''},async()=>null,()=>false,fetch,vi.fn(),{status:()=>({client:true,connected:true}),upload});services.push(service);await service.initialize();
   await service.begin({date:'2026-12-06',startedAtMs:0});await service.append(new Uint8Array([1]));const file=(await service.finish())!.file;await service.processQueue();
   expect(upload).toHaveBeenCalledTimes(destination==='local'?0:1);expect(existsSync(file)).toBe(destination!=='cloud');expect(service.status().pending).toBe(0);
  }
 });
 it('keeps the local file when the cloud upload fails, even for the cloud-only destination',async()=>{
  const {existsSync}=await import('node:fs');const dir=await mkdtemp(path.join(tmpdir(),'yt-keep-'));const upload=vi.fn(async():Promise<string>=>{throw Error('NET')});
  const service=new SermonRecordingService({settings:path.join(dir,'s.json'),queue:path.join(dir,'q.json')},{enabled:true,folder:path.join(dir,'A'),destination:'cloud',target:'youtube',repository:'a/b',audioDeviceId:''},async()=>null,()=>false,fetch,vi.fn(),{status:()=>({client:true,connected:true}),upload});services.push(service);await service.initialize();
  await service.begin({date:'2026-12-06',startedAtMs:0});await service.append(new Uint8Array([1]));const file=(await service.finish())!.file;await service.processQueue();
  expect(existsSync(file)).toBe(true);expect(service.status().pending).toBe(1);
 });
 it('keeps a recording that is still open when the app quits and reports when all uploads are done',async()=>{
  const dir=await mkdtemp(path.join(tmpdir(),'yt-quit-'));let release!:()=>void;const upload=vi.fn(()=>new Promise<string>(resolve=>{release=()=>resolve('vid')}));
  const service=new SermonRecordingService({settings:path.join(dir,'s.json'),queue:path.join(dir,'q.json')},{enabled:true,folder:path.join(dir,'A'),destination:'both',target:'youtube',repository:'a/b',audioDeviceId:''},async()=>null,()=>false,fetch,vi.fn(),{status:()=>({client:true,connected:true}),upload});services.push(service);await service.initialize();
  await service.begin({date:'2026-12-06',startedAtMs:0});await service.append(new Uint8Array([1,2]));expect(service.hasPendingWork()).toBe(true);
  await service.finalizeActive();expect(service.status()).toMatchObject({recording:false,pending:1});
  let idle=false;const waiting=service.whenIdle().then(()=>{idle=true});const processing=service.processQueue();await vi.waitFor(()=>expect(upload).toHaveBeenCalled());expect(idle).toBe(false);
  release();await processing;await waiting;expect(idle).toBe(true);expect(service.hasPendingWork()).toBe(false);
 });
});

import {youtubeDescription} from './YouTubeUpload';
it('writes a long German description with the service date',()=>{
 const text=youtubeDescription('2026-12-13');
 expect(text).toContain('vom So., 13.12.2026.');expect(youtubeDescription('2026-12-13','P-20261213-AB12CD').trim().endsWith('Predigt-ID: P-20261213-AB12CD')).toBe(true);expect(text.length).toBeGreaterThan(900);expect(text.length).toBeLessThan(5000);
});
it('takes over a sign-in shared by another control PC after checking it',async()=>{
 const source=await account();await source.account.importClient(clientJson);(source.account as any).refreshToken='refresh-1';
 const exported=source.account.exportShared()!;expect(JSON.parse(exported).refreshToken).toBe('refresh-1');
 const target=await account();await target.account.importShared(exported);expect(target.account.status().connected).toBe(true);
 const broken=await account({request:vi.fn(async()=>new Response(JSON.stringify({error:'invalid_grant'}),{status:400}))});
 await expect(broken.account.importShared(exported)).rejects.toThrow();expect(broken.account.status().connected).toBe(false);
});

import {createSermonId,sermonDateLabel} from './YouTubeUpload';
it('writes every service date as "Do., 01.01.2020" and gives each sermon its own id',()=>{
 expect(sermonDateLabel('2020-01-02')).toBe('Do., 02.01.2020');
 const ids=new Set(Array.from({length:200},()=>createSermonId('2026-12-13')));
 expect(ids.size).toBe(200);for(const id of ids)expect(id).toMatch(/^P-20261213-[A-Z0-9]{6}$/);
});
