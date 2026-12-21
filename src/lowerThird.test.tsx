import {act,cleanup,render,screen} from '@testing-library/react';import {afterEach,expect,it,vi} from 'vitest';
import {createServiceItem} from './store';
import {LowerThirdOverlay,lowerThirdFor} from './lowerThird';
afterEach(()=>{cleanup();vi.useRealTimers()});
it('shows own lower thirds first, else song and Bible details, only on the first slide',()=>{
 const talk=createServiceItem('content',{title:'Predigt',metadata:{lowerThirdTitle:'Pastorin Anna Beispiel',lowerThirdSubtitle:'Predigt'}});
 talk.slides=[{...talk.slides[0],id:'a'},{...talk.slides[0],id:'b'}];
 expect(lowerThirdFor(talk,{id:'a'},undefined,1000)).toEqual({title:'Pastorin Anna Beispiel',subtitle:'Predigt',untilMs:9000});
 expect(lowerThirdFor(talk,{id:'b'},undefined,1000)).toBeUndefined();
 const song=createServiceItem('song',{title:'Großer Gott',metadata:{author:'Ignaz Franz'}});
 expect(lowerThirdFor(song,song.slides[0],{enabled:true,songs:true,bible:true,seconds:5},0)).toEqual({title:'Großer Gott',subtitle:'Ignaz Franz',untilMs:5000});
 expect(lowerThirdFor(song,song.slides[0],{enabled:true,songs:false,bible:true,seconds:5},0)).toBeUndefined();
 const bible=createServiceItem('bible',{title:'Offb 3,20'});
 expect(lowerThirdFor(bible,bible.slides[0],undefined,0)?.title).toBe('Offenbarung 3,20');
 expect(lowerThirdFor(talk,{id:'a'},{enabled:false},0)).toBeUndefined();
});
it('hides the lower third after its time',()=>{
 vi.useFakeTimers();vi.setSystemTime(1000);
 render(<LowerThirdOverlay value={{title:'Pastorin Anna Beispiel',untilMs:3000}}/>);
 expect(screen.getByText('Pastorin Anna Beispiel')).toBeInTheDocument();
 act(()=>{vi.setSystemTime(3100);vi.advanceTimersByTime(2200)});
 expect(screen.queryByText('Pastorin Anna Beispiel')).toBeNull();
});
