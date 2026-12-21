import {afterEach,describe,it,expect,vi} from 'vitest';
import {render,cleanup,screen,fireEvent} from '@testing-library/react';
import {ScreenQuizFrame} from './ScreenQuizFrame';
import {screenQuizDuration,screenQuizCountdownPatch} from './model';
import {canInsertItemType} from '../itemPlacementPolicy';
import {getAddElementGroups} from '../addElementCatalog';
import {createLoopItem} from '../loopItemFactory';
import {loopDurationMs} from '../loopDomain';
import {createServiceItem,usePresentation} from '../store';
import {ScreenQuizDesigner} from './ScreenQuizDesigner';
import {CountdownView} from '../CountdownView';
import {QuickOverlay} from '../QuickOverlay';
import {usePreferences} from '../preferences';
const saved=usePresentation.getState(),prefs=usePreferences.getState();
afterEach(()=>{cleanup();usePresentation.setState(saved,true);usePreferences.setState(prefs,true);vi.useRealTimers()});
describe('native screen quiz',()=>{
 it('is optional, discoverable and restricted to pre/post loops',()=>{
  expect(getAddElementGroups(null)[1].entries.find(entry=>entry.type==='screenQuiz')).toMatchObject({label:'Screenquiz'});
  for(const id of ['pre','post'])expect(canInsertItemType('screenQuiz',{id,title:id,order:0})).toBe(true);
  for(const id of ['service','warmup','custom'])expect(canInsertItemType('screenQuiz',{id,title:id,order:0,supportsLoopItems:true,type:'custom'})).toBe(false);
  const draft=createLoopItem('screenQuiz','post');expect(draft.durationMs).toBe(30000);expect(createServiceItem('screenQuiz',{sectionId:'pre'}).plannedDuration).toBe(30000);expect(draft.body).toBe('');
  expect(screenQuizDuration(5)).toBe(30);expect(screenQuizDuration(NaN)).toBe(30);
  expect(loopDurationMs({id:'q',type:'screenQuiz',plannedDuration:5000})).toBe(30000);
 });
 it('renders natively and retains the countdown overlay without remote code',()=>{const {container,rerender}=render(<ScreenQuizFrame/>);expect(container.querySelector('iframe,script')).toBeNull();rerender(<ScreenQuizFrame countdown="01:23"/>);expect(screen.getByText('01:23')).toBeInTheDocument()});
 it('uses a static thumbnail without running Firebase/quiz scripts in every card',()=>{
  setStatisticsQuizQuestions([{id:'zahlen-wb-test',frage:'Welches dieser Länder hat die meisten Einwohner?',antworten:['Polen','Deutschland'],richtig:1,erklärung:'',url:''}]);
  const {container}=render(<ScreenQuizFrame staticPreview/>);expect(container.querySelector('iframe,script')).toBeNull();expect(container.querySelector('.screenquiz-native')).toHaveAttribute('data-static','true');expect(screen.getByText('Welches dieser Länder hat die meisten Einwohner?')).toBeInTheDocument();expect(screen.getByText('Zahlen & Fakten · Weltbank')).toBeInTheDocument();setStatisticsQuizQuestions([]);
 });
 it('stores duration without making original source or question text editable',()=>{
  usePreferences.setState({language:'de',germanRegion:null});const item=createServiceItem('screenQuiz',{sectionId:'pre',title:'Screenquiz',plannedDuration:60000});
  usePresentation.setState({items:[item],selectedItemId:item.id,selectedSlideId:item.slides[0].id});render(<ScreenQuizDesigner item={item} canEdit/>);
  fireEvent.click(screen.getByRole('button',{name:'30 s'}));expect(usePresentation.getState().items[0].plannedDuration).toBe(30000);
  expect(screen.getByText(/eigenständige Folie/)).toBeInTheDocument();expect(screen.queryByRole('textbox')).toBeNull();fireEvent.change(screen.getByLabelText('Anzeigedauer (Sekunden)'),{target:{value:'90'}});expect(usePresentation.getState().items[0].plannedDuration).toBe(90000);
 });
 it('keeps the existing countdown anchor and opts into the quiz only explicitly',()=>{
  const view=render(<CountdownView durationMs={60000} startedAtMs={100000} nowMs={125000}/>);expect(view.container.querySelector('iframe')).toBeNull();
  view.rerender(<CountdownView durationMs={60000} startedAtMs={100000} nowMs={125000} screenQuiz/>);expect(screen.getByText('00:35')).toBeInTheDocument();expect(view.container.querySelector('iframe')).toBeNull();
  view.unmount();vi.useFakeTimers();vi.setSystemTime(125000);render(<QuickOverlay quick={{id:'c',type:'countdown',name:'Countdown',targets:['main'],enabled:true,order:0,duration:60,startedAtMs:100000,screenQuiz:true}}/>);expect(screen.getByText('00:35')).toBeInTheDocument();
 });
 it('updates only countdown properties and metadata when the option changes',()=>{
  const item=createServiceItem('countdown'),timer=item.slides[0].elements[0];timer.properties={timerDurationSeconds:60,countdownPresetId:'countdown:60:cross'};
  const patch=screenQuizCountdownPatch(item,true);expect(patch.metadata?.screenQuiz).toBe(true);expect(patch.slides?.[0].elements[0].properties).toMatchObject({...timer.properties,screenQuiz:true});expect(timer.properties.screenQuiz).toBeUndefined();
 });
});
import {normalizeQuizQuestions,quizLink,quizLinkLabel} from '../../shared/screenQuiz';
it('shows links from the database also without protocol, under other field names or with http, but never other schemes',()=>{
 expect(quizLink('www.bibleserver.com/LUT/Joh3,16')).toBe('https://www.bibleserver.com/LUT/Joh3,16');expect(quizLink('http://pg-bielefeld.de/')).toBe('http://pg-bielefeld.de/');
 expect(quizLink('javascript:alert(1)')).toBe('');expect(quizLink('https://user:pw@example.org')).toBe('');expect(quizLink('kein link')).toBe('');
 expect(quizLinkLabel('https://www.pg-bielefeld.de/')).toBe('www.pg-bielefeld.de');
 expect(normalizeQuizQuestions([{frage:'F',antworten:['a','b'],richtig:0,link:'pg-bielefeld.de/quiz'}])[0].url).toBe('https://pg-bielefeld.de/quiz');
});

