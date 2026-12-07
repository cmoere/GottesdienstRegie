import {expect,it} from 'vitest';
import fs from 'node:fs/promises';import path from 'node:path';import os from 'node:os';
import {ExtraVoiceStore} from './ExtraVoiceStore';
const reply=(body:string|Buffer,ok=true)=>({ok,status:ok?200:404,arrayBuffer:async()=>{const bytes=Buffer.from(body);return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)}});
it('downloads a fixed voice once from the pinned revision and shares concurrent requests',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'regie-voices-')),urls:string[]=[];
 const store=new ExtraVoiceStore(root,async url=>{urls.push(url);return url.endsWith('.json')?reply(JSON.stringify({audio:{sample_rate:22050}})):reply(Buffer.alloc(4096,1))});
 const [a,b]=await Promise.all([store.ensure('nl'),store.ensure('nl')]);
 expect(a).toBe(path.join(root,'extra_nl'));expect(b).toBe(a);expect(urls).toHaveLength(2);
 expect(urls.every(url=>url.startsWith('https://huggingface.co/rhasspy/piper-voices/resolve/5041a7a49ae5b3a0f30e6837769eb03fdbb231bd/nl/nl_NL/pim/medium/'))).toBe(true);
 expect(await store.installed('nl')).toBe(true);await store.ensure('nl');expect(urls).toHaveLength(2);
});
it('rejects unknown languages, failed downloads and invalid configs without leaving files',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'regie-voices-'));
 await expect(new ExtraVoiceStore(root,async()=>reply('x')).ensure('gsw')).rejects.toThrow();
 await expect(new ExtraVoiceStore(root,async()=>reply('',false)).ensure('da')).rejects.toThrow();
 await expect(new ExtraVoiceStore(root,async()=>reply('{"audio":{}}')).ensure('da')).rejects.toThrow();
 expect(await fs.readdir(root)).toEqual([]);
});
