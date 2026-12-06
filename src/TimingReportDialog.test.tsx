import {cleanup,fireEvent,render,screen} from '@testing-library/react';import {afterEach,expect,it} from 'vitest';
import {TimingReportDialog} from './TimingReportDialog';import {useTimingReport} from './SlideTimingRecorder';
afterEach(()=>{cleanup();useTimingReport.setState({rows:[],dismissed:true})});
it('lists planned against actual time with colored deviations and a total, and closes on request',()=>{
 useTimingReport.setState({rows:[{itemId:'a',title:'Predigt',plannedMs:900000,actualMs:1080000},{itemId:'b',title:'Lied',plannedMs:240000,actualMs:150000},{itemId:'c',title:'Segen',plannedMs:60000,actualMs:90000}],dismissed:false});
 render(<TimingReportDialog/>);expect(screen.getByRole('heading',{name:'Zeitauswertung'})).toBeTruthy();
 const tones=[...document.querySelectorAll('.timing-report-deviation span')].map(span=>[span.textContent,(span as HTMLElement).dataset.tone]);
 expect(tones).toEqual([['+3:00','late'],['-1:30','early'],['+0:30','on-time'],['+2:00','late']]);
 expect(screen.getByText('Gesamt')).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Schließen'}));expect(useTimingReport.getState().dismissed).toBe(true);
});
