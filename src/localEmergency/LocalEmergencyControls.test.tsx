import {afterEach,beforeEach,it,expect,vi} from 'vitest';
import {cleanup,render,screen,fireEvent,waitFor,act} from '@testing-library/react';
import {LocalEmergencyEntry,LocalEmergencyBanner} from './LocalEmergencyControls';
import {usePreferences} from '../preferences';
import type {AuthSession} from '../auth';
const prefs=usePreferences.getState();
const session={user:{uid:'local-emergency'},permissions:['presentationView','presentationEdit'],expiresAt:Date.now()+60_000,localEmergency:{startedAt:Date.now(),grantExpiresAt:Date.now()+7*86400_000}} as AuthSession;
beforeEach(()=>usePreferences.setState({language:'de',germanRegion:null}));afterEach(()=>{cleanup();vi.useRealTimers();usePreferences.setState(prefs,true)});
it('offers local access only with a grant and sends no renderer-authored identity or permissions',async()=>{
 const startLocal=vi.fn(async()=>session),entered=vi.fn();
 render(<LocalEmergencyEntry auth={{localStatus:async()=>({available:true,expiresAt:session.localEmergency!.grantExpiresAt}),startLocal} as any} accepted onEntered={entered}/>);
 const button=await screen.findByRole('button',{name:'Lokal weiterarbeiten'});await waitFor(()=>expect(button).toBeEnabled());fireEvent.click(button);
 await waitFor(()=>expect(entered).toHaveBeenCalledWith(session));expect(startLocal).toHaveBeenCalledWith();
});
it('explains a missing grant and hides the unsupported browser path',async()=>{
 const view=render(<LocalEmergencyEntry auth={{localStatus:async()=>({available:false}),startLocal:async()=>session} as any} accepted onEntered={()=>{}}/>);
 await screen.findByText(/erfolgreichen 2FA-Anmeldung/);expect(screen.getByRole('button',{name:'Lokal weiterarbeiten'})).toBeDisabled();
 view.rerender(<LocalEmergencyEntry auth={{} as any} accepted onEntered={()=>{}}/>);expect(screen.queryByRole('button',{name:'Lokal weiterarbeiten'})).toBeNull();
});
it('keeps save and stop available after expiry and presents an explicit warning',async()=>{
 vi.useFakeTimers();const save=vi.fn(),stop=vi.fn();render(<LocalEmergencyBanner session={{...session,expiresAt:Date.now()+1000}} onSave={save} onStop={stop} onLeave={()=>{}}/>);
 await act(async()=>{await vi.advanceTimersByTimeAsync(1500)});expect(screen.getByRole('alert')).toHaveTextContent('abgelaufen');
 fireEvent.click(screen.getByRole('button',{name:'Lokal speichern'}));fireEvent.click(screen.getByRole('button',{name:'Ausgabe beenden'}));expect(save).toHaveBeenCalledOnce();expect(stop).toHaveBeenCalledOnce();
});
it('does not offer editing rights to a read-only local operator',()=>{
 render(<LocalEmergencyBanner session={{...session,permissions:['presentationView']}} onSave={()=>{}} onStop={()=>{}} onLeave={()=>{}}/>);
 expect(screen.getByRole('button',{name:'Lokal speichern'})).toBeDisabled();
});
