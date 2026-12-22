import {expect,it} from 'vitest';
import {churchSeasonFor,easterSunday,firstAdvent} from '../shared/churchYear';
import {libraryBackgrounds} from './mediaLibrary';
import {secondProgramSlides,nextSecondProgramIndex} from './secondProgram';
import {buildServiceReportHtml} from './serviceReport';
import {buildStagePacket,formatStageTimer,readStageLayout,defaultStageLayout} from './stageLayout';
import {readSongTimings,songTimingIndex,parseTiming,formatTiming} from './songTimings';
import {translatedSlide} from './songTranslation';
import {readStageMessage} from './outputState';

const slide=(id:string,body:string,extra:Record<string,unknown>={})=>({id,itemId:'i',order:0,enabled:true,title:'',body,background:'#000',elements:[],transition:'cut',transitionDuration:0,notes:'',...extra});
const item=(id:string,type:string,slides:ReturnType<typeof slide>[],extra:Record<string,unknown>={})=>({id,type,title:id,section:'',sectionId:'service',order:0,enabled:true,plannedDuration:300000,metadata:{},slides,autoAdvance:false,repeat:false,timing:{},notes:'',stageDirection:'',createdAt:'',updatedAt:'',...extra}) as any;

it('knows the church year',()=>{
 expect(easterSunday(2026).toISOString().slice(0,10)).toBe('2026-04-05');
 expect(firstAdvent(2026).toISOString().slice(0,10)).toBe('2026-11-29');
 expect(churchSeasonFor('2026-12-06').id).toBe('advent');
 expect(churchSeasonFor('2026-12-25').id).toBe('christmas');
 expect(churchSeasonFor('2026-11-22').id).toBe('eternity');
 expect(churchSeasonFor('2026-04-03').id).toBe('goodfriday');
 expect(churchSeasonFor('2026-03-01').id).toBe('passion');
 expect(churchSeasonFor('2026-04-12').id).toBe('easter');
 expect(churchSeasonFor('2026-05-24').id).toBe('pentecost');
 expect(churchSeasonFor('2026-10-04').id).toBe('harvest');
 expect(churchSeasonFor('2026-07-12').id).toBe('trinity');
 expect(libraryBackgrounds('advent').every(entry=>entry.url.startsWith('data:image/svg+xml'))).toBe(true);
});
it('builds the second programme from a saved presentation',()=>{
 const doc={sections:[{id:'pre',order:0},{id:'service',order:1}],items:[item('b','song',[slide('s1','Lied')],{sectionId:'service',order:0}),item('a','content',[slide('c1','Willkommen',{timing:{durationSeconds:20}}),slide('c2','x',{enabled:false})],{sectionId:'pre',order:0}),item('q','liveQuiz',[slide('q1','Quiz')])]};
 const slides=secondProgramSlides(doc,8);
 expect(slides.map(entry=>entry.slide.body)).toEqual(['Willkommen','Lied']);expect(slides.map(entry=>entry.seconds)).toEqual([20,8]);
 expect(nextSecondProgramIndex({index:1,slides,loop:true},1)).toBe(0);expect(nextSecondProgramIndex({index:1,slides,loop:false},1)).toBe(-1);
});
it('builds the stage packet with next slide, notes and countdown',()=>{
 const first=item('p','content',[slide('a','Gott ist treu.',{notes:'Pause'}),slide('b','Zweite Folie')]),second=item('n','song',[slide('x','Lied')]);
 const packet=buildStagePacket([first,second],first,first.slides[1],1000);
 expect(packet).toMatchObject({current:'Zweite Folie',nextTitle:'n',next:'Lied',itemPlannedMs:300000});
 expect(buildStagePacket([first,second],first,first.slides[0],1000)).toMatchObject({next:'Zweite Folie',notes:'Pause'});
 expect(formatStageTimer(65000)).toBe('1:05');expect(formatStageTimer(-30000)).toBe('+0:30');expect(formatStageTimer(3725000)).toBe('1:02:05');
 expect(readStageLayout({blocks:[{kind:'clock',x:95,y:0,w:20,h:10},{kind:'bogus'}]}).blocks).toEqual([{id:'clock-0',kind:'clock',x:80,y:0,w:20,h:10,scale:1}]);
 expect(readStageLayout(undefined).blocks).toHaveLength(defaultStageLayout.blocks.length);
 expect(readStageMessage({revision:1,text:'  Bitte langsamer ',sentAtMs:5})).toEqual({revision:1,text:'Bitte langsamer',sentAtMs:5});
 expect(readStageMessage({revision:1,text:'x',sentAtMs:5,extra:1})).toBeUndefined();
});
it('reads song timings and finds the slide for a playback position',()=>{
 const song=item('s','song',[slide('1','a'),slide('2','b'),slide('3','c')],{metadata:{songTimings:'[0,12.5,null]'}});
 const timings=readSongTimings(song);expect(timings.slice(0,2)).toEqual([0,12.5]);expect(Number.isNaN(timings[2])).toBe(true);
 expect(songTimingIndex(timings,3)).toBe(0);expect(songTimingIndex(timings,13)).toBe(1);
 expect(parseTiming('1:23,5')).toBe(83.5);expect(formatTiming(83.5)).toBe('1:23.5');expect(Number.isNaN(parseTiming('abc'))).toBe(true);
});
it('lays a second language out smaller below',()=>{
 const base=slide('t','Großer Gott',{elements:[{id:'e',type:'text',x:100,y:100,width:1700,height:800,rotation:0,zIndex:1,visible:true,locked:false,properties:{text:'Großer Gott',fontSize:80}}],translation:{language:'English',text:'Holy God'},songTranslationMode:'belowSmall'});
 const out=translatedSlide(base as any,'off');
 expect(out.elements).toHaveLength(2);expect(out.elements[1]).toMatchObject({y:580,properties:{text:'Holy God',fontSize:50}});
});
it('writes the service report with plan, actual times and songs',()=>{
 const song=item('Großer Gott','song',[slide('1','a')],{metadata:{author:'Ignaz Franz',ccli:'12345'},plannedDuration:240000});
 const html=buildServiceReportHtml({title:'Gottesdienst',date:'2026-12-20',serviceTime:'10:00',sections:[{id:'service',title:'Gottesdienst',order:1}] as any,items:[song],generatedAtMs:0,log:{presentationId:'p',date:'2026-12-20',plannedStartMs:1000,serviceStartedAtMs:1000+10*60000,entries:[{itemId:'Großer Gott',title:'x',type:'song',sectionId:'service',startedAtMs:0,endedAtMs:6*60000}]}});
 expect(html).toContain('<td>12345</td>');expect(html).toContain('+10 Min.');expect(html).toContain('<td>4 Min.</td><td>6 Min.</td>');expect(html).toMatch(/^<!doctype html>/);
 expect(buildServiceReportHtml({title:'<b>',date:'',serviceTime:'',sections:[],items:[],generatedAtMs:0})).toContain('&lt;b&gt;');
});
