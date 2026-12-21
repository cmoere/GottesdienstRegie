import {expect,it} from 'vitest';
import {parseVast} from './vast';
const ad=(inner:string,duration='00:00:20')=>`<VAST version="4.2"><Ad><InLine><AdTitle>Partner</AdTitle><Advertiser>Möbel Muster</Advertiser><Category authority="https://iabtechlab.com">IAB4</Category><Impression>https://track.example/one</Impression><Error>https://track.example/err?c=[ERRORCODE]</Error><Creatives><Creative><Linear><Duration>${duration}</Duration><TrackingEvents><Tracking event="start">https://track.example/start</Tracking><Tracking event="complete">https://track.example/done</Tracking><Tracking event="firstQuartile">https://track.example/q1</Tracking></TrackingEvents><MediaFiles>${inner}</MediaFiles></Linear></Creative></Creatives></InLine></Ad></VAST>`;
it('reads VAST video assets with proof-of-play addresses, advertiser and category, never scripts',()=>{
 const value=parseVast(ad('<MediaFile type="video/mp4"><![CDATA[https://cdn.example/ad.mp4]]></MediaFile><MediaFile type="application/javascript">https://cdn.example/evil.js</MediaFile>'));
 expect(value.creatives).toEqual([{title:'Partner',url:'https://cdn.example/ad.mp4',kind:'video',durationSeconds:20,advertiser:'Möbel Muster',categories:['IAB4'],tracking:{impression:['https://track.example/one'],start:['https://track.example/start'],complete:['https://track.example/done'],error:['https://track.example/err?c=[ERRORCODE]']}}]);
 expect(value.wrappers).toEqual([]);
 const wrapper=parseVast('<VAST><Ad><Wrapper><Impression>https://wrap.example/imp</Impression><VASTAdTagURI>https://ads.example/vast</VASTAdTagURI></Wrapper></Ad></VAST>').wrappers;
 expect(wrapper).toEqual([{url:'https://ads.example/vast',tracking:{impression:['https://wrap.example/imp'],start:[],complete:[],error:[]}}]);
 expect(()=>parseVast('<!DOCTYPE foo><VAST/>')).toThrow();
});
it('picks the file closest to 1920 px and refuses videos longer than 35 seconds',()=>{
 expect(parseVast(ad('<MediaFile type="video/mp4" width="640">https://cdn.example/low.mp4</MediaFile><MediaFile type="video/mp4" width="1920">https://cdn.example/hd.mp4</MediaFile><MediaFile type="video/mp4" width="3840">https://cdn.example/4k.mp4</MediaFile>')).creatives[0].url).toBe('https://cdn.example/hd.mp4');
 expect(parseVast(ad('<MediaFile type="video/mp4">https://cdn.example/long.mp4</MediaFile>','00:00:36')).creatives).toEqual([]);
 expect(parseVast(ad('<MediaFile type="video/mp4">https://cdn.example/ok.mp4</MediaFile>','00:00:35')).creatives).toHaveLength(1);
 expect(parseVast('<VAST><Ad><InLine><AdTitle>Bild</AdTitle><Creatives><Creative><NonLinearAds><NonLinear><StaticResource creativeType="image/jpeg">https://cdn.example/a.jpg</StaticResource></NonLinear></NonLinearAds></Creative></Creatives></InLine></Ad></VAST>').creatives[0]).toMatchObject({kind:'image',durationSeconds:10});
});
