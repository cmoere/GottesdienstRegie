import {describe,expect,it} from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {StatisticsQuizService} from './statisticsQuiz';

const reply=(code:string)=>[{page:1},['DEU','FRA','ITA','ESP','POL','NLD'].map((country,index)=>({countryiso3code:country,date:'2024',value:(index+1)*(code.length+3)}))];
describe('StatisticsQuizService',()=>{
 it('builds questions from World Bank replies, caches them on disk and works offline afterwards',async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'stat-')),file=path.join(dir,'s.json'),urls:string[]=[];
  const online=new StatisticsQuizService(file,async url=>{urls.push(url);return reply(url)},()=>1_700_000_000_000);
  const first=await online.read();
  expect(first.length).toBeGreaterThan(5);expect(urls.every(url=>url.startsWith('https://api.worldbank.org/v2/country/'))).toBe(true);
  const offline=new StatisticsQuizService(file,async()=>{throw Error('offline')},()=>1_700_000_000_000+2*86400000);
  expect((await offline.read()).length).toBeGreaterThan(5);
  await fs.rm(dir,{recursive:true,force:true});
 });
});
