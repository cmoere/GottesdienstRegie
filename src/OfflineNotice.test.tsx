import {act,cleanup,fireEvent,render,screen} from '@testing-library/react';import {afterEach,expect,it,vi} from 'vitest';import {OfflineNotice} from './OfflineNotice';
afterEach(()=>{cleanup();vi.restoreAllMocks()});
const set=(value:boolean)=>{vi.spyOn(navigator,'onLine','get').mockReturnValue(value);act(()=>{dispatchEvent(new Event(value?'online':'offline'))})};
it('shows a dismissible notice while offline and brings it back after the next drop',()=>{
 set(true);render(<OfflineNotice/>);expect(screen.queryByText('Keine Internetverbindung')).toBeNull();
 set(false);expect(screen.getByText('Keine Internetverbindung')).toBeVisible();
 fireEvent.click(screen.getByRole('button',{name:'Hinweis schließen'}));expect(screen.queryByText('Keine Internetverbindung')).toBeNull();
 set(true);set(false);expect(screen.getByText('Keine Internetverbindung')).toBeVisible();
});
