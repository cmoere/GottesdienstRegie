import {cleanup,render,screen} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {BackgroundAudioController} from './BackgroundAudioController';
import {AssignedAudioPopover} from './AssignedAudioPopover';
import {BackgroundAudioPanel,defaultBackgroundAudio} from './BackgroundAudioPanel';
const radio={assetId:'radio:ffn',name:'radio ffn',url:'https://example.test/radio'};
const file={assetId:'file:song',name:'Song',url:'file:///song.mp3'};
const playback={active:true,paused:false,muted:false,track:radio,currentTime:0,duration:0,volume:70,sourceKey:''};
vi.mock('./BackgroundAudioEngine',()=>({backgroundAudioEngine:{snapshot:()=>playback,stop:vi.fn(),next:vi.fn(),reload:vi.fn()}}));
afterEach(cleanup);
it('hides time, track navigation and stop for a radio stream but offers reload and volume',()=>{
 render(<BackgroundAudioController/>);
 expect(screen.queryByText('0:00 / 0:00')).toBeNull();expect(screen.queryByTitle('Nächster Titel')).toBeNull();
 expect(screen.queryByTitle('Stoppen')).toBeNull();expect(screen.getByTitle('Sender neu laden')).toBeVisible();expect(screen.getByRole('slider')).toBeVisible();
});
it('retains playlist timing and navigation for a file',()=>{
 playback.track=file;playback.duration=180;
 render(<BackgroundAudioController/>);expect(screen.getByText('0:00 / 3:00')).toBeVisible();expect(screen.getByTitle('Stoppen')).toBeVisible();expect(screen.getByTitle('Nächster Titel')).toBeVisible();
 playback.track=radio;playback.duration=0;
});
it('omits shuffle in the radio-only popover and full editor',()=>{
 const config=defaultBackgroundAudio([radio]);
 const view=render(<AssignedAudioPopover config={config} onChange={()=>{}} onClose={()=>{}} onAdd={()=>{}}/>);
 expect(screen.queryByLabelText('Zufällige Reihenfolge')).toBeNull();view.unmount();
 render(<BackgroundAudioPanel title="Vorprogramm" targetId="pre" targetType="section" value={config} onClose={()=>{}} onChange={()=>{}}/>);
 expect(screen.queryByLabelText('Zufällige Reihenfolge')).toBeNull();
});
