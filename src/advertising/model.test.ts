import {expect,it} from 'vitest';
import {AdvertisingRuntime,advertisingDurationMs,advertisingSlide} from './model';
import {createServiceItem} from '../store';
it('rotates prepared creatives only on a new take, applies the interval and rejects service/arrival placement',()=>{
 const first={id:'a',title:'Partner A',url:'gottesdienst-media://media/'+'a'.repeat(64)+'.png',kind:'image',durationSeconds:15},second={...first,id:'b',title:'Partner B'};
 const item=createServiceItem('content',{id:'ad',sectionId:'pre',metadata:{externalAdvertising:true,advertisingCreativesJson:JSON.stringify([first,second]),advertisingIntervalMinutes:5}}),runtime=new AdvertisingRuntime();
 expect(runtime.eligible(item,'other',1000)).toBe(true);expect(runtime.take(item,item.slides[0],1,1000)?.title).toBe('Partner A');
 expect(runtime.take(item,item.slides[0],1,2000)?.title).toBe('Partner A');expect(runtime.eligible(item,'other',2000)).toBe(false);expect(runtime.eligible(item,'ad',2000)).toBe(true);expect(runtime.eligible(item,'other',301000)).toBe(true);
 expect(runtime.take(item,item.slides[0],2,301000)?.title).toBe('Partner B');expect(runtime.take({...item,sectionId:'service'},item.slides[0],3,400000)).toBeNull();expect(runtime.eligible({...item,sectionId:'warmup'},'ad',400000)).toBe(false);
});
it('holds a sole video creative until its interval rather than replaying at media end',()=>{
 const creative={id:'v',title:'Partner',url:'gottesdienst-media://media/'+'a'.repeat(64)+'.mp4',kind:'video' as const,durationSeconds:15};
 const item=createServiceItem('content',{sectionId:'pre',metadata:{externalAdvertising:true,advertisingCreativesJson:JSON.stringify([creative]),advertisingIntervalMinutes:5}}),slide=advertisingSlide(item.slides[0],creative);
 expect(slide.elements[0].properties.endBehavior).toBe('hold');expect(advertisingDurationMs(item,slide,true)).toBe(300000);expect(advertisingDurationMs(item,slide,false)).toBe(15000);
});

import {vi} from 'vitest';
import {reportAdvertisingShown} from './controller';
import {usePresentation} from '../store';
const media=(n:string,ext='mp4')=>'gottesdienst-media://media/'+n.repeat(64)+'.'+ext;
const tracking={impression:['https://t.example/imp'],start:['https://t.example/start'],complete:['https://t.example/done'],error:[]};
it('plays programmatic spots silently, at most 35 seconds, exactly once, and shows every category unless the operator hides a term',()=>{
 const spot={id:'s',title:'Neues Smartphone',advertiser:'Elektronik AG',url:media('a'),kind:'video' as const,durationSeconds:30,tracking,lease:'lease-1'};
 const casino={...spot,id:'c',title:'Online Spiel',advertiser:'Glück GmbH',categories:['IAB9-7'],lease:'lease-2'};
 const beer={...spot,id:'b',title:'Feierabend',advertiser:'Brauerei Nord',categories:['IAB8'],lease:'lease-3'};
 const long={id:'l',title:'Lang',url:media('b'),kind:'video' as const,durationSeconds:90};
 const item=createServiceItem('content',{id:'ad',sectionId:'pre',metadata:{externalAdvertising:true,advertisingBlockKeywords:'Brauerei',advertisingCreativesJson:JSON.stringify([casino,beer,spot]),advertisingSourceJson:JSON.stringify({kind:'vast',url:'https://ssp.example/vast'}),advertisingIntervalMinutes:1}});
 const runtime=new AdvertisingRuntime(),shown:string[]=[];runtime.onShown(event=>shown.push(event.creative.id));
 expect(runtime.usable(item).map(c=>c.id)).toEqual(['c','s']);
 runtime.take(item,item.slides[0],0,0);expect(shown).toEqual(['c']);
 const slide=runtime.take(item,item.slides[0],1,0)!;expect(slide.title).toBe('Neues Smartphone');expect(slide.elements[0].properties).toMatchObject({volume:0,muted:true});expect(shown).toEqual(['c','s']);
 expect(runtime.isConsumed(spot)).toBe(true);expect(runtime.eligible(item,'other',120000)).toBe(false);expect(runtime.take(item,item.slides[0],2,120000)).toBeNull();
 expect(advertisingSlide(item.slides[0],long).timing!.durationSeconds).toBe(35);
});
it('keeps spots unused in test mode',()=>{
 const spot={id:'s',title:'Spot',url:media('a'),kind:'video' as const,durationSeconds:20,tracking,lease:'lease-t'};
 const item=createServiceItem('content',{sectionId:'post',metadata:{externalAdvertising:true,advertisingCreativesJson:JSON.stringify([spot]),advertisingIntervalMinutes:1}});
 const runtime=new AdvertisingRuntime();runtime.setTestMode(true);let testMode=false;runtime.onShown(event=>{testMode=event.testMode});
 expect(runtime.take(item,item.slides[0],1,0)).not.toBeNull();expect(testMode).toBe(true);expect(runtime.isConsumed(spot)).toBe(false);
});
it('reports proof of play only during ON AIR and never in test mode',()=>{
 const track=vi.fn(async()=>1),log=vi.fn(async()=>undefined);(window as any).desktop={advertising:{read:vi.fn(),track,log}};
 const creative={id:'s',title:'Spot',advertiser:'Marke',url:media('a'),kind:'video' as const,durationSeconds:20,tracking,lease:'x'};
 const item=createServiceItem('content',{id:'ad',sectionId:'pre'});const scheduled:Array<()=>void>=[];
 usePresentation.setState({onAir:false,liveItemId:'ad'} as any);
 expect(reportAdvertisingShown({item,creative,source:'vast',testMode:false,screenSeconds:20},fn=>scheduled.push(fn))).toBe(false);
 usePresentation.setState({onAir:true,liveItemId:'ad'} as any);
 expect(reportAdvertisingShown({item,creative,source:'vast',testMode:true,screenSeconds:20},fn=>scheduled.push(fn))).toBe(false);expect(track).not.toHaveBeenCalled();
 expect(reportAdvertisingShown({item,creative,source:'vast',testMode:false,screenSeconds:20},fn=>scheduled.push(fn))).toBe(true);
 expect(track).toHaveBeenCalledWith(['https://t.example/imp','https://t.example/start']);expect(log).toHaveBeenCalledWith({title:'Spot',advertiser:'Marke',kind:'video',durationSeconds:20,source:'vast',tracked:true});
 scheduled.forEach(fn=>fn());expect(track).toHaveBeenLastCalledWith(['https://t.example/done']);
 usePresentation.setState({onAir:false} as any);delete (window as any).desktop;
});

