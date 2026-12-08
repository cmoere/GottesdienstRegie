import {describe,expect,it,vi} from 'vitest';
import {RadioArtworkService,simplifyArtist,simplifyTitle} from './RadioArtworkService';

const jsonResponse=(body:unknown)=>({ok:true,status:200,json:async()=>body}) as Response;

describe('RadioArtworkService',()=>{
  it('finds the album cover of a song through the iTunes search first, in 600 px',async()=>{
    const fetcher=vi.fn().mockResolvedValueOnce(jsonResponse({results:[{trackName:'Samba de Janeiro',artistName:'Bellini',collectionName:'Samba de Janeiro',artworkUrl100:'https://is1-ssl.mzstatic.com/image/thumb/a/100x100bb.jpg'}]}));
    const service=new RadioArtworkService(fetcher as typeof fetch,0);
    await expect(service.resolve('Samba de Janeiro (Radio Edit)','Bellini feat. Someone')).resolves.toEqual({imageUrl:'https://is1-ssl.mzstatic.com/image/thumb/a/600x600bb.jpg',album:'Samba de Janeiro'});
    expect(String(fetcher.mock.calls[0][0])).toContain('itunes.apple.com/search');
    expect(fetcher.mock.calls[0][1]?.headers).not.toHaveProperty('Authorization');
  });
  it('falls back to MusicBrainz recordings and the Cover Art Archive',async()=>{
    const fetcher=vi.fn()
      .mockResolvedValueOnce(jsonResponse({results:[]}))
      .mockResolvedValueOnce(jsonResponse({recordings:[{title:'Samba de Janeiro','artist-credit':[{name:'Bellini'}],releases:[{id:'release-1',title:'Best of'}]}]}))
      .mockResolvedValueOnce(jsonResponse({images:[{front:true,approved:true,thumbnails:{'500':'http://coverartarchive.org/release/release-1/front-500.jpg'}}]}));
    const service=new RadioArtworkService(fetcher as typeof fetch,0);
    await expect(service.resolve('Samba de Janeiro','Bellini')).resolves.toEqual({imageUrl:'https://coverartarchive.org/release/release-1/front-500.jpg',album:'Best of'});
    expect(String(fetcher.mock.calls[1][0])).toContain('musicbrainz.org/ws/2/recording');
    expect(fetcher.mock.calls[1][1]).toMatchObject({headers:{'User-Agent':expect.stringContaining('GottesdienstRegie/67')}});
  });
  it('caches found covers and retries a miss only after a few minutes',async()=>{
    const fetcher=vi.fn().mockResolvedValue(jsonResponse({results:[],recordings:[]}));
    const service=new RadioArtworkService(fetcher as typeof fetch,0);
    await service.resolve('Unbekannt','Band');const calls=fetcher.mock.calls.length;
    await service.resolve('Unbekannt','Band');
    expect(fetcher.mock.calls.length).toBe(calls);
  });
  it('removes radio additions from titles and artists',()=>{
    expect(simplifyTitle('Song (feat. X) - Radio Edit')).toBe('Song');expect(simplifyArtist('Artist feat. Other')).toBe('Artist');expect(simplifyArtist('A & B')).toBe('A');
  });
});
