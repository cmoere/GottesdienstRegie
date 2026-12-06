import {act,cleanup,fireEvent,render,screen} from '@testing-library/react';import {afterEach,expect,it,vi} from 'vitest';
import {SermonRecordingSettings} from './SermonRecordingSettings';
const base={settings:{enabled:true,folder:'/x',destination:'both' as const,target:'youtube' as const,repository:'a/b',audioDeviceId:''},recording:false,pending:0};
afterEach(()=>{cleanup();delete window.desktop});
async function show(status:any,extra:any={}){const api={status:vi.fn(async()=>status),configure:vi.fn(async(s:any)=>({...status,settings:s})),chooseFolder:vi.fn(),youtubeImport:vi.fn(async()=>({...status,youtube:{client:true,connected:false}})),youtubeConnect:vi.fn(async()=>({...status,youtube:{client:true,connected:true}})),...extra};window.desktop={sermonRecording:api} as any;await act(async()=>{render(<SermonRecordingSettings/>)});return api}
it('guides through loading the Google file and the one-time YouTube sign-in',async()=>{
 const api=await show({...base,youtube:{client:false,connected:false}});expect(screen.getByText('YouTube ist noch nicht verbunden.')).toBeTruthy();
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Google-Zugangsdatei laden'}))});expect(api.youtubeImport).toHaveBeenCalled();
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Mit YouTube verbinden'}))});expect(api.youtubeConnect).toHaveBeenCalled();
 expect(screen.getByText(/YouTube ist verbunden/)).toBeTruthy();expect(screen.queryByPlaceholderText('owner/repository')).toBeNull();
});
it('shows the repository only for the GitHub target and reports failed sign-ins',async()=>{
 await show({...base,settings:{...base.settings,target:'github'}});expect(screen.getByPlaceholderText('owner/repository')).toBeTruthy();cleanup();
 await show({...base,youtube:{client:true,connected:false}},{youtubeConnect:vi.fn(async()=>{throw Error('YOUTUBE_CONSENT_DENIED')})});
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Mit YouTube verbinden'}))});expect(screen.getByRole('alert').textContent).toContain('YOUTUBE_CONSENT_DENIED');
});
it('switches the destination between PC, YouTube and both and hides the cloud settings for PC only',async()=>{
 const api=await show({...base,youtube:{client:true,connected:true}});
 const radios=screen.getAllByRole('radio');expect(radios.map(r=>r.textContent)).toEqual(['PC','YouTube','Beides']);expect(screen.getByRole('radio',{name:'Beides'}).getAttribute('aria-checked')).toBe('true');
 await act(async()=>{fireEvent.click(screen.getByRole('radio',{name:'PC'}))});expect(api.configure).toHaveBeenLastCalledWith(expect.objectContaining({destination:'local'}));
 expect(screen.queryByText(/YouTube ist verbunden/)).toBeNull();expect(screen.getByText('Die Aufnahme bleibt nur auf diesem PC.')).toBeTruthy();
 await act(async()=>{fireEvent.click(screen.getByRole('radio',{name:'YouTube'}))});expect(api.configure).toHaveBeenLastCalledWith(expect.objectContaining({destination:'cloud'}));expect(screen.getByText(/YouTube ist verbunden/)).toBeTruthy();
});