import {setYoutubeDuration,resetYoutubeDurationsForTest,youtubeMessageDuration} from './youtubeDurations';
import {unknownYoutubeSpots} from './controller';
it('shows free YouTube brand spots muted in the official player only when they last at most 35 seconds',()=>{
 resetYoutubeDurationsForTest();
 const short={id:'yt-aaaaaaaaaaa',title:'iPhone',advertiser:'Apple',url:'https://www.youtube-nocookie.com/embed/aaaaaaaaaaa',kind:'youtube' as const,durationSeconds:35};
 const long={...short,id:'yt-bbbbbbbbbbb',title:'Keynote',url:'https://www.youtube-nocookie.com/embed/bbbbbbbbbbb'};
 const still={id:'c'.repeat(64),title:'iPhone',advertiser:'Apple',url:media('c','jpg'),kind:'image' as const,durationSeconds:10};
 const item=createServiceItem('content',{id:'brand',sectionId:'pre',metadata:{externalAdvertising:true,advertisingCreativesJson:JSON.stringify([short,long,still]),advertisingSourceJson:JSON.stringify({kind:'brands',url:'https://www.youtube.com/',channels:['@Apple']}),advertisingIntervalMinutes:1}});
 usePresentation.setState({items:[item]} as any);
 const runtime=new AdvertisingRuntime();
 expect(unknownYoutubeSpots()).toEqual(['aaaaaaaaaaa','bbbbbbbbbbb']);
 expect(runtime.usable(item).map(c=>c.kind)).toEqual(['image']);
 setYoutubeDuration('aaaaaaaaaaa',21.4);setYoutubeDuration('bbbbbbbbbbb',3600);
 expect(unknownYoutubeSpots()).toEqual([]);
 expect(runtime.usable(item).map(c=>c.title+c.kind)).toEqual(['iPhoneyoutube','iPhoneimage']);
 const slide=runtime.take(item,item.slides[0],1,0)!;
 expect(slide.elements[0].type).toBe('web');expect(String(slide.elements[0].properties.url)).toContain('mute=1');expect(String(slide.elements[0].properties.url)).toContain('youtube-nocookie.com/embed/aaaaaaaaaaa?autoplay=1');
 expect(slide.timing!.durationSeconds).toBe(22);
 expect(youtubeMessageDuration('{"event":"initialDelivery","info":{"duration":30.2}}')).toBe(30.2);
 expect(youtubeMessageDuration({event:'onError',info:150})).toBe(-1);
 expect(youtubeMessageDuration('{"event":"infoDelivery","info":{"currentTime":3}}')).toBeNull();
 resetYoutubeDurationsForTest();usePresentation.setState({items:[]} as any);
});
