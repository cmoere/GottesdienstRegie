import {afterEach,expect,it} from 'vitest';
import {act,cleanup,render,screen} from '@testing-library/react';
import {SystemMuteNotice} from './OfflineNotice';
import {usePreferences} from './preferences';
afterEach(()=>{cleanup();delete (window as {desktop?:unknown}).desktop});
it('warns while the PC is muted or at zero volume and hides when sound is back',async()=>{
 let push:(state:{muted:boolean;volume:number|null;supported:boolean})=>void=()=>{};
 (window as {desktop?:unknown}).desktop={systemAudio:{state:async()=>({muted:true,volume:40,supported:true}),onState:(callback:typeof push)=>{push=callback;return()=>{}}}};
 usePreferences.setState({language:'de',germanRegion:null});
 render(<SystemMuteNotice/>);
 expect(await screen.findByText('PC ist stummgeschaltet')).toBeInTheDocument();
 act(()=>push({muted:false,volume:0,supported:true}));expect(screen.getByText('PC-Lautstärke ist auf 0')).toBeInTheDocument();
 act(()=>push({muted:false,volume:3,supported:true}));expect(screen.getByRole('alert')).toHaveAttribute('data-level','critical');expect(screen.getByText('PC-Lautstärke nur 3 % – im Saal kaum hörbar')).toBeInTheDocument();
 act(()=>push({muted:false,volume:7,supported:true}));expect(screen.getByRole('alert')).toHaveAttribute('data-level','warning');
 act(()=>push({muted:false,volume:60,supported:true}));expect(screen.getByRole('status')).toHaveAttribute('data-level','hint');expect(screen.getByText('PC-Lautstärke 60 % – empfohlen sind 90–100 %')).toBeInTheDocument();
 act(()=>push({muted:false,volume:95,supported:true}));expect(screen.queryByRole('status')).toBeNull();expect(screen.queryByRole('alert')).toBeNull();
});
