import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {act,cleanup,render,screen} from '@testing-library/react';
import {LiveSlideProgress,publishLiveSlideSchedule,pauseLiveSlideSchedule,clearLiveSlideSchedule} from './LiveSlideProgress';
import {usePresentation} from './store';
const saved=usePresentation.getState();
beforeEach(()=>{vi.useFakeTimers();vi.setSystemTime(1000);usePresentation.setState({onAir:true,liveItemId:'i',liveSlideId:'s',liveTransitionRevision:1});clearLiveSlideSchedule()});
afterEach(()=>{cleanup();clearLiveSlideSchedule();usePresentation.setState(saved,true);vi.useRealTimers()});
it('shows the actual scheduler deadline, retains paused progress and rejects stale takes',()=>{
 publishLiveSlideSchedule({itemId:'i',slideId:'s',revision:1,startedAtMs:1000,dueAtMs:11000,totalMs:10000});
 render(<LiveSlideProgress/>);expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow','100');
 act(()=>vi.advanceTimersByTime(5000));expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow','50');
 act(()=>pauseLiveSlideSchedule());act(()=>vi.advanceTimersByTime(20000));expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow','50');
 act(()=>usePresentation.setState({liveTransitionRevision:2}));expect(screen.queryByRole('progressbar')).toBeNull();
});
it('does not invent a timer for manual/OFF AIR or a covered quick screen',()=>{
 const view=render(<LiveSlideProgress/>);expect(screen.queryByRole('progressbar')).toBeNull();
 act(()=>publishLiveSlideSchedule({itemId:'i',slideId:'s',revision:1,startedAtMs:1000,dueAtMs:11000,totalMs:10000}));
 expect(screen.getByRole('progressbar')).toBeVisible();view.rerender(<LiveSlideProgress hidden/>);expect(screen.queryByRole('progressbar')).toBeNull();
 view.rerender(<LiveSlideProgress/>);act(()=>usePresentation.setState({onAir:false}));expect(screen.queryByRole('progressbar')).toBeNull();
});
