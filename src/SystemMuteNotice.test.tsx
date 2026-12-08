import {afterEach,expect,it} from 'vitest';
import {act,cleanup,render,screen} from '@testing-library/react';
import {SystemMuteNotice} from './OfflineNotice';
afterEach(()=>{cleanup();delete (window as {desktop?:unknown}).desktop});
it('warns while the PC is muted or at zero volume and hides when sound is back',async()=>{
 let push:(state:{muted:boolean;volume:number|null;supported:boolean})=>void=()=>{};
 (window as {desktop?:unknown}).desktop={systemAudio:{state:async()=>({muted:true,volume:40,supported:true}),onState:(callback:typeof push)=>{push=callback;return()=>{}}}};
 render(<SystemMuteNotice/>);
 expect(await screen.findByText('PC ist stummgeschaltet')).toBeInTheDocument();
 act(()=>push({muted:false,volume:0,supported:true}));expect(screen.getByText('PC-Lautstärke ist auf 0')).toBeInTheDocument();
 act(()=>push({muted:false,volume:30,supported:true}));expect(screen.queryByRole('status')).toBeNull();
});
