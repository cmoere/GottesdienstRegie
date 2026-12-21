import{useEffect,useRef}from'react';import{create}from'zustand';
import{readWeatherWarningReply,warningEligible,type WeatherWarningReply,type WeatherWarningState}from'../../shared/weatherWarnings';
import{usePresentation}from'../store';import{useLiveOutputPreview}from'../liveOutputPreview';import{usePreferences,type QuickScreenConfig}from'../preferences';import{normalizeExternalSettings}from'../externalLoop/model';import{AppClock}from'../community/AppClock';import{WeatherWarningSession}from'./session';import{translateAnnouncement}from'../announcements/translation';import{setWeatherWarningSlideAvailable,setWeatherWarningPresent}from'./availability';import{startDeviceLocation}from'../deviceLocation';
export const useWeatherWarnings=create<{state:WeatherWarningState|null;status:string}>(()=>({state:null,status:'Noch nicht geladen'}));
export function WeatherWarningsController({quick}:{quick:QuickScreenConfig|null}){
 const currentQuick=useRef(quick),tickRef=useRef(()=>{});currentQuick.current=quick;useEffect(()=>{tickRef.current()},[quick]);
 useEffect(()=>{
  startDeviceLocation();
  const session=new WeatherWarningSession();let reply:WeatherWarningReply|null=null,translations=new Map<string,NonNullable<WeatherWarningReply['warnings'][number]['english']>|'failed'|'pending'>(),disposed=false,lastKey='',lastPoll=-Infinity,sequence=0,busy=false,lastState:WeatherWarningState|null=null;
  const textKey=(warning:WeatherWarningReply['warnings'][number])=>JSON.stringify([warning.headline,warning.description,warning.instruction??'']);
  // Translations run one at a time on the local model and are kept per warning text.
  const translate=(warning:WeatherWarningReply['warnings'][number])=>{
   const key=textKey(warning);if(translations.has(key))return;translations.set(key,'pending');const signal=new AbortController().signal;
   void (async()=>{const headline=await translateAnnouncement(warning.headline,signal),description=await translateAnnouncement(warning.description,signal),instruction=warning.instruction?.trim()?await translateAnnouncement(warning.instruction,signal):undefined;return{headline,description,...(instruction?{instruction}:{})}})()
    .then(value=>{if(disposed)return;translations.set(key,value);tick()}).catch(()=>{if(!disposed)translations.set(key,'failed')});
  };
  const withEnglish=(value:WeatherWarningReply|null):WeatherWarningReply|null=>{
   if(!value||usePreferences.getState().weatherWarningsEnglish!==true)return value;
   return{...value,warnings:value.warnings.map(warning=>{const english=translations.get(textKey(warning));if(english===undefined)translate(warning);return english&&typeof english==='object'?{...warning,english}:warning})};
  };
  const tick=()=>{
   if(disposed)return;const state=usePresentation.getState(),output=useLiveOutputPreview.getState().slide,context=output?.bannerContext;
   const enabled=usePreferences.getState().weatherWarningsEnabled!==false;
   const allowed=enabled&&warningEligible({onAir:state.onAir&&Boolean(output),liveSection:context?.liveSection??'other',countdownActive:context?.countdownActive??false,quickType:currentQuick.current?.type??null});
   const item=state.items.find(item=>item.type==='weather'&&item.enabled&&!item.disabled&&['pre','post'].includes(item.sectionId)),settings=normalizeExternalSettings({...item?.metadata,externalKind:'weather'});
   if(settings.kind!=='weather')return;const location={name:settings.name,latitude:settings.latitude,longitude:settings.longitude},key=JSON.stringify(location),now=AppClock.now().getTime();
   if(key!==lastKey){lastKey=key;reply=null;sequence++;busy=false;lastPoll=-Infinity}
   const reader=window.desktop?.weatherWarnings;
   if(enabled&&!reader){reply=null;useWeatherWarnings.setState({status:'DWD derzeit nicht verfügbar'})}
   if(enabled&&reader&&!busy&&now-lastPoll>=60000){lastPoll=now;busy=true;const id=++sequence;void reader.read(location).then(value=>{
    if(disposed||sequence!==id)return;reply=readWeatherWarningReply(value);busy=false;useWeatherWarnings.setState({status:!reply||reply.status==='unavailable'?'DWD derzeit nicht verfügbar':reply.status==='stale'?'DWD: letzter gültiger Stand':`DWD: ${reply.warnings.length} gültige Warnung(en)`});tick();
   }).catch(()=>{if(disposed||sequence!==id)return;busy=false;reply={status:'unavailable',fetchedAt:0,warnings:[]};useWeatherWarnings.setState({status:'DWD derzeit nicht verfügbar'});tick()})}
   // The warning is its own loop slide (first in the pre-programme, second in the post-programme), only ON AIR and only while a warning is valid.
   const present=enabled&&Boolean(reply&&reply.status!=='unavailable'&&now-reply.fetchedAt<=120000&&reply.warnings.some(row=>Date.parse(row.validFrom)<=now&&Date.parse(row.validUntil)>now));
   setWeatherWarningPresent(present);setWeatherWarningSlideAvailable(present&&state.onAir);
   const next=session.update(withEnglish(reply),allowed,now);if(next!==lastState){lastState=next;useWeatherWarnings.setState({state:next});void window.desktop?.sendWeatherWarnings?.(next)}
  };
  tickRef.current=tick;const offLive=useLiveOutputPreview.subscribe(tick),offState=usePresentation.subscribe(tick),offPreferences=usePreferences.subscribe(tick),timer=setInterval(tick,500);tick();
  return()=>{disposed=true;setWeatherWarningSlideAvailable(false);setWeatherWarningPresent(false);clearInterval(timer);offLive();offState();offPreferences();useWeatherWarnings.setState({state:null});void window.desktop?.sendWeatherWarnings?.(null)};
 },[]);return null;
}
