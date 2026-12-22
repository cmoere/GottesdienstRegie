import {act,cleanup,render,screen} from '@testing-library/react';
import {afterEach,describe,expect,it,vi} from 'vitest';
import {SlideRenderer} from './SlideRenderer';
import type {Slide,SlideElement} from './store';
import {EventOverviewTable} from './EventOverviewTable';
import {prepareEventOverview} from './eventOverviewPresentation';

const originalAnimate=Object.getOwnPropertyDescriptor(HTMLElement.prototype,'animate');
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();vi.useRealTimers();if(originalAnimate)Object.defineProperty(HTMLElement.prototype,'animate',originalAnimate);else delete (HTMLElement.prototype as unknown as {animate?:unknown}).animate});
function tableSlide(title='Gebetsabend'):Slide {
 const element:SlideElement={id:'event-loop',type:'loop',name:'Events',x:0,y:0,width:1920,height:1080,rotation:0,opacity:1,locked:false,visible:true,zIndex:0,properties:{}};
 element.properties={...element.properties,loopType:'nextEvents',eventItemsJson:JSON.stringify([{title,effectiveStart:'2020-01-01T18:00:00+01:00',effectiveEnd:'2020-01-01T19:00:00+01:00',effectiveLocation:'Saal'}])};
 return {id:'events',itemId:'events',order:0,enabled:true,title:'',body:'',background:'#fff',transition:'none',transitionDuration:0,notes:'',elements:[element]};
}
describe('event overview table',()=>{
 it('seeks title motion when the shared live presentation clock changes',()=>{
  vi.spyOn(HTMLElement.prototype,'clientWidth','get').mockReturnValue(300);
  vi.spyOn(HTMLElement.prototype,'scrollWidth','get').mockReturnValue(900);
  const motion={currentTime:0,cancel:vi.fn()};
  Object.defineProperty(HTMLElement.prototype,'animate',{configurable:true,value:()=>motion});
  const prepared=prepareEventOverview({eventItemsJson:JSON.stringify([{title:'Gebet',effectiveStart:'2020-01-01T18:00:00+01:00'}])});
  const view=render(<EventOverviewTable items={prepared.items} elapsed={0}/>);
  view.rerender(<EventOverviewTable items={prepared.items} elapsed={20000}/>);
  expect(motion.currentTime).toBe(20000);
 });
});
describe('Saalscreen change markers',()=>{
 it('strikes the planned time and room, shows the new values in red and marks cancelled events',()=>{
  const items=[{title:'Royal Rangers',date:'Fr., 11.12.2026',time:'17:00–20:00',location:'Gemeindehaus, UG',status:'',cancelled:false,previousTime:'17:00–19:00',previousLocation:'Außengelände',reason:'Mehr Zeit für das Programm',details:'',coverUrl:''},{title:'Chorprobe',date:'Sa., 12.12.2026',time:'19:00–20:00',location:'Saal',status:'Fällt aus',cancelled:true,previousTime:'',previousLocation:'',reason:'',details:'',coverUrl:''}];
  render(<EventOverviewTable items={items} elapsed={0} reduced/>);
  expect(screen.getByText('17:00–19:00').tagName).toBe('S');expect(screen.getByText('17:00–20:00')).toHaveClass('event-table-changed');
  expect(screen.getByText('Außengelände').tagName).toBe('S');expect(screen.getByText('Gemeindehaus, UG')).toHaveClass('event-table-changed');
  expect(screen.getByText('Mehr Zeit für das Programm')).toBeVisible();
  expect(document.querySelector('.event-table-cancelled-badge')).toBeNull();expect(document.querySelector('.event-cancel-swap .event-cancel-swap-note')?.textContent).toBe('entfällt');expect(screen.getByText('Chorprobe').closest('[data-cancelled=true]')).not.toBeNull();
 });
 it('shows "in XX Min." for events starting within 30 minutes unless delayed or cancelled',()=>{
  const now=Date.now(),row={title:'Gebet',date:'Mi., 01.01.2020',time:'18:00',location:'Saal',status:'',cancelled:false,previousTime:'',previousLocation:'',reason:'',details:'',coverUrl:''};
  render(<EventOverviewTable items={[{...row,startMs:now+12*60000-1000},{...row,title:'Später',startMs:now+45*60000},{...row,title:'Verspätet',startMs:now+5*60000,changed:true}]} elapsed={0} reduced/>);
  const dates=[...document.querySelectorAll('.event-table-date')].map(cell=>cell.textContent);
  expect(dates).toEqual(['in 12 Min.','Mi., 01.01.2020','Mi., 01.01.2020']);
 });
});
