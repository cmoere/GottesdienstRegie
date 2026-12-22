import {act,cleanup,fireEvent,render,screen} from '@testing-library/react';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {SermonTranscriptDialog} from './SermonTranscript';
import {usePreferences} from './preferences';

beforeEach(()=>{usePreferences.setState({language:'de',germanRegion:null})});
afterEach(()=>{cleanup();delete (window as {desktop?:unknown}).desktop;vi.unstubAllGlobals()});
function install(state:'missing'|'ready',extra:Record<string,unknown>={}){
 const api={status:vi.fn(async()=>({state,downloadedBytes:0,totalBytes:252000000,busy:false})),download:vi.fn(async()=>({state:'ready',downloadedBytes:1,totalBytes:1,busy:false})),cancelDownload:vi.fn(async()=>true),remove:vi.fn(),
  pick:vi.fn(async()=>({name:'2026-12-20 Predigt.webm',bytes:new Uint8Array([1,2,3])})),run:vi.fn(async()=>[{start:0,end:2,text:'Liebe Gemeinde,'},{start:2.1,end:3,text:'Amen.'}]),cancel:vi.fn(async()=>true),save:vi.fn(async()=>'/x/Predigt.srt'),
  onProgress:vi.fn(()=>()=>{}),onDownloadProgress:vi.fn(()=>()=>{}),...extra};
 (window as {desktop?:unknown}).desktop={sermonTranscript:api};return api;
}
it('loads the speech model on request',async()=>{
 const api=install('missing');await act(async()=>{render(<SermonTranscriptDialog close={()=>{}}/>)});
 expect(screen.getByText(/einmalig ein Sprachmodell/)).toBeTruthy();
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Sprachmodell laden'}))});
 expect(api.download).toHaveBeenCalled();expect(screen.getByRole('button',{name:'Aufnahme wählen und Abschrift erstellen'})).toBeTruthy();
});
it('decodes the chosen recording, shows the editable text and saves subtitles',async()=>{
 vi.stubGlobal('OfflineAudioContext',class{decodeAudioData(){return Promise.resolve({numberOfChannels:2,getChannelData:()=>new Float32Array(16000)})}});
 const api=install('ready');await act(async()=>{render(<SermonTranscriptDialog close={()=>{}}/>)});
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Aufnahme wählen und Abschrift erstellen'}))});
 expect(api.run).toHaveBeenCalledWith(expect.any(Float32Array));
 expect((screen.getByRole('textbox',{name:'Abschrift'}) as HTMLTextAreaElement).value).toBe('Liebe Gemeinde, Amen.');
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Als Untertitel speichern'}))});
 expect(api.save).toHaveBeenCalledWith(expect.objectContaining({format:'srt',name:'2026-12-20 Predigt.webm',text:expect.stringContaining('00:00:00,000 --> 00:00:02,000')}));
 expect(screen.getByText('Gespeichert.')).toBeTruthy();
});
it('explains why it does not run during ON AIR',async()=>{
 vi.stubGlobal('OfflineAudioContext',class{decodeAudioData(){return Promise.resolve({numberOfChannels:1,getChannelData:()=>new Float32Array(16000)})}});
 install('ready',{run:vi.fn(async()=>{throw Error("Error invoking remote method 'sermon-transcript:run': Error: TRANSCRIPT_ON_AIR")})});
 await act(async()=>{render(<SermonTranscriptDialog close={()=>{}}/>)});
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Aufnahme wählen und Abschrift erstellen'}))});
 expect(screen.getByRole('alert').textContent).toMatch(/Während ON AIR/);
});
