import {describe,expect,it} from 'vitest';
import {blendExperience,bufferTone,estimateServiceSlides,plausibleSamples,slideContent,slideContentKey,heuristicSlideSeconds,planServiceTiming,readAiTimingEstimates,readTimingHistory,recordTimingSample,slideText,slideTimingKey,timingText,type TimingItem} from './slideTiming';

const slide=(id:string,text:string,extra:Record<string,unknown>={})=>({id,enabled:true,elements:[{type:'text',properties:{text}}],...extra});
const item=(id:string,type:string,slides:ReturnType<typeof slide>[],extra:Partial<TimingItem>={}):TimingItem=>({id,type,title:'Titel '+id,sectionId:'service',enabled:true,plannedDuration:0,slides,...extra});

describe('slide timing estimates',()=>{
 it('reads visible text without markup and builds stable keys across presentations',()=>{
  expect(slideText(slide('a','<p>Großer Gott</p><p>wir&nbsp;loben dich</p>'))).toBe('Großer Gott\nwir loben dich');
  expect(slideTimingKey({type:'song',title:'Lied'},slide('a','Text'))).toBe(slideTimingKey({type:'song',title:' lied '},slide('other-id','Text')));
  expect(slideTimingKey({type:'song',title:'Lied'},slide('a','Text'))).toMatch(/^v1:[0-9a-f]{16}$/);
 });
 it('uses sensible rules of thumb for songs, readings and text',()=>{
  expect(heuristicSlideSeconds({type:'song'},slide('a','Zeile 1\nZeile 2\nZeile 3\nZeile 4\nZeile 5\nZeile 6'))).toBe(30);
  expect(heuristicSlideSeconds({type:'bible'},slide('a',Array(44).fill('Wort').join(' ')))).toBe(30);
  expect(heuristicSlideSeconds({type:'content'},slide('a',''))).toBe(30);
  expect(heuristicSlideSeconds({type:'image'},slide('a','x'))).toBe(30);
 });
 it('prefers media length, then manual duration, then experience, then AI, then the rule of thumb',()=>{
  const song=slide('s1','Strophe'),text=slide('t1','Ansage'),ai=slide('a1','Gebet');
  const items=[item('video','video',[slide('v1','')],{timing:{mediaDurationSeconds:95}}),item('manual','content',[slide('m1',''),slide('m2','')],{plannedDuration:120000}),item('song','song',[song]),item('ai','content',[ai]),item('text','content',[text]),item('post','content',[slide('p1','x')],{sectionId:'post'}),item('off','content',[slide('o1','x')],{enabled:false})];
  const history={[slideTimingKey(items[2],song)]:[200,240,220]},aiEstimates={[slideContentKey(items[3],ai)]:75};
  const entries=estimateServiceSlides(items,{history,ai:aiEstimates});
  expect(entries.map(entry=>[entry.slideId,entry.seconds,entry.source,entry.fixed])).toEqual([['v1',95,'media',true],['m1',60,'manual',false],['m2',60,'manual',false],['s1',220,'history',false],['a1',75,'ai',false],['t1',15,'estimate',false]]);
 });
});

describe('live timing plan',()=>{
 const entries=estimateServiceSlides([item('a','content',[slide('a1','x'),slide('a2','x')],{plannedDuration:120000}),item('v','video',[slide('v1','')],{timing:{mediaDurationSeconds:60}}),item('b','content',[slide('b1','x')],{plannedDuration:60000})]);
 const start=1_000_000;
 it('stretches flexible slides when there is spare time and keeps media fixed',()=>{
  const plan=planServiceTiming(entries,{currentSlideId:'a1',slideStartedAtMs:start,nowMs:start+10_000,endAtMs:start+420_000})!;
  expect(plan.slideTargetMs).toBe(120_000);expect(plan.slideRemainingMs).toBe(110_000);expect(plan.bufferMs).toBe(180_000);
  expect(planServiceTiming(entries,{currentSlideId:'v1',slideStartedAtMs:start,nowMs:start,endAtMs:start+100_000})!.slideTargetMs).toBe(60_000);
 });
 it('shortens flexible slides when running late and reports a negative buffer',()=>{
  const plan=planServiceTiming(entries,{currentSlideId:'a1',slideStartedAtMs:start,nowMs:start+70_000,endAtMs:start+180_000})!;
  expect(plan.slideTargetMs).toBe(40_000);expect(plan.slideRemainingMs).toBe(-30_000);expect(plan.bufferMs).toBe(-70_000);
 });
 it('falls back to the plain estimate without an end and ignores unknown slides',()=>{
  expect(planServiceTiming(entries,{currentSlideId:'b1',slideStartedAtMs:start,nowMs:start+5000})).toEqual({slideTargetMs:60_000,slideRemainingMs:55_000,restPlannedMs:0});
  expect(planServiceTiming(entries,{currentSlideId:'missing',slideStartedAtMs:start,nowMs:start})).toBeNull();
 });
 it('formats signed times and shares the badge tones',()=>{
  expect(timingText(45_000)).toBe('+0:45');expect(timingText(-130_000)).toBe('-2:10');expect(timingText(3_723_000)).toBe('+1:02:03');
  expect(bufferTone(60_000)).toBe('on-time');expect(bufferTone(-61_000)).toBe('late');expect(bufferTone(61_000)).toBe('early');
 });
});

