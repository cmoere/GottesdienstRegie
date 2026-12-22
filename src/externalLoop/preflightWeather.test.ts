import {expect,it} from 'vitest';
import {ExternalLoopController} from './controller';
import {createServiceItem} from '../store';
import {externalRequestKey} from '../../shared/externalLoopRequest';
it('prepares weather before the preflight and reports a missing item only once',async()=>{
 const now=Date.parse('2026-12-22T00:20:00Z');
 const payload={kind:'weather',location:{name:'Bielefeld',latitude:52.0302,longitude:8.5325},observedAt:'2026-12-22T00:15:00.000Z',temperature:6,code:3,wind:7,isDay:false,hourly:[{time:'2026-12-22T00:00:00.000Z',temperature:6,code:3,rainProbability:0,isDay:false}],days:[0,1,2].map(index=>({date:`2026-12-2${2+index}T00:00:00.000Z`,code:3,minimum:4,maximum:8,rainProbability:10}))};
 let delay=true;
 const read=async(request:any)=>{await new Promise(resolve=>setTimeout(resolve,delay?20:0));return{status:'ready',snapshot:{version:1,key:externalRequestKey(request),revision:'a'.repeat(64),fetchedAt:now,stale:false,payload}} as any};
 const controller=new ExternalLoopController(read,()=>now);
 const weather=(id:string,sectionId:string)=>({...createServiceItem('weather',{title:'Wetter',sectionId,body:'',metadata:{externalKind:'weather',weatherLocationMode:'manual'},order:0}),id});
 const items=[weather('a','pre'),weather('b','post')];
 await controller.prepareForPreflight(items);
 expect(controller.preflightWarnings(items)).toEqual([]);
 const empty=new ExternalLoopController(async()=>({status:'unavailable',snapshot:null}) as any,()=>now);
 await empty.prepareForPreflight(items);
 expect(empty.preflightWarnings(items)).toHaveLength(1);
});
