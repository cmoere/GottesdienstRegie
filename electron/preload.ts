import { contextBridge, ipcRenderer, sharedTexture } from "electron";
import {createRendererReplayStream,onceSuccessful} from './RendererReplayStream';
import {installPowerPointFrameReceiver} from './PowerPointFrameReceiver';

// No page API for textures, VideoFrames or native window identities. Main
// authorizes each receiver; auxiliary windows get no binding and remain idle.
addEventListener('DOMContentLoaded',()=>{
  if(!sharedTexture?.setSharedTextureReceiver)return;
  installPowerPointFrameReceiver({
    invoke:channel=>ipcRenderer.invoke(channel).catch(()=>null),
    send:(channel,value)=>ipcRenderer.send(channel,value),
    listen:(channel,callback)=>{const listener=(_event:Electron.IpcRendererEvent,value:unknown)=>callback(value);ipcRenderer.on(channel,listener);return()=>{ipcRenderer.removeListener(channel,listener)}},
    receive:callback=>sharedTexture.setSharedTextureReceiver(callback),
  });
});

const communityStream=(channel:string)=>createRendererReplayStream<unknown>(publish=>ipcRenderer.on(channel,(_event,value:unknown)=>publish(value)));
const communityEvents=communityStream('community:events'),communityRooms=communityStream('community:rooms'),communityAnnouncements=communityStream('community:announcements'),communityConnection=communityStream('community:connection');
const startCommunity=onceSuccessful(()=>ipcRenderer.invoke('community:start'));

