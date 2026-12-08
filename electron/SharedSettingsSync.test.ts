import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {mkdtempSync} from 'node:fs';import os from 'node:os';import path from 'node:path';
import {SharedSettingsSync,mergeSharedDocuments,readSharedDocument} from './SharedSettingsSync';
import {openSecret,sealSecret} from './secretShare';
const json=(status:number,body:unknown)=>({ok:status>=200&&status<300,status,json:async()=>body}) as Response;
const remote=(document:object,sha='abc')=>({sha,content:Buffer.from(JSON.stringify(document)).toString('base64')});
const cache=()=>path.join(mkdtempSync(path.join(os.tmpdir(),'gdr-')),'c.json');
beforeEach(()=>vi.useFakeTimers());afterEach(()=>vi.useRealTimers());
describe('shared settings of all control PCs through GitHub',()=>{
 it('applies every area from the repository file once',async()=>{
  const apply=vi.fn(async()=>{}),fetcher=vi.fn(async(_url:string)=>json(200,remote({sections:{announcements:{value:{musicRemainingPercent:25},updatedAt:'2026-12-08T10:00:00Z',updatedBy:'A'},quickScreens:{value:[{id:'logo'}],updatedAt:'2026-12-08T10:00:00Z',updatedBy:'A'},unknown:{value:1,updatedAt:'2026-12-08T10:00:00Z'}}})));
  const sync=new SharedSettingsSync({token:async()=>'t',cacheFile:cache(),deviceName:'B',apply,fetcher:fetcher as never});
  await sync.pull();await sync.pull();
  expect(apply.mock.calls.map(call=>(call as unknown[])[0])).toEqual(['announcements','quickScreens']);expect(sync.current().status).toBe('synced');
  expect(String(fetcher.mock.calls[0][0])).toContain('repos/cmoere/GottesdienstRegie-Media/contents/einstellungen/regie.json');
 });
 it('writes a change of one area without overwriting another PC\'s newer change of a different area',async()=>{
  const calls:[string,RequestInit|undefined][]=[];
  const fetcher=vi.fn(async(url:string,init?:RequestInit)=>{calls.push([url,init]);return init?.method==='PUT'?json(200,{content:{sha:'new'}}):json(200,remote({sections:{quickScreens:{value:[{id:'other'}],updatedAt:'2030-01-01T00:00:00Z',updatedBy:'Regie-PC Empore'}}}))});
  const sync=new SharedSettingsSync({token:async()=>'t',cacheFile:cache(),deviceName:'Regie-PC Saal',apply:async()=>{},fetcher:fetcher as never});
  sync.publish('announcements',{musicRemainingPercent:30});sync.publish('announcements',{musicRemainingPercent:35});
  await vi.advanceTimersByTimeAsync(3100);
  const puts=calls.filter(([,init])=>init?.method==='PUT');expect(puts).toHaveLength(1);
  const body=JSON.parse(String(puts[0][1]!.body)),document=JSON.parse(Buffer.from(body.content,'base64').toString());
  expect(body.sha).toBe('abc');expect(document.sections.announcements.value).toEqual({musicRemainingPercent:35});expect(document.sections.quickScreens.value).toEqual([{id:'other'}]);
 });
 it('reports a missing GitHub sign-in or access and keeps local settings',async()=>{
  const apply=vi.fn(async()=>{});
  const login=new SharedSettingsSync({token:async()=>null,cacheFile:cache(),deviceName:'A',apply,fetcher:vi.fn() as never});await login.pull();expect(login.current().status).toBe('login-required');
  const access=new SharedSettingsSync({token:async()=>'t',cacheFile:cache(),deviceName:'A',apply,fetcher:vi.fn(async()=>json(403,{})) as never});await access.pull();expect(access.current().status).toBe('no-access');
  expect(apply).not.toHaveBeenCalled();
 });
 it('merges area by area, newest wins, and ignores malformed areas',()=>{
  const a=readSharedDocument({sections:{announcements:{value:1,updatedAt:'2026-01-01T00:00:00Z'},midiMappings:{value:[],updatedAt:'2026-03-01T00:00:00Z'}}}),b=readSharedDocument({sections:{announcements:{value:2,updatedAt:'2026-02-01T00:00:00Z'},midiMappings:{value:['old'],updatedAt:'2026-01-01T00:00:00Z'},quickScreens:{value:[],updatedAt:'nope'}}});
  const merged=mergeSharedDocuments(a,b);expect(merged.sections.announcements?.value).toBe(2);expect(merged.sections.midiMappings?.value).toEqual([]);expect(merged.sections.quickScreens).toBeUndefined();
 });
});
describe('sharing a sign-in between PCs',()=>{
 it('seals with a password and opens only with the same password',()=>{
  const sealed=sealSecret('{"refreshToken":"x"}','geheim-123');expect(JSON.stringify(sealed)).not.toContain('refreshToken');
  expect(openSecret(sealed,'geheim-123')).toBe('{"refreshToken":"x"}');expect(()=>openSecret(sealed,'falsch-123')).toThrow('SHARE_PASSPHRASE_WRONG');expect(()=>sealSecret('x','kurz')).toThrow('SHARE_PASSPHRASE_TOO_SHORT');
 });
});
