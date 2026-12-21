import {expect,it,vi} from 'vitest';
import {mkdtemp,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {AdvertisingService} from './service';
it('downloads bounded creatives into local media and coalesces repeated campaign preparation',async()=>{
 const folder=await mkdtemp(path.join(tmpdir(),'regie-ad-test-')),xml='<VAST><Ad><InLine><AdTitle>Partner</AdTitle><Creatives><Creative><Linear><Duration>00:00:15</Duration><MediaFiles><MediaFile type="video/mp4">https://cdn.example/spot.mp4</MediaFile></MediaFiles></Linear></Creative></Creatives></InLine></Ad></VAST>',mp4=Buffer.concat([Buffer.from([0,0,0,20]),Buffer.from('ftypisom00000000')]);
 const fetch=vi.fn(async(url:string)=>({bytes:url.includes('/vast')?Buffer.from(xml):mp4,type:url.includes('/vast')?'application/xml':'video/mp4'})),service=new AdvertisingService(path.join(folder,'files'),fetch,()=>1000),source={kind:'vast',url:'https://ads.example/vast'};
 const [first,second]=await Promise.all([service.read(source),service.read(source)]);expect(first).toEqual(second);expect(fetch).toHaveBeenCalledTimes(2);expect(first.creatives[0]).toMatchObject({title:'Partner',kind:'video',durationSeconds:15});const name=first.creatives[0].url.split('/').at(-1)!;expect(await readFile(path.join(folder,'files',name))).toEqual(mp4);expect(await service.read(source)).toEqual(first);expect(fetch).toHaveBeenCalledTimes(2);
});

it('merges wrapper impressions into the final spot, requests a fresh spot on demand and fires tracking once per address',async()=>{
 const folder=await mkdtemp(path.join(tmpdir(),'regie-ad-test-')),mp4=Buffer.concat([Buffer.from([0,0,0,20]),Buffer.from('ftypisom00000000')]);
 const inline='<VAST><Ad><InLine><AdTitle>Marke</AdTitle><Impression>https://t.example/inline</Impression><Creatives><Creative><Linear><Duration>00:00:15</Duration><MediaFiles><MediaFile type="video/mp4">https://cdn.example/spot.mp4</MediaFile></MediaFiles></Linear></Creative></Creatives></InLine></Ad></VAST>';
 const wrapper='<VAST><Ad><Wrapper><Impression>https://t.example/wrap</Impression><VASTAdTagURI>https://dsp.example/vast</VASTAdTagURI></Wrapper></Ad></VAST>';
 const urls:string[]=[];
 const fetch=vi.fn(async(url:string)=>{urls.push(url);return{bytes:url.includes('ssp.example')?Buffer.from(wrapper):url.includes('dsp.example')?Buffer.from(inline):url.includes('t.example')?Buffer.from(''):mp4,type:''}});
 const service=new AdvertisingService(path.join(folder,'files'),fetch,()=>1000),source={kind:'vast',url:'https://ssp.example/vast?cb=[CACHEBUSTING]'};
 const first=await service.read(source);
 expect(first.creatives[0].tracking?.impression).toEqual(['https://t.example/inline','https://t.example/wrap']);expect(first.creatives[0].lease).toMatch(/^[0-9a-f-]{36}$/);
 expect(urls[0]).toMatch(/^https:\/\/ssp\.example\/vast\?cb=\d{8}$/);
 const cached=await service.read(source);expect(cached.creatives[0].lease).toBe(first.creatives[0].lease);
 const fresh=await service.read(source,true);expect(fresh.creatives[0].lease).not.toBe(first.creatives[0].lease);
 expect(await service.track(['https://t.example/inline','https://t.example/inline','https://t.example/wrap'])).toBe(2);
 await service.log({title:'Marke',kind:'video',durationSeconds:15,source:'vast',tracked:true});
 expect(await service.readLog()).toEqual([{at:1000,title:'Marke',kind:'video',durationSeconds:15,source:'vast',tracked:true}]);
 await expect(service.track(['http://insecure.example/x'])).rejects.toThrow();
});

import {parseYoutubeFeed,channelIdFromPage} from './brands';
const feed=(brand:string,ids:string[])=>`<?xml version="1.0"?><feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/" xmlns="http://www.w3.org/2005/Atom"><title>${brand}</title><author><name>${brand}</name></author>${ids.map(id=>`<entry><id>yt:video:${id}</id><yt:videoId>${id}</yt:videoId><title>Spot ${id}</title><link rel="alternate" href="https://www.youtube.com/watch?v=${id}"/><author><name>${brand}</name></author><published>2026-12-01T10:00:00+00:00</published></entry>`).join('')}</feed>`;
it('loads free brand spots from official YouTube channel feeds, only embeddable ones, with title images',async()=>{
 expect(parseYoutubeFeed(feed('Apple',['aaaaaaaaaaa']))).toEqual([{videoId:'aaaaaaaaaaa',title:'Spot aaaaaaaaaaa',brand:'Apple',published:'2026-12-01T10:00:00+00:00',short:false}]);
 expect(channelIdFromPage('..."externalId":"UCabcdefghijklmnopqrstuv"...')).toBe('UCabcdefghijklmnopqrstuv');
 const folder=await mkdtemp(path.join(tmpdir(),'regie-brand-test-')),jpg=Buffer.from([255,216,255,224,0,16]);const urls:string[]=[];
 const fetch=vi.fn(async(url:string)=>{urls.push(url);
  if(url==='https://www.youtube.com/@Lego')return{bytes:Buffer.from('<html>"externalId":"UCvvvvvvvvvvvvvvvvvvvvvv"</html>'),type:'text/html'};
  if(url.includes('channel_id=UCE_M8A5yxnLfW0KghEeajjw'))return{bytes:Buffer.from(feed('Apple',['aaaaaaaaaaa','bbbbbbbbbbb'])),type:''};
  if(url.includes('channel_id=UCvvvvvvvvvvvvvvvvvvvvvv'))return{bytes:Buffer.from(feed('Lego',['ccccccccccc'])),type:''};
  if(url.includes('/oembed')){if(url.includes('bbbbbbbbbbb'))throw Error('401');return{bytes:Buffer.from('{"html":"<iframe>"}'),type:'application/json'}}
  if(url.includes('maxresdefault')&&url.includes('ccccccccccc'))throw Error('404');
  if(url.startsWith('https://i.ytimg.com/'))return{bytes:jpg,type:'image/jpeg'};
  throw Error('unexpected '+url)});
 const service=new AdvertisingService(path.join(folder,'files'),fetch,()=>1000);
 const campaign=await service.read({kind:'brands',url:'https://www.youtube.com/',channels:['@Apple','@Lego']});
 expect(campaign.creatives.map(c=>[c.kind,c.advertiser,c.kind==='youtube'?c.url:''])).toEqual([['youtube','Apple','https://www.youtube-nocookie.com/embed/aaaaaaaaaaa'],['image','Apple',''],['youtube','Lego','https://www.youtube-nocookie.com/embed/ccccccccccc'],['image','Lego','']]);
 expect(urls).toContain('https://i.ytimg.com/vi/ccccccccccc/hqdefault.jpg');
 await expect(service.read({kind:'brands',url:'https://www.youtube.com/',channels:['not valid']})).rejects.toThrow();
});
