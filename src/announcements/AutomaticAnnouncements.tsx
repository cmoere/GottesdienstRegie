import {translateAnnouncement} from './translation';
import {resolveSpecialPreset} from './specialPresets';
import {useEffect,useRef} from 'react';
import {usePresentation} from '../store';
import {usePreferences,type QuickScreenConfig} from '../preferences';
import {backgroundAudioEngine} from '../BackgroundAudioEngine';
import {AnnouncementService} from '../community/AnnouncementService';
import {AppClock} from '../community/AppClock';
import {getCommunityAnnouncementRecords,getCommunityRuntimeSnapshot,subscribeCommunityRuntime} from '../community/communityRuntime';
import {AnnouncementRun,AnnouncementScheduler,announcementFailure} from './AnnouncementRun';
import {announcementGongPath,specialAnnouncementGongPath,delayAnnouncementGongPath,normalizeAnnouncementSettings,isBundledAnnouncementVoice} from './settings';
import {playAnnouncementAudio} from './AnnouncementPlayer';
import {useSpeechStatus} from './AnnouncementIndicator';
import {generalAnnouncementProbe,registerAnnouncementTestController,registerSpecialAnnouncementController,type SpecialAnnouncementSelection} from './AnnouncementTestRequests';
import {DelayAnnouncementGate,buildDelayAnnouncement} from './DelayAnnouncement';
import {serviceDelayTimes,localServiceTime} from '../serviceDelayModel';
import type {SpokenAnnouncement} from './types';

