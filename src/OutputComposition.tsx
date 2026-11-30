import {ServiceDelayNotice,useVisibleServiceDelay} from './ServiceDelayNotice';
import {useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import type {BannerOutputState} from './outputState';
import {AnnouncementBanner} from './AnnouncementBanner';
import {LiveAnnotationOverlay,useLiveAnnotations} from './LiveAnnotations';
import {AppClock} from './community/AppClock';
import './outputComposition.css';
import {SectionInfoStrip} from './SectionInfoStrip';
import type {SectionInfoSnapshot} from '../shared/sectionInfoStrip';
import {ServiceCountdownBadge} from './ServiceCountdownBadge';
import {AnnouncementIndicator,useSpeechStatus} from './announcements/AnnouncementIndicator';
import type{WeatherWarningState}from'../shared/weatherWarnings';import{useCurrentWeatherWarning,WeatherWarningBanner}from'./weatherWarnings/WeatherWarningBanner';
export function OutputComposition({children,banner,testOverlay,serviceCountdownAtMs,hideCountdown=false,serviceDelay,hideServiceDelay=hideCountdown,weatherWarnings,announcementActive,annotations,sectionInfo}:{sectionInfo?:SectionInfoSnapshot;children:ReactNode;banner:BannerOutputState|null;testOverlay?:ReactNode;serviceCountdownAtMs?:number;hideCountdown?:boolean;serviceDelay?:import("../shared/serviceDelay").ServiceDelaySnapshot|null;hideServiceDelay?:boolean;weatherWarnings?:WeatherWarningState|null;announcementActive?:boolean;annotations?:import('../shared/liveAnnotations').AnnotationState|null}){
  const area=useRef<HTMLDivElement>(null),fit=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const update=(entry?:ResizeObserverEntry)=>{const node=area.current,target=fit.current;if(!node||!target)return;const width=entry?.contentRect.width??node.clientWidth,height=entry?.contentRect.height??node.clientHeight;if(width>0&&height>0)target.style.setProperty('--output-fit-unit',Math.min(width/100,height*16/9/100)+'px')};
    update();const observer=typeof ResizeObserver==='undefined'?undefined:new ResizeObserver(entries=>update(entries[0]));if(area.current)observer?.observe(area.current);return()=>observer?.disconnect();
  },[]);
  const delay=useVisibleServiceDelay(serviceDelay,hideServiceDelay);
  const localAnnotations=useLiveAnnotations(state=>state.state);
  const localAnnouncementActive=useSpeechStatus(state=>state.active);
  const warning=useCurrentWeatherWarning(weatherWarnings);
  const [now,setNow]=useState(()=>AppClock.now().getTime());
  useEffect(()=>{if(!banner?.reserved)return;let frame=0;const tick=()=>{setNow(AppClock.now().getTime());frame=requestAnimationFrame(tick)};frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame)},[banner?.reserved]);
  const info=sectionInfo&&(sectionInfo.showTime||sectionInfo.showDate||sectionInfo.showTitle&&sectionInfo.title)?sectionInfo:undefined;
  return <div className="output-composition" data-service-delay={Boolean(delay)} data-section-info={info?.position} data-banner-position={banner?.reserved?banner.position:'none'} data-weather-warning={Boolean(warning)}>
    <div ref={area} className="output-content-area"><div ref={fit} className="output-content-fit">{children}</div></div>
    {banner?.reserved&&<div className="output-banner-layer"><AnnouncementBanner state={banner} nowMs={now} reducedMotion={banner.reducedMotion??false}/></div>}
    {delay&&<ServiceDelayNotice notice={delay}/>}
    {info&&<SectionInfoStrip info={info}/>}
    {!hideCountdown&&!delay&&<ServiceCountdownBadge startsAtMs={serviceCountdownAtMs}/>}
    {warning&&<div className="output-weather-layer"><WeatherWarningBanner current={warning}/></div>}
    {!hideCountdown&&<LiveAnnotationOverlay state={annotations===undefined?localAnnotations:annotations}/>}
    {testOverlay}
    {(announcementActive??localAnnouncementActive)&&<AnnouncementIndicator/>}
  </div>;
}