describe('local experience store',()=>{
 it('keeps the newest ten plausible samples per slide and caps the number of slides',()=>{
  let history={};for(let i=1;i<=12;i++)history=recordTimingSample(history,'v1:0000000000000001',i*10);
  expect((history as Record<string,number[]>)['v1:0000000000000001']).toEqual([120,110,100,90,80,70,60,50,40,30]);
  expect(recordTimingSample(history,'v1:0000000000000002',2)).toBe(history);
  const capped=recordTimingSample({'v1:0000000000000003':[10],'v1:0000000000000004':[10]},'v1:0000000000000005',20,2);
  expect(Object.keys(capped)).toEqual(['v1:0000000000000005','v1:0000000000000003']);
 });
 it('validates stored data and AI answers',()=>{
  expect(readTimingHistory({'v1:0123456789abcdef':[30,'x',2,40],'bad':[1]})).toEqual({'v1:0123456789abcdef':[30,40]});
  expect(readAiTimingEstimates({'v1:0123456789abcdef':42.4,'v1:0123456789abcde0':4,'other':30})).toEqual({'v1:0123456789abcdef':42});
  expect(readTimingHistory(null)).toEqual({});
 });
});

describe('AI check of experience',()=>{
 it('drops forgotten slides and accidental clicks against the AI estimate and against the other measurements',()=>{
  expect(plausibleSamples([60,1500,70,8],60)).toEqual([60,70]);
  expect(plausibleSamples([60,62,58,600])).toEqual([60,62,58]);
  expect(plausibleSamples([1500],60)).toEqual([1500]);
 });
 it('weights experience more with every measurement and lets the AI fill in while there are few',()=>{
  expect(blendExperience([90],60)).toBeCloseTo(70);
  expect(blendExperience([90,90,90,90,90,90,90,90],60)).toBeCloseTo(84);
  expect(blendExperience([90])).toBe(90);
  expect(blendExperience([],60)).toBeUndefined();
 });
 it('marks rule-of-thumb and unchecked experience for an AI check, but not checked, manual or fixed slides',()=>{
  const a=slide('a','Lied'),b=slide('b','Gebet'),c=slide('c','Segen');
  const items=[item('a','song',[a]),item('b','content',[b]),item('c','content',[c]),item('m','content',[slide('m','x')],{plannedDuration:60000}),item('v','video',[slide('v','')],{timing:{mediaDurationSeconds:30}})];
  const entries=estimateServiceSlides(items,{history:{[slideTimingKey(items[0],a)]:[100],[slideTimingKey(items[1],b)]:[100]},ai:{[slideContentKey(items[1],b)]:60}});
  expect(entries.map(entry=>[entry.slideId,entry.source,entry.needsAi,entry.seconds])).toEqual([['a','history',true,100],['b','history',false,73],['c','estimate',true,15],['m','manual',false,60],['v','media',false,30]]);
 });
});

describe('slide content analysis',()=>{
 it('recognises notes, media, QR codes, song structure and Bible references',()=>{
  const content=slideContent({notes:'<p>Begrüßung der Gäste</p>'},{id:'a',notes:'Kurz erklären',backgroundImage:'bild.jpg',elements:[{type:'text',properties:{text:'Refrain: Halleluja\nStrophe 2: Lobt Gott'}},{type:'image'},{type:'qr'},{type:'video',visible:false}]});
  expect(content).toMatchObject({notes:'Begrüßung der Gäste\nKurz erklären',noteWords:5,images:2,videos:0,qrCodes:1,songParts:2,hasChorus:true,lines:2});
  expect(slideContent({},slide('b','Johannes 3,16 Denn also hat Gott die Welt geliebt')).bibleReference).toBe(true);
  expect(slideContent({},slide('c','Willkommen im Gottesdienst')).bibleReference).toBe(false);
 });
 it('uses notes, choruses and QR codes in the rules of thumb',()=>{
  expect(heuristicSlideSeconds({type:'content',notes:Array(220).fill('Wort').join(' ')},slide('a','Predigt'))).toBe(100);
  expect(heuristicSlideSeconds({type:'song'},slide('a','Refrain\nA\nB\nC\nD\nE'))).toBe(45);
  expect(heuristicSlideSeconds({type:'content'},{id:'q',elements:[{type:'qr'}]})).toBe(45);
 });
 it('re-estimates with the AI when notes or media change but keeps the measured experience',()=>{
  const base=item('a','content',[slide('a','Predigt')]),noted={...base,notes:'Neue Gedanken'};
  expect(slideTimingKey(noted,noted.slides[0])).toBe(slideTimingKey(base,base.slides[0]));
  expect(slideContentKey(noted,noted.slides[0])).not.toBe(slideContentKey(base,base.slides[0]));
  expect(slideContentKey(base,{...base.slides[0],elements:[...base.slides[0].elements,{type:'image',properties:{}}]})).not.toBe(slideContentKey(base,base.slides[0]));
 });
});
