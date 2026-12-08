import {act,cleanup,render} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {SharedSettingsBridge} from './SharedSettingsBridge';
import {usePreferences} from './preferences';
import {useMidiSettings} from './midi/midiModel';
afterEach(()=>{cleanup();delete (window as {desktop?:unknown}).desktop;vi.useRealTimers()});
it('applies quick screens, text defaults and MIDI keys from the other PCs and publishes local changes',async()=>{
 vi.useFakeTimers();let push:(entry:{section:string;value:unknown})=>void=()=>{};const publish=vi.fn(async()=>true);
 (window as {desktop?:unknown}).desktop={sharedSettings:{get:async()=>({slideDefaults:{defaultFontSize:90,defaultFontWeight:700,defaultFontStyle:'normal',defaultFont:'Inter'}}),publish,onApply:(callback:typeof push)=>{push=callback;return()=>{}}}};
 render(<SharedSettingsBridge/>);await act(async()=>{await Promise.resolve();await Promise.resolve()});
 expect(usePreferences.getState().defaultFontSize).toBe(90);
 act(()=>push({section:'midiMappings',value:[{id:'m1',action:'next',message:{type:'note',channel:1,number:60}},{id:'bad',action:'delete'}]}));
 expect(useMidiSettings.getState().mappings).toEqual([{id:'m1',action:'next',message:{type:'note',channel:1,number:60}}]);
 expect(publish).not.toHaveBeenCalled();
 act(()=>usePreferences.setState({defaultFontSize:64}));await act(async()=>{await vi.advanceTimersByTimeAsync(1600)});
 expect(publish).toHaveBeenCalledWith('slideDefaults',expect.objectContaining({defaultFontSize:64}));
});
