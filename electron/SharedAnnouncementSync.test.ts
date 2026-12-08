import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {mkdtempSync} from 'node:fs';import os from 'node:os';import path from 'node:path';
import {SharedAnnouncementSync,readSharedAnnouncementSettings} from './SharedAnnouncementSync';
const json=(status:number,body:unknown)=>({ok:status>=200&&status<300,status,json:async()=>body}) as Response;
const file=(settings:object)=>({sha:'abc',content:Buffer.from(JSON.stringify(settings)).toString('base64')});
beforeEach(()=>vi.useFakeTimers());afterEach(()=>vi.useRealTimers());
describe('shared announcement settings through GitHub',()=>{
 it('applies music level and languages from the repository file',async()=>{
  const apply=vi.fn(async()=>{}),fetcher=vi.fn(async(_url:string)=>json(200,file({musicRemainingPercent:25,extraLanguages:['da','xx'],updatedAt:'2026-12-08T10:00:00Z',updatedBy:'Regie-PC'})));
  const sync=new SharedAnnouncementSync({token:async()=>'t',cacheFile:path.join(mkdtempSync(path.join(os.tmpdir(),'gdr-')),'c.json'),deviceName:'A',apply,fetcher:fetcher as never});
  await sync.pull();
  expect(apply).toHaveBeenCalledWith(expect.objectContaining({musicRemainingPercent:25,extraLanguages:['da']}));expect(sync.current().status).toBe('synced');
  expect(String(fetcher.mock.calls[0][0])).toContain('repos/cmoere/GottesdienstRegie-Media/contents/einstellungen/ansagen.json');
 });
 it('writes a local change back as one commit with the current file version',async()=>{
  const calls:any[]=[];const fetcher=vi.fn(async(url:string,init?:RequestInit)=>{calls.push([url,init]);return init?.method==='PUT'?json(200,{content:{sha:'new'}}):json(200,file({musicRemainingPercent:25,extraLanguages:[],updatedAt:'2026-12-08T10:00:00Z'}))});
  const sync=new SharedAnnouncementSync({token:async()=>'t',cacheFile:path.join(mkdtempSync(path.join(os.tmpdir(),'gdr-')),'c.json'),deviceName:'Regie-PC Saal',apply:async()=>{},fetcher:fetcher as never});
  await sync.pull();sync.publish({musicRemainingPercent:30,extraLanguages:['da']});sync.publish({musicRemainingPercent:35,extraLanguages:['da']});
  await vi.advanceTimersByTimeAsync(3100);
  const puts=calls.filter(([,init])=>init?.method==='PUT');expect(puts).toHaveLength(1);
  const body=JSON.parse(puts[0][1].body);expect(body.sha).toBe('abc');expect(JSON.parse(Buffer.from(body.content,'base64').toString())).toMatchObject({musicRemainingPercent:35,extraLanguages:['da'],updatedBy:'Regie-PC Saal'});
  expect(sync.current().status).toBe('synced');
 });
 it('reports a missing GitHub sign-in and missing access without changing local settings',async()=>{
  const apply=vi.fn(async()=>{});
  const withoutLogin=new SharedAnnouncementSync({token:async()=>null,cacheFile:'/nonexistent/c.json',deviceName:'A',apply,fetcher:vi.fn() as never});await withoutLogin.pull();expect(withoutLogin.current().status).toBe('login-required');
  const noAccess=new SharedAnnouncementSync({token:async()=>'t',cacheFile:'/nonexistent/c.json',deviceName:'A',apply,fetcher:vi.fn(async()=>json(403,{})) as never});await noAccess.pull();expect(noAccess.current().status).toBe('no-access');
  expect(apply).not.toHaveBeenCalled();
 });
 it('rejects invalid shared values',()=>{
  expect(readSharedAnnouncementSettings({musicRemainingPercent:150,extraLanguages:[],updatedAt:'2026-12-08T10:00:00Z'})).toBeNull();
  expect(readSharedAnnouncementSettings({musicRemainingPercent:20,extraLanguages:'da',updatedAt:'x'})).toBeNull();
 });
});