contextBridge.exposeInMainWorld("desktop", {
  sharedSettings:{publishAll:()=>ipcRenderer.invoke('shared-settings:publish-all'),state:()=>ipcRenderer.invoke('shared-settings:state'),get:()=>ipcRenderer.invoke('shared-settings:get') as Promise<Record<string,unknown>>,publish:(section:string,value:unknown)=>ipcRenderer.invoke('shared-settings:publish',section,value),onState:(callback:(state:unknown)=>void)=>{const listener=(_event:Electron.IpcRendererEvent,state:unknown)=>callback(state);ipcRenderer.on('shared-settings:state',listener);return()=>{ipcRenderer.removeListener('shared-settings:state',listener)}},onApply:(callback:(entry:{section:string;value:unknown})=>void)=>{const listener=(_event:Electron.IpcRendererEvent,entry:{section:string;value:unknown})=>callback(entry);ipcRenderer.on('shared-settings:apply',listener);return()=>{ipcRenderer.removeListener('shared-settings:apply',listener)}}},
  systemAudio:{state:()=>ipcRenderer.invoke('system-audio:state'),onState:(callback:(state:import('./systemAudio/SystemVolumeMonitor').SystemVolumeState)=>void)=>{const listener=(_event:Electron.IpcRendererEvent,state:import('./systemAudio/SystemVolumeMonitor').SystemVolumeState)=>callback(state);ipcRenderer.on('system-audio:state',listener);return()=>{ipcRenderer.removeListener('system-audio:state',listener)}}},
  serviceReminder:{show:(copy:import('./OnAirReminderDialog').OnAirReminderCopy)=>ipcRenderer.invoke('service-reminder:show',copy),close:()=>ipcRenderer.invoke('service-reminder:close')},
  powerPoint:{
    thumbnail:(sourceHash:string,slideId:number)=>ipcRenderer.invoke(location.hash.startsWith('#output-next-preview')?'remote:next-thumbnail':'powerpoint:thumbnail',sourceHash,slideId),
    take:(sourceHash:string,slideId:number)=>ipcRenderer.invoke('powerpoint:take',sourceHash,slideId),
    command:(operation:'play'|'pause'|'next'|'previous'|'goto',slideId?:number)=>ipcRenderer.invoke('powerpoint:command',operation,slideId),
    stop:()=>ipcRenderer.invoke('powerpoint:stop'),
    onState:(callback:(value:import('./PowerPointPlayback').PowerPointTake)=>void)=>{const listener=(_event:Electron.IpcRendererEvent,value:import('./PowerPointPlayback').PowerPointTake)=>callback(value);ipcRenderer.on('powerpoint:state',listener);return()=>ipcRenderer.removeListener('powerpoint:state',listener)},
    onFault:(callback:(code:string)=>void)=>{const listener=(_event:Electron.IpcRendererEvent,code:string)=>callback(code);ipcRenderer.on('powerpoint:fault',listener);return()=>ipcRenderer.removeListener('powerpoint:fault',listener)},
  },
  ...(!location.hash.startsWith('#output')?{externalLoop:{read:(request:import('../shared/externalLoop').ExternalRequest)=>ipcRenderer.invoke('external-loop:read',request),searchTransitStops:(query:string)=>ipcRenderer.invoke('external-loop:transit-stops',query),searchLocations:(query:string)=>ipcRenderer.invoke('external-loop:weather-locations',query)}}:{}),
  regionalSettings:{read:()=>ipcRenderer.invoke('regional:selection-read'),write:(value:import('../shared/regional/catalog').RegionalSelection)=>ipcRenderer.invoke('regional:selection-set',value)},
  shazam:(title:string,artist?:string)=>ipcRenderer.invoke('now-playing:shazam',title,artist),
  followAlong:{setEnabled:(enabled:boolean)=>ipcRenderer.invoke('follow-along:set-enabled',enabled),status:()=>ipcRenderer.invoke('follow-along:status'),update:(snapshot:unknown)=>ipcRenderer.invoke('follow-along:update',snapshot)},
  community:{statisticsQuiz:()=>ipcRenderer.invoke('community:statistics-quiz'),communionRules:()=>ipcRenderer.invoke('community:communion-rules') as Promise<Record<string,unknown>|null>,saalscreenExtras:(day:string)=>ipcRenderer.invoke('community:saalscreen-extras',day),localTestEvents:(enabled:boolean,roomId:string)=>ipcRenderer.invoke('community:local-test-events',enabled,roomId) as Promise<boolean>,quiz:()=>ipcRenderer.invoke('community:quiz-read'),sermonPreacher:(date:string)=>ipcRenderer.invoke('community:sermon-preacher',date) as Promise<string|null>,sermons:()=>ipcRenderer.invoke('community:sermons-read'),onSermons:(callback:(value:import('../shared/sermons').SermonSnapshot)=>void)=>{const listener=(_event:Electron.IpcRendererEvent,value:import('../shared/sermons').SermonSnapshot)=>callback(value);ipcRenderer.on('community:sermons',listener);return()=>ipcRenderer.removeListener('community:sermons',listener)},delayReasons:()=>ipcRenderer.invoke('community:delay-reasons'),start:startCommunity,updateEvent:(eventKey:string,patch:Record<string,unknown>)=>ipcRenderer.invoke('community:update-event',eventKey,patch),onEvents:communityEvents.subscribe,onRooms:communityRooms.subscribe,onAnnouncements:communityAnnouncements.subscribe,onConnection:communityConnection.subscribe},
  musicServices:{open:(url:string)=>ipcRenderer.invoke('music-services:open',url)},
  announcementsExternalDuck:(percent:number|null)=>ipcRenderer.invoke('announcements:external-duck',percent),
  announcementCloud:{status:(provider:string)=>ipcRenderer.invoke('announcements:cloud-status',provider),setKey:(provider:string,value:string|null)=>ipcRenderer.invoke('announcements:cloud-key-set',provider,value),test:()=>ipcRenderer.invoke('announcements:cloud-test')},
  announcementMedia:{
    hold:(held:boolean,resume:boolean)=>ipcRenderer.invoke('announcements:media-hold',held,resume),
    onActivity:(callback:(value:unknown)=>void)=>{const listener=(_event:Electron.IpcRendererEvent,value:unknown)=>callback(value);ipcRenderer.on('announcements:media-activity',listener);return()=>{ipcRenderer.removeListener('announcements:media-activity',listener)}},
    report:(value:unknown)=>ipcRenderer.send('outputs:media-activity',value),
    onHold:(callback:(value:unknown)=>void)=>{const listener=(_event:Electron.IpcRendererEvent,value:unknown)=>callback(value);ipcRenderer.on('outputs:media-hold',listener);return()=>{ipcRenderer.removeListener('outputs:media-hold',listener)}},
  },
  announcements:{onSettingsChanged:(callback:()=>void)=>{const listener=()=>callback();ipcRenderer.on('announcements:settings-changed',listener);return()=>{ipcRenderer.removeListener('announcements:settings-changed',listener)}},sharedState:()=>ipcRenderer.invoke('shared-settings:state'),onSharedState:(callback:(state:import('../src/announcements/settings').SharedAnnouncementState)=>void)=>{const listener=(_event:Electron.IpcRendererEvent,state:import('../src/announcements/settings').SharedAnnouncementState)=>callback(state);ipcRenderer.on('shared-settings:state',listener);return()=>{ipcRenderer.removeListener('shared-settings:state',listener)}},readSettings:()=>ipcRenderer.invoke('announcements:settings-read'),writeSettings:(value:import('../src/announcements/settings').AnnouncementSettings)=>ipcRenderer.invoke('announcements:settings-write',value),engineStatus:()=>ipcRenderer.invoke('announcements:engine-status'),chooseEngine:()=>ipcRenderer.invoke('announcements:engine-choose'),synthesize:(text:string,language?:import('../src/announcements/languages').AnnouncementLanguage)=>ipcRenderer.invoke('announcements:synthesize',text,language),prepareLanguage:(language:import('../src/announcements/languages').ExtraAnnouncementLanguage)=>ipcRenderer.invoke('announcements:prepare-language',language),cancel:()=>ipcRenderer.invoke('announcements:cancel'),setIndicator:(active:boolean)=>ipcRenderer.invoke('announcements:indicator-set',active),getIndicator:()=>ipcRenderer.invoke('announcements:indicator-get'),onIndicator:(callback:(state:{revision:number;active:boolean})=>void)=>{const listener=(_event:Electron.IpcRendererEvent,state:{revision:number;active:boolean})=>callback(state);ipcRenderer.on('announcements:indicator',listener);return()=>ipcRenderer.removeListener('announcements:indicator',listener)}},
  deviceSettings:{readOsb:()=>ipcRenderer.invoke('device-settings:osb-read'),writeOsb:(value:unknown)=>ipcRenderer.invoke('device-settings:osb-write',value),readBannerPosition:()=>ipcRenderer.invoke('device-settings:banner-position-read'),writeBannerPosition:(value:'top'|'bottom')=>ipcRenderer.invoke('device-settings:banner-position-write',value)},
  radio:{startMetadata:(stationId:string,streamUrl:string,sessionId?:string,channel?:'background'|'preview')=>ipcRenderer.invoke('radio:metadata-start',stationId,streamUrl,sessionId,channel),stopMetadata:(sessionId?:string,channel?:'background'|'preview')=>ipcRenderer.invoke('radio:metadata-stop',sessionId,channel),onMetadata:(callback:(value:unknown)=>void)=>{const listener=(_event:Electron.IpcRendererEvent,value:unknown)=>callback(value);ipcRenderer.on('radio:metadata',listener);return()=>ipcRenderer.removeListener('radio:metadata',listener)}},
  spotify:{status:()=>ipcRenderer.invoke('spotify:status'),connect:()=>ipcRenderer.invoke('spotify:connect'),disconnect:()=>ipcRenderer.invoke('spotify:disconnect'),search:(query:string,offset?:number)=>ipcRenderer.invoke('spotify:search',query,offset),resolve:(url:string)=>ipcRenderer.invoke('spotify:resolve',url),open:(url:string)=>ipcRenderer.invoke('spotify:open',url)},
  spelling:{setLanguage:(language:string)=>ipcRenderer.invoke('spelling:set-language',language)},
  platform:{appearance:()=>ipcRenderer.invoke('platform:appearance')},
  lifecycle: {
    ready: () => ipcRenderer.send("lifecycle:ready"),
    prepared: (document: unknown) => ipcRenderer.send("lifecycle:prepared", document),
    onClosing: (callback: () => void) => {
      const listener = () => callback();
      ipcRenderer.on("lifecycle:closing", listener);
      return () => ipcRenderer.removeListener("lifecycle:closing", listener);
    },
  },
  operator: {
    fullscreen:()=>ipcRenderer.invoke('window:fullscreen-state'),
    control:(action:string)=>ipcRenderer.invoke('window:control',action),
    onFullscreen:(callback:(value:boolean)=>void)=>{const listener=(_event:Electron.IpcRendererEvent,value:boolean)=>callback(value);ipcRenderer.on('window:fullscreen-state',listener);return()=>ipcRenderer.removeListener('window:fullscreen-state',listener)},
    getPreferences: () => ipcRenderer.invoke("window-preferences:get"),
    setPreferences: (patch: unknown) =>
      ipcRenderer.invoke("window-preferences:set", patch),
    toggleFullscreen: () => ipcRenderer.invoke("window:toggle-fullscreen"),
  },
  displays: () => ipcRenderer.invoke("displays:list"),
  outputDisplays: {
    read: () => ipcRenderer.invoke('device-settings:output-displays-read'),
    write: (assignments:Record<string,string>,options?:import('../src/outputDisplayProfileTypes').OutputDisplayWriteOptions) => ipcRenderer.invoke('device-settings:output-displays-write',assignments,options),
  },
  onDisplaysChanged: (callback: (displays: unknown) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, displays: unknown) =>
      callback(displays);
    ipcRenderer.on("displays:changed", listener);
    return () => ipcRenderer.removeListener("displays:changed", listener);
  },
  identifyDisplays: (assignments: Record<string, string>) =>
    ipcRenderer.invoke("displays:identify", assignments),
  preflight: (assignments: Record<string, string>, presentation: unknown) =>
    ipcRenderer.invoke("outputs:preflight", assignments, presentation),
  goOnAir: (assignments: Record<string, string>, payload: unknown) =>
    ipcRenderer.invoke("outputs:on-air", assignments, payload),
  goOffAir: () => ipcRenderer.invoke("outputs:off-air"),
  switchMainOutput: (displayId:number) => ipcRenderer.invoke('outputs:switch-main',displayId),
  sendLiveSlide: (payload: unknown) =>
    ipcRenderer.invoke("outputs:send-slide", payload),
  sendOutputRole: (role: string, payload: unknown) =>
    ipcRenderer.invoke("outputs:send-role", role, payload),
  sendQuick: (roles: string[], payload: unknown) =>
    ipcRenderer.invoke("outputs:send-quick", roles, payload),
  screenTest:{exportReport:(summary:import('../src/screenTest').ScreenTestSummary,format:'html'|'json')=>ipcRenderer.invoke('screen-test:export',summary,format),restore:(runId:string,previous:unknown)=>ipcRenderer.invoke('outputs:screen-test-restore',runId,previous),report:(result:import('../src/screenTest').ScreenTestReceipt)=>ipcRenderer.invoke('outputs:screen-test-report',result),onResult:(callback:(result:import('../src/screenTest').ScreenTestReceipt)=>void)=>{const listener=(_event:Electron.IpcRendererEvent,result:import('../src/screenTest').ScreenTestReceipt)=>callback(result);ipcRenderer.on('outputs:screen-test-result',listener);return()=>ipcRenderer.removeListener('outputs:screen-test-result',listener)}},
  setOutputAppMode:(state:{mode:'normal'|'test';onAir:boolean})=>ipcRenderer.invoke('outputs:set-app-mode',state),
  getOutputAppMode:()=>ipcRenderer.invoke('outputs:get-app-mode'),
  getOutputState:()=>ipcRenderer.invoke('outputs:get-state'),
  outputTiming:{report:(receipt:import('../shared/outputTiming').OutputPaintReceipt)=>ipcRenderer.invoke('outputs:paint-report',receipt),reportPreview:(receipt:import('../shared/outputTiming').OutputPaintReceipt)=>ipcRenderer.invoke('outputs:preview-paint-report',receipt),get:()=>ipcRenderer.invoke('outputs:timings')},
  localSlides:{status:()=>ipcRenderer.invoke('local-slides:status'),onProgress:(callback:(progress:unknown)=>void)=>{const listener=(_event:unknown,progress:unknown)=>callback(progress);ipcRenderer.on('local-slides:progress',listener);return()=>{ipcRenderer.removeListener('local-slides:progress',listener)}},revise:(request:unknown)=>ipcRenderer.invoke('local-slides:revise',request),readDocument:()=>ipcRenderer.invoke('local-slides:read-document'),download:()=>ipcRenderer.invoke('local-slides:download'),cancelDownload:()=>ipcRenderer.invoke('local-slides:cancel-download'),remove:()=>ipcRenderer.invoke('local-slides:remove'),generate:(request:import('../shared/localSlideDraft').SlideDraftRequest)=>ipcRenderer.invoke('local-slides:generate',request),clarify:(request:import('../shared/localSlideDraft').SlideDraftRequest)=>ipcRenderer.invoke('local-slides:generate',{...request,clarify:true}),cancel:()=>ipcRenderer.invoke('local-slides:cancel')},
  sermonTranscript:{status:()=>ipcRenderer.invoke('sermon-transcript:status'),download:()=>ipcRenderer.invoke('sermon-transcript:download'),cancelDownload:()=>ipcRenderer.invoke('sermon-transcript:cancel-download'),remove:()=>ipcRenderer.invoke('sermon-transcript:remove'),pick:()=>ipcRenderer.invoke('sermon-transcript:pick'),run:(samples:Float32Array)=>ipcRenderer.invoke('sermon-transcript:run',samples),cancel:()=>ipcRenderer.invoke('sermon-transcript:cancel'),save:(value:{text:string;format:'txt'|'srt';name:string})=>ipcRenderer.invoke('sermon-transcript:save',value),onProgress:(callback:(progress:unknown)=>void)=>{const listener=(_event:unknown,progress:unknown)=>callback(progress);ipcRenderer.on('sermon-transcript:progress',listener);return()=>{ipcRenderer.removeListener('sermon-transcript:progress',listener)}},onDownloadProgress:(callback:(status:unknown)=>void)=>{const listener=(_event:unknown,status:unknown)=>callback(status);ipcRenderer.on('sermon-transcript:download-progress',listener);return()=>{ipcRenderer.removeListener('sermon-transcript:download-progress',listener)}}},
  sermonRecording:{status:()=>ipcRenderer.invoke('sermon-recording:status'),configure:(settings:unknown)=>ipcRenderer.invoke('sermon-recording:configure',settings),chooseFolder:()=>ipcRenderer.invoke('sermon-recording:choose-folder'),source:()=>ipcRenderer.invoke('sermon-recording:source') as Promise<string|null>,youtubeShareState:()=>ipcRenderer.invoke('sermon-recording:youtube-share-state'),youtubeShareCheck:()=>ipcRenderer.invoke('sermon-recording:youtube-share-check'),onYoutubeShareState:(callback:(state:import('./YouTubeShareService').YouTubeShareStatus)=>void)=>{const listener=(_event:Electron.IpcRendererEvent,state:import('./YouTubeShareService').YouTubeShareStatus)=>callback(state);ipcRenderer.on('sermon-recording:youtube-share-state',listener);return()=>{ipcRenderer.removeListener('sermon-recording:youtube-share-state',listener)}},youtubeUnshare:()=>ipcRenderer.invoke('sermon-recording:youtube-unshare'),armCapture:()=>ipcRenderer.invoke('sermon-recording:arm-capture') as Promise<boolean>,begin:(input:{date:string;title?:string;container?:'mp4'|'webm';startedAtMs:number})=>ipcRenderer.invoke('sermon-recording:begin',input),append:(chunk:Uint8Array)=>ipcRenderer.invoke('sermon-recording:append',chunk) as Promise<{full:boolean}>,finish:()=>ipcRenderer.invoke('sermon-recording:finish'),youtubeImport:()=>ipcRenderer.invoke('sermon-recording:youtube-import'),youtubeConnect:()=>ipcRenderer.invoke('sermon-recording:youtube-connect')},
  localTiming:{estimate:(request:import('../shared/localTimingEstimate').TimingEstimateRequest)=>ipcRenderer.invoke('local-timing:estimate',request) as Promise<Record<string,number>>,cancel:()=>ipcRenderer.invoke('local-slides:cancel')},
  localModels:{status:()=>ipcRenderer.invoke('local-models:status'),configure:(automatic:boolean)=>ipcRenderer.invoke('local-models:configure',automatic),download:(id:import('./localSlides/LocalModelManager').LocalModelId)=>ipcRenderer.invoke('local-models:download',id),cancelDownload:(id:import('./localSlides/LocalModelManager').LocalModelId)=>ipcRenderer.invoke('local-models:cancel-download',id),remove:(id:import('./localSlides/LocalModelManager').LocalModelId)=>ipcRenderer.invoke('local-models:remove',id)},
  localImages:{status:()=>ipcRenderer.invoke('local-images:status'),generate:(prompt:string)=>ipcRenderer.invoke('local-images:generate',prompt),accept:(ids:string[])=>ipcRenderer.invoke('local-images:accept',ids),discard:()=>ipcRenderer.invoke('local-images:discard')},
  sendAnnouncementBanner:(banner:import('../src/outputState').BannerOutputState|null)=>ipcRenderer.invoke('outputs:send-banner',banner),
  deviceLocation:{read:()=>ipcRenderer.invoke('device-location:read')},
  weatherWarnings:{read:(location:import('../shared/externalLoop').WeatherLocation)=>ipcRenderer.invoke('weather-warnings:read',location)},
  sendServiceDelay:(state:import('../shared/serviceDelay').ServiceDelaySnapshot|null)=>ipcRenderer.invoke('outputs:send-service-delay',state),
  saveReportPdf:(html:string,name:string)=>ipcRenderer.invoke('report:save-pdf',html,name),
  sendStageMessage:(state:{revision:number;text:string;sentAtMs:number}|null)=>ipcRenderer.invoke('outputs:send-stage-message',state),
  sendParentCall:(state:import('../shared/parentCall').ParentCallState|null)=>ipcRenderer.invoke('outputs:send-parent-call',state),
  sendLobbyProgram:(slide:unknown|null)=>ipcRenderer.invoke('outputs:lobby-program',slide),
  sendWeatherWarnings:(state:import('../shared/weatherWarnings').WeatherWarningState|null)=>ipcRenderer.invoke('outputs:send-weather-warnings',state),
  advertising:{read:(source:import('../shared/advertising').AdSource)=>ipcRenderer.invoke('advertising:read',source)},
  sendAnnotations:(state:import('../shared/liveAnnotations').AnnotationState|null)=>ipcRenderer.invoke('outputs:send-annotations',state),
  onOutputState:(callback:(payload:unknown)=>void)=>{const listener=(_event:Electron.IpcRendererEvent,payload:unknown)=>callback(payload);ipcRenderer.on('outputs:state',listener);return()=>ipcRenderer.removeListener('outputs:state',listener)},
  onLiveSlide: (callback: (payload: unknown) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, payload: unknown) =>
      callback(payload);
    ipcRenderer.on("outputs:slide", listener);
    return () => ipcRenderer.removeListener("outputs:slide", listener);
  },
  onQuick: (callback: (payload: unknown) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, payload: unknown) =>
      callback(payload);
    ipcRenderer.on("outputs:quick", listener);
    return () => ipcRenderer.removeListener("outputs:quick", listener);
  },
  onOutputAppMode:(callback:(payload:unknown)=>void)=>{const listener=(_event:Electron.IpcRendererEvent,payload:unknown)=>callback(payload);ipcRenderer.on('outputs:app-mode',listener);return()=>ipcRenderer.removeListener('outputs:app-mode',listener)},
  onOutputStatus: (callback: (payload: unknown) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, payload: unknown) =>
      callback(payload);
    ipcRenderer.on("outputs:status", listener);
    return () => ipcRenderer.removeListener("outputs:status", listener);
  },
  notifyMediaEnded: (behavior: string) =>
    ipcRenderer.send("outputs:media-ended", behavior),
  serviceContext: {
    open: (
      position: { x: number; y: number },
      entries: unknown[],
      theme?: "system" | "light" | "dark",
    ) => ipcRenderer.invoke("service-context:open", position, entries, theme),
    onCommand: (callback: (id: string) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, id: string) =>
        callback(id);
      ipcRenderer.on("service-context:command", listener);
      return () =>
        ipcRenderer.removeListener("service-context:command", listener);
    },
  },
  slideExport: {
    copy: (dataUrl: string) => ipcRenderer.invoke("slide-export:copy", dataUrl),
    save: (
      dataUrl: string,
      suggestedName: string,
      format: "png" | "jpeg" = "png",
    ) =>
      ipcRenderer.invoke("slide-export:save", dataUrl, suggestedName, format),
  },
  onMediaEnded: (callback: (behavior: string) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, behavior: string) =>
      callback(behavior);
    ipcRenderer.on("outputs:media-ended", listener);
    return () => ipcRenderer.removeListener("outputs:media-ended", listener);
  },
  presentation: {
    list: (options?: { archived?: boolean; trashed?: boolean }) =>
      ipcRenderer.invoke("presentation:list", options),
    create: (input: { title?: string; date?: string; template?: unknown }) =>
      ipcRenderer.invoke("presentation:create", input),
    save: (document: unknown) =>
      ipcRenderer.invoke("presentation:save", document),
    load: (id?: string) => ipcRenderer.invoke("presentation:load", id),
    duplicate: (
      id: string,
      options?: {
        title?: string;
        date?: string;
        keepServiceTime?: boolean;
        keepMediaReferences?: boolean;
        keepTargetStartTimes?: boolean;
      },
    ) => ipcRenderer.invoke("presentation:duplicate", id, options),
    rename: (id: string, title: string) =>
      ipcRenderer.invoke("presentation:rename", id, title),
    archive: (id: string, value: boolean) =>
      ipcRenderer.invoke("presentation:archive", id, value),
    trash: (id: string, value: boolean) =>
      ipcRenderer.invoke("presentation:trash", id, value),
    import: (kind: "office" | "text" | "gottesdienstregie" | "all" = "all") =>
      ipcRenderer.invoke("presentation:import", kind),
    export: (id: string) => ipcRenderer.invoke("presentation:export", id),
    backup: (id: string) => ipcRenderer.invoke("presentation:backup", id),
    recovery: () => ipcRenderer.invoke("presentation:recovery"),
    saveRecovery: (document:unknown) => ipcRenderer.invoke("presentation:recovery-save",document),
    beginSession: () => ipcRenderer.invoke("presentation:session-start"),
    markClean: () => ipcRenderer.invoke("presentation:mark-clean"),
  },
  openExternal: (url: string) => ipcRenderer.invoke("external:open", url),
  media: {
    list: () => ipcRenderer.invoke("media:list"),
    markUsed: (id:string) => ipcRenderer.invoke("media:mark-used",id),
    import: (kind?: "audio" | "video") =>
      ipcRenderer.invoke("media:import", kind),
    saveGenerated: (input: unknown) => ipcRenderer.invoke("media:save-generated", input),
    update: (id: string, patch: unknown) =>
      ipcRenderer.invoke("media:update", id, patch),
    setRemoteFavorite: (asset: unknown, favorite: boolean) =>
      ipcRenderer.invoke("media:set-remote-favorite", asset, favorite),
    remove: (id: string) => ipcRenderer.invoke("media:remove", id),
    onlineStatus: () => ipcRenderer.invoke("media:online-status"),
    onlineList: () => ipcRenderer.invoke("media:online-list"),
    cloudList: () => ipcRenderer.invoke("media:cloud-list"),
    unsplashSearch: (query: string, accessKey: string, page?: number) =>
      ipcRenderer.invoke("media:unsplash-search", query, accessKey, page),
    legacyList: () => ipcRenderer.invoke("media:legacy-list"),
    sync: (id: string) => ipcRenderer.invoke("media:sync", id),
    cloudRemove: (id: string) => ipcRenderer.invoke("media:cloud-remove", id),
  },
  songs: {
    import: () => ipcRenderer.invoke("songs:import"),
  },
  translationPacks:{
    list:()=>ipcRenderer.invoke('translation-packs:list'),
    download:(key:string)=>ipcRenderer.invoke('translation-packs:download',key),
    cancel:(key:string)=>ipcRenderer.invoke('translation-packs:cancel',key),
    remove:(key:string)=>ipcRenderer.invoke('translation-packs:remove',key),
    onProgress:(callback:(value:unknown)=>void)=>{const listener=(_event:Electron.IpcRendererEvent,value:unknown)=>callback(value);ipcRenderer.on('translation-packs:progress',listener);return()=>ipcRenderer.removeListener('translation-packs:progress',listener)},
  },
  storage:{
    snapshot:()=>ipcRenderer.invoke('storage:snapshot'),
    clear:(categories:string[])=>ipcRenderer.invoke('storage:clear',categories),
  },
  mediaWindow: {
    open: (
      context: "manage" | "select",
      purpose: "item" | "background" | "foreground" | "audio",
      targetType?: "section" | "serviceItem",
      targetId?: string,
      mediaKind?: string,
    ) =>
      ipcRenderer.invoke(
        "media-window:open",
        context,
        purpose,
        targetType,
        targetId,
        mediaKind,
      ),
    close: () => ipcRenderer.invoke("media-window:close"),
    selectAdvertising:(selection:import('../shared/advertising').AdSelection)=>ipcRenderer.invoke('media-window:select-advertising',selection),
    selectCountdown: (presetId:string) => ipcRenderer.invoke('media-window:select-countdown',presetId),
    selectNotice: (topic:string,design:string) => ipcRenderer.invoke('media-window:select-notice',topic,design),
    select: (asset: unknown, purpose: string) =>
      ipcRenderer.invoke("media-window:select", asset, purpose),
    selectAudio: (assets: unknown[], targetType: string, targetId: string) =>
      ipcRenderer.invoke(
        "media-window:select-audio",
        assets,
        targetType,
        targetId,
      ),
    onSelected: (callback: (payload: unknown) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, payload: unknown) =>
        callback(payload);
      ipcRenderer.on("media:selected", listener);
      return () => ipcRenderer.removeListener("media:selected", listener);
    },
    onContext: (callback: (payload: unknown) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, payload: unknown) =>
        callback(payload);
      ipcRenderer.on("media-window:context", listener);
      return () => ipcRenderer.removeListener("media-window:context", listener);
    },
  },
  historyWindow: {
    open: () => ipcRenderer.invoke("history-window:open"),
    close: () => ipcRenderer.invoke("history-window:close"),
  },
  session: {
    read: () => ipcRenderer.invoke("session:read"),
    write: (token: string) => ipcRenderer.invoke("session:write", token),
    clear: () => ipcRenderer.invoke("session:clear"),
  },
  auth: {
    localStatus:()=>ipcRenderer.invoke('auth:local-status'),
    startLocal:()=>ipcRenderer.invoke('auth:local-start'),
    login: (email: string, password: string, remember: boolean) =>
      ipcRenderer.invoke("auth:login", { email, password, remember }),
    verifyTwoFactor: (challengeId: string, code: string, recovery: boolean) =>
      ipcRenderer.invoke("auth:2fa:verify", { challengeId, code, recovery }),
    cancelTwoFactor: (challengeId: string) =>
      ipcRenderer.invoke("auth:2fa:cancel", challengeId),
    restore: (activeSession = false) =>
      ipcRenderer.invoke("auth:restore", activeSession),
    logout: () => ipcRenderer.invoke("auth:logout"),
    connection: () => ipcRenderer.invoke("auth:connection"),
  },
  device: {
    get: () => ipcRenderer.invoke("device:get"),
    register: (input: unknown) => ipcRenderer.invoke("device:register", input),
  },
  remote: {
    shareOutputReady:()=>ipcRenderer.invoke('remote:share-output-ready'),
    messages:()=>ipcRenderer.invoke('remote:messages'),sendMessage:(text:string,target:string)=>ipcRenderer.invoke('remote:message-send',text,target),clearMessage:()=>ipcRenderer.invoke('remote:message-clear'),
    onMessages:(callback:(snapshot:import('./RegieMessages').RegieMessagesSnapshot)=>void)=>{const listener=(_event:Electron.IpcRendererEvent,snapshot:import('./RegieMessages').RegieMessagesSnapshot)=>callback(snapshot);ipcRenderer.on('remote:messages',listener);return()=>{ipcRenderer.removeListener('remote:messages',listener)}},
    getNextPreview:()=>ipcRenderer.invoke('remote:next-get'),nextPreviewReady:(revision:number)=>ipcRenderer.invoke('remote:next-ready',revision),
    onNextPreview:(callback:(payload:any)=>void)=>{const listener=(_event:Electron.IpcRendererEvent,payload:unknown)=>callback(payload);ipcRenderer.on('remote:next-preview',listener);return()=>ipcRenderer.removeListener('remote:next-preview',listener)},
    shareControl:(action:string,id:string,value?:unknown)=>ipcRenderer.invoke('remote:share-control',action,id,value),
    shareRelay:(payload:unknown)=>ipcRenderer.invoke('remote:share-relay',payload),
    onShareRelay:(callback:(payload:any)=>void)=>{const listener=(_event:Electron.IpcRendererEvent,payload:unknown)=>callback(payload);ipcRenderer.on('remote:share-relay',listener);return()=>ipcRenderer.removeListener('remote:share-relay',listener)},
    onShareEvent:(callback:(payload:any)=>void)=>{const listener=(_event:Electron.IpcRendererEvent,payload:unknown)=>callback(payload);ipcRenderer.on('remote:share-event',listener);return()=>ipcRenderer.removeListener('remote:share-event',listener)},
    get: () => ipcRenderer.invoke("remote:get"),
    exportCertificate: () => ipcRenderer.invoke('remote:export-certificate'),
    saveMonitor: (monitor: unknown) =>
      ipcRenderer.invoke("remote:save-monitor", monitor),
    removeMonitor: (id: string) =>
      ipcRenderer.invoke("remote:remove-monitor", id),
    createSession: (input: unknown) =>
      ipcRenderer.invoke("remote:create-session", input),
    revokeSession: (id: string) =>
      ipcRenderer.invoke("remote:revoke-session", id),
    updateLive: (state: unknown) =>
      ipcRenderer.invoke("remote:update-live", state),
    onCommand: (callback: (payload: unknown) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, payload: unknown) =>
        callback(payload);
      ipcRenderer.on("remote:command", listener);
      return () => ipcRenderer.removeListener("remote:command", listener);
    },
  },
  updates: {
    onOpenSettings:(callback:()=>void)=>{const listener=()=>callback();ipcRenderer.on('updates:open-settings',listener);return()=>ipcRenderer.removeListener('updates:open-settings',listener)},
    currentVersion: () => ipcRenderer.invoke("updates:current-version"),
    status: () => ipcRenderer.invoke("updates:status"),
    metadata: () => ipcRenderer.invoke("updates:metadata"),
    check: () => ipcRenderer.invoke("updates:check"),
    download: () => ipcRenderer.invoke("updates:download"),
    cancelDownload: () => ipcRenderer.invoke("updates:cancel-download"),
    install: () => ipcRenderer.invoke("updates:install"),
    previous: () => ipcRenderer.invoke("updates:previous"),
    rollback: () => ipcRenderer.invoke("updates:rollback"),
    onStatus: (callback: (status: unknown) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, status: unknown) =>
        callback(status);
      ipcRenderer.on("updates:status", listener);
      return () => ipcRenderer.removeListener("updates:status", listener);
    },
  },
});
