import {act,cleanup,render,screen} from '@testing-library/react';import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {SermonRecorder,SermonRecordingIndicator,useSermonRecordingState} from './SermonRecorder';import {useSermonSession} from './sermonRecording';import {usePresentation} from './store';
class FakeRecorder{static instances:FakeRecorder[]=[];state='inactive';ondataavailable?:(event:{data:Blob})=>void;onstop?:()=>void;constructor(public stream:MediaStream,public options:MediaRecorderOptions){FakeRecorder.instances.push(this)}static isTypeSupported(){return true}start(){this.state='recording'}stop(){this.state='inactive';this.onstop?.()}}
const track=(kind:string)=>({kind,stop:vi.fn()});
let api:any;
beforeEach(()=>{FakeRecorder.instances=[];(globalThis as any).MediaRecorder=FakeRecorder;(globalThis as any).MediaStream=class{constructor(public tracks:any[]){}getTracks(){return this.tracks}};
 Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:vi.fn(async(c:any)=>({getVideoTracks:()=>c.video?[track('video')]:[],getAudioTracks:()=>c.audio?[track('audio')]:[],getTracks:()=>[track(c.video?'video':'audio')]}))}});
 api={status:vi.fn(async()=>({settings:{enabled:true,folder:'/x',destination:'both',target:'youtube',repository:'a/b',audioDeviceId:'mic-1'},recording:false,pending:0})),source:vi.fn(async()=>'window:1'),begin:vi.fn(async()=>({file:'/x/a.webm'})),append:vi.fn(async()=>({full:false})),finish:vi.fn(async()=>({file:'/x/a.webm'}))};
 window.desktop={sermonRecording:api} as any;usePresentation.getState().newDocument('P','2026-12-06');useSermonSession.getState().reset();useSermonRecordingState.setState({recording:false,error:undefined});act(()=>usePresentation.getState().setOnAir(true))});
afterEach(()=>{cleanup();act(()=>usePresentation.getState().setOnAir(false));delete window.desktop});
it('records PC audio and the MAIN picture while the sermon runs and finishes the file at the end',async()=>{
 render(<><SermonRecorder canSync/><SermonRecordingIndicator/></>);await act(async()=>{useSermonSession.getState().start(1000);await new Promise(resolve=>setTimeout(resolve,0))});
 expect(api.begin).toHaveBeenCalledWith({date:'2026-12-06',title:usePresentation.getState().title,container:'mp4',startedAtMs:1000});const recorder=FakeRecorder.instances[0];
 expect(recorder.options.mimeType).toContain('video/mp4');expect((recorder.stream as any).tracks.map((t:any)=>t.kind)).toEqual(['video','audio']);
 const audioCall=(navigator.mediaDevices.getUserMedia as any).mock.calls.find((c:any)=>c[0].audio)[0];expect(audioCall.audio.deviceId).toEqual({exact:'mic-1'});expect(audioCall.audio.echoCancellation).toBe(false);
 expect(screen.getByRole('status').textContent).toContain('Predigtaufnahme läuft');
 await act(async()=>{recorder.ondataavailable!({data:{size:2,arrayBuffer:async()=>new Uint8Array([1,2]).buffer} as unknown as Blob});await new Promise(resolve=>setTimeout(resolve,0))});expect(api.append).toHaveBeenCalledTimes(1);
 await act(async()=>{useSermonSession.getState().end(5000);await new Promise(resolve=>setTimeout(resolve,0))});expect(api.finish).toHaveBeenCalledTimes(1);expect(useSermonRecordingState.getState().recording).toBe(false);
});
it('does not record in test operation or when recording is disabled',async()=>{
 const view=render(<SermonRecorder canSync={false}/>);await act(async()=>{useSermonSession.getState().start(1000);await new Promise(resolve=>setTimeout(resolve,0))});expect(api.begin).not.toHaveBeenCalled();
 useSermonSession.getState().reset();api.status.mockResolvedValue({settings:{enabled:false,folder:'/x',destination:'both',target:'youtube',repository:'a/b',audioDeviceId:''},recording:false,pending:0});view.rerender(<SermonRecorder canSync/>);
 await act(async()=>{useSermonSession.getState().start(2000);await new Promise(resolve=>setTimeout(resolve,0))});expect(api.begin).not.toHaveBeenCalled();
});
it('records audio only when MAIN is not available',async()=>{
 api.source.mockResolvedValue(null);render(<SermonRecorder canSync/>);await act(async()=>{useSermonSession.getState().start(1000);await new Promise(resolve=>setTimeout(resolve,0))});
 expect(FakeRecorder.instances[0].options.mimeType).toContain('audio/mp4');
});

it('falls back to WebM with a .webm name where MP4 recording is not supported',async()=>{
 const original=FakeRecorder.isTypeSupported;FakeRecorder.isTypeSupported=((type:string)=>type.includes('webm')) as any;
 try{render(<SermonRecorder canSync/>);act(()=>usePresentation.getState().setOnAir(true));await act(async()=>{useSermonSession.getState().start(3000);await new Promise(resolve=>setTimeout(resolve,0))});
 expect(api.begin).toHaveBeenLastCalledWith(expect.objectContaining({container:'webm'}));expect(FakeRecorder.instances.at(-1)!.options.mimeType).toContain('webm')}finally{FakeRecorder.isTypeSupported=original}
});
import {sermonVideoBitrate} from './SermonRecorder';
it('records in 4K by default, Full HD on request and stays below the GitHub limit',()=>{
 expect(sermonVideoBitrate({destination:'both',target:'youtube'})).toBe(12_000_000);
 expect(sermonVideoBitrate({quality:'fullhd',destination:'local',target:'github'})).toBe(6_000_000);
 expect(sermonVideoBitrate({destination:'cloud',target:'github'})).toBe(3_300_000);
});
it('records the MAIN picture with the sound the computer plays (loopback) when screen capture is armed',async()=>{
 const display={getVideoTracks:()=>[{kind:'video',stop:vi.fn(),getSettings:()=>({width:3840,height:2160})}],getAudioTracks:()=>[{kind:'audio',label:'system',stop:vi.fn()}],getTracks:()=>[]};
 (navigator.mediaDevices as any).getDisplayMedia=vi.fn(async()=>display);api.armCapture=vi.fn(async()=>true);
 render(<SermonRecorder canSync/>);await act(async()=>{useSermonSession.getState().start(1000);await new Promise(resolve=>setTimeout(resolve,0))});
 expect(api.armCapture).toHaveBeenCalled();expect((navigator.mediaDevices as any).getDisplayMedia).toHaveBeenCalledWith(expect.objectContaining({audio:true}));
 expect(api.source).not.toHaveBeenCalled();expect(useSermonRecordingState.getState().info).toMatchObject({systemAudio:true,microphone:true,width:3840,upscaled:false});
});
