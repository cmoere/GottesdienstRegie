import {describe,it,expect} from 'vitest';
import {normalizeAnnouncementSettings,validateAnnouncementSettings} from './settings';
const base={enabled:true,intervalMinutes:5,musicRemainingPercent:20,voiceId:'marytts:dfki-pavoque-neutral',speakerId:0,voiceAccepted:true};
const special={id:'welcome',title:'Begrüßung',text:'Herzlich willkommen. Bitte nehmen Sie Platz.'};
describe('saved special announcements',()=>{
 it('roundtrips custom announcements and the independent delay switch',()=>{
  const value={...base,specialAnnouncements:[special],delayAnnouncements:false};
  expect(validateAnnouncementSettings(value)).toEqual(value);
  expect(normalizeAnnouncementSettings(value)).toEqual(value);
 });
 it.each([[{...special,text:''}],[{...special,text:'x'.repeat(6001)}],[special,special],[{...special,id:'../../voice'}]].map(value=>[value]))('rejects invalid authored texts',specialAnnouncements=>{
  expect(()=>validateAnnouncementSettings({...base,specialAnnouncements})).toThrow();
  expect(normalizeAnnouncementSettings({...base,specialAnnouncements}).specialAnnouncements).toEqual([]);
 });
 it('rejects malformed or oversized libraries and flags',()=>{
  for(const specialAnnouncements of [{},Array.from({length:51},(_,i)=>({...special,id:String(i)})),[{...special,secret:'private'}]])expect(()=>validateAnnouncementSettings({...base,specialAnnouncements})).toThrow();
  expect(()=>validateAnnouncementSettings({...base,delayAnnouncements:'yes'})).toThrow();
 });
});
