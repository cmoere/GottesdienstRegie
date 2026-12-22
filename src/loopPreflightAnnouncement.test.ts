import {expect,it} from 'vitest';
import {loopPreflight} from './loopDataService';
import {createServiceItem,type ServiceSection} from './store';
it('accepts announcements (Meldungen) in the service section and still flags misplaced loop items',()=>{
 const sections:ServiceSection[]=[{id:'pre',title:'VORPROGRAMM',order:0,type:'preProgram',autoLoop:true,supportsLoopItems:true},{id:'service',title:'GOTTESDIENST',order:2,type:'service'} as ServiceSection];
 const announcement={...createServiceItem('announcement',{title:'Meldungen',sectionId:'service',body:'',metadata:{},order:0,itemCategory:'loop',placementPolicy:'loopOnly'}),itemCategory:'loop' as const};
 expect(loopPreflight([announcement],sections).warnings).toEqual([]);
 const weather={...createServiceItem('weather',{title:'Wetter',sectionId:'service',body:'',metadata:{},order:0}),itemCategory:'loop' as const,plannedDuration:20000,metadata:{weatherScreenUrl:'https://weather.crbnm06.workers.dev'}};
 expect(loopPreflight([weather],sections).warnings).toHaveLength(1);
});
