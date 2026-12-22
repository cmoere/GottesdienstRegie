import {describe,expect,it} from 'vitest';
import {chunkBoundaries,cleanSegmentText,isSilent,mixToMono,readTranscriptSegments,srtTime,transcriptSrt,transcriptText} from './sermonTranscript';

describe('sermon transcript helpers',()=>{
 it('mixes channels and finds quiet cut points within 30 s',()=>{
  expect(Array.from(mixToMono([new Float32Array([1,0]),new Float32Array([0,1])]))).toEqual([0.5,0.5]);
  const rate=100,samples=new Float32Array(rate*70).fill(0.5);
  samples.fill(0,rate*27,rate*27+10);
  const cuts=chunkBoundaries(samples,rate);
  expect(cuts.at(-1)).toBe(samples.length);
  expect(cuts[0]).toBeGreaterThanOrEqual(rate*27);expect(cuts[0]).toBeLessThanOrEqual(rate*27+10);
  for(let index=0;index<cuts.length;index++)expect(cuts[index]-(cuts[index-1]??0)).toBeLessThanOrEqual(rate*30);
  expect(chunkBoundaries(new Float32Array(rate*10),rate)).toEqual([rate*10]);
 });
 it('detects silence and drops typical filler',()=>{
  expect(isSilent(new Float32Array(100))).toBe(true);expect(isSilent(new Float32Array(100).fill(0.2))).toBe(false);
  expect(cleanSegmentText(' Untertitel im Auftrag des ZDF, 2020 ')).toBe('');expect(cleanSegmentText('[Musik]')).toBe('');
  expect(cleanSegmentText('  Gnade sei mit euch  ')).toBe('Gnade sei mit euch');
 });
 it('validates worker segments',()=>{
  expect(readTranscriptSegments([{start:0,end:1,text:'a'}])).toEqual([{start:0,end:1,text:'a'}]);
  expect(readTranscriptSegments([{start:2,end:1,text:'a'}])).toBeNull();expect(readTranscriptSegments('x')).toBeNull();
 });
 it('writes paragraphs and subtitles',()=>{
  const segments=[{start:0,end:2,text:'Liebe Gemeinde,'},{start:2.2,end:4,text:'heute geht es um Hoffnung.'},{start:8,end:9.5,text:'Amen.'}];
  expect(transcriptText(segments)).toBe('Liebe Gemeinde, heute geht es um Hoffnung.\n\nAmen.');
  expect(srtTime(3723.5)).toBe('01:02:03,500');
  expect(transcriptSrt(segments)).toContain('1\n00:00:00,000 --> 00:00:02,000\nLiebe Gemeinde,\n');
  expect(transcriptSrt(segments).split('\n\n')).toHaveLength(3);
 });
});
