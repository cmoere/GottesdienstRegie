import {describe,expect,it} from 'vitest';
import {isSongSelectFile,parseSongSelect} from './songSelectImport';

describe('SongSelect import',()=>{
 it('reads the lyrics text download with CCLI number, authors and copyright',()=>{
  const raw=`Amazing Grace (My Chains Are Gone)\n\nVerse 1\nAmazing grace how sweet the sound\nThat saved a wretch like me\n\nChorus\nMy chains are gone\nI've been set free\n\nCCLI Song # 4768151\nChris Tomlin | John Newton | Louie Giglio\n© 2006 sixsteps Music\nFor use solely with the SongSelect® Terms of Use.  All rights reserved. www.ccli.com\nCCLI License # 123456`;
  expect(isSongSelectFile(raw,'.txt')).toBe(true);
  const song=parseSongSelect(raw,'.txt','Datei');
  expect(song).toMatchObject({title:'Amazing Grace (My Chains Are Gone)',ccli:'4768151',author:'Chris Tomlin, John Newton, Louie Giglio',copyright:'© 2006 sixsteps Music'});
  expect(song.sections).toEqual([{title:'Strophe 1',body:'Amazing grace how sweet the sound\nThat saved a wretch like me'},{title:'Refrain',body:"My chains are gone\nI've been set free"}]);
 });
 it('reads the classic .usr file',()=>{
  const raw=`[File]\nType=SongSelect Import File\nVersion=3.0\n[S A4768151]\nTitle=Amazing Grace\nAuthor=Chris Tomlin | John Newton\nCopyright=2006 sixsteps Music\nAdmin=Capitol\nThemes=Grace\nKeys=G\nFields=Verse 1/tChorus\nWords=Amazing grace/nhow sweet/tMy chains/nare gone`;
  const song=parseSongSelect(raw,'.usr','Datei');
  expect(song).toMatchObject({title:'Amazing Grace',ccli:'4768151',author:'Chris Tomlin, John Newton',copyright:'2006 sixsteps Music'});
  expect(song.sections).toEqual([{title:'Strophe 1',body:'Amazing grace\nhow sweet'},{title:'Refrain',body:'My chains\nare gone'}]);
 });
 it('reads ChordPro and removes the chords',()=>{
  const raw=`{title: Großer Gott}\n{artist: Ignaz Franz}\n{ccli: 123}\n{copyright: gemeinfrei}\n{start_of_verse: Verse 1}\n[G]Großer Gott, wir [D]loben dich\n{end_of_verse}\n{start_of_chorus}\n[C]Halleluja\n{end_of_chorus}`;
  const song=parseSongSelect(raw,'.cho','Datei');
  expect(song).toMatchObject({title:'Großer Gott',author:'Ignaz Franz',ccli:'123',copyright:'gemeinfrei'});
  expect(song.sections).toEqual([{title:'Strophe 1',body:'Großer Gott, wir loben dich'},{title:'Refrain',body:'Halleluja'}]);
 });
 it('leaves ordinary text files to the normal import',()=>{expect(isSongSelectFile('Titel: Lied\n\nText','.txt')).toBe(false)});
});
