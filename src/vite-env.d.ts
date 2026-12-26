/// <reference types="vite/client" />
declare const __APP_TARGET__: 'desktop' | 'web';
interface DesktopDisplay {
    id: number;
    label: string;
    identityLabel?: string;
    primary: boolean;
    bounds: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    workArea: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    scaleFactor: number;
    rotation: number;
    touchSupport: string;
}
interface DesktopUpdateStatus {
    state: 'idle' | 'checking' | 'available' | 'not-available' | 'downloading' | 'cancelled' | 'downloaded' | 'rollback-downloading' | 'rollback-ready' | 'error' | 'development';
    version?: string;
    percent?: number;
    releaseNotes?: string;
    message?: string;
    transferred?: number;
    total?: number;
    bytesPerSecond?: number;
    etaSeconds?: number;
}
interface DesktopVersionMetadata {
    version: string;
    installedAt: string;
    modifiedAt: string;
    fileSize: number;
    executable: string;
}
interface DesktopPreviousVersion {
    version: string;
    publishedAt: string;
    size: number;
    url: string;
}
interface DesktopOutputStatus {
    role: string;
    state: 'ready' | 'missing' | 'closed';
}
interface DesktopAppModeState {
    mode: 'normal' | 'test';
    onAir: boolean;
}
interface DesktopPreflight {
    ok: boolean;
    errors: string[];
    warnings: string[];
    displays?: DesktopDisplay[];
}
interface DesktopOperatorPreferences {
    preventDisplaySleep: boolean;
    windowStartMode: 'fullscreen' | 'maximized' | 'window' | 'restore';
    operatorDisplayTarget: 'primary' | 'last';
    automaticUpdates: boolean;
    loginStartupSupported?: boolean;
    openAtLogin: boolean;
    checkUpdatesAtLogin: boolean;
    autoDownloadUpdates: boolean;
    installUpdatesOnQuit: boolean;
    betaUpdates: boolean;
    betaWarningAccepted: boolean;
}
type PresentationSummary = import('./platform/types').PresentationSummary;
type MediaAsset = import('./platform/types').MediaAsset;
type OnlineMediaAsset = import('./platform/types').OnlineMediaAsset;
type CloudMediaAsset = import('./platform/types').CloudMediaAsset;
type MediaStorageStatus = import('./platform/types').MediaStorageStatus;
interface ImportedSong {
    title: string;
    author: string;
    lyrics: string;
    sections: Array<{
        title: string;
        body: string;
    }>;
    fileName: string;
    copyright?: string;
    ccli?: string;
    songSelect?: boolean;
}
interface Window {
    desktop?: {
        systemAudio?:{state:()=>Promise<import('../electron/systemAudio/SystemVolumeMonitor').SystemVolumeState>;onState:(callback:(state:import('../electron/systemAudio/SystemVolumeMonitor').SystemVolumeState)=>void)=>()=>void};
        serviceReminder?:{show:(copy:import('../electron/OnAirReminderDialog').OnAirReminderCopy)=>Promise<import('../electron/OnAirReminderDialog').OnAirReminderAction>;close:()=>Promise<boolean>};
        shazam?:(title:string,artist?:string)=>Promise<{url:string;trackId:number}|null>;
        followAlong?:{setEnabled:(enabled:boolean)=>Promise<{active:boolean;url?:string;error?:string}>;status:()=>Promise<{active:boolean;url?:string}>;update:(snapshot:unknown)=>Promise<boolean>};
        community?:{quiz?:()=>Promise<import('../shared/screenQuiz').QuizQuestion[]>;statisticsQuiz?:()=>Promise<import('../shared/screenQuiz').QuizQuestion[]>;sermonPreacher?:(date:string)=>Promise<string|null>;delayReasons?:()=>Promise<import('../shared/delayReasons').DelayCatalog>;sermons?:()=>Promise<import('../shared/sermons').SermonSnapshot>;onSermons?:(callback:(snapshot:import('../shared/sermons').SermonSnapshot)=>void)=>()=>void};
        powerPoint?:{
            thumbnail:(sourceHash:string,slideId:number)=>Promise<string|null>;
            take:(sourceHash:string,slideId:number)=>Promise<import('../electron/PowerPointPlayback').PowerPointTake>;
            command:(operation:'play'|'pause'|'next'|'previous'|'goto',slideId?:number)=>Promise<import('../electron/PowerPointPlayback').PowerPointTake>;
            stop:()=>Promise<boolean>;
            onState:(callback:(state:import('../electron/PowerPointPlayback').PowerPointTake)=>void)=>()=>void;
            onFault:(callback:(code:string)=>void)=>()=>void;
        };
        musicServices?:{open:(url:string)=>Promise<boolean>};
        announcementsExternalDuck?:(percent:number|null)=>Promise<void>;
        announcementCloud?:{status(provider:string):Promise<import('../electron/announcements/CloudSpeechService').CloudSpeechStatus>;setKey(provider:string,value:string|null):Promise<import('../electron/announcements/CloudSpeechService').CloudSpeechStatus>;test():Promise<import('../electron/announcements/CloudSpeechService').CloudSpeechStatus>};
        announcementMedia?:{hold(held:boolean,resume:boolean):Promise<void>;onActivity(callback:(value:unknown)=>void):()=>void;report(value:unknown):void;onHold(callback:(value:unknown)=>void):()=>void};
        deviceLocation?:{read:()=>Promise<import('../shared/externalLoop').WeatherLocation|null>};
        weatherWarnings?:{read:(location:import('../shared/externalLoop').WeatherLocation)=>Promise<import('../shared/weatherWarnings').WeatherWarningReply>};
        sendServiceDelay?:(state:import('../shared/serviceDelay').ServiceDelaySnapshot|null)=>Promise<boolean>;
        saveReportPdf?:(html:string,name:string)=>Promise<string|null>;
        sendStageMessage?:(state:{revision:number;text:string;sentAtMs:number}|null)=>Promise<boolean>;
        sendParentCall?:(state:import('../shared/parentCall').ParentCallState|null)=>Promise<boolean>;
        sendLobbyProgram?:(slide:unknown|null)=>Promise<boolean>;
        sendWeatherWarnings?:(state:import('../shared/weatherWarnings').WeatherWarningState|null)=>Promise<boolean>;
        sendAnnotations?:(state:import('../shared/liveAnnotations').AnnotationState|null)=>Promise<boolean>;
        externalLoop?: {read: (request: import('../shared/externalLoop').ExternalRequest) => Promise<import('../shared/externalLoop').ExternalReply>;searchTransitStops?:(query:string)=>Promise<import('../shared/transit').TransitStop[]>;searchLocations?:(query:string)=>Promise<import('../shared/externalLoop').WeatherLocation[]>};
        regionalSettings?: import('../shared/regional/selection').RegionalSettingsBridge;
        announcements?: import('./announcements/settings').AnnouncementSettingsBridge;
        outputDisplays?: {
            read: () => Promise<import('./outputDisplayProfileTypes').OutputDisplayProfileState>;
            write: (assignments: Record<string, string>, options?: import('./outputDisplayProfileTypes').OutputDisplayWriteOptions) => Promise<import('./outputDisplayProfileTypes').OutputDisplayProfileState>;
        };
        spotify?: {
            resolve: (url: string) => Promise<import('./spotify/types').SpotifyTrackReference>;
            open: (url: string) => Promise<boolean>;
        };
        historyWindow?: {
            open: () => Promise<boolean>;
            close: () => Promise<boolean>;
        };
        displays: () => Promise<DesktopDisplay[]>;
        onDisplaysChanged: (callback: (displays: DesktopDisplay[]) => void) => () => void;
        identifyDisplays: (assignments: Record<string, string>) => Promise<boolean>;
        preflight: (assignments: Record<string, string>, presentation: {
            hasPresentation: boolean;
            activeSlideCount: number;
            media: string[];
        }) => Promise<DesktopPreflight>;
        goOnAir: (assignments: Record<string, string>, payload: unknown) => Promise<boolean>;
        goOffAir: () => Promise<boolean>;
        switchMainOutput?: (displayId:number) => Promise<boolean>;
        outputTiming?: {
            report: (receipt: import('../shared/outputTiming').OutputPaintReceipt) => Promise<boolean>;
            reportPreview?: (receipt: import('../shared/outputTiming').OutputPaintReceipt) => Promise<boolean>;
            get: () => Promise<import('../shared/outputTiming').OutputTimingSummary[]>;
        };
        sermonTranscript?: {status:()=>Promise<import('../electron/SermonTranscriptService').SermonTranscriptStatus>;download:()=>Promise<import('../electron/SermonTranscriptService').SermonTranscriptStatus>;cancelDownload:()=>Promise<boolean>;remove:()=>Promise<import('../electron/SermonTranscriptService').SermonTranscriptStatus>;pick:()=>Promise<{name:string;bytes:Uint8Array}|null>;run:(samples:Float32Array)=>Promise<import('../shared/sermonTranscript').TranscriptSegment[]>;cancel:()=>Promise<boolean>;save:(value:{text:string;format:'txt'|'srt';name:string})=>Promise<string|null>;onProgress:(callback:(progress:import('../shared/sermonTranscript').TranscriptProgress)=>void)=>()=>void;onDownloadProgress:(callback:(status:import('../electron/localSlides/SlideModelPack').SlidePackStatus)=>void)=>()=>void};
        sermonRecording?: {armCapture?:()=>Promise<boolean>;status:()=>Promise<import('../electron/SermonRecordingService').SermonRecordingStatus>;configure:(settings:import('../electron/SermonRecordingService').SermonRecordingSettings)=>Promise<import('../electron/SermonRecordingService').SermonRecordingStatus>;chooseFolder:()=>Promise<import('../electron/SermonRecordingService').SermonRecordingStatus>;source:()=>Promise<string|null>;begin:(input:{date:string;title?:string;container?:'mp4'|'webm';startedAtMs:number})=>Promise<{file:string}>;append:(chunk:Uint8Array)=>Promise<{full:boolean}>;finish:()=>Promise<{file:string}|null>;youtubeImport:()=>Promise<import('../electron/SermonRecordingService').SermonRecordingStatus>;youtubeConnect:()=>Promise<import('../electron/SermonRecordingService').SermonRecordingStatus>};
        localTiming?: {estimate:(request:import('../shared/localTimingEstimate').TimingEstimateRequest)=>Promise<Record<string,number>>;cancel:()=>Promise<void>};
        localSlides?: {
            status: () => Promise<import('../electron/localSlides/SlideModelPack').SlidePackStatus & {busy:boolean}>;
            download: () => Promise<void>;
            cancelDownload: () => Promise<void>;
            remove: () => Promise<void>;
            clarify: (request: import('../shared/localSlideDraft').SlideDraftRequest) => Promise<string[]>;
            generate: (request: import('../shared/localSlideDraft').SlideDraftRequest) => Promise<import('../shared/localSlideDraft').SlideDraft[]>;
            revise?: (request: import('../shared/localSlideDraft').SlideReviseRequest) => Promise<{title:string;body:string}>;
            readDocument?: () => Promise<{name:string;text:string;truncated:boolean}|null>;
            onProgress?: (callback:(progress:unknown)=>void)=>()=>void;
            cancel: () => Promise<void>;
        };
        localModels?: {
            status:()=>Promise<import('../electron/localSlides/LocalModelManager').LocalModelsStatus>;
            configure:(automatic:boolean)=>Promise<void>;
            download:(id:import('../electron/localSlides/LocalModelManager').LocalModelId)=>Promise<void>;
            cancelDownload:(id:import('../electron/localSlides/LocalModelManager').LocalModelId)=>Promise<void>;
            remove:(id:import('../electron/localSlides/LocalModelManager').LocalModelId)=>Promise<void>;
        };
        localImages?: {
            status:()=>Promise<import('../electron/localSlides/SlideModelPack').SlidePackStatus&{busy:boolean;progress:number}>;
            generate:(prompt:string)=>Promise<{id:string;preview:string}>;
            accept:(ids:string[])=>Promise<string[]>;
            discard:()=>Promise<void>;
        };
        sendLiveSlide: (payload: unknown) => Promise<boolean>;
        onLiveSlide: (callback: (payload: unknown) => void) => () => void;
        onOutputStatus: (callback: (payload: DesktopOutputStatus) => void) => () => void;
        openExternal: (url: string) => Promise<boolean>;
        media: {
            list: () => Promise<MediaAsset[]>;
            import: () => Promise<MediaAsset[]>;
            update: (id: string, patch: Partial<MediaAsset>) => Promise<MediaAsset>;
            markUsed: (id: string) => Promise<MediaAsset>;
            remove: (id: string) => Promise<boolean>;
            onlineStatus: () => Promise<MediaStorageStatus>;
            onlineList: () => Promise<OnlineMediaAsset[]>;
            sync: (id: string) => Promise<MediaAsset>;
        };
        songs: {
            import: () => Promise<ImportedSong[]>;
        };
        presentation: {
            list: (options?: {
                archived?: boolean;
                trashed?: boolean;
            }) => Promise<PresentationSummary[]>;
            create: (input: {
                title?: string;
                date?: string;
                template?: unknown;
            }) => Promise<unknown>;
            save: (document: unknown) => Promise<PresentationSummary>;
            load: (id?: string) => Promise<unknown | null>;
            duplicate: (id: string, options?: {
                title?: string;
                date?: string;
                keepServiceTime?: boolean;
                keepMediaReferences?: boolean;
                keepTargetStartTimes?: boolean;
            }) => Promise<unknown>;
            rename: (id: string, title: string) => Promise<PresentationSummary>;
            archive: (id: string, value: boolean) => Promise<PresentationSummary>;
            trash: (id: string, value: boolean) => Promise<PresentationSummary>;
            import: (kind?: 'office' | 'text' | 'gottesdienstregie' | 'all') => Promise<unknown | null>;
            export: (id: string) => Promise<string | null>;
            backup: (id: string) => Promise<string>;
            saveRecovery: (document: unknown) => Promise<boolean>;
            beginSession: () => Promise<{
                summary: PresentationSummary;
                document: unknown;
            } | null>;
            recovery: () => Promise<{
                summary: PresentationSummary;
                document: unknown;
            } | null>;
            markClean: () => Promise<boolean>;
        };
        session: {
            read: () => Promise<string | null>;
            write: (token: string) => Promise<boolean>;
            clear: () => Promise<boolean>;
        };
        auth: {
            localStatus?:()=>Promise<import('./auth').LocalEmergencyStatus>;
            startLocal?:()=>Promise<import('./auth').AuthSession>;
            login: (email: string, password: string, remember: boolean) => Promise<import('./auth').LoginResult>;
            verifyTwoFactor: (challengeId: string, code: string, recovery: boolean) => Promise<import('./auth').AuthSession>;
            cancelTwoFactor: (challengeId: string) => Promise<boolean>;
            restore: () => Promise<import('./auth').AuthSession | null>;
            logout: () => Promise<boolean>;
            connection: () => Promise<boolean>;
        };
        updates: {
            onOpenSettings?: (callback:()=>void)=>()=>void;
            currentVersion: () => Promise<string>;
            status: () => Promise<DesktopUpdateStatus>;
            metadata: () => Promise<DesktopVersionMetadata>;
            check: () => Promise<DesktopUpdateStatus>;
            download: () => Promise<boolean>;
            cancelDownload: () => Promise<boolean>;
            install: () => Promise<boolean>;
            previous: () => Promise<DesktopPreviousVersion | null>;
            rollback: () => Promise<boolean>;
            onStatus: (callback: (status: DesktopUpdateStatus) => void) => () => void;
        };
    };
}
