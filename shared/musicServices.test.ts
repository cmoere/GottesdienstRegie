import {expect,it} from 'vitest';
import {normalizeMusicServiceUrl,readMusicServiceLinks} from './musicServices';
it('recognises the supported streaming services and rejects everything else',()=>{
 expect(normalizeMusicServiceUrl('https://music.apple.com/de/album/x/1?i=2').provider).toBe('applemusic');
 expect(normalizeMusicServiceUrl('https://soundcloud.com/artist/song').provider).toBe('soundcloud');
 expect(normalizeMusicServiceUrl('https://www.deezer.com/de/track/1').provider).toBe('deezer');
 expect(normalizeMusicServiceUrl('https://music.youtube.com/watch?v=1').provider).toBe('youtubemusic');
 expect(normalizeMusicServiceUrl('https://listen.tidal.com/track/1').provider).toBe('tidal');
 expect(normalizeMusicServiceUrl('https://open.spotify.com/track/1#x').url).toBe('https://open.spotify.com/track/1');
 for(const bad of ['http://open.spotify.com/track/1','https://user:pw@soundcloud.com/x','https://evil.example/soundcloud.com','javascript:alert(1)'])expect(()=>normalizeMusicServiceUrl(bad)).toThrow();
 expect(readMusicServiceLinks([{id:'a',url:'https://soundcloud.com/a',title:' Lied '},{url:'https://evil.example'}])).toEqual([{id:'a',provider:'soundcloud',url:'https://soundcloud.com/a',title:'Lied'}]);
});

import {readExternalRequest,externalRequestKey} from './externalLoopRequest';
import {currentNewsSources} from './newsSourcePolicy';
it('accepts other sports competitions by their OpenLigaDB shortcut and exactly one news source',()=>{
 expect(readExternalRequest({kind:'football',league:'del',mode:'table'})).toEqual({kind:'football',league:'del',mode:'table'});
 expect(readExternalRequest({kind:'football',league:'../bl1',mode:'table'})).toBeNull();
 expect(externalRequestKey({kind:'football',league:'PDCWM',mode:'matchday'})).toBe('football:PDCWM:matchday');
 expect(readExternalRequest({kind:'news',sources:['tagesschau']})).toEqual({kind:'news',sources:['tagesschau']});
 expect(currentNewsSources(['wdr-owl'])).toEqual(['westfalen-blatt']);
 expect(currentNewsSources(['westfalen-blatt','zdfheute'])).toEqual(['zdfheute']);
});
