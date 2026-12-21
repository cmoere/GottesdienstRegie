import {expect,it} from 'vitest';
import {createServiceItem} from './store';
import {ccliCreditLines,readCcliSettings,withCcliCredit} from './songCcli';
it('adds the CCLI credit line to the first and last song slide only, without touching the song',()=>{
 const song=createServiceItem('song',{title:'Großer Gott',metadata:{author:'Ignaz Franz',copyright:'Public Domain',ccli:'1234567'}});
 song.slides=[song.slides[0],{...song.slides[0],id:'s2'},{...song.slides[0],id:'s3'}];
 const settings={enabled:true,licenseNumber:'7654321',placement:'firstAndLast'};
 expect(ccliCreditLines(song,readCcliSettings(settings))).toEqual(['„Großer Gott“ · Text und Musik: Ignaz Franz','© Public Domain · CCLI-Liednummer 1234567 · CCLI-Lizenz 7654321']);
 const first=withCcliCredit(song,song.slides[0],settings);expect(first.elements.at(-1)?.properties).toMatchObject({overlay:true});
 expect(withCcliCredit(song,song.slides[1],settings)).toBe(song.slides[1]);
 expect(withCcliCredit(song,song.slides[2],settings).elements.some(element=>element.name==='CCLI')).toBe(true);
 expect(withCcliCredit(song,song.slides[0],{...settings,enabled:false})).toBe(song.slides[0]);
 expect(withCcliCredit({...song,metadata:{...song.metadata,ccliLicensed:false}},song.slides[0],settings)).toBe(song.slides[0]);
 expect(withCcliCredit(song,song.slides[1],{...settings,placement:'all'}).elements.some(element=>element.name==='CCLI')).toBe(true);
 expect(song.slides[0].elements.some(element=>element.name==='CCLI')).toBe(false);
});