/** Mounted once by the control shell, never by MAIN or preview/output renderers. */
export function AutomaticAnnouncements({quick}:{quick:QuickScreenConfig|null}){
 const quickRef=useRef(quick),tickRef=useRef<()=>void>(()=>{});quickRef.current=quick;
 useEffect(()=>{tickRef.current()},[quick]);
 useEffect(()=>{
  const bridge=window.desktop?.announcements;
  if(!bridge?.synthesize||!bridge.cancel||!bridge.setIndicator)return;
  let disposed=false,settings=normalizeAnnouncementSettings(null),activeKey='',activeRevision='',activeId='';
  let probe:{row:SpokenAnnouncement;key:string}|null=null,quietUntil=0;
  let special:{row:SpokenAnnouncement;key:string;selection:SpecialAnnouncementSelection}|null=null;
  let delay:{row:SpokenAnnouncement;key:string;session:string}|null=null;
  let communityEvents=getCommunityRuntimeSnapshot().events;
  let delaySourceKey='',lastServiceTime='',localEffective:number|undefined,localEventTime:number|undefined;
  const delayGate=new DelayAnnouncementGate();
  const scheduler=new AnnouncementScheduler(),service=new AnnouncementService();
  const context=()=>{
   const state=usePresentation.getState(),section=state.items.find(item=>item.id===state.liveItemId)?.sectionId,quick=quickRef.current;
   return state.onAir&&(section==='pre'||section==='post')&&(!quick||quick.type==='countdown')?section:null;
  };
  // Saved libraries are unrelated to interval playback and may contain long texts.
  const key=()=>`${context()??''}:${JSON.stringify([settings.enabled,settings.intervalMinutes,settings.musicRemainingPercent,settings.voiceId,settings.speakerId,settings.voiceAccepted,settings.reading])}:${JSON.stringify(usePreferences.getState().audioRouting)}`;
  const rows=()=>service.getSpoken(getCommunityAnnouncementRecords(),AppClock.now());
  const probeKey=()=>`${usePresentation.getState().onAir}:${context()??''}:${quickRef.current?.id??''}:${JSON.stringify(usePreferences.getState().audioRouting)}`;
  const probeAllowed=()=>!usePresentation.getState().onAir||Boolean(context());
  const manualKey=()=>JSON.stringify([usePresentation.getState().presentationId,usePresentation.getState().onAir,settings.voiceId,settings.reading,usePreferences.getState().audioRouting]);
  const manualAllowed=()=>!quickRef.current||quickRef.current.type==='countdown';
  const specialRow=(selection:SpecialAnnouncementSelection):SpokenAnnouncement|undefined=>{
   if(selection.kind==='preset')return resolveSpecialPreset(selection.id,'de');
   if(selection.kind==='message')return rows().find(row=>row.id===selection.id);
   const row=settings.specialAnnouncements?.find(row=>row.id===selection.id);
   return row?{...row,englishText:row.textEn,revision:JSON.stringify(row),priority:'normal'}:undefined;
  };
  const delaySession=()=>{const state=usePresentation.getState();return state.onAir&&state.eventLink?.eventKey?JSON.stringify([state.presentationId,state.eventLink.eventKey,state.date,state.liveSessionStartedAtMs,state.serviceSession?.delayEpoch]):null};
  const delayTimes=()=>{
   const state=usePresentation.getState(),item=state.items.find(value=>value.id===state.liveItemId);
   const session=delaySession();
   if(session!==delaySourceKey){delaySourceKey=session??'';lastServiceTime=state.serviceTime;localEffective=undefined;localEventTime=undefined}
   if(!session||!settings.enabled||!isBundledAnnouncementVoice(settings.voiceId)||settings.delayAnnouncements===false||state.serviceSession?.started||!manualAllowed())return null;
   if(item?.sectionId==='post'||!(item?.sectionId==='pre'||item?.sectionId==='warmup'||item?.type==='countdown'||item?.type==='loopCountdown'||quickRef.current?.type==='countdown'))return null;
   const raw=serviceDelayTimes({date:state.date,serviceTime:state.serviceTime,eventKey:state.eventLink?.eventKey,linkedTime:state.eventLink?.timeSnapshot},communityEvents);
   if(!raw)return null;
   if(state.serviceTime!==lastServiceTime){lastServiceTime=state.serviceTime;localEffective=localServiceTime(state.date,state.serviceTime);localEventTime=raw.effectiveAtMs}
   if(localEffective!==undefined&&(raw.effectiveAtMs===localEffective||raw.effectiveAtMs!==localEventTime))localEffective=undefined;
   if(localEffective!==undefined)return {...raw,effectiveAtMs:localEffective};
   // Event identity comes from the current link, never a previous output snapshot.
   return raw;
  };
  const valid=()=>{
   if(disposed)return false;
   if(special)return manualAllowed()&&manualKey()===special.key&&specialRow(special.selection)?.revision===special.row.revision;
   if(delay){const current=buildDelayAnnouncement(delayTimes(),AppClock.now().getTime());return delaySession()===delay.session&&manualKey()===delay.key&&Boolean(current&&(current.revision===delay.row.revision||current.text===delay.row.text&&current.englishText===delay.row.englishText))}
   return probe?probeAllowed()&&probeKey()===probe.key&&(probe.row===generalAnnouncementProbe||rows().some(row=>row.id===probe!.row.id&&row.revision===probe!.row.revision)):Boolean(context())&&settings.enabled&&key()===activeKey&&rows().some(row=>row.id===activeId&&row.revision===activeRevision);
  };
  const indicator=(active:boolean)=>{useSpeechStatus.setState({active});void bridge.setIndicator!(active).catch(()=>{})};
  const run=new AnnouncementRun({
   translate:translateAnnouncement,extraLanguages:()=>settings.extraLanguages??[],
   extraFailed:()=>{if(!disposed)useSpeechStatus.setState({message:'Ansage in weiteren Sprachen nicht möglich. Internetverbindung beim ersten Laden prüfen.'})},
   synthesize:(text,language)=>bridge.synthesize!(text,language),cancelSynthesis:()=>{void bridge.cancel!().catch(()=>{})},
   duck:percent=>backgroundAudioEngine.setAnnouncementDucking(percent),indicator,
   play:async(kind,data,signal,playing)=>{
    if(!valid())return;
    const url=kind==='gong'?new URL(special?specialAnnouncementGongPath:delay?delayAnnouncementGongPath:announcementGongPath,document.baseURI).href:URL.createObjectURL(new Blob([Uint8Array.from(data)],{type:'audio/wav'}));
    try{await playAnnouncementAudio(url,signal,playing,usePreferences.getState().audioRouting)}finally{if(kind==='speech')URL.revokeObjectURL(url)}
   },
  });
  const tick=()=>{
   if(disposed)return;
   const now=AppClock.now().getTime(),delayRow=delayGate.next(delaySession(),delayTimes(),now,run.busy);
   // Both schedulers must see OFF AIR even while a cancelled player is cleaning up.
   const row=scheduler.next({now,context:context(),settings,rows:rows(),busy:run.busy||now<quietUntil||Boolean(delayRow)});
   if(run.busy&&!valid()){run.cancel();return}
   if(useSpeechStatus.getState().active)void bridge.setIndicator!(true).catch(()=>{});
   if(delayRow){
    delay={row:delayRow,key:manualKey(),session:delaySession()!};useSpeechStatus.setState({message:''});
    void run.start(delayRow,settings.musicRemainingPercent,valid).catch(reason=>{if(!disposed)useSpeechStatus.setState({message:announcementFailure(reason,'Verspätungsansage fehlgeschlagen. Stimme und Audioausgang prüfen.')})}).finally(()=>{delay=null});return;
   }
   if(!row)return;
   activeKey=key();activeId=row.id;activeRevision=row.revision;useSpeechStatus.setState({message:''});
   void run.start(row,settings.musicRemainingPercent,valid).catch(reason=>{if(!disposed)useSpeechStatus.setState({message:announcementFailure(reason,'Durchsage nicht verfügbar. Mitgelieferte Stimme und Background-Audio-Ausgang prüfen.')})});
  };
  const offTest=registerAnnouncementTestController({
   async start(selection,musicPercent){
    if(disposed||run.busy)throw Error('Es läuft bereits eine Durchsage.');
    if(!probeAllowed())throw Error('Während eines laufenden Gottesdienstes oder einer Notfallanzeige ist keine Tonprobe möglich.');
    if(!Number.isFinite(musicPercent)||musicPercent<0||musicPercent>100)throw Error('Bitte einen Musikpegel zwischen 0 und 100 Prozent wählen.');
    const row=selection.kind==='general'?generalAnnouncementProbe:rows().find(value=>value.id===selection.id);
    if(!row)throw Error('Die gewählte Durchsage ist nicht mehr freigegeben.');
    probe={row,key:probeKey()};useSpeechStatus.setState({testing:true,message:''});
    try{await run.start(row,musicPercent,valid)}
    catch(reason){const message=announcementFailure(reason,'Tonprobe fehlgeschlagen. Stimme und Background-Audio-Ausgang prüfen.');if(!disposed)useSpeechStatus.setState({message});throw Error(message)}
    finally{probe=null;quietUntil=AppClock.now().getTime()+settings.intervalMinutes*60_000;if(!disposed)useSpeechStatus.setState({testing:false})}
   },
   stop(){if(probe)run.cancel()},
  });
  const offSpecial=registerSpecialAnnouncementController({
   async start(selection){
    if(disposed||run.busy)throw Error('Es läuft bereits eine Durchsage.');
    // Saving and its IPC notification can race a quick click on Play.
    try{settings=normalizeAnnouncementSettings(await bridge.readSettings())}
    catch{throw Error('Ansageneinstellungen konnten nicht geladen werden.')}
    if(disposed||run.busy)throw Error('Es läuft bereits eine Durchsage.');
    if(!manualAllowed())throw Error('Während einer Notfallanzeige ist keine Sonderansage möglich.');
    const row=specialRow(selection);if(!row)throw Error('Die gewählte Sonderansage ist nicht mehr verfügbar.');
    special={row,key:manualKey(),selection};useSpeechStatus.setState({manual:true,message:''});
    try{await run.start(row,settings.musicRemainingPercent,valid)}
    catch(reason){throw Error(announcementFailure(reason,'Sonderansage fehlgeschlagen. Stimme und Audioausgang prüfen.'))}
    finally{special=null;quietUntil=AppClock.now().getTime()+settings.intervalMinutes*60_000;if(!disposed)useSpeechStatus.setState({manual:false})}
   },
   stop(){if(special)run.cancel()},
  });
  let readRevision=0;
  const reload=()=>{const revision=++readRevision;void bridge.readSettings().then(value=>{if(disposed||revision!==readRevision)return;settings=normalizeAnnouncementSettings(value);tick()}).catch(()=>{settings=normalizeAnnouncementSettings(null);run.cancel();if(!disposed)useSpeechStatus.setState({message:'Ansageneinstellungen konnten nicht geladen werden.'})})};
  tickRef.current=tick;
  const deviceChanged=()=>run.cancel();
  const stopForEngineChange=()=>{settings={...settings,enabled:false};run.cancel();tick()};
  const offStore=usePresentation.subscribe(tick),offPrefs=usePreferences.subscribe(tick),offCommunity=subscribeCommunityRuntime(()=>{communityEvents=getCommunityRuntimeSnapshot().events;tick()});
  window.addEventListener('gottesdienstregie:announcement-settings',reload);navigator.mediaDevices?.addEventListener('devicechange',deviceChanged);
  window.addEventListener('gottesdienstregie:announcement-stop',stopForEngineChange);
  const timer=window.setInterval(tick,1000);reload();
  return()=>{disposed=true;tickRef.current=()=>{};clearInterval(timer);offStore();offPrefs();offCommunity();offTest();offSpecial();window.removeEventListener('gottesdienstregie:announcement-settings',reload);window.removeEventListener('gottesdienstregie:announcement-stop',stopForEngineChange);navigator.mediaDevices?.removeEventListener('devicechange',deviceChanged);run.cancel();indicator(false);useSpeechStatus.setState({testing:false,manual:false})};
 },[]);
 return null;
}
