import {afterEach,expect,it,vi} from 'vitest';
import {emergencySilenceActive,setEmergencySilence,subscribeEmergencySilence} from './emergencySilence';
import {playAnnouncementAudio} from './announcements/AnnouncementPlayer';
afterEach(()=>setEmergencySilence(false));
it('pauses and mutes every media element while a fire or threat alarm is up',()=>{
 const video=document.createElement('video');document.body.append(video);
 const pause=vi.spyOn(video,'pause').mockImplementation(()=>{});
 const seen:boolean[]=[];const off=subscribeEmergencySilence(value=>seen.push(value));
 setEmergencySilence(true);
 expect(emergencySilenceActive()).toBe(true);expect(video.muted).toBe(true);expect(pause).toHaveBeenCalled();
 setEmergencySilence(false);off();video.remove();
 expect(seen).toEqual([true,false]);
});
it('refuses announcements during an alarm',async()=>{
 setEmergencySilence(true);
 await expect(playAnnouncementAudio('x.mp3',new AbortController().signal,()=>{},{background:{volume:100,muted:false}} as any,{pause(){},removeAttribute(){},load(){}} as any)).rejects.toThrow('Alarm');
});