import {quizDeck,quizSource,quizTakeProperties,readQuizTake,setStatisticsQuizQuestions} from './catalog';
import {buildStatisticsQuestions} from '../../shared/statisticsQuiz';
import srcCatalog from './catalog.ts?raw';
it('offers congregation questions and runtime statistics questions as selectable sets',()=>{
 const own=[{id:'g1',frage:'Wann ist Gemeindefest?',antworten:['Mai','Juni'],richtig:1}] as any;
 const rows=(values:Record<string,number>)=>Object.entries(values).map(([country,value])=>({country,year:2023,value}));
 const data={'SP.POP.TOTL':rows({DEU:83e6,FRA:68e6,ITA:59e6,ESP:48e6,POL:37e6}),'SP.DYN.LE00.IN':rows({DEU:81,FRA:82,ITA:83,ESP:83.5,POL:78})};
 const stats=buildStatisticsQuestions(data,7);expect(stats.length).toBeGreaterThan(3);setStatisticsQuizQuestions(stats);
 expect(quizSource('allgemein')).toBe('statistik');expect(quizSource('glaube')).toBe('gemeinde');expect(quizSource('x')).toBe('gemeinde');
 expect(quizDeck('gemeinde',own).map(q=>q.id)).toEqual(['g1']);
 expect(quizDeck('gemeinde',[])[0].id).toMatch(/^zahlen-wb-/);
 expect(quizDeck('statistik',own)).toEqual(stats);
 expect(quizDeck('gemischt',own).slice(0,2).map(q=>q.id)).toEqual(['g1',stats[0].id]);
 const take=readQuizTake(quizTakeProperties(5000,'statistik'));expect(take.every(q=>/^zahlen-wb-/.test(q.id))).toBe(true);
 // No questions are bundled in the source: the catalog imports no JSON question files.
 expect(srcCatalog).not.toMatch(/Questions\.json/);
 setStatisticsQuizQuestions([]);
});

import {quizPhase as phaseV56} from '../../shared/screenQuiz';
it('holds the last answer instead of starting a new question shortly before the slide changes',()=>{
 const deck=[{id:'a',frage:'A?',antworten:['1','2'],richtig:0,erklärung:'',url:''},{id:'b',frage:'B?',antworten:['1','2'],richtig:1,erklärung:'',url:''}];
 expect(phaseV56(deck,30500,31000)).toMatchObject({round:0,answer:true});expect(phaseV56(deck,30500,31000).question.id).toBe('a');
 expect(phaseV56(deck,30500,60000).question.id).toBe('b');
 expect(phaseV56(deck,30500).question.id).toBe('b');
});
