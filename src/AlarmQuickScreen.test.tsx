import {cleanup,render,screen} from '@testing-library/react';import {afterEach,expect,it} from 'vitest';
import {AlarmQuickScreen} from './AlarmQuickScreen';import {fireAlarmQuickScreen,amokAlarmQuickScreen} from './preferences';
import {isAlarmQuickScreen,quickOverridesRoomNotice,applyQuickScreen} from './quickScreenUi';
afterEach(cleanup);
it('shows the fire alarm as green evacuation screen with steps and switches to English every eight seconds',()=>{
 const view=render(<AlarmQuickScreen quick={{...fireAlarmQuickScreen,activatedAtMs:0}} now={1000}/>);
 expect(screen.getByRole('alert')).toHaveClass('alarm-fire');expect(screen.getByRole('heading')).toHaveTextContent('Bitte verlassen Sie jetzt das Gebäude');expect(screen.getByText('Feueralarm · Räumung')).toBeInTheDocument();expect(screen.getAllByRole('listitem')).toHaveLength(5);expect(screen.getByText('Aufzüge nicht benutzen')).toBeInTheDocument();
 view.rerender(<AlarmQuickScreen quick={{...fireAlarmQuickScreen,activatedAtMs:0}} now={9000}/>);expect(screen.getByRole('heading')).toHaveTextContent('Please leave the building now');expect(screen.getByText('Fire alarm · Evacuation')).toBeInTheDocument();
});
it('shows the threat alarm dark and calm in plain words and overrides the room notice',async()=>{
 render(<AlarmQuickScreen quick={amokAlarmQuickScreen} staticPreview/>);expect(screen.getByRole('alert')).toHaveClass('alarm-amok');expect(screen.getByRole('heading')).toHaveTextContent('Bleiben Sie im Raum. Die Polizei ist alarmiert.');expect(screen.getByText('Sicherheitslage')).toBeInTheDocument();expect(screen.getByText('Polizei 110')).toBeInTheDocument();
 expect(isAlarmQuickScreen(amokAlarmQuickScreen)).toBe(true);expect(quickOverridesRoomNotice(fireAlarmQuickScreen)).toBe(true);
 let shown:any=null;await applyQuickScreen(fireAlarmQuickScreen,{onAir:true,openBible:()=>{},setQuick:value=>{shown=value},sendQuick:async()=>{},now:()=>5000});expect(shown.activatedAtMs).toBe(5000);
});

import {migratePreferencesForV84} from './preferences';
it('upgrades saved alarm screens that still carry the former default texts and keeps own texts',()=>{
 const old={...fireAlarmQuickScreen,text:'FEUERALARM\nBitte verlassen Sie das Gebäude ruhig über die gekennzeichneten Notausgänge. Folgen Sie den Anweisungen der Ordner.',background:'#c8102e'};
 const own={...amokAlarmQuickScreen,text:'Eigener Text'};
 const migrated=migratePreferencesForV84({quickScreens:[old,own]}) as any;
 expect(migrated.quickScreens[0]).toMatchObject({text:fireAlarmQuickScreen.text,background:'#00804a'});
 expect(migrated.quickScreens[1].text).toBe('Eigener Text');
});
