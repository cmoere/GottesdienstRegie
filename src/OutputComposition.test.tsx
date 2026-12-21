import {WeatherWarningSlide} from './weatherWarnings/WeatherWarningSlide';
import {act,cleanup,render,screen} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {OutputComposition} from './OutputComposition';
import {useSpeechStatus} from './announcements/AnnouncementIndicator';
afterEach(cleanup);
it('renders live marks above content while emergency screens hide them and the test layer remains separate',()=>{
 const annotations={revision:1,takeId:'slide:1',strokes:[{id:'one',color:'#ff3b30',width:.004,points:[{x:0,y:0},{x:1,y:1}]}]};
 const view=render(<OutputComposition banner={null} annotations={annotations} testOverlay={<span>TESTBETRIEB</span>}><video data-testid="content"/></OutputComposition>);
 const content=screen.getByTestId('content');
 expect(view.container.querySelector('.live-annotation-overlay polyline')).toHaveAttribute('points','0,0 1920,1080');
 expect(screen.getByText('TESTBETRIEB').closest('.live-annotation-overlay')).toBeNull();
 view.rerender(<OutputComposition banner={null} annotations={annotations} hideCountdown><video data-testid="content"/></OutputComposition>);
 expect(view.container.querySelector('.live-annotation-overlay')).toBeNull();expect(screen.getByTestId('content')).toBe(content);
});
it('mirrors the speaker in real output previews without an operator-wide overlay',()=>{
 const view=render(<OutputComposition banner={null}><video/></OutputComposition>);
 act(()=>useSpeechStatus.setState({active:true}));expect(screen.getByRole('img',{name:'Durchsage läuft'})).toBeVisible();
 act(()=>useSpeechStatus.setState({active:false}));expect(screen.queryByRole('img',{name:'Durchsage läuft'})).toBeNull();view.unmount();
});
it('shows a small speaker above content only during an active announcement without remounting content',()=>{
 const view=render(<OutputComposition banner={null} announcementActive><video data-testid="kept"/></OutputComposition>),video=screen.getByTestId('kept');
 expect(screen.getByRole('img',{name:'Durchsage läuft'}).closest('.output-content-fit')).toBeNull();
 view.rerender(<OutputComposition banner={null} announcementActive={false}><video data-testid="kept"/></OutputComposition>);
 expect(screen.queryByRole('img',{name:'Durchsage läuft'})).toBeNull();expect(screen.getByTestId('kept')).toBe(video);
});
it('shows warnings only as their own loop slide, never as an overlay above other content',()=>{
 const now=Date.now(),warning:any={revision:1,cycleStartedAtMs:now,fetchedAt:now,items:[{id:'dwd',event:'Wind',headline:'Amtliche Warnung',description:'Originaltext',validFrom:new Date(now-1000).toISOString(),validUntil:new Date(now+60000).toISOString(),severity:'Minor',areaName:'Bielefeld',source:'DWD'}]};
 const view=render(<OutputComposition banner={null} weatherWarnings={warning} testOverlay={<span>TESTBETRIEB</span>}><video data-testid="preserved"/></OutputComposition>);
 expect(view.container.querySelector('.output-weather-layer')).toBeNull();expect(view.container.querySelector('.output-composition')).not.toHaveAttribute('data-weather-warning');
 view.rerender(<OutputComposition banner={null} weatherWarnings={warning}><WeatherWarningSlide/></OutputComposition>);
 expect(screen.getByText('Amtliche Warnung')).toBeVisible();expect(screen.getByText('Originaltext')).toBeVisible();expect(screen.getByText('Quelle: Deutscher Wetterdienst')).toBeVisible();
});
it('keeps content mounted as banner state changes and puts the watermark outside its scaled layer',()=>{
  const state={revision:1,position:'bottom' as const,items:[{id:'x',text:'Meldung',priority:'normal' as const}],cycleStartedAtMs:1000,reserved:true};
  const view=render(<OutputComposition banner={state} testOverlay={<span>TESTBETRIEB</span>}><video data-testid="movie"/></OutputComposition>),video=screen.getByTestId('movie');
  view.rerender(<OutputComposition banner={{...state,revision:2,position:'top'}} testOverlay={<span>TESTBETRIEB</span>}><video data-testid="movie"/></OutputComposition>);
  expect(screen.getByTestId('movie')).toBe(video);
  expect(screen.getByText('TESTBETRIEB').closest('.output-content-fit')).toBeNull();
  expect(view.container.querySelector('.output-composition')).toHaveAttribute('data-banner-position','top');
  expect(view.container.querySelector('.output-content-fit')).toContainElement(video);
});
it('keeps emergency quick screens free of the optional service countdown',()=>{
 const view=render(<OutputComposition banner={null} serviceCountdownAtMs={Date.now()+60000}><div/></OutputComposition>);
 expect(screen.getByText(/Beginn in/)).toBeVisible();
 view.rerender(<OutputComposition banner={null} serviceCountdownAtMs={Date.now()+60000} hideCountdown><div/></OutputComposition>);
 expect(screen.queryByText(/Beginn in/)).toBeNull();
});

