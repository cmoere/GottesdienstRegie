import{cleanup,render,screen}from'@testing-library/react';import{afterEach,expect,it,vi}from'vitest';import{ProductionWorkspace}from'./ProductionWorkspace';import{createServiceItem,usePresentation}from'./store';
import {usePreferences} from './preferences';
const saved=usePresentation.getState(),savedPreferences=usePreferences.getState();afterEach(()=>{cleanup();usePresentation.setState(saved,true);usePreferences.setState(savedPreferences,true);vi.unstubAllGlobals()});
it('uses text-only view switches and separate full captions beside unchanged live/selected semantics',()=>{
 vi.stubGlobal('ResizeObserver',class{observe(){}unobserve(){}disconnect(){}});Element.prototype.scrollIntoView=()=>{};
 usePreferences.setState({language:'de',germanRegion:null});
 const item=createServiceItem('content',{id:'overview',sectionId:'service'});item.slides[0].title='Vollständiger langer Folientitel für die Übersicht';
 usePresentation.setState({items:[item],mode:'preview',previewLayout:'grid',onAir:false,previewItemId:item.id,previewSlideId:item.slides[0].id});
 const{container}=render(<ProductionWorkspace canEdit/>);
 for(const name of [/^Einzelvorschau$/i,/^Folienübersicht$/i])expect(screen.getByRole('button',{name}).querySelector('.ui-icon')).toBeNull();
 expect(container.querySelector('.preview-slide-caption')?.textContent).toBe(item.slides[0].title);expect(container.querySelector('.preview-slide-image')).not.toBeNull();
});
it('groups single-slide elements in a shared section grid while keeping multi-slide elements together',()=>{
 vi.stubGlobal('ResizeObserver',class{observe(){}unobserve(){}disconnect(){}});Element.prototype.scrollIntoView=()=>{};
 usePreferences.setState({language:'de',germanRegion:null});
 const items=['nowPlaying','announcement','weather','content'].map((type,index)=>{const item=createServiceItem(type as any,{sectionId:'pre'});item.order=index;return item});
 items[3].slides.push({...items[3].slides[0],id:'second-overview-slide',order:1,title:'Zweite Folie'});
 usePresentation.setState({items,mode:'preview',previewLayout:'grid',onAir:false,previewItemId:items[0].id,previewSlideId:items[0].slides[0].id});
 const {container}=render(<ProductionWorkspace canEdit/>),groups=container.querySelectorAll('.preview-section-items>.preview-item-group');
 expect(groups).toHaveLength(4);expect(groups[0]).toHaveAttribute('data-multi-slide','false');expect(groups[3]).toHaveAttribute('data-multi-slide','true');expect(groups[3].querySelectorAll('.preview-item-slides>.preview-slide-card')).toHaveLength(2);
});
it('shows sermon recording cues as slim dividers instead of empty slide cards',()=>{
 vi.stubGlobal('ResizeObserver',class{observe(){}unobserve(){}disconnect(){}});Element.prototype.scrollIntoView=()=>{};
 usePreferences.setState({language:'de',germanRegion:null});
 const content=createServiceItem('content',{sectionId:'service'}),start={...createServiceItem('content',{sectionId:'service'}),type:'sermonRecordingStart',slides:[]} as any,end={...createServiceItem('content',{sectionId:'service'}),type:'sermonRecordingEnd',slides:[]} as any;
 start.order=0;content.order=1;end.order=2;
 usePresentation.setState({items:[start,content,end],mode:'preview',previewLayout:'grid',onAir:false,previewItemId:content.id,previewSlideId:content.slides[0].id});
 const {container}=render(<ProductionWorkspace canEdit/>);
 const markers=[...container.querySelectorAll('.preview-section-items>.preview-sermon-marker')];
 expect(markers.map(marker=>marker.textContent)).toEqual(['Predigt-Aufnahme beginnt','Predigt-Aufnahme endet']);
 expect(container.querySelectorAll('.preview-section-items>.preview-item-group')).toHaveLength(1);
});
it('lists the automatic weather warning in the overview only while a warning is really shown',async()=>{
 vi.stubGlobal('ResizeObserver',class{observe(){}unobserve(){}disconnect(){}});Element.prototype.scrollIntoView=()=>{};
 usePreferences.setState({language:'de',germanRegion:null});
 const {weatherWarningPreItem}=await import('./postProgramSystemSlide') as any;
 const {setWeatherWarningPresent}=await import('./weatherWarnings/availability');
 const {act}=await import('@testing-library/react');
 const warning=weatherWarningPreItem?weatherWarningPreItem():{...createServiceItem('content',{id:'system-weather-warning-pre',sectionId:'pre'}),title:'Wetterwarnung (automatisch)'};
 const content=createServiceItem('content',{sectionId:'pre'});warning.order=0;content.order=1;
 setWeatherWarningPresent(false);
 usePresentation.setState({items:[warning,content],mode:'preview',previewLayout:'grid',onAir:false,previewItemId:content.id,previewSlideId:content.slides[0].id});
 const {container}=render(<ProductionWorkspace canEdit/>);
 expect(container.querySelector(`[data-preview-item="${warning.id}"]`)).toBeNull();
 act(()=>setWeatherWarningPresent(true));
 expect(container.querySelector(`[data-preview-item="${warning.id}"]`)).not.toBeNull();
 act(()=>setWeatherWarningPresent(false));
});
it('shows the real fire and threat alarm screens as quick screen previews',async()=>{
 vi.stubGlobal('ResizeObserver',class{observe(){}unobserve(){}disconnect(){}});Element.prototype.scrollIntoView=()=>{};
 const {fireAlarmQuickScreen,amokAlarmQuickScreen}=await import('./preferences');
 usePreferences.setState({language:'de',germanRegion:null});
 const quickScreens=[{...fireAlarmQuickScreen,enabled:true,order:0},{...amokAlarmQuickScreen,enabled:true,order:1}] as any;
 const content=createServiceItem('content',{sectionId:'service'});
 usePresentation.setState({items:[content],mode:'preview',previewLayout:'grid',onAir:false,previewItemId:content.id,previewSlideId:content.slides[0].id});
 const {container}=render(<ProductionWorkspace canEdit quickScreens={quickScreens}/>);
 expect(container.querySelector('.quick-screen-thumb>.alarm-quick-screen.alarm-fire')).not.toBeNull();
 expect(container.querySelector('.quick-screen-thumb>.alarm-quick-screen.alarm-amok')).not.toBeNull();
});
it('marks start and end of the sermon recording with record and stop icons',()=>{
 vi.stubGlobal('ResizeObserver',class{observe(){}unobserve(){}disconnect(){}});Element.prototype.scrollIntoView=()=>{};
 usePreferences.setState({language:'de',germanRegion:null});
 const content=createServiceItem('content',{sectionId:'service'}),start={...createServiceItem('content',{sectionId:'service'}),type:'sermonRecordingStart',slides:[]} as any,end={...createServiceItem('content',{sectionId:'service'}),type:'sermonRecordingEnd',slides:[]} as any;
 start.order=0;content.order=1;end.order=2;
 usePresentation.setState({items:[start,content,end],mode:'preview',previewLayout:'grid',onAir:false,previewItemId:content.id,previewSlideId:content.slides[0].id});
 const {container}=render(<ProductionWorkspace canEdit/>);
 expect([...container.querySelectorAll('.preview-sermon-marker [data-icon]')].map(icon=>icon.getAttribute('data-icon'))).toEqual(['sermon-record','sermon-stop']);
});
