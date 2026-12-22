import {afterEach,expect,it} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {EditorModeControl} from './EditorModeControl';
import {usePresentation} from './store';
import {usePreferences} from './preferences';
afterEach(cleanup);
it('is a Proclaim-like switch between Bearbeiten and Vorschau that changes only the editor mode',()=>{
 usePreferences.setState({language:'de',germanRegion:null});usePresentation.setState({mode:'edit',onAir:true,liveItemId:'live-item',liveSlideId:'live-slide'});render(<EditorModeControl/>);
 const toggle=screen.getByRole('switch',{name:'Vorschau'});expect(toggle).toHaveAttribute('aria-checked','false');
 expect(screen.getByRole('button',{name:'Bearbeiten'})).toHaveAttribute('aria-pressed','true');
 fireEvent.click(toggle);expect(usePresentation.getState()).toMatchObject({mode:'preview',onAir:true,liveItemId:'live-item',liveSlideId:'live-slide'});expect(toggle).toHaveAttribute('aria-checked','true');
 fireEvent.click(toggle);expect(usePresentation.getState().mode).toBe('edit');
 fireEvent.click(screen.getByRole('button',{name:'Vorschau'}));expect(usePresentation.getState().mode).toBe('preview');
 fireEvent.keyDown(toggle,{key:'ArrowLeft'});expect(usePresentation.getState().mode).toBe('edit');
 fireEvent.keyDown(toggle,{key:'End'});expect(usePresentation.getState().mode).toBe('preview');
 expect(usePresentation.getState()).toMatchObject({liveItemId:'live-item',liveSlideId:'live-slide'});
});
