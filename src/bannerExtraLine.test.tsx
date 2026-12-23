import {cleanup,render} from '@testing-library/react';
import {afterEach,expect,it} from 'vitest';
import {AnnouncementService,type RawAnnouncement} from './community/AnnouncementService';
import {readBannerOutputState,type BannerOutputState} from './outputState';
import {OutputComposition} from './OutputComposition';

afterEach(cleanup);
const now=new Date('2026-12-27T10:00:00');
const record=(messageId:string,titel:string,extra:Record<string,unknown>={})=>({messageId,status:'öffentlich',showMeldungBanner:true,titel,bannerTextMode:'title',...extra}) as RawAnnouncement;
it('puts bannerExtraLine messages only into the extra line, sorted by bannerExtraLineQueuedAt with new ones at the end',()=>{
 const lines=new AnnouncementService().getBannerLines([record('r','Parkplatz gesperrt'),record('b','Fundsache',{bannerExtraLine:true,bannerExtraLineQueuedAt:2000}),record('a','Kollekte',{bannerExtraLine:true,bannerExtraLineQueuedAt:'1970-01-01T00:00:01.000Z'}),record('c','Neu',{bannerExtraLine:true}),record('x','Intern',{status:'intern',bannerExtraLine:true})],now);
 expect(lines.regular.map(item=>item.text)).toEqual(['Parkplatz gesperrt']);
 expect(lines.extra.map(item=>item.text)).toEqual(['Kollekte','Fundsache','Neu']);
});
const line=(text:string,revision=1):BannerOutputState=>({revision,position:'bottom',items:[{id:text,text,priority:'normal'}],cycleStartedAtMs:0,reserved:true,textWidth:600});
it('accepts one extra line in the output state and nothing deeper',()=>{
 expect(readBannerOutputState({...line('Parkplatz'),extra:line('Fundsache')})?.extra?.items[0].text).toBe('Fundsache');
 expect(readBannerOutputState({...line('Parkplatz'),extra:{...line('Fundsache'),extra:line('x')}})).toBeUndefined();
});
it('shows the extra line above the regular one and hides an empty line completely',()=>{
 const both=render(<OutputComposition banner={{...line('Parkplatz gesperrt'),extra:line('Fundsache')}}><div/></OutputComposition>);
 const rows=[...both.container.querySelectorAll('.output-banner-row')];
 expect(rows.map(row=>row.textContent)).toEqual(['Fundsache','Parkplatz gesperrt']);
 expect(both.container.querySelector('.output-composition')?.getAttribute('data-banner-rows')).toBe('2');
 both.unmount();
 const onlyExtra=render(<OutputComposition banner={{...line('x'),items:[],extra:line('Fundsache')}}><div/></OutputComposition>);
 expect([...onlyExtra.container.querySelectorAll('.output-banner-row')].map(row=>row.textContent)).toEqual(['Fundsache']);
 onlyExtra.unmount();
 const none=render(<OutputComposition banner={{...line('x'),items:[],extra:null}}><div/></OutputComposition>);
 expect(none.container.querySelector('.output-banner-layer')).toBeNull();
});
