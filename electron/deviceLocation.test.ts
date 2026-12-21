import {expect,it} from 'vitest';
import {DeviceLocationService} from './deviceLocation';
it('reads the PC location from the first working source and caches it',async()=>{
 let calls=0;const service=new DeviceLocationService(async url=>{calls++;if(url.includes('ipapi'))throw Error('down');return JSON.stringify({success:true,city:'Bielefeld',latitude:52.02111,longitude:8.53472})},()=>1000);
 expect(await service.read()).toEqual({name:'Bielefeld',latitude:52.0211,longitude:8.5347});
 expect(await service.read()).toEqual({name:'Bielefeld',latitude:52.0211,longitude:8.5347});expect(calls).toBe(2);
});
it('returns null when no source answers with coordinates',async()=>{
 expect(await new DeviceLocationService(async()=>'{"success":false}').read()).toBeNull();
});
