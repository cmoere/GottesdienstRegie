import {afterEach,describe,expect,it,vi} from 'vitest';
import {mkdtemp,readFile,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {MAX_RECORDING_BYTES,SermonRecordingService,sermonRecordingBaseName,readSermonRecordingSettings} from './SermonRecordingService';
const services:SermonRecordingService[]=[];afterEach(()=>services.splice(0).forEach(service=>service.dispose()));
async function setup(options:{onAir?:boolean;private?:boolean;release?:number}={}){
 const dir=await mkdtemp(path.join(tmpdir(),'sermon-rec-')),folder=path.join(dir,'Aufnahmen');
 const calls:Array<{url:string;method:string;body?:string}>=[];
 const request=vi.fn(async(url:any,init:any={})=>{calls.push({url:String(url),method:init.method??'GET',body:init.body});const u=String(url);
  if(u.endsWith('/GottesdienstRegie-Predigten'))return new Response(JSON.stringify({private:options.private??true}),{status:200});
  if(u.includes('/releases/tags/'))return new Response('{}',{status:options.release??404});
  if(u.endsWith('/releases'))return new Response(JSON.stringify({id:7,assets:[]}),{status:201});
  return new Response('{}',{status:500})}) as unknown as typeof fetch;
 const upload=vi.fn(async()=>{});let onAir=options.onAir??false;
 const service=new SermonRecordingService({settings:path.join(dir,'s.json'),queue:path.join(dir,'q.json')},{enabled:true,folder,destination:'both' as const,target:'github',repository:'cmoere/GottesdienstRegie-Predigten',audioDeviceId:''},async()=>'token',()=>onAir,request,upload);services.push(service);
 await service.initialize();return {service,folder,calls,upload,setOnAir:(value:boolean)=>{onAir=value}};
}
describe('sermon recording files',()=>{
 it('streams chunks into a part file and names it "date title - by preacher" as MP4',async()=>{
  const {service,folder}=await setup({onAir:true});await service.begin({date:'2026-12-06',title:'Advent: Hoffnung?',preacher:'Müller, Anna',container:'mp4',startedAtMs:new Date('2026-12-06T10:35:00+01:00').getTime()});
  await service.append(new Uint8Array([1,2,3]));await service.append(new Uint8Array([4]));expect(service.status().recording).toBe(true);
  expect((await readdir(folder))[0]).toMatch(/\.mp4\.part$/);const done=await service.finish();
  expect(path.basename(done!.file)).toBe('2026-12-06 Advent Hoffnung - by Müller, Anna.mp4');expect([...await readFile(done!.file)]).toEqual([1,2,3,4]);expect(service.status()).toMatchObject({recording:false,pending:1});
 });
 it('refuses to start while disabled or busy, stops growing at the size limit and drops empty recordings',async()=>{
  const {service,folder}=await setup({onAir:true});await service.begin({date:'2026-12-06',startedAtMs:0});await expect(service.begin({date:'2026-12-06',startedAtMs:0})).rejects.toThrow('SERMON_RECORDING_BUSY');
  expect(await service.append(new Uint8Array(1))).toEqual({full:false});
  (service as any).current.bytes=MAX_RECORDING_BYTES;expect(await service.append(new Uint8Array(1))).toEqual({full:true});
  await service.finish();await service.configure({enabled:false});await expect(service.begin({date:'2026-12-06',startedAtMs:0})).rejects.toThrow('SERMON_RECORDING_DISABLED');
  await service.configure({enabled:true});await service.begin({date:'2026-12-06',startedAtMs:0});expect(await service.finish()).toBeNull();expect((await readdir(folder)).filter(f=>f.endsWith('.part'))).toEqual([]);
 });
 it('validates settings',()=>{
  const fallback={enabled:false,folder:'/x',destination:'both' as const,target:'youtube' as const,repository:'a/b',audioDeviceId:''};
  expect(readSermonRecordingSettings({enabled:true,folder:'relativ',repository:'bad repo',audioDeviceId:'mic'},fallback)).toEqual({enabled:true,folder:'/x',destination:'both',target:'youtube',repository:'a/b',audioDeviceId:'mic',quality:'4k'});
 });
});
describe('sermon recording upload',()=>{
 it('uploads finished recordings as assets of a dated release in a private repository, only outside ON AIR',async()=>{
  const {service,calls,upload,setOnAir}=await setup({onAir:true});await service.begin({date:'2026-12-06',startedAtMs:0});await service.append(new Uint8Array([9]));await service.finish();
  await service.processQueue();expect(upload).not.toHaveBeenCalled();
  setOnAir(false);await service.processQueue();
  expect(calls.some(call=>call.method==='POST'&&call.url.endsWith('/releases')&&JSON.parse(call.body!).tag_name==='predigt-2026-12-06')).toBe(true);
  expect(upload).toHaveBeenCalledTimes(1);expect((upload.mock.calls[0] as any)[0].url).toContain('uploads.github.com/repos/cmoere/GottesdienstRegie-Predigten/releases/7/assets?name=');expect(service.status().pending).toBe(0);
 });
 it('never uploads to a public repository and retries later',async()=>{
  const {service,upload}=await setup({private:false});await service.begin({date:'2026-12-06',startedAtMs:0});await service.append(new Uint8Array([9]));await service.finish();
  await service.processQueue();expect(upload).not.toHaveBeenCalled();expect(service.status()).toMatchObject({pending:1,lastError:'REPOSITORY_NOT_PRIVATE'});
 });
});

it('builds recording names without preacher and with fallback title',()=>{
 expect(sermonRecordingBaseName({date:'2026-12-07',title:'Presentationstitel',preacher:'Nachname, Vorname'})).toBe('2026-12-07 Presentationstitel - by Nachname, Vorname');
 expect(sermonRecordingBaseName({date:'2026-12-07',title:'  '})).toBe('2026-12-07 Predigt');
 expect(sermonRecordingBaseName({date:'2026-12-07',title:'a/b\\c:d'})).toBe('2026-12-07 a b c d');
});
import {readSermonRecordingSettings as readQuality} from './SermonRecordingService';
it('defaults the recording quality to 4K and keeps Full HD when chosen',()=>{
 const fallback={enabled:false,folder:'/x',destination:'both' as const,target:'youtube' as const,repository:'a/b',audioDeviceId:''};
 expect(readQuality({},fallback).quality).toBe('4k');expect(readQuality({quality:'fullhd'},fallback).quality).toBe('fullhd');
});