it('keeps a permanent delay notice separate from media and changes it at the planned deadline without replacing the content',()=>{vi.useFakeTimers();vi.setSystemTime(new Date('2026-11-30T09:29:59Z'));const now=Date.now(),notice={revision:1,plannedAtMs:now+1000,effectiveAtMs:now+1000,reason:'Technische Störung'},view=render(<OutputComposition banner={null} serviceDelay={notice}><video data-testid="delay-video"/></OutputComposition>),video=screen.getByTestId('delay-video');expect(screen.queryByLabelText('Hinweis zum Gottesdienstbeginn')).toBeNull();act(()=>vi.advanceTimersByTime(1000));expect(screen.getByLabelText('Hinweis zum Gottesdienstbeginn')).toHaveTextContent('etwas später');expect(screen.getByText('Technische Störung')).toBeVisible();expect(view.container.querySelector('.output-composition')).toHaveAttribute('data-service-delay','true');view.rerender(<OutputComposition banner={null} serviceDelay={{...notice,revision:2,effectiveAtMs:Date.parse('2026-11-30T09:45:00Z')}}><video data-testid="delay-video"/></OutputComposition>);expect(screen.getByLabelText('Hinweis zum Gottesdienstbeginn')).toHaveTextContent('etwas später');expect(screen.getByTestId('delay-video')).toBe(video);view.rerender(<OutputComposition banner={null} serviceDelay={notice} hideCountdown><video data-testid="delay-video"/></OutputComposition>);expect(screen.queryByLabelText('Hinweis zum Gottesdienstbeginn')).toBeNull();view.rerender(<OutputComposition banner={null} serviceDelay={notice} hideCountdown hideServiceDelay={false}><video data-testid="delay-video"/></OutputComposition>);expect(screen.getByLabelText('Hinweis zum Gottesdienstbeginn')).toBeVisible();expect(screen.getByTestId('delay-video')).toBe(video);vi.useRealTimers()});

it('suppresses an older optional countdown badge while a confirmed later-start notice is visible',()=>{const now=Date.now(),view=render(<OutputComposition banner={null} serviceCountdownAtMs={now+60000} serviceDelay={{revision:1,plannedAtMs:now+60000,effectiveAtMs:now+900000,reason:''}}><div/></OutputComposition>);expect(screen.getByLabelText('Hinweis zum Gottesdienstbeginn')).toHaveTextContent('etwas später');expect(screen.queryByText(/Beginn in/)).toBeNull()});

it('preserves complete catalog reason sentences without duplicating their own reason label',()=>{const now=Date.now(),notice={revision:1,plannedAtMs:now-60000,effectiveAtMs:now+60000,reason:'Grund dafür ist eine technische Störung'},view=render(<OutputComposition banner={null} serviceDelay={notice}><div/></OutputComposition>);expect(view.container.querySelector('.service-delay-reason')?.textContent).toBe(notice.reason);view.rerender(<OutputComposition banner={null} serviceDelay={{...notice,revision:2,reason:'Nähere Informationen folgen in Kürze'}}><div/></OutputComposition>);expect(view.container.querySelector('.service-delay-reason')?.textContent).toBe('Nähere Informationen folgen in Kürze')});

it('puts the reason directly after the visitor message and keeps the German/English phase across revisions',()=>{vi.useFakeTimers();vi.setSystemTime(100000);const n={revision:1,plannedAtMs:90000,effectiveAtMs:90000,cycleStartedAtMs:100000,reason:'Technische Störung',reasonEn:'Technical issue'};const view=render(<OutputComposition banner={null} serviceDelay={n}><video data-testid="same"/></OutputComposition>);const video=screen.getByTestId('same');expect(view.container.querySelector('.service-delay-message')).toHaveTextContent(/Geduld\. Technische Störung/);act(()=>vi.advanceTimersByTime(60000));expect(view.container.querySelector('.service-delay-layer')).toHaveAttribute('lang','en');expect(view.container.querySelector('.service-delay-message')).toHaveTextContent(/Technical issue/);view.rerender(<OutputComposition banner={null} serviceDelay={{...n,revision:2}}><video data-testid="same"/></OutputComposition>);expect(view.container.querySelector('.service-delay-layer')).toHaveAttribute('lang','en');act(()=>vi.advanceTimersByTime(25000));expect(view.container.querySelector('.service-delay-layer')).toHaveAttribute('lang','de');expect(screen.getByTestId('same')).toBe(video);cleanup();vi.useRealTimers()});
