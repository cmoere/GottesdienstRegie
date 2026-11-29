import {cleanup,render,screen,fireEvent} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {AssignedAudioPopover} from './AssignedAudioPopover';
import {defaultBackgroundAudio} from './BackgroundAudioPanel';
vi.mock('./i18n',()=>({useI18n:()=>({tx:(text:string)=>text})}));
afterEach(cleanup);
it('shows full station names in a labeled, anchored dialog and closes on Escape',()=>{
 const close=vi.fn(),name='radio ffn – Radio für Niedersachsen mit einem langen Sendernamen';
 render(<AssignedAudioPopover config={defaultBackgroundAudio([{assetId:'radio:ffn',name,url:'https://player.ffn.de/radioffn.mp3',artist:'Online-Radio'}])} position={{x:window.innerWidth-20,y:window.innerHeight-20}} onChange={()=>{}} onAdd={()=>{}} onClose={close}/>);
 const dialog=screen.getByRole('dialog',{name:'Hintergrund-Audio'});
 expect(dialog.textContent).toContain(name);
 expect(parseFloat(dialog.style.left)).toBeLessThan(window.innerWidth-300);
 fireEvent.keyDown(window,{key:'Escape'});expect(close).toHaveBeenCalledOnce();
});
