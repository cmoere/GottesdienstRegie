import {expect,it} from 'vitest';
import {ShazamLookup,bestShazamMatch} from './shazamLookup';
it('links to Shazam only when the Apple Music catalogue has the song',async()=>{
 const reply={results:[{wrapperType:'track',kind:'song',trackId:123,trackName:'Way Maker (Live)',artistName:'Leeland'},{wrapperType:'track',kind:'song',trackId:9,trackName:'Other',artistName:'X'}]};
 expect(bestShazamMatch(reply,'Way Maker','Leeland')).toEqual({trackId:123,url:'https://www.shazam.com/song/123/way-maker-live'});
 expect(bestShazamMatch(reply,'Großer Gott','Unbekannt')).toBeNull();
 const urls:string[]=[];const lookup=new ShazamLookup(async url=>{urls.push(url);return JSON.stringify(reply)});
 expect(await lookup.find('Way Maker','Leeland')).toMatchObject({trackId:123});expect(await lookup.find('Way Maker','Leeland')).toMatchObject({trackId:123});
 expect(urls).toHaveLength(1);expect(urls[0]).toContain('https://itunes.apple.com/search?term=Leeland%20Way%20Maker');
 expect(await new ShazamLookup(async()=>{throw Error('offline')}).find('Lied','X')).toBeNull();
});

import {shazamSlug} from './shazamLookup';
it('builds Shazam slugs like shazam.com does',()=>{expect(shazamSlug('Blinding Lights')).toBe('blinding-lights');expect(shazamSlug('Herz über Kopf')).toBe('herz-uber-kopf');expect(shazamSlug('Größer (Live)')).toBe('grosser-live')});
