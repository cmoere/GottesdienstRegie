import {afterEach,describe,it,expect,vi} from 'vitest';
import {render,cleanup,screen,fireEvent} from '@testing-library/react';
import {ScreenQuizFrame} from './ScreenQuizFrame';
import {SCREEN_QUIZ_URL,screenQuizDuration,screenQuizCountdownPatch} from './model';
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
describe('unmodified original screen quiz',()=>{
 it('is optional, discoverable and restricted to pre/post loops',()=>{
  expect(getAddElementGroups(null)[1].entries.find(entry=>entry.type==='screenQuiz')).toMatchObject({label:'Screenquiz'});
  for(const id of ['pre','post'])expect(canInsertItemType('screenQuiz',{id,title:id,order:0})).toBe(true);
  for(const id of ['service','warmup','custom'])expect(canInsertItemType('screenQuiz',{id,title:id,order:0,supportsLoopItems:true,type:'custom'})).toBe(false);
  const draft=createLoopItem('screenQuiz','post');expect(draft.durationMs).toBe(30000);expect(createServiceItem('screenQuiz',{sectionId:'pre'}).plannedDuration).toBe(30000);expect(draft.body).toBe('');
  expect(screenQuizDuration(5)).toBe(30);expect(screenQuizDuration(NaN)).toBe(30);
  expect(loopDurationMs({id:'q',type:'screenQuiz',plannedDuration:5000})).toBe(30000);
 });
 it('embeds only the fixed original page and preserves the iframe through ordinary rerenders',()=>{
  const {rerender}=render(<ScreenQuizFrame/>),frame=screen.getByTitle('Screenquiz · Originalanzeige');
  expect(frame).toHaveAttribute('src',SCREEN_QUIZ_URL);expect(frame).not.toHaveAttribute('srcdoc');expect(frame).toHaveAttribute('sandbox','allow-scripts allow-same-origin');
  expect(frame).toHaveAttribute('referrerpolicy','no-referrer');rerender(<ScreenQuizFrame countdown="01:23"/>);expect(screen.getByTitle('Screenquiz · Originalanzeige')).toBe(frame);expect(screen.getByText('01:23')).toBeInTheDocument();
 });
 it('uses a static thumbnail without running Firebase/quiz scripts in every card',()=>{
  const {container}=render(<ScreenQuizFrame staticPreview/>);expect(container.querySelector('iframe,script')).toBeNull();expect(screen.getByAltText('Screenquiz · Statische Vorschau')).toBeInTheDocument();
 });
 it('stores duration without making original source or question text editable',()=>{
  usePreferences.setState({language:'de',germanRegion:null});const item=createServiceItem('screenQuiz',{sectionId:'pre',title:'Screenquiz',plannedDuration:60000});
  usePresentation.setState({items:[item],selectedItemId:item.id,selectedSlideId:item.slides[0].id});render(<ScreenQuizDesigner item={item} canEdit/>);
  fireEvent.click(screen.getByRole('button',{name:'30 s'}));expect(usePresentation.getState().items[0].plannedDuration).toBe(30000);
  expect(screen.getByText(/Originalcode/)).toBeInTheDocument();expect(screen.queryByRole('textbox')).toBeNull();fireEvent.change(screen.getByLabelText('Anzeigedauer (Sekunden)'),{target:{value:'90'}});expect(usePresentation.getState().items[0].plannedDuration).toBe(90000);
 });
 it('keeps the existing countdown anchor and opts into the quiz only explicitly',()=>{
  const view=render(<CountdownView durationMs={60000} startedAtMs={100000} nowMs={125000}/>);expect(view.container.querySelector('iframe')).toBeNull();
  view.rerender(<CountdownView durationMs={60000} startedAtMs={100000} nowMs={125000} screenQuiz/>);expect(screen.getByText('00:35')).toBeInTheDocument();expect(view.container.querySelector('iframe')).toHaveAttribute('src',SCREEN_QUIZ_URL);
  view.unmount();vi.useFakeTimers();vi.setSystemTime(125000);render(<QuickOverlay quick={{id:'c',type:'countdown',name:'Countdown',targets:['main'],enabled:true,order:0,duration:60,startedAtMs:100000,screenQuiz:true}}/>);expect(screen.getByText('00:35')).toBeInTheDocument();
 });
 it('updates only countdown properties and metadata when the option changes',()=>{
  const item=createServiceItem('countdown'),timer=item.slides[0].elements[0];timer.properties={timerDurationSeconds:60,countdownPresetId:'countdown:60:cross'};
  const patch=screenQuizCountdownPatch(item,true);expect(patch.metadata?.screenQuiz).toBe(true);expect(patch.slides?.[0].elements[0].properties).toMatchObject({...timer.properties,screenQuiz:true});expect(timer.properties.screenQuiz).toBeUndefined();
 });
});
