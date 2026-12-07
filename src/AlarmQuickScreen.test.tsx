import {cleanup,render,screen} from '@testing-library/react';import {afterEach,expect,it} from 'vitest';
import {AlarmQuickScreen} from './AlarmQuickScreen';import {fireAlarmQuickScreen,amokAlarmQuickScreen} from './preferences';
import {isAlarmQuickScreen,quickOverridesRoomNotice,applyQuickScreen} from './quickScreenUi';
afterEach(cleanup);
it('shows the fire alarm in red and switches to English every eight seconds',()=>{
 const view=render(<AlarmQuickScreen quick={{...fireAlarmQuickScreen,activatedAtMs:0}} now={1000}/>);
 expect(screen.getByRole('alert')).toHaveClass('alarm-fire');expect(screen.getByRole('heading')).toHaveTextContent('FEUERALARM');
 view.rerender(<AlarmQuickScreen quick={{...fireAlarmQuickScreen,activatedAtMs:0}} now={9000}/>);expect(screen.getByRole('heading')).toHaveTextContent('FIRE ALARM');
});
it('shows the lockdown alarm in dark blue with yellow and overrides the room notice',async()=>{
 render(<AlarmQuickScreen quick={amokAlarmQuickScreen} staticPreview/>);expect(screen.getByRole('alert')).toHaveClass('alarm-amok');expect(screen.getByRole('heading')).toHaveTextContent('AMOKALARM');
 expect(isAlarmQuickScreen(amokAlarmQuickScreen)).toBe(true);expect(quickOverridesRoomNotice(fireAlarmQuickScreen)).toBe(true);
 let shown:any=null;await applyQuickScreen(fireAlarmQuickScreen,{onAir:true,openBible:()=>{},setQuick:value=>{shown=value},sendQuick:async()=>{},now:()=>5000});expect(shown.activatedAtMs).toBe(5000);
});
