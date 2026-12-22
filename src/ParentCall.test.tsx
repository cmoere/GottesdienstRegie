import {act,cleanup,fireEvent,render,screen} from '@testing-library/react';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {ParentCallButton,ParentCallOverlay} from './ParentCall';
import {usePreferences} from './preferences';

beforeEach(()=>{usePreferences.setState({language:'de',germanRegion:null});localStorage.clear()});
afterEach(()=>{cleanup();delete (window as {desktop?:unknown}).desktop});
it('shows a parent call on MAIN, remembers it and hides it again',async()=>{
 const sendParentCall=vi.fn(async()=>true);(window as {desktop?:unknown}).desktop={sendParentCall};
 render(<ParentCallButton/>);
 fireEvent.click(screen.getByRole('button',{name:'Elternruf'}));
 fireEvent.change(screen.getByRole('textbox',{name:'Nummer oder Name'}),{target:{value:'  17  '}});
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Einblenden'}))});
 expect(sendParentCall).toHaveBeenCalledWith(expect.objectContaining({text:'17'}));
 const call=(sendParentCall.mock.calls[0] as unknown[])[0] as {shownAtMs:number;untilMs:number};expect(call.untilMs-call.shownAtMs).toBe(5*60_000);
 expect(screen.getByRole('status').textContent).toContain('17');
 expect(JSON.parse(localStorage.getItem('gottesdienstregie.parent-call.recent.v1')??'[]')).toContain('17');
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Ausblenden'}))});
 expect(sendParentCall).toHaveBeenLastCalledWith(null);
});
it('renders the overlay only while the call is valid',()=>{
 const now=Date.now();
 const {rerender}=render(<ParentCallOverlay value={{revision:1,text:'Emma',shownAtMs:now,untilMs:now+60_000}}/>);
 expect(screen.getByText('Emma')).toBeTruthy();
 rerender(<ParentCallOverlay value={{revision:2,text:'Emma',shownAtMs:now-120_000,untilMs:now-60_000}}/>);
 expect(screen.queryByText('Emma')).toBeNull();
});
