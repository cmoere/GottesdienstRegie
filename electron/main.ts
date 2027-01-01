import {AuthTransitionGate} from './AuthTransitionGate';
import {LocalAdminAccess,isLocalAdminIdentifier} from './LocalAdminAccess';
import {normalizeQuizQuestions,type QuizQuestion} from '../shared/screenQuiz';
import {FollowAlongServer} from './FollowAlongServer';
import {ShazamLookup} from './shazamLookup';
import {StatisticsQuizService} from './statisticsQuiz';
import {OnAirReminderDialog} from './OnAirReminderDialog';
import {readServiceDelaySnapshot} from '../shared/serviceDelay';
import {fetchDelayReasons} from './DelayReasons';
import {LocalMonitorAddress} from './LocalMonitorAddress';
import {LOCAL_MONITOR_HOSTNAME} from '../shared/localMonitorAddress';
import {NextPreviewWindow} from './NextPreviewWindow';
import {SlideModelPack} from './localSlides/SlideModelPack';
import {LocalSlideService} from './localSlides/LocalSlideService';
import {runSlideWorker} from './localSlides/runSlideWorker';
import localSlideModel from '../shared/localSlideModel.json';
import liveSlideModel from '../shared/liveSlideModel.json';
import liveImageModel from '../shared/liveImageModel.json';
import {readSlideDraftRequest} from '../shared/localSlideDraft';
import localImageModel from '../shared/localImageModel.json';
import {LocalModelManager,type LocalModelId} from './localSlides/LocalModelManager';
import {LocalImageService} from './localSlides/LocalImageService';
import {createImageRunner} from './localSlides/runImageWorker';
import {SermonTranscriptService} from './SermonTranscriptService';
import sermonTranscriptModel from '../shared/sermonTranscriptModel.json';
import {getLocalTlsIdentity} from './LocalTlsIdentity';
import {readShareDescription} from './ScreenShareBroker';
import {localizeImportWarning} from './importReportText';
import {installPowerPointOutputRuntime} from './PowerPointOutputRuntime';
import { desktopCapturer, powerSaveBlocker, app, BrowserWindow, ipcMain as nativeIpcMain, session as electronSession, screen, safeStorage, Menu, shell, dialog, protocol, net, clipboard, ClipboardItem, nativeImage, nativeTheme, Notification, type MenuItemConstructorOptions } from 'electron';
import {LocalEmergencyAccess} from './LocalEmergencyAccess';
import {LocalEmergencyStore} from './LocalEmergencyStore';
import {guardLocalEmergencyIpc,blockLocalAccountRequest} from './LocalEmergencyPolicy';
import {createLocalEmergencyEndpoints} from './LocalEmergencyEndpoints';






import{copySlideImage}from'./slideClipboard';
import path from 'node:path';
import {countdownMediaSelection,type CountdownMediaContext} from './countdownMediaSelection';
import {noticeMediaSelection} from './noticeMediaSelection';
import {readParentCall} from '../shared/parentCall';
import {isSongSelectFile,parseSongSelect} from '../shared/songSelectImport';
import {createAnnouncementSettingsAccess} from './announcements/SettingsAccess';
import {AdvertisingService} from './advertising/service';
import {readAdSelection} from '../shared/advertising';
import {DocumentImportService} from './DocumentImportService';
import {ExtraVoiceStore} from './announcements/ExtraVoiceStore';
import {NeuralSpeechService} from './announcements/NeuralSpeechService';
import {SpeechAccess,SpeechIndicator,deviceSelectedSpeech} from './announcements/SpeechAccess';
import {CloudSpeechService} from './announcements/CloudSpeechService';
import {readBannerOutputState} from '../src/outputState';
import {readAnnotationState} from '../shared/liveAnnotations';
import {readStageMessage} from '../src/outputState';
import {readDocumentText} from './documentText';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs/promises';
import os from 'node:os';
import { createHash, createHmac, pbkdf2Sync, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { compare as bcryptCompare } from 'bcryptjs';
import { autoUpdater, type UpdateInfo } from 'electron-updater';
import { CancellationToken } from 'builder-util-runtime';
import { DisplayManager, type DisplayAssignments, type OutputRole } from './DisplayManager';
import { OutputWindowManager } from './OutputWindowManager';
import { PresentationRepository, type DuplicatePresentationOptions } from './PresentationRepository';
import { MediaRepository } from './MediaRepository';
import { GitHubStorageProvider } from './storage/GitHubStorageProvider';
import { AppPreferences, type AppPreferencesData } from './AppPreferences';
import { RemoteServer } from './RemoteServer';
import {TranslationPackService} from './TranslationPackService';
import {platformAppearance} from './platformAppearance';
import {StorageMaintenanceService,isStorageCategory,type StorageCategory} from './StorageMaintenanceService';
import {translationPackCatalog} from './translationPackCatalog';
import {rendererFailureHtml,resolveOperatorWindowStartup,resolveRendererEntry,createSizedOperatorWindow,UPDATE_CHECK_DELAY_AFTER_WORKSPACE_MS} from './windowStartup';
import {SpotifyAuthService} from './SpotifyAuthService';
import {normalizeSpotifyTrackUrl,SpotifyOEmbedService} from './SpotifyOEmbedService';
import {RadioMetadataService} from './RadioMetadataService';
import {RadioArtworkService} from './RadioArtworkService';
import {RadioMetadataCoordinator} from './RadioMetadataCoordinator';
import {screenTestReport} from '../src/screenTestReport';
import{WeatherWarningAdapter}from'./weatherWarnings/adapter';import{DeviceLocationService}from'./deviceLocation';import{normalizeMusicServiceUrl}from'../shared/musicServices';import{ExternalAudioDucking}from'./announcements/ExternalAudioDucking';import{readWeatherWarningState}from'../shared/weatherWarnings';import{readExternalRequest}from'../shared/externalLoopRequest';
import {createRegionalSettingsAccess} from './regionalSettings';
import {createNativeRegionalText} from './nativeRegionalText';
import {DeviceSettingsRepository} from './DeviceSettingsRepository';
import {mergeOutputDisplayProfile,resolveOutputDisplayProfile} from './outputDisplayProfile';
import type {OutputDisplayWriteOptions} from '../src/outputDisplayProfileTypes';
import {createCommunityRealtimeAdapter,FirebaseGemeindeService} from './FirebaseGemeindeService';
import {ExternalLoopService} from './externalLoop/service';
import {handleExternalLoopRead,handleWeatherLocationSearch,handleTransitStopSearch} from './externalLoop/ipc';
import {combineMediaActivity,readMediaActivity} from '../src/announcements/mediaHold';
import {CommunitySnapshotCache} from './CommunitySnapshotCache';
import {SermonCatalog} from '../shared/SermonCatalog';
import {createSermonSource} from './SermonSource';
import {SermonRecordingService} from './SermonRecordingService';
import {YouTubeAccount} from './YouTubeUpload';
import {withEmbedReferrer} from './embedReferrer';
import {createGitHubCredentialReader} from './storage/gitCredential';
import {sermonPreacherDisplayName,sermonPreacherIdentity} from '../shared/sermons';
import {sendToLiveWindow} from './windowSafety';
import {localTestEvents} from '../shared/localTestEvents';
import {SharedSettingsSync} from './SharedSettingsSync';
import {YouTubeShareService} from './YouTubeShareService';
import {mergeSharedAnnouncements,sharedAnnouncementPart} from '../src/announcements/sharedAnnouncementSettings';
import {SystemVolumeMonitor,type SystemVolumeState} from './systemAudio/SystemVolumeMonitor';
import {updatePromptAction} from './updatePromptModel';
import {loginItemSettings,resolveLoginStartup,runBackgroundUpdateCheck,validateLoginPreferences,shouldCheckAfterWorkspace} from './loginStartup';

const ownsInstance=app.requestSingleInstanceLock();
if(!ownsInstance)app.quit();
let normalLaunchRequested=!process.argv.includes('--login-startup');
let signalNormalLaunch!:()=>void;
const normalLaunchSignal=new Promise<void>(resolve=>{signalNormalLaunch=resolve});
let loginUpdateCheckStarted=false;
let backgroundUpdateOnly=false;
let updateCheckInFlight:Promise<UpdateStatus>|null=null;

const spellLocale:Record<string,string>={de:'de-DE',gsw:'de-CH',en:'en-US','pt-BR':'pt-BR'};
function applySpellCheckerLanguage(contents:Electron.WebContents,language:string){const requested=spellLocale[language]??language,available=contents.session.availableSpellCheckerLanguages,exact=available.find(item=>item.toLowerCase()===requested.toLowerCase()),base=available.find(item=>item.toLowerCase().split('-')[0]===requested.toLowerCase().split('-')[0]);contents.session.setSpellCheckerLanguages(exact?[exact]:base?[base]:[]);return exact??base??''}

import {DisplaySleepProtection} from './DisplaySleepProtection';
const displaySleepProtection=new DisplaySleepProtection(powerSaveBlocker);
app.on('will-quit',()=>displaySleepProtection.setEnabled(false));

let controlWindow: BrowserWindow | null = null;
let mediaWindow: BrowserWindow | null = null;
let historyWindow: BrowserWindow | null = null;
let mediaSelectionContext:CountdownMediaContext={};
let appPreferences:AppPreferences;
let controlCloseInProgress=false;
let stopPresentationOutputs:()=>Promise<boolean>=async()=>true;
let startLocalModels=()=>{};
let finishClose:()=>Promise<void>=async()=>{};
let spotifyAuth:SpotifyAuthService|null=null;
const spotifyOEmbed=new SpotifyOEmbedService();
const radioMetadataCoordinator=new RadioMetadataCoordinator(new RadioMetadataService(),new RadioArtworkService());
const spotifyCallback=(url:string)=>{if(url.startsWith('gottesdienstregie://spotify-callback'))void spotifyAuth?.completeCallback(url).then(status=>sendToLiveWindow(controlWindow,'spotify:status',status)).catch(error=>sendToLiveWindow(controlWindow,'spotify:status',{state:'error',message:error instanceof Error?error.message:'SPOTIFY_CALLBACK_FAILED'}))};
app.on('open-url',(event,url)=>{event.preventDefault();spotifyCallback(url)});
app.on('second-instance',(_event,argv)=>{const url=argv.find(value=>value.startsWith('gottesdienstregie://spotify-callback'));if(url)spotifyCallback(url);if(!argv.includes('--login-startup')){normalLaunchRequested=true;signalNormalLaunch();if(controlWindow&&!controlWindow.isDestroyed()){if(controlWindow.isMinimized())controlWindow.restore();controlWindow.show();controlWindow.focus()}}});
protocol.registerSchemesAsPrivileged([{scheme:'gottesdienst-media',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true}},{scheme:'gottesdienst-cloud',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true}}]);
const rendererUrl = process.env.VITE_DEV_SERVER_URL;
const nativeRegionalText=createNativeRegionalText(async id=>JSON.parse(await fs.readFile(path.join(__dirname,'../shared/regional/packs',`${id}.json`),'utf8')));
const nativeText=nativeRegionalText.text;
app.on('web-contents-created',(_event,contents)=>{
  const contentsId=contents.id;contents.once('destroyed',()=>radioMetadataCoordinator.stopAll(contentsId));
  contents.on('context-menu',(_event,params)=>{
    if(!params.isEditable)return;
    const items:MenuItemConstructorOptions[]=[];
    if(params.misspelledWord){
      for(const suggestion of params.dictionarySuggestions.slice(0,6))items.push({label:suggestion,click:()=>contents.replaceMisspelling(suggestion)});
      if(!params.dictionarySuggestions.length)items.push({label:nativeText('contextNoSuggestions'),enabled:false});
      items.push({label:nativeText('contextLearnSpelling'),click:()=>{contents.session.addWordToSpellCheckerDictionary(params.misspelledWord)}},{label:nativeText('contextSearchWord'),click:()=>{void shell.openExternal(`https://www.google.com/search?q=${encodeURIComponent(params.misspelledWord)}`)}},{type:'separator'});
    }
    items.push({role:'undo',label:nativeText('contextUndo')},{role:'redo',label:nativeText('contextRedo')},{type:'separator'},{role:'cut',label:nativeText('contextCut')},{role:'copy',label:nativeText('contextCopy')},{role:'paste',label:nativeText('contextPaste')},{role:'selectAll',label:nativeText('contextSelectAll')});
    const owner=BrowserWindow.fromWebContents(contents);if(owner)Menu.buildFromTemplate(items).popup({window:owner});
  });
});

type UpdateStatus={state:'idle'|'checking'|'available'|'not-available'|'downloading'|'cancelled'|'downloaded'|'rollback-downloading'|'rollback-ready'|'error'|'development';version?:string;percent?:number;releaseNotes?:string;message?:string;transferred?:number;total?:number;bytesPerSecond?:number;etaSeconds?:number};
let lastUpdateStatus:UpdateStatus={state:'idle'};
let updateCancellationToken:CancellationToken|null=null;
let pendingUpdateVersion='';
let installDownloadedUpdateNow=false;
const promptedUpdateVersions=new Set<string>();
function releaseNotes(info:UpdateInfo){
  if(typeof info.releaseNotes==='string')return info.releaseNotes;
  if(Array.isArray(info.releaseNotes))return info.releaseNotes.flatMap(entry=>{
    if(!entry.note?.trim())return [];
    return [`GottesdienstRegie ${entry.version}\n${entry.note}`];
  }).join('\n\n');
  return '';
}
function publishUpdateStatus(status:UpdateStatus){
  if(status.version&&status.version===lastUpdateStatus.version&&!status.releaseNotes&&lastUpdateStatus.releaseNotes){
    status={...status,releaseNotes:lastUpdateStatus.releaseNotes};
  }
  lastUpdateStatus=status;
  sendToLiveWindow(controlWindow,'updates:status',status);
  return status;
}

autoUpdater.autoDownload=false;
autoUpdater.fullChangelog=true;
autoUpdater.autoInstallOnAppQuit=false;
autoUpdater.on('checking-for-update',()=>publishUpdateStatus({state:'checking'}));
autoUpdater.on('update-available',info=>{pendingUpdateVersion=info.version;publishUpdateStatus({state:'available',version:info.version,releaseNotes:releaseNotes(info)});void promptForAvailableUpdate(info)});
autoUpdater.on('update-not-available',info=>{pendingUpdateVersion='';publishUpdateStatus({state:'not-available',version:info.version})});
let smoothedDownloadSpeed=0;
autoUpdater.on('download-progress',progress=>{const speed=Math.max(0,progress.bytesPerSecond||0);smoothedDownloadSpeed=smoothedDownloadSpeed?smoothedDownloadSpeed*.72+speed*.28:speed;const remaining=Math.max(0,progress.total-progress.transferred),etaSeconds=smoothedDownloadSpeed>0&&progress.percent>=3?Math.round(remaining/smoothedDownloadSpeed):undefined;publishUpdateStatus({state:'downloading',version:pendingUpdateVersion,percent:Math.round(progress.percent),transferred:progress.transferred,total:progress.total,bytesPerSecond:Math.round(smoothedDownloadSpeed),etaSeconds})});
autoUpdater.on('update-downloaded',info=>{updateCancellationToken=null;publishUpdateStatus({state:'downloaded',version:info.version,releaseNotes:releaseNotes(info)});if(installDownloadedUpdateNow)setImmediate(()=>autoUpdater.quitAndInstall(false,true))});
autoUpdater.on('error',error=>{if(updateCancellationToken?.cancelled)return;publishUpdateStatus({state:'error',message:error.message})});

async function performUpdateCheck(){
  if(!app.isPackaged)return publishUpdateStatus({state:'development',version:app.getVersion()});
  try{autoUpdater.allowPrerelease=appPreferences.get().betaUpdates;await autoUpdater.checkForUpdates();return lastUpdateStatus}catch(error){return publishUpdateStatus({state:'error',message:error instanceof Error?error.message:String(error)})}
}
function checkForUpdates(){
  if(!updateCheckInFlight)updateCheckInFlight=performUpdateCheck().finally(()=>{updateCheckInFlight=null});
  return updateCheckInFlight;
}

async function downloadAvailableUpdate(){
  if(lastUpdateStatus.state!=='available'&&lastUpdateStatus.state!=='cancelled')return false;
  updateCancellationToken=new CancellationToken();smoothedDownloadSpeed=0;
  try{await autoUpdater.downloadUpdate(updateCancellationToken);updateCancellationToken=null;return true}
  catch(error){if(updateCancellationToken?.cancelled){updateCancellationToken=null;publishUpdateStatus({state:'cancelled',version:pendingUpdateVersion,message:nativeText('updateDownloadCancelled')});return true}updateCancellationToken=null;publishUpdateStatus({state:'error',message:error instanceof Error?error.message:String(error)});return false}
}

async function promptForAvailableUpdate(info:UpdateInfo){
  if(backgroundUpdateOnly||!appPreferences||promptedUpdateVersions.has(info.version))return;
  promptedUpdateVersions.add(info.version);
  const owner=controlWindow&&!controlWindow.isDestroyed()?controlWindow:undefined;
  const options:Electron.MessageBoxOptions={type:'info',title:nativeText('updateAvailableTitle'),message:nativeText('updateAvailableMessage',{version:info.version}),detail:nativeText('updateInstallQuestion'),buttons:[nativeText('updateInstallNow'),nativeText('updateLater'),nativeText('updateInstallOnExit'),nativeText('updateShowInSettings'),nativeText('cancel')],defaultId:0,cancelId:4,noLink:true};
  const result=await (owner?dialog.showMessageBox(owner,options):dialog.showMessageBox(options));
  const action=updatePromptAction(result.response);
  if(action==='open-settings'){sendToLiveWindow(controlWindow,'updates:open-settings')}
  else if(action==='install-now'){installDownloadedUpdateNow=true;autoUpdater.autoInstallOnAppQuit=false;if(lastUpdateStatus.state==='downloaded')setImmediate(()=>autoUpdater.quitAndInstall(false,true));else void downloadAvailableUpdate()}
  else if(action==='install-on-exit'){installDownloadedUpdateNow=false;autoUpdater.autoInstallOnAppQuit=true;await appPreferences.update({installUpdatesOnQuit:true});void downloadAvailableUpdate()}
  else if(action==='later'){installDownloadedUpdateNow=false;autoUpdater.autoInstallOnAppQuit=false;if(appPreferences.get().autoDownloadUpdates)void downloadAvailableUpdate()}
  else if(updateCancellationToken){updateCancellationToken.cancel()}
}

const rendererRetryUrl='gottesdienstregie-retry://renderer';
async function load(win: BrowserWindow, route = '') {
  if (rendererUrl) return win.loadURL(`${rendererUrl}${route}`);
  try{
    return await win.loadFile(resolveRendererEntry(__dirname,app.getAppPath()),{hash:route.replace(/^#/,'')});
  }catch(error){
    console.error(nativeText('rendererLoadErrorTitle'),error);
    return win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(rendererFailureHtml(rendererRetryUrl,nativeText))}`);
  }
}

function createControlWindow(preferences:AppPreferencesData) {
  const displays=screen.getAllDisplays(),primary=screen.getPrimaryDisplay(),startup=resolveOperatorWindowStartup(preferences,displays,primary.id);
  controlWindow = createSizedOperatorWindow(startup,geometry=>new BrowserWindow({
    ...geometry,show:false,
    titleBarStyle:'hidden',titleBarOverlay:process.platform==='win32'?{color:'#282832',symbolColor:'#ffffff',height:28}:false,
    backgroundColor: '#282832', icon: app.isPackaged ? path.join(process.resourcesPath, 'icon.png') : path.join(app.getAppPath(), 'build/icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, backgroundThrottling:false }
  }));
  controlWindow.setMenu(null);
  controlWindow.webContents.on('will-navigate',(event,url)=>{if(url!==rendererRetryUrl)return;event.preventDefault();void load(controlWindow!)});
  if(process.platform!=='darwin')applySpellCheckerLanguage(controlWindow.webContents,'de');
  const publishWindowState=()=>{const owner=controlWindow;if(owner&&!owner.isDestroyed())sendToLiveWindow(owner,'window:fullscreen-state',owner.isFullScreen())};
  controlWindow.on('enter-full-screen',publishWindowState);controlWindow.on('leave-full-screen',publishWindowState);
  let workspaceReady=false;
  let startupFallback:NodeJS.Timeout|undefined;
  let automaticUpdateTimer:NodeJS.Timeout|undefined;
  const revealWorkspace=()=>{
    if(!controlWindow||controlWindow.isDestroyed()||workspaceReady||controlCloseInProgress)return;
    workspaceReady=true;
    clearTimeout(startupFallback);
    if(process.platform==='win32')controlWindow.setTitleBarOverlay({color:'#282832',symbolColor:'#ffffff',height:28});
    if(!loginUpdateCheckStarted&&shouldCheckAfterWorkspace(process.argv,appPreferences.get()))automaticUpdateTimer=setTimeout(()=>void checkForUpdates(),UPDATE_CHECK_DELAY_AFTER_WORKSPACE_MS);
  };
  const ready= (event:Electron.IpcMainEvent)=>{
    if(event.sender!==controlWindow?.webContents)return;
    revealWorkspace();
    startLocalModels();
  };
  nativeIpcMain.on('lifecycle:ready',ready);
  const createdWindow=controlWindow;
  controlWindow.once('closed',()=>{clearTimeout(startupFallback);clearTimeout(automaticUpdateTimer);nativeIpcMain.removeListener('lifecycle:ready',ready);if(controlWindow===createdWindow)controlWindow=null});
  controlWindow.once('ready-to-show',()=>{controlWindow?.show();startupFallback=setTimeout(revealWorkspace,30000)});
  let saveTimer:NodeJS.Timeout|undefined;
  const saveWindowState=()=>{if(!controlWindow||controlWindow.isDestroyed())return;clearTimeout(saveTimer);saveTimer=setTimeout(()=>{if(!controlWindow||controlWindow.isDestroyed())return;const state=controlWindow.isFullScreen()?'fullscreen':controlWindow.isMaximized()?'maximized':'window',display=screen.getDisplayMatching(controlWindow.getBounds()),patch:Partial<AppPreferencesData>={lastWindowState:state,lastDisplayId:display.id};if(state==='window')patch.bounds=controlWindow.getBounds();void appPreferences.update(patch)},250)};
  const rememberWorkspace=()=>{if(workspaceReady&&!controlCloseInProgress)saveWindowState();else clearTimeout(saveTimer)};
  controlWindow.on('move',rememberWorkspace);controlWindow.on('resize',rememberWorkspace);controlWindow.on('maximize',rememberWorkspace);controlWindow.on('unmaximize',rememberWorkspace);controlWindow.on('enter-full-screen',rememberWorkspace);controlWindow.on('leave-full-screen',rememberWorkspace);
  controlWindow.webContents.on('before-input-event',(event,input)=>{if((input.control||input.meta)&&['+','=','-','0'].includes(input.key)){event.preventDefault();controlWindow?.webContents.setZoomFactor(1)}});
  controlWindow.on('close',event=>{
    if(controlCloseInProgress){event.preventDefault();return;}
    event.preventDefault();
    controlCloseInProgress=true;
    const closingWindow=controlWindow;
    void finishClose().then(()=>{
      controlWindow=null;
      if(closingWindow&&!closingWindow.isDestroyed())closingWindow.destroy();
      app.quit();
    }).catch(()=>{controlCloseInProgress=false;});
  });
  void load(controlWindow);
  controlWindow.webContents.once('did-finish-load',()=>{controlWindow?.webContents.setZoomFactor(1);void controlWindow?.webContents.setVisualZoomLevelLimits(1,1)});
}

function openMediaWindow(context:'manage'|'select'='manage',purpose:'item'|'background'|'foreground'|'audio'='item',targetType?:'section'|'serviceItem',targetId?:string,mediaKind?:string){
  mediaSelectionContext={purpose,targetType,targetId,mediaKind};
  if(mediaWindow&&!mediaWindow.isDestroyed()){mediaWindow.setTitle(purpose==='audio'?nativeText('audioBrowserWindowTitle'):nativeText('mediaLibraryWindowTitle'));mediaWindow.focus();mediaWindow.webContents.send('media-window:context',{context,purpose,targetType,targetId,mediaKind});return true}
  const saved=appPreferences.get(),fallback={width:1400,height:850},bounds=saved.mediaBounds??fallback;
  mediaWindow=new BrowserWindow({...bounds,show:false,minWidth:900,minHeight:600,resizable:true,minimizable:true,maximizable:true,closable:true,skipTaskbar:false,alwaysOnTop:false,backgroundColor:'#f4f7f8',title:purpose==='audio'?nativeText('audioBrowserWindowTitle'):nativeText('mediaLibraryWindowTitle'),icon:app.isPackaged?path.join(process.resourcesPath,'icon.png'):path.join(app.getAppPath(),'build/icon.png'),webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false}});
  mediaWindow.setMenu(null);if(saved.mediaMaximized)mediaWindow.maximize();
  const save=()=>{if(!mediaWindow||mediaWindow.isDestroyed())return;const patch:Partial<AppPreferencesData>={mediaMaximized:mediaWindow.isMaximized()};if(!mediaWindow.isMaximized())patch.mediaBounds=mediaWindow.getBounds();void appPreferences.update(patch)};
  mediaWindow.on('move',save);mediaWindow.on('resize',save);mediaWindow.on('maximize',save);mediaWindow.on('unmaximize',save);mediaWindow.on('closed',()=>{mediaWindow=null});
  mediaWindow.once('ready-to-show',()=>mediaWindow?.show());void load(mediaWindow,`#media?context=${context}&purpose=${purpose}&targetType=${targetType??''}&targetId=${encodeURIComponent(targetId??'')}&mediaKind=${encodeURIComponent(mediaKind??'')}`);return true
}

function openHistoryWindow(){
  if(historyWindow&&!historyWindow.isDestroyed()){historyWindow.focus();return true}
  historyWindow=new BrowserWindow({width:1200,height:760,minWidth:900,minHeight:600,show:false,resizable:true,minimizable:true,maximizable:true,closable:true,skipTaskbar:false,backgroundColor:'#eef3f4',title:nativeText('historyWindowTitle'),icon:app.isPackaged?path.join(process.resourcesPath,'icon.png'):path.join(app.getAppPath(),'build/icon.png'),webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false}});
  historyWindow.setMenu(null);historyWindow.on('closed',()=>{historyWindow=null});historyWindow.once('ready-to-show',()=>historyWindow?.show());void load(historyWindow,'#history');return true
}

function versionParts(value:string){return value.replace(/^v/,'').split('.').map(part=>Number(part)||0)}
function olderThan(candidate:string,current:string){const a=versionParts(candidate),b=versionParts(current);for(let i=0;i<Math.max(a.length,b.length);i++){if((a[i]??0)<(b[i]??0))return true;if((a[i]??0)>(b[i]??0))return false}return false}

app.whenReady().then(async() => {
  if(!ownsInstance)return;
  if(process.platform==='win32')app.setAppUserModelId('de.philippusgemeinde.gottesdienstregie2');
  appPreferences=new AppPreferences(path.join(app.getPath('userData'),'app-preferences.json'));
  const initialPreferences=await appPreferences.load();
  const startupMode=normalLaunchRequested?'normal':resolveLoginStartup(process.argv,initialPreferences);
  if(startupMode==='exit'){app.quit();return}
  if(startupMode==='background'){
    backgroundUpdateOnly=true;
    loginUpdateCheckStarted=true;
    // No renderer, output manager, audio, remote server or sleep blocker is started here.
    autoUpdater.autoDownload=false;autoUpdater.autoInstallOnAppQuit=false;
    await runBackgroundUpdateCheck({check:checkForUpdates,openRequested:normalLaunchSignal,shouldOpen:()=>normalLaunchRequested,open:()=>{},notify:version=>{
      if(Notification.isSupported())new Notification({title:nativeText('backgroundUpdateTitle'),body:nativeText('backgroundUpdateMessage',{version})}).show();
    },quit:()=>app.quit()});
    if(!normalLaunchRequested)return;
    backgroundUpdateOnly=false;
  }
  const localStore=new LocalEmergencyStore(path.join(app.getPath('userData'),'local-emergency-grant.bin'),safeStorage);
  const localAccess=new LocalEmergencyAccess({read:()=>localStore.read(),write:value=>localStore.write(value),clear:()=>localStore.clear(),secure:localStore.secure,device:()=>appPreferences.get().registeredDevice?.id??'',now:()=>Date.now(),checkAccount:async uid=>{
    try{const response=await fetch(`${databaseUrl}/users/${encodeURIComponent(uid)}.json`,{signal:AbortSignal.timeout(3000),cache:'no-store'});if(!response.ok)return;const user=await response.json();const denied=!user||String(user.status??'').toLowerCase()==='disabled'||user.anmeldungErlaubt===false||user.forceLogout===true||user.deletion?.pending===true;const access=normalizedAccess(user??{});return{allowed:!denied&&access.enabled,permissions:Object.entries(access.permissions).filter(([,enabled])=>enabled).map(([key])=>key)}}catch{return undefined}
  }});
  const ipcMain=guardLocalEmergencyIpc(nativeIpcMain,localAccess);
  electronSession.defaultSession.webRequest.onBeforeRequest((details,callback)=>callback({cancel:localAccess.restricted&&blockLocalAccountRequest(details.url)}));
  // The app runs from a local file, which sends no referrer; YouTube and Vimeo refuse embedded players without one (YouTube error 153).
  electronSession.defaultSession.webRequest.onBeforeSendHeaders({urls:['https://www.youtube-nocookie.com/embed/*','https://www.youtube.com/embed/*','https://player.vimeo.com/video/*']},(details,callback)=>callback({requestHeaders:withEmbedReferrer(details.requestHeaders)}));
  const communityService=new FirebaseGemeindeService(await createCommunityRealtimeAdapter(),new CommunitySnapshotCache(path.join(app.getPath('userData'),'community-snapshot.json')));
  const sermonCatalog=new SermonCatalog(await createSermonSource());
  sermonCatalog.subscribe(snapshot=>{for(const window of BrowserWindow.getAllWindows())sendToLiveWindow(window,'community:sermons',snapshot)});
  let quizCache:QuizQuestion[]=[],quizAt=0,quizRead:Promise<QuizQuestion[]>|undefined;
  ipcMain.handle('community:quiz-read',()=>{if(quizRead)return quizRead;if(quizAt&&Date.now()-quizAt<25000)return quizCache;quizRead=fetch('https://philippusgemeindebie-default-rtdb.europe-west1.firebasedatabase.app/quizQuestions.json',{signal:AbortSignal.timeout(6000),cache:'no-store'}).then(async response=>{if(!response.ok)throw Error('QUIZ_READ_FAILED');const raw=await response.json();quizCache=normalizeQuizQuestions(raw);quizAt=Date.now();return quizCache}).finally(()=>{quizRead=undefined});return quizRead});
  const statisticsQuiz=new StatisticsQuizService(path.join(app.getPath('userData'),'statistics-quiz.json'));
  ipcMain.handle('community:statistics-quiz',()=>statisticsQuiz.read().catch(()=>[]));
  const followAlong=new FollowAlongServer();app.on('will-quit',()=>{void followAlong.stop()});
  const fromControlWindow=(event:import('electron').IpcMainInvokeEvent)=>Boolean(controlWindow&&!controlWindow.isDestroyed()&&event.sender.id===controlWindow.webContents.id&&event.senderFrame===event.sender.mainFrame);
  ipcMain.handle('follow-along:set-enabled',async(event,enabled:unknown)=>{if(!fromControlWindow(event))return followAlong.status();try{return await followAlong.setEnabled(enabled===true)}catch{return{...followAlong.status(),error:'port-busy'}}});
  ipcMain.handle('follow-along:status',()=>followAlong.status());
  const shazam=new ShazamLookup();ipcMain.handle('now-playing:shazam',(_event,title:unknown,artist:unknown)=>shazam.find(title,artist));
  ipcMain.handle('follow-along:update',(event,snapshot:unknown)=>{if(fromControlWindow(event))followAlong.update(snapshot);return true});
  // Lord's Supper series rules (read only), for the communion and service overview slides.
  let communionRulesCache:Record<string,unknown>|null=null,communionRulesAt=0,communionRulesRead:Promise<Record<string,unknown>|null>|undefined;
  ipcMain.handle('community:communion-rules',()=>{if(communionRulesRead)return communionRulesRead;if(communionRulesAt&&Date.now()-communionRulesAt<60000)return communionRulesCache;communionRulesRead=fetch('https://philippusgemeindebie-default-rtdb.europe-west1.firebasedatabase.app/abendmahlSerienregeln.json',{signal:AbortSignal.timeout(8000),cache:'no-store'}).then(async response=>{if(!response.ok)throw Error('COMMUNION_RULES_READ_FAILED');const raw=await response.json();communionRulesCache=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw as Record<string,unknown>:{};communionRulesAt=Date.now();return communionRulesCache}).catch(()=>communionRulesCache).finally(()=>{communionRulesRead=undefined});return communionRulesRead});
  // Saalscreen slide: public screen settings (settings.saalEvents …) and today's NRW holiday, read only.
  const saalscreenExtrasCache=new Map<string,{at:number;value:unknown}>();
  ipcMain.handle('community:saalscreen-extras',async(_event,day:unknown)=>{
    if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))return null;
    const cached=saalscreenExtrasCache.get(day);if(cached&&Date.now()-cached.at<4*60000)return cached.value;
    const base='https://philippusgemeindebie-default-rtdb.europe-west1.firebasedatabase.app/';
    const read=async(path:string)=>{try{const response=await fetch(base+path+'.json',{signal:AbortSignal.timeout(8000),cache:'no-store'});return response.ok?await response.json():undefined}catch{return undefined}};
    const [settings,holiday]=await Promise.all([read('settings'),read('feiertage/NW/'+day)]);
    const value={settings:settings&&typeof settings==='object'&&!Array.isArray(settings)?{saalEvents:(settings as Record<string,unknown>).saalEvents,saalAnnouncements:(settings as Record<string,unknown>).saalAnnouncements}:cached?(cached.value as {settings:unknown}).settings:null,holiday:holiday&&typeof holiday==='object'&&((holiday as Record<string,unknown>).name||(holiday as Record<string,unknown>).localName)?{key:day,name:String((holiday as Record<string,unknown>).name??(holiday as Record<string,unknown>).localName).slice(0,120)}:null};
    saalscreenExtrasCache.clear();saalscreenExtrasCache.set(day,{at:Date.now(),value});return value;
  });
  ipcMain.handle('community:sermons-read',()=>{sermonCatalog.start();return sermonCatalog.read()});
  // Only a one-way hash leaves the main process, so unpublished sermon details are never exposed.
  ipcMain.handle('community:sermon-preacher',(_event,date:unknown)=>{sermonCatalog.start();if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return null;const identity=sermonPreacherIdentity(sermonCatalog.rawSermons(),date);return identity?'sp-'+createHash('sha256').update('gottesdienstregie-preacher\u0000'+identity).digest('hex').slice(0,16):null});
  app.once('will-quit',()=>sermonCatalog.dispose());
  const communityStops=new Map<number,Array<()=>void>>();
  const externalLoopService=new ExternalLoopService({cacheDirectory:path.join(app.getPath('userData'),'cache','external-loop')});
  const weatherWarningAdapter=new WeatherWarningAdapter();app.once('will-quit',()=>weatherWarningAdapter.dispose());
  const deviceLocation=new DeviceLocationService();
  ipcMain.handle('device-location:read',()=>deviceLocation.read().catch(()=>null));
  ipcMain.handle('weather-warnings:read',async(event,value:unknown)=>{
    const unavailable={status:'unavailable',fetchedAt:0,warnings:[]},request=readExternalRequest(value&&typeof value==='object'?{...value,kind:'weather'}:null);
    if(!controlWindow||controlWindow.isDestroyed()||event.sender.id!==controlWindow.webContents.id||event.senderFrame!==event.sender.mainFrame||request?.kind!=='weather')return unavailable;
    return weatherWarningAdapter.load({name:request.name,latitude:request.latitude,longitude:request.longitude});
  });
  ipcMain.handle('external-loop:read',(event,value:unknown)=>handleExternalLoopRead(event,value,controlWindow&&!controlWindow.isDestroyed()?controlWindow.webContents.id:null,externalLoopService));
  ipcMain.handle('external-loop:transit-stops',(event,value:unknown)=>handleTransitStopSearch(event,value,controlWindow&&!controlWindow.isDestroyed()?controlWindow.webContents.id:null,externalLoopService));
  ipcMain.handle('external-loop:weather-locations',(event,value:unknown)=>handleWeatherLocationSearch(event,value,controlWindow&&!controlWindow.isDestroyed()?controlWindow.webContents.id:null,externalLoopService));
  app.once('will-quit',()=>externalLoopService.dispose());
  ipcMain.handle('community:delay-reasons',()=>fetchDelayReasons());
  ipcMain.handle('community:start',(event)=>{const sender=event.sender;communityStops.get(sender.id)?.forEach(stop=>stop());communityStops.set(sender.id,[communityService.subscribeEvents(value=>!sender.isDestroyed()&&sender.send('community:events',value)),communityService.subscribeRooms(value=>!sender.isDestroyed()&&sender.send('community:rooms',value)),communityService.subscribeAnnouncements(value=>!sender.isDestroyed()&&sender.send('community:announcements',value)),communityService.subscribeConnection(value=>!sender.isDestroyed()&&sender.send('community:connection',value))]);sender.once('destroyed',()=>{communityStops.get(sender.id)?.forEach(stop=>stop());communityStops.delete(sender.id)});return true});
  ipcMain.handle('community:local-test-events',(event,enabled:unknown,roomId:unknown)=>{requireLocalControl(event);communityService.setLocalTestEvents(enabled===true&&typeof roomId==='string'&&roomId.length<200?localTestEvents(new Date(),roomId) as never:[]);return true});
  ipcMain.handle('community:update-event',(_event,eventKey:string,patch:Record<string,unknown>)=>communityService.updateEvent(String(eventKey),patch));
  const translationPacks=new TranslationPackService(path.join(app.getPath('userData'),'translation-packs'),async(item,target,signal,progress)=>{const files=item.requiredFiles??[];let downloadedBytes=0,knownTotal=0,totalKnown=true;for(const fileName of files){const response=await fetch(`https://huggingface.co/${item.model}/resolve/${item.revision}/${fileName}`,{signal});if(!response.ok||!response.body)throw Error(`MODEL_DOWNLOAD_${response.status}`);const length=Number(response.headers.get('content-length')??0);if(length>0)knownTotal+=length;else totalKnown=false;const destination=path.join(target,fileName);await fs.mkdir(path.dirname(destination),{recursive:true});const handle=await fs.open(destination,'w');try{const reader=response.body.getReader();for(;;){if(signal.aborted)throw Error('ABORT');const{done,value}=await reader.read();if(done)break;if(value?.byteLength){await handle.write(value);downloadedBytes+=value.byteLength;progress({key:item.key,status:'downloading',downloadedBytes,totalBytes:totalKnown?knownTotal:undefined,percent:totalKnown&&knownTotal?Math.min(99,Math.round(downloadedBytes/knownTotal*100)):0})}}}finally{await handle.close()}}},translationPackCatalog);
  translationPacks.onProgress(value=>sendToLiveWindow(controlWindow,'translation-packs:progress',value));
  Menu.setApplicationMenu(null);
  const deviceSettings=new DeviceSettingsRepository(path.join(app.getPath('userData'),'device-settings.json'));
  await nativeRegionalText.select(await deviceSettings.readRegionalSelection());
  const extraVoices=new ExtraVoiceStore(path.join(app.getPath('userData'),'announcement-voices'));
  const espeak=new NeuralSpeechService(app.isPackaged?path.join(process.resourcesPath,'speech'):path.join(app.getAppPath(),'work/neural-speech',process.platform+'-'+process.arch),process.platform,process.arch,undefined,extraVoices);
  const isSpeechControl=(event:import('electron').IpcMainInvokeEvent)=>Boolean(controlWindow&&!controlWindow.isDestroyed()&&!controlWindow.webContents.isDestroyed()&&event.sender.id===controlWindow.webContents.id&&event.senderFrame===controlWindow.webContents.mainFrame);
  const cloudSpeech=new CloudSpeechService(app.getPath('userData'),path.join(app.getPath('userData'),'cloud-voice-cache'),{available:()=>safeStorage.isEncryptionAvailable(),encrypt:value=>safeStorage.encryptString(value),decrypt:value=>safeStorage.decryptString(value)});
  const speechAccess=new SpeechAccess(deviceSelectedSpeech(espeak,deviceSettings,cloudSpeech),isSpeechControl);
  // Natural cloud voice: the key goes in once and never comes back out to a renderer.
  ipcMain.handle('announcements:cloud-status',(event,provider:unknown)=>{speechAccess.authorize(event);return cloudSpeech.status(provider)});
  ipcMain.handle('announcements:cloud-key-set',(event,provider:unknown,value:unknown)=>{speechAccess.authorize(event);return cloudSpeech.setKey(provider,value)});
  ipcMain.handle('announcements:cloud-test',async event=>{speechAccess.authorize(event);const settings=(await deviceSettings.readAnnouncements()).cloudVoice;if(!settings)throw Error('CLOUD_NOT_CONFIGURED');return cloudSpeech.test(settings)});
  const speechIndicator=new SpeechIndicator(state=>{for(const window of BrowserWindow.getAllWindows())sendToLiveWindow(window,'announcements:indicator',state)});
  const speechOwners=new Set<number>();
  const watchSpeechOwner=(event:import('electron').IpcMainInvokeEvent)=>{speechAccess.authorize(event);if(speechOwners.has(event.sender.id))return;speechOwners.add(event.sender.id);const clear=()=>{espeak.cancel();speechIndicator.set(false)};event.sender.on('render-process-gone',clear);event.sender.once('destroyed',()=>{clear();speechOwners.delete(event.sender.id)})};
  app.once('will-quit',()=>{espeak.cancel();speechIndicator.dispose()});
  const announcementSettings=createAnnouncementSettingsAccess<import('electron').IpcMainInvokeEvent>(deviceSettings,isSpeechControl,async()=>(await espeak.status()).ready);
  // Mute / zero volume of the PC is shown in the control window like a missing internet connection.
  let systemVolume:SystemVolumeState={muted:false,volume:null,supported:false};
  const systemVolumeMonitor=new SystemVolumeMonitor(state=>{systemVolume=state;sendToLiveWindow(controlWindow,'system-audio:state',state)});
  systemVolumeMonitor.start();app.on('will-quit',()=>systemVolumeMonitor.stop());
  ipcMain.handle('system-audio:state',()=>systemVolume);
  ipcMain.handle('announcements:settings-read',event=>announcementSettings.read(event));
  // Shared settings: areas that must be identical on all control PCs (see SharedSettingsSync).
  const pickShared=(value:Record<string,unknown>,keys:readonly string[])=>Object.fromEntries(keys.filter(key=>value[key]!==undefined).map(key=>[key,value[key]]));
  const sharedRendererSections=new Set(['quickScreens','slideDefaults','midiMappings']);
  let applySharedSermon:(value:Record<string,unknown>)=>Promise<void>=async()=>{};
  const sharedSettings=new SharedSettingsSync({token:createGitHubCredentialReader(),cacheFile:path.join(app.getPath('userData'),'shared-settings.json'),deviceName:os.hostname(),
   apply:async(section,value)=>{
    if(section==='announcements'&&value&&typeof value==='object'){const current=await deviceSettings.readAnnouncements(),next=mergeSharedAnnouncements(current as unknown as Record<string,unknown>,value as Record<string,unknown>) as unknown as typeof current;if(JSON.stringify(next)!==JSON.stringify(current)){await deviceSettings.writeAnnouncements(next);sendToLiveWindow(controlWindow,'announcements:settings-changed',null)}}
    else if(section==='sermonRecording'&&value&&typeof value==='object')await applySharedSermon(value as Record<string,unknown>);
    else if(sharedRendererSections.has(section))sendToLiveWindow(controlWindow,'shared-settings:apply',{section,value});
   },
   onState:state=>sendToLiveWindow(controlWindow,'shared-settings:state',state)});
  // Repairs a speaker that an earlier shared voice without speaker had removed (it silently disabled announcements).
  void deviceSettings.readAnnouncements().then(async current=>{const repaired=mergeSharedAnnouncements(current as unknown as Record<string,unknown>,null);if(JSON.stringify(repaired)!==JSON.stringify(current)){await deviceSettings.writeAnnouncements(repaired as unknown as typeof current);sendToLiveWindow(controlWindow,'announcements:settings-changed',null)}}).catch(()=>{});
  void sharedSettings.start();app.on('will-quit',()=>sharedSettings.stop());
  ipcMain.handle('shared-settings:state',()=>sharedSettings.current());
  ipcMain.handle('shared-settings:get',event=>{requireLocalControl(event);return Object.fromEntries([...sharedRendererSections].map(name=>[name,sharedSettings.section(name as 'quickScreens')?.value]))});
  ipcMain.handle('shared-settings:publish-all',async event=>{requireLocalControl(event);sharedSettings.publish('announcements',sharedAnnouncementPart(await deviceSettings.readAnnouncements() as unknown as Record<string,unknown>));sharedSettings.publish('sermonRecording',pickShared(sermonRecording.status().settings as unknown as Record<string,unknown>,['quality','destination','target','repository']));return true});
  ipcMain.handle('shared-settings:publish',(event,section:unknown,value:unknown)=>{requireLocalControl(event);if(typeof section==='string'&&sharedRendererSections.has(section))sharedSettings.publish(section as 'quickScreens',value);return true});
  ipcMain.handle('announcements:settings-write',async(event,value:unknown)=>{const before=await deviceSettings.readAnnouncements(),saved=await announcementSettings.write(event,value),after=await deviceSettings.readAnnouncements(),shared=sharedAnnouncementPart(after as unknown as Record<string,unknown>);if(JSON.stringify(sharedAnnouncementPart(before as unknown as Record<string,unknown>))!==JSON.stringify(shared))sharedSettings.publish('announcements',shared);return saved});
  ipcMain.handle('announcements:engine-status',event=>{watchSpeechOwner(event);return speechAccess.status(event)});
  ipcMain.handle('announcements:engine-choose',async event=>{
    // Compatibility endpoint: older controls can query readiness, never open an executable picker.
    watchSpeechOwner(event);
    return espeak.status();
  });
  ipcMain.handle('announcements:synthesize',(event,text:unknown,language:unknown)=>{watchSpeechOwner(event);return speechAccess.synthesize(event,text,language)});
  ipcMain.handle('announcements:prepare-language',async(event,language:unknown)=>{speechAccess.authorize(event);await extraVoices.ensure(language);return{ready:true}});
  ipcMain.handle('announcements:cancel',event=>{speechAccess.cancel(event);speechIndicator.set(false)});
  ipcMain.handle('announcements:indicator-set',(event,value:unknown)=>{speechAccess.authorize(event);speechIndicator.set(value)});
  ipcMain.handle('announcements:indicator-get',()=>speechIndicator.snapshot());
  const externalDucking=new ExternalAudioDucking();externalDucking.prepare();app.on('will-quit',()=>externalDucking.dispose());
  // Videos and audio items on live slides: output windows report what is audible, announcements pause and continue it.
  const announcementMedia=new Map<number,{value:import('../src/announcements/mediaHold').AnnouncementMediaActivity;at:number}>();
  const outputWebContents=()=>outputManager.getNativeCompositionWindows().map(entry=>entry.window).filter(window=>!window.isDestroyed()).map(window=>window.webContents);
  ipcMain.on('outputs:media-activity',(event,value:unknown)=>{
   if(event.senderFrame!==event.sender.mainFrame||!outputWebContents().some(contents=>contents.id===event.sender.id))return;
   const activity=readMediaActivity(value);if(!activity)return;
   const now=Date.now();announcementMedia.set(event.sender.id,{value:activity,at:now});
   for(const [id,entry] of announcementMedia)if(now-entry.at>4000)announcementMedia.delete(id);
   sendToLiveWindow(controlWindow,'announcements:media-activity',combineMediaActivity([...announcementMedia.values()].map(entry=>entry.value)));
  });
  ipcMain.handle('announcements:media-hold',(event,held:unknown,resume:unknown)=>{
   speechAccess.authorize(event);if(typeof held!=='boolean'||typeof resume!=='boolean')throw Error('Ungültige Medienpause.');
   for(const contents of outputWebContents())contents.send('outputs:media-hold',{held,resume});
  });
  ipcMain.handle('announcements:external-duck',async(event,value:unknown)=>{speechAccess.authorize(event);await externalDucking.set(typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=100?value:null)});
  const regionalSettings=createRegionalSettingsAccess<import('electron').IpcMainInvokeEvent>(deviceSettings,event=>Boolean(controlWindow&&!controlWindow.isDestroyed()&&!controlWindow.webContents.isDestroyed()&&event.sender.id===controlWindow.webContents.id&&event.senderFrame===controlWindow.webContents.mainFrame));
  ipcMain.handle('regional:selection-read',event=>regionalSettings.read(event));
  ipcMain.handle('regional:selection-set',async(event,value:unknown)=>{const selection=await regionalSettings.write(event,value);await nativeRegionalText.select(selection);return selection});
  app.setAsDefaultProtocolClient('gottesdienstregie');
  const spotifyTokenFile=path.join(app.getPath('userData'),'spotify-refresh-token.bin');
  spotifyAuth=new SpotifyAuthService({clientId:String(process.env.SPOTIFY_CLIENT_ID??''),redirectUri:'gottesdienstregie://spotify-callback',openExternal:url=>shell.openExternal(url),request:fetch,readRefreshToken:async()=>{try{if(!safeStorage.isEncryptionAvailable())return null;return safeStorage.decryptString(await fs.readFile(spotifyTokenFile))}catch{return null}},writeRefreshToken:async token=>{if(!token){await fs.unlink(spotifyTokenFile).catch(()=>{});return}if(!safeStorage.isEncryptionAvailable())throw new Error('SPOTIFY_SECURE_STORAGE_UNAVAILABLE');await fs.writeFile(spotifyTokenFile,safeStorage.encryptString(token))}});
  displaySleepProtection.setEnabled(initialPreferences.preventDisplaySleep!==false);
  autoUpdater.autoDownload=false;
  autoUpdater.autoInstallOnAppQuit=initialPreferences.installUpdatesOnQuit;
  autoUpdater.allowPrerelease=initialPreferences.betaUpdates;
  const displayManager=new DisplayManager();
  const publishOutputStatus=(role:OutputRole,state:'ready'|'missing'|'closed')=>{sendToLiveWindow(controlWindow,'outputs:status',{role,state})};
  const nextPreview=new NextPreviewWindow(path.join(__dirname,'preload.js'),load);
  const outputManager=new OutputWindowManager(path.join(__dirname,'preload.js'),load,publishOutputStatus);
  let outputStarting=false;
  const draftingBlocked=()=>outputStarting||outputManager.isActive()||outputManager.getAppMode().onAir;
  const slideModelRoot=path.join(app.getPath('userData'),'local-slide-models');
  const slideModelPack=new SlideModelPack(slideModelRoot,localSlideModel);
  const liveSlideModelPack=new SlideModelPack(slideModelRoot,liveSlideModel);
  const localSlideService=new LocalSlideService(slideModelPack,(directory,request,signal,onProgress)=>runSlideWorker(directory,request,signal,false,onProgress),draftingBlocked);
  const liveSlideService=new LocalSlideService(liveSlideModelPack,(directory,request,signal,onProgress)=>runSlideWorker(directory,request,signal,true,onProgress),()=>outputStarting);
  // Progress of the local AI for the thinking lines in the control window (stages and counts only, no text).
  const sendAiProgress=(progress:import('../shared/aiProgress').AiProgress)=>{if(controlWindow&&!controlWindow.isDestroyed())controlWindow.webContents.send('local-slides:progress',progress)};
  localSlideService.onProgress=sendAiProgress;liveSlideService.onProgress=sendAiProgress;
  const textDraftBusy=()=>localSlideService.busy||liveSlideService.busy;
  // Sermon recordings: local file first, upload to a private GitHub repository only outside ON AIR.
  const youtubeAccount=new YouTubeAccount(path.join(app.getPath('userData'),'youtube-account.bin'),{available:()=>safeStorage.isEncryptionAvailable(),encrypt:value=>safeStorage.encryptString(value),decrypt:value=>safeStorage.decryptString(value)},url=>shell.openExternal(url));
  const sermonRecording=new SermonRecordingService({settings:path.join(app.getPath('userData'),'sermon-recording.json'),queue:path.join(app.getPath('userData'),'sermon-recording-uploads.json')},{enabled:false,folder:path.join(app.getPath('videos'),'GottesdienstRegie Predigten'),destination:'both',target:'youtube',repository:'cmoere/GottesdienstRegie-Predigten',audioDeviceId:''},createGitHubCredentialReader(),draftingBlocked,undefined,undefined,youtubeAccount);
  const youtubeAccountReady=youtubeAccount.initialize([app.getPath('downloads')]).finally(()=>void sermonRecording.initialize());
  const sharedSermonKeys=['quality','destination','target','repository'] as const;
  applySharedSermon=async value=>{const current=sermonRecording.status().settings as unknown as Record<string,unknown>,next={...current,...pickShared(value,sharedSermonKeys)};if(JSON.stringify(next)!==JSON.stringify(current))await sermonRecording.configure(next)};
  { const shared=sharedSettings.section('sermonRecording')?.value;if(shared&&typeof shared==='object')void applySharedSermon(shared as Record<string,unknown>) }app.once('will-quit',()=>sermonRecording.dispose());
  const imageModelPack=new SlideModelPack(path.join(app.getPath('userData'),'local-image-models'),localImageModel);
  const liveImageModelPack=new SlideModelPack(path.join(app.getPath('userData'),'local-image-models'),liveImageModel);
  const imagePackForMode=()=>draftingBlocked()?liveImageModelPack:imageModelPack;
  let imageProgress=0;
  const runLocalImage=createImageRunner(app.isPackaged?path.join(process.resourcesPath,'image-ai'):path.join(app.getAppPath(),'work/image-ai',process.platform+'-'+process.arch),path.join(app.getPath('temp'),'gottesdienstregie-image-ai'),value=>{imageProgress=value});
  const localImageService=new LocalImageService(
    {verifiedDirectory:signal=>imagePackForMode().verifiedDirectory(signal)},
    (directory,prompt,signal)=>runLocalImage(directory,prompt,signal,path.basename(directory)===liveImageModel.revision),
    input=>mediaRepository.importGenerated(input),
    ()=>outputStarting||textDraftBusy(),
  );
  const localModels=new LocalModelManager(path.join(app.getPath('userData'),'local-model-settings.json'),[{id:'text',pack:slideModelPack},{id:'live',pack:liveSlideModelPack},{id:'liveImage',pack:liveImageModelPack},{id:'image',pack:imageModelPack}],()=>draftingBlocked()||textDraftBusy()||localImageService.busy);
  await localModels.initialize();startLocalModels=()=>localModels.start();
  const sermonTranscriptPack=new SlideModelPack(path.join(app.getPath('userData'),'local-transcript-models'),sermonTranscriptModel);
  const sermonTranscripts=new SermonTranscriptService(sermonTranscriptPack,undefined,draftingBlocked);
  app.once('will-quit',()=>{sermonTranscripts.cancel();sermonTranscripts.cancelDownload()});
  const transcriptDownloadProgress=(sender:Electron.WebContents)=>{const timer=setInterval(()=>void sermonTranscriptPack.status().then(status=>{if(!sender.isDestroyed())sender.send('sermon-transcript:download-progress',status);if(status.state!=='downloading')clearInterval(timer)}),700);return timer};
  ipcMain.handle('sermon-transcript:status',event=>{requireLocalControl(event);return sermonTranscripts.status()});
  ipcMain.handle('sermon-transcript:download',async event=>{requireLocalControl(event);const timer=transcriptDownloadProgress(event.sender);try{await sermonTranscripts.download()}finally{clearInterval(timer)}return sermonTranscripts.status()});
  ipcMain.handle('sermon-transcript:cancel-download',event=>{requireLocalControl(event);sermonTranscripts.cancelDownload();return true});
  ipcMain.handle('sermon-transcript:remove',async event=>{requireLocalControl(event);await sermonTranscripts.remove();return sermonTranscripts.status()});
  // The operator picks the recording; only that file is read, and only for decoding in the control window.
  ipcMain.handle('sermon-transcript:pick',async event=>{
    requireLocalControl(event);if(!controlWindow||controlWindow.isDestroyed())return null;
    const status=sermonRecording.status(),defaultPath=status.lastFile??status.settings.folder;
    const picked=await dialog.showOpenDialog(controlWindow,{defaultPath,properties:['openFile'],filters:[{name:'Audio/Video',extensions:['webm','mp4','m4a','mp3','wav','ogg','opus']}]});
    const file=picked.canceled?undefined:picked.filePaths[0];if(!file)return null;
    const stat=await fs.stat(file);if(!stat.isFile())return null;if(stat.size>1536*1024*1024)throw Error('TRANSCRIPT_FILE_TOO_LARGE');
    return{name:path.basename(file),bytes:new Uint8Array(await fs.readFile(file))};
  });
  ipcMain.handle('sermon-transcript:run',async(event,samples:unknown)=>{requireLocalControl(event);const sender=event.sender;return sermonTranscripts.transcribe(samples,progress=>{if(!sender.isDestroyed())sender.send('sermon-transcript:progress',progress)})});
  ipcMain.handle('sermon-transcript:cancel',event=>{requireLocalControl(event);sermonTranscripts.cancel();return true});
  ipcMain.handle('sermon-transcript:save',async(event,value:{text?:unknown;format?:unknown;name?:unknown})=>{
    requireLocalControl(event);if(!controlWindow||controlWindow.isDestroyed())return null;
    const format=value?.format==='srt'?'srt':'txt',text=typeof value?.text==='string'&&value.text.length<=8*1024*1024?value.text:null;if(text===null)throw Error('TRANSCRIPT_INVALID');
    const base=(typeof value?.name==='string'?value.name:'Predigt').replace(/\.[^.]+$/,'').replace(/[^\p{L}\p{N} ._-]+/gu,' ').trim().slice(0,120)||'Predigt';
    const picked=await dialog.showSaveDialog(controlWindow,{defaultPath:path.join(sermonRecording.status().settings.folder,`${base}.${format}`),filters:[{name:format==='srt'?'SRT':'TXT',extensions:[format]}]});
    if(picked.canceled||!picked.filePath)return null;await fs.writeFile(picked.filePath,(format==='txt'?'\ufeff':'')+text,'utf8');return picked.filePath;
  });
  app.once('will-quit',()=>{localSlideService.cancel();liveSlideService.cancel();localImageService.discard();localModels.dispose()});
  stopPresentationOutputs=()=>outputManager.stop();
  ipcMain.handle('spelling:set-language',(event,language:string)=>applySpellCheckerLanguage(event.sender,String(language||'de')));
  ipcMain.handle('radio:metadata-start',(event,stationId:string,streamUrl:string,sessionId?:string,channel?:string)=>{const sender=event.sender,id=typeof sessionId==='string'&&/^[\w-]{1,128}$/.test(sessionId)?sessionId:undefined;return radioMetadataCoordinator.start(sender.id,String(stationId),String(streamUrl),value=>{if(!sender.isDestroyed())sender.send('radio:metadata',value)},id,channel==='background'?'background':'preview')});
  ipcMain.handle('radio:metadata-stop',(event,sessionId?:string,channel?:string)=>{radioMetadataCoordinator.stop(event.sender.id,channel==='background'?'background':'preview',sessionId);return true});
  ipcMain.handle('screen-test:export',async(event,summary:import('../src/screenTest').ScreenTestSummary,format:'html'|'json')=>{
    if(!controlWindow||controlWindow.isDestroyed()||event.sender.id!==controlWindow.webContents.id||event.senderFrame!==event.sender.mainFrame)return null;
    const report=screenTestReport(summary,{version:app.getVersion(),createdAt:new Date().toISOString()},format,nativeText);
    const picked=await dialog.showSaveDialog(controlWindow,{title:nativeText('saveScreenTestReport'),defaultPath:report.filename,filters:[{name:format==='html'?nativeText('screenTestHtmlFormat'):nativeText('screenTestJsonFormat'),extensions:[format]}]});
    if(picked.canceled||!picked.filePath)return null;await fs.writeFile(picked.filePath,report.text,'utf8');return picked.filePath;
  });
  ipcMain.handle('device-settings:osb-read',()=>deviceSettings.readOsb());
  ipcMain.handle('device-settings:banner-position-read',()=>deviceSettings.readBannerPosition());
  ipcMain.handle('device-settings:banner-position-write',(event,value:unknown)=>{if(!controlWindow||controlWindow.isDestroyed()||event.sender.id!==controlWindow.webContents.id)return false;return deviceSettings.writeBannerPosition(value)});
  ipcMain.handle('device-settings:osb-write',(_event,value)=>deviceSettings.writeOsb(value));
  const sessionFile = path.join(app.getPath('userData'), 'community-session.bin');
  const legacyPresentationFile=path.join(app.getPath('userData'),'presentations','default-presentation.json');
  // Imported PowerPoint pictures: large photos are scaled to at most 3840×2160 and other formats converted where the OS can decode them.
  const transcodeImportedImage=async(bytes:Buffer,mime:string)=>{const image=nativeImage.createFromBuffer(bytes);if(image.isEmpty())return null;const size=image.getSize(),scale=Math.min(1,3840/Math.max(1,size.width),2160/Math.max(1,size.height));const resized=scale<1?image.resize({width:Math.round(size.width*scale),height:Math.round(size.height*scale),quality:'best'}):image;if(mime==='image/png'){const png=resized.toPNG();if(png.length<=8*1024*1024)return{bytes:png,mime:'image/png'}}return{bytes:resized.toJPEG(88),mime:'image/jpeg'}};
  const presentationRepository=new PresentationRepository(path.join(app.getPath('userData'),'library'),new DocumentImportService(app.isPackaged?path.join(process.resourcesPath,'document-import'):path.join(app.getAppPath(),'work/document-import',process.platform+'-'+process.arch)),transcodeImportedImage,async media=>(await mediaRepository.importEmbedded({name:media.name,extension:media.extension,data:media.data,tags:['PowerPoint']})).url);
  const originalRuntime=installPowerPointOutputRuntime({
    ipc:ipcMain,
    libraryRoot:path.join(app.getPath('userData'),'library'),
    runtimeFolder:app.isPackaged?path.join(process.resourcesPath,'powerpoint'):path.join(app.getAppPath(),'work/native-powerpoint'),
    cwd:app.getPath('userData'),control:()=>controlWindow,outputs:()=>outputManager.getNativeCompositionWindows(),
    isControlUrl:value=>{try{const actual=new URL(value),expected=new URL(rendererUrl||pathToFileURL(resolveRendererEntry(__dirname,app.getAppPath())).toString());return actual.origin===expected.origin&&actual.pathname===expected.pathname}catch{return false}},
  });
  const stopOriginalPlayback=()=>originalRuntime.close();
  stopPresentationOutputs=async()=>{await stopOriginalPlayback();return outputManager.stop()};
  const mediaRepository=new MediaRepository(path.join(app.getPath('userData'),'media-library'));
  const advertisingService=new AdvertisingService(mediaRepository.directory);
  const storageMaintenance=new StorageMaintenanceService({
    'translation-packs':path.join(app.getPath('userData'),'translation-packs'),
    'transformers-cache':path.join(app.getPath('userData'),'transformers-cache'),
    'media-cache':path.join(app.getPath('userData'),'media-cache'),
    thumbnails:path.join(app.getPath('userData'),'thumbnails'),
    'temporary-downloads':path.join(app.getPath('userData'),'temporary-downloads'),
    'web-cache':path.join(app.getPath('sessionData'),'Cache'),
  });
  const remoteServer=new RemoteServer(path.join(app.getPath('userData'),'remote-devices.json'),payload=>{sendToLiveWindow(controlWindow,'remote:command',payload);const p=payload as any;if(p?.action==='screen-share'&&p.event?.type!=='offer')for(const output of outputManager.getNativeCompositionWindows())if(output.role==='main')output.window.webContents.send('remote:share-event',p.event)},43171,role=>outputManager.captureFrame(role),nativeText,index=>nextPreview.capture(index));
  const localMonitorAddress=new LocalMonitorAddress(state=>remoteServer.setLocalAddress(state));
  app.once('will-quit',()=>localMonitorAddress.stop());
  await remoteServer.start().catch(()=>null);
  void getLocalTlsIdentity(path.join(app.getPath('userData'),'remote-tls'),Object.values(os.networkInterfaces()).flatMap(list=>(list??[]).filter(i=>i.family==='IPv4').map(i=>i.address))).then(async identity=>{await remoteServer.enableSecure(identity);const port=remoteServer.get().securePort;if(port)void localMonitorAddress.start(port)}).catch(()=>null);
  const onlineMedia=new GitHubStorageProvider('cmoere','GottesdienstRegie','media-library');
  void presentationRepository.initialize();
  void mediaRepository.initialize();
  protocol.handle('gottesdienst-media',request=>{const url=new URL(request.url),fileName=path.basename(decodeURIComponent(url.pathname));return net.fetch(pathToFileURL(path.join(mediaRepository.directory,fileName)).toString())});
  protocol.handle('gottesdienst-cloud',async request=>{if(localAccess.restricted)return new Response('LOCAL_MODE_CLOUD_BLOCKED',{status:403});const url=new URL(request.url),remotePath=decodeURIComponent(url.pathname.replace(/^\//,'')),extension=path.extname(remotePath).toLowerCase(),mime:Record<string,string>={'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.svg':'image/svg+xml','.mp4':'video/mp4','.webm':'video/webm','.mov':'video/quicktime','.mp3':'audio/mpeg','.wav':'audio/wav','.m4a':'audio/mp4','.aac':'audio/aac','.flac':'audio/flac','.ogg':'audio/ogg','.pdf':'application/pdf'};try{return new Response(await onlineMedia.download(remotePath),{status:200,headers:{'content-type':mime[extension]??'application/octet-stream','cache-control':'private, max-age=3600'}})}catch{return new Response('Medium nicht verfügbar.',{status:404,headers:{'content-type':'text/plain; charset=utf-8'}})}});
  const databaseUrl = 'https://philippusgemeindebie-default-rtdb.europe-west1.firebasedatabase.app';
  const gasUrl = 'https://script.google.com/macros/s/AKfycbxU-k7Ch6bHRnOWUp8SxM7bCQ7GBZe_OyDnnegBB2DxwX928--9caHi3Elwc38XABxz/exec';
  const servicePermissionKeys=['presentationView','presentationCreate','presentationEdit','presentationDelete','presentationLive','previewUse','quickScreensUse','stageMessagesUse','bibleUse','songsEdit','mediaUpload','mediaDelete','recordingManage','outputSettings','appSettings'];
  const rolePermissions:Record<string,string[]>={viewer:['presentationView','previewUse'],presenter:['presentationView','presentationLive','previewUse','quickScreensUse','stageMessagesUse','bibleUse'],editor:['presentationView','presentationLive','previewUse','quickScreensUse','stageMessagesUse','bibleUse','presentationCreate','presentationEdit','songsEdit','mediaUpload'],admin:servicePermissionKeys};
  const same=(a:string,b:string)=>{const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)};
  const decoded=(value:string)=>/^[0-9a-f]+$/i.test(value)&&value.length%2===0?Buffer.from(value,'hex'):Buffer.from(value,'base64');
  async function verifyPassword(password:string,user:any){
    const security=user?.security??{};
    if(security.passwordSalt&&security.passwordHash){const actual=pbkdf2Sync(password,Buffer.from(String(security.passwordSalt),'base64'),150000,32,'sha256').toString('hex');return same(actual,String(security.passwordHash))}
    const algo=String(user.passwordAlgo??'').toLowerCase().replace(/[-_\s]/g,''),hash=String(user.passwordHash??''),salt=String(user.passwordSalt??'');
    if(!hash) return typeof user.password==='string'&&same(password,user.password);
    if(algo.includes('bcrypt')||hash.startsWith('$2'))return bcryptCompare(password,hash);
    if(algo.includes('pbkdf2')){const digest=algo.includes('sha512')?'sha512':'sha256',iterations=Number(user.passwordIterations??user.iterations??100000),expected=decoded(hash);return timingSafeEqual(pbkdf2Sync(password,salt,iterations,expected.length,digest),expected)}
    if(algo.includes('scrypt')){const expected=decoded(hash);return timingSafeEqual(scryptSync(password,salt,expected.length),expected)}
    if(algo==='sha256'||algo==='sha512'){const withPrefix=createHash(algo).update(`${salt}${password}`).digest('hex'),withSuffix=createHash(algo).update(`${password}${salt}`).digest('hex');return same(withPrefix,hash)||same(withSuffix,hash)}
    if(algo==='hmacsha256')return same(createHmac('sha256',salt).update(password).digest('hex'),hash);
    throw new Error('UNSUPPORTED_PASSWORD_ALGORITHM');
  }
  async function gasRequest(params:Record<string,string>){const callback=`desktop_${Date.now()}_${randomBytes(4).toString('hex')}`,url=new URL(gasUrl);Object.entries(params).forEach(([key,value])=>url.searchParams.set(key,value));url.searchParams.set('callback',callback);let response:Response;try{response=await fetch(url,{signal:AbortSignal.timeout(15000)})}catch{throw new Error('GAS_NETWORK')}if(!response.ok)throw new Error('GAS_NETWORK');const text=await response.text(),prefix=`${callback}(`;if(!text.startsWith(prefix))throw new Error('GAS_RESPONSE_INVALID');const json=text.slice(prefix.length).replace(/\);?\s*$/,'');try{return JSON.parse(json)}catch{throw new Error('GAS_RESPONSE_INVALID')}}
  function serviceAccessFrom(value:any){
    const candidates=[
      value?.appAccess?.gottesdienstRegie,
      value?.userData?.appAccess?.gottesdienstRegie,
      value?.gottesdienstRegie
    ];
    return candidates.find(candidate=>candidate&&typeof candidate==='object')??null;
  }
  function normalizedAccess(user:any){const raw=serviceAccessFrom(user)??{},role=['viewer','presenter','editor','admin'].includes(raw.role)?raw.role:'viewer',defaults=rolePermissions[role]??rolePermissions.viewer,source=raw.permissions??{},aliases:Record<string,string[]>={quickScreensUse:['quickScreensUse','quickScreens'],stageMessagesUse:['stageMessagesUse','stageMessages'],outputSettings:['outputSettings','outputsEdit'],appSettings:['appSettings','settingsEdit']};const permissions=Object.fromEntries(servicePermissionKeys.map(key=>{const candidates=aliases[key]??[key],stored=candidates.map(name=>source[name]).find(value=>typeof value==='boolean');return [key,typeof stored==='boolean'?stored:defaults.includes(key)]}));return {enabled:raw.enabled===true,authMode:raw.authMode==='sso'?'sso':'sso',role,teamId:typeof raw.teamId==='string'?raw.teamId:'',permissions}}
  async function userWithCurrentServiceAccess(uid:string,user:any){
    const loginServiceHasAccess=serviceAccessFrom(user)!==null;
    try{
      const response=await fetch(`${databaseUrl}/users/${encodeURIComponent(uid)}/appAccess/gottesdienstRegie.json`,{signal:AbortSignal.timeout(8000),cache:'no-store'});
      if(response.ok){
        const currentAccess=await response.json();
        const appAccess=user?.appAccess&&typeof user.appAccess==='object'?user.appAccess:{};
        return {user:{...user,appAccess:{...appAccess,gottesdienstRegie:currentAccess??{enabled:false}}},accessResolved:true};
      }
    }catch{}
    return {user,accessResolved:loginServiceHasAccess};
  }
  const safeUser=(uid:string,user:any)=>{const profile=user.profile??{},settings=user.settings??{};return {uid,email:profile.email??user.email??'',firstname:profile.firstName??user.firstname??'',lastName:profile.lastName??user.lastName??'',phone:profile.phone??user.phone??'',role:user.role??'user',profile:{firstName:profile.firstName??'',lastName:profile.lastName??'',photoUrl:profile.photoUrl??'',emailVerified:profile.emailVerified===true},settings,darkmode:settings.darkmode??user.darkmode,verification:user.verification,appAccess:{gottesdienstRegie:normalizedAccess(user)}}};
  async function readStored(){try{if(!safeStorage.isEncryptionAvailable())return null;return JSON.parse(safeStorage.decryptString(await fs.readFile(sessionFile)))}catch{return null}}
  async function saveStored(value:unknown){if(!safeStorage.isEncryptionAvailable())throw new Error('SECURE_STORAGE_UNAVAILABLE');await fs.writeFile(sessionFile,safeStorage.encryptString(JSON.stringify(value)))}
  const authTransitions=new AuthTransitionGate();
  const localAdminFile=path.join(app.getPath('userData'),'local-admin-session.bin');
  const localAdmin=new LocalAdminAccess({permissions:servicePermissionKeys,io:{secure:()=>safeStorage.isEncryptionAvailable(),read:async()=>JSON.parse(safeStorage.decryptString(await fs.readFile(localAdminFile))),write:async value=>{await fs.writeFile(localAdminFile,safeStorage.encryptString(JSON.stringify(value)))},clear:async()=>{try{await fs.unlink(localAdminFile)}catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error}}}});
  async function clearStoredSession(){try{await fs.unlink(sessionFile)}catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error}}
  type PendingLogin={generation:number;uid:string;user:any;access:ReturnType<typeof normalizedAccess>;passwordHashProof:string;remember:boolean;expiresAt:number};
  const pendingLogins=new Map<string,PendingLogin>();
  function prunePendingLogins(){const now=Date.now();for(const [id,pending] of pendingLogins){if(pending.expiresAt<=now)pendingLogins.delete(id)}}
  async function createAuthenticatedSession(pending:PendingLogin,challengeId:string,twoFactorVerified=false){
    authTransitions.assert(pending.generation);
    const sessionResult=await gasRequest({action:'user_login_session_create',userId:pending.uid,passwordHashProof:pending.passwordHashProof,challengeId,rememberMe:pending.remember?'yes':'no',deviceName:'Windows-PC',browser:'GottesdienstRegie',platform:process.platform,timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone,userAgent:`GottesdienstRegie/${app.getVersion()}`,signature:`Windows-PC|GottesdienstRegie|${process.platform}`});
    if(sessionResult?.ok!==true||!sessionResult.sessionId)throw new Error(`SESSION_CREATE_FAILED:${String(sessionResult?.error??'unbekannt')}`);
    const now=Date.now(),expiresAt=Number(sessionResult?.sessionData?.expiresAt??(now+(pending.remember?30*86400_000:12*3600_000))),sessionId=String(sessionResult.sessionId),profile=safeUser(pending.uid,pending.user),session={user:profile,permissions:Object.entries(pending.access.permissions).filter(([,enabled])=>enabled).map(([key])=>key),expiresAt,sessionId,serverSession:true};
    let sessionWritten=false,grantWritten=false;
    return authTransitions.commit(pending.generation,async assertCurrent=>{
    await localAdmin.logout();assertCurrent();
    sessionWritten=true;await saveStored(session);assertCurrent();
    if(twoFactorVerified){grantWritten=true;await localAccess.rememberVerified(session).catch(()=>console.warn('LOCAL_MODE_GRANT_NOT_SAVED'))}
    assertCurrent();localAccess.authenticated();
    return {user:session.user,permissions:session.permissions,expiresAt};
    },async()=>{if(sessionWritten)await clearStoredSession();if(grantWritten)await localAccess.revokeUser(pending.uid)});
  }
  ipcMain.handle('window-preferences:get',()=>({...appPreferences.get(),loginStartupSupported:process.platform==='win32'&&app.isPackaged}));
  ipcMain.handle('window-preferences:set',async(_event,input:unknown)=>{
    const patch=(input&&typeof input==='object'?input:{}) as Partial<AppPreferencesData>;
    const allowed:Partial<AppPreferencesData>={...validateLoginPreferences(patch)};
    if(['fullscreen','maximized','window','restore'].includes(String(patch.windowStartMode)))allowed.windowStartMode=patch.windowStartMode;
    if(['primary','last'].includes(String(patch.operatorDisplayTarget)))allowed.operatorDisplayTarget=patch.operatorDisplayTarget;
    for(const key of ['automaticUpdates','autoDownloadUpdates','installUpdatesOnQuit','betaUpdates','betaWarningAccepted','preventDisplaySleep'] as const)if(typeof patch[key]==='boolean')allowed[key]=patch[key];
    const previous=appPreferences.get();
    const changesLogin=allowed.openAtLogin!==undefined||allowed.checkUpdatesAtLogin!==undefined;
    if(changesLogin&&process.platform==='win32'){
      if(!app.isPackaged)throw new Error('Windows-Autostart ist nur in der installierten Anwendung verfügbar.');
      app.setLoginItemSettings({...loginItemSettings({...previous,...allowed}),path:process.execPath});
    }
    let saved:AppPreferencesData;
    try{saved=await appPreferences.update(allowed)}catch(error){
      if(changesLogin&&process.platform==='win32'&&app.isPackaged)app.setLoginItemSettings({...loginItemSettings(previous),path:process.execPath});
      throw error;
    }
    autoUpdater.autoInstallOnAppQuit=saved.installUpdatesOnQuit;autoUpdater.allowPrerelease=saved.betaUpdates;
    displaySleepProtection.setEnabled(saved.preventDisplaySleep!==false);return {...saved,loginStartupSupported:process.platform==='win32'&&app.isPackaged};
  });
  ipcMain.handle('window:toggle-fullscreen',()=>{if(!controlWindow)return false;controlWindow.setFullScreen(!controlWindow.isFullScreen());return controlWindow.isFullScreen()});
  ipcMain.handle('window:fullscreen-state',()=>controlWindow?.isFullScreen()??false);
  ipcMain.handle('window:control',(event,action:string)=>{if(event.sender!==controlWindow?.webContents)return false;if(action==='close')controlWindow.close();else if(action==='minimize')controlWindow.minimize();else if(action==='restore')controlWindow.setFullScreen(false);return true});
  ipcMain.handle('device:get',()=>{const registered=appPreferences.get().registeredDevice;return registered?{...registered,organizationId:'philippusgemeindebie',organizationName:'Philippus Gemeinde Bielefeld e. V.'}:null});
  ipcMain.handle('device:register',async(_event,input:{organizationName?:string;name:string;type:'shared'|'personal'})=>{const now=new Date().toISOString(),device={id:`church_${randomBytes(9).toString('hex')}`,organizationId:'philippusgemeindebie',organizationName:'Philippus Gemeinde Bielefeld e. V.',name:String(input.name??'').trim().slice(0,80),type:input.type==='personal'?'personal' as const:'shared' as const,platform:`${process.platform} ${process.getSystemVersion()}`,registeredAt:now,lastSeenAt:now,status:'online' as const};if(!device.name)throw new Error('Ein Gerätename ist erforderlich.');await appPreferences.update({registeredDevice:device});return device});
  ipcMain.handle('session:read', async () => {
    try {
      if (!safeStorage.isEncryptionAvailable()) return null;
      return safeStorage.decryptString(await fs.readFile(sessionFile));
    } catch { return null; }
  });
  ipcMain.handle('session:write', async (_event, token: string) => {
    if (!safeStorage.isEncryptionAvailable()) throw new Error('Sichere Tokenspeicherung ist auf diesem System nicht verfügbar.');
    await fs.writeFile(sessionFile, safeStorage.encryptString(token)); return true;
  });
  ipcMain.handle('session:clear', async () => { try { await fs.unlink(sessionFile); } catch {} return true; });
  ipcMain.handle('auth:login',async(_event,input:{email:string;password:string;remember:boolean})=>{
    requireLocalControl(_event);const generation=authTransitions.begin();
    prunePendingLogins();
    const email=String(input.email??'').trim().toLowerCase(),password=String(input.password??'');if(!email||!password)throw new Error('INVALID_CREDENTIALS');
    if(isLocalAdminIdentifier(email)){let adminWritten=false;return authTransitions.commit(generation,async assertCurrent=>{const session=await localAdmin.login(password,input.remember===true&&appPreferences.get().registeredDevice?.type!=='shared');adminWritten=true;assertCurrent();await clearStoredSession();assertCurrent();pendingLogins.clear();localAccess.authenticated();return session},async()=>{if(adminWritten)await localAdmin.logout()})}
    const resolved=await gasRequest({action:'user_login_resolve',login:email});if(resolved?.code==='LOGIN_DISABLED')throw new Error('DISABLED');if(resolved?.ok!==true||!resolved.userId||!resolved.userData)throw new Error('INVALID_CREDENTIALS');const uid=String(resolved.userId),resolvedUser=resolved.userData,profileData=resolvedUser.profile??{},security=resolvedUser.security??{};if(profileData.emailVerified!==true)throw new Error('EMAIL_NOT_VERIFIED');if(Number(security.lockUntil??0)>Date.now())throw new Error('ACCOUNT_LOCKED');if(!await verifyPassword(password,resolvedUser)){await gasRequest({action:'user_login_failed',userId:uid}).catch(()=>{});throw new Error('INVALID_CREDENTIALS')}if(security.mustChangePassword===true)throw new Error('INITIAL_PASSWORD_CHANGE_REQUIRED');const current=await userWithCurrentServiceAccess(uid,resolvedUser),user=current.user;if(!current.accessResolved)throw new Error('SERVICE_ACCESS_UNAVAILABLE');const access=normalizedAccess(user);if(!access.enabled)throw new Error('NO_SERVICE_ACCESS');
    authTransitions.assert(generation);const passwordHashProof=String(security.passwordHash??''),pending:PendingLogin={generation,uid,user,access,passwordHashProof,remember:input.remember,expiresAt:Date.now()+5*60_000};
    const twoFactor=await gasRequest({action:'user_login_2fa_start',userId:uid,passwordHashProof});
    authTransitions.assert(generation);if(twoFactor?.ok!==true)throw new Error(`TWO_FACTOR_ERROR:${String(twoFactor?.error??'unbekannt')}`);
    if(twoFactor.required===true){
      const challengeId=String(twoFactor.challengeId??'');
      if(!challengeId)throw new Error('TWO_FACTOR_COOLDOWN');
      pendingLogins.set(challengeId,pending);
      return {twoFactorRequired:true,challengeId,method:String(twoFactor.method??'email'),destination:String(twoFactor.destination??''),expiresAt:pending.expiresAt};
    }
    return createAuthenticatedSession(pending,'');
  });
  ipcMain.handle('auth:2fa:verify',async(_event,input:{challengeId:string;code:string;recovery:boolean})=>{
    requireLocalControl(_event);
    prunePendingLogins();
    const challengeId=String(input.challengeId??''),pending=pendingLogins.get(challengeId);
    if(!pending)throw new Error('TWO_FACTOR_EXPIRED');
    const raw=String(input.code??'').trim();
    const result=input.recovery
      ?await gasRequest({action:'user_login_recovery_verify',userId:pending.uid,challengeId,recoveryCode:raw})
      :await gasRequest({action:'user_login_2fa_verify',userId:pending.uid,challengeId,code:raw.replace(/\D/g,'')});
    if(result?.ok!==true){
      const detail=String(result?.error??'Der Code ist nicht korrekt.');
      if(/abgelaufen|fehlversuche/i.test(detail))pendingLogins.delete(challengeId);
      throw new Error(`TWO_FACTOR_INVALID:${detail}`);
    }
    try{return await createAuthenticatedSession(pending,challengeId,true)}finally{if(pendingLogins.get(challengeId)===pending)pendingLogins.delete(challengeId)}
  });
  const requireLocalControl=(event:Electron.IpcMainInvokeEvent)=>{if(!controlWindow||controlWindow.isDestroyed()||event.sender!==controlWindow.webContents||event.senderFrame!==controlWindow.webContents.mainFrame)throw Error('LOCAL_MODE_CONTROL_REQUIRED')};
  const reminderDialog=new OnAirReminderDialog();
  ipcMain.handle('service-reminder:show',(event,input)=>{requireLocalControl(event);if(!controlWindow||!input||typeof input!=='object')return 'stale';const copy={title:String(input.title??'').slice(0,160),body:String(input.body??'').slice(0,1000),dismiss:String(input.dismiss??'').slice(0,100),onAir:String(input.onAir??'').slice(0,100)};return reminderDialog.show(controlWindow,copy)});
  ipcMain.handle('service-reminder:close',event=>{requireLocalControl(event);reminderDialog.close();return true});
  const localEndpoints=createLocalEmergencyEndpoints(localAccess,requireLocalControl,()=>outputManager.isActive(),()=>{pendingLogins.clear();setImmediate(()=>{if(localAccess.restricted&&localAccess.current()&&controlWindow&&!controlWindow.isDestroyed())controlWindow.webContents.reload()})});
  ipcMain.handle('auth:local-status',event=>localEndpoints.status(event));
  ipcMain.handle('auth:local-start',async event=>{requireLocalControl(event);const generation=authTransitions.begin();let entered=false;return authTransitions.commit(generation,async assertCurrent=>{const session=await localEndpoints.start(event);entered=true;assertCurrent();await localAdmin.logout();assertCurrent();return session},async()=>{if(entered)localAccess.leave()})});
  ipcMain.handle('auth:2fa:cancel',async(_event,challengeId:string)=>{requireLocalControl(_event);const key=String(challengeId??''),pending=pendingLogins.get(key);if(pending)authTransitions.cancel(pending.generation);pendingLogins.delete(key);return true});
  ipcMain.handle('auth:restore',async(_event,activeSession=false)=>authTransitions.inspect(async()=>{if(_event.sender===controlWindow?.webContents&&_event.senderFrame===controlWindow?.webContents.mainFrame){const admin=await localAdmin.restore(activeSession,appPreferences.get().registeredDevice?.type==='shared');if(admin){localAccess.authenticated();return admin}}if(localAccess.restricted)return localAccess.current();if(appPreferences.get().registeredDevice?.type==='shared'&&!activeSession){if(_event.sender!==controlWindow?.webContents||_event.senderFrame!==controlWindow?.webContents.mainFrame)return null;try{await fs.unlink(sessionFile)}catch{}return null}const stored=await readStored();if(!stored||Number(stored.expiresAt??0)<Date.now()){try{await fs.unlink(sessionFile)}catch{}return null}try{const [sessionResponse,userResponse]=await Promise.all([fetch(`${databaseUrl}/users/${encodeURIComponent(stored.user.uid)}/sessions/${encodeURIComponent(stored.sessionId)}.json`,{signal:AbortSignal.timeout(8000),cache:'no-store'}),fetch(`${databaseUrl}/users/${encodeURIComponent(stored.user.uid)}.json`,{signal:AbortSignal.timeout(8000),cache:'no-store'})]);if(!sessionResponse.ok||!userResponse.ok)throw new Error('SESSION_CHECK_NETWORK');const remoteSession=await sessionResponse.json(),user=await userResponse.json(),access=normalizedAccess(user);const tokenValid=stored.serverSession===true?true:(typeof stored.secret==='string'&&same(createHash('sha256').update(stored.secret).digest('hex'),String(remoteSession?.tokenHash??'')));const accountDisabled=String(user?.status??'active').toLowerCase()==='disabled'||user?.anmeldungErlaubt===false||user?.forceLogout===true||user?.deletion?.pending===true;if(!remoteSession||remoteSession.revoked===true||Number(remoteSession.expiresAt??stored.expiresAt)<=Date.now()||!tokenValid||accountDisabled||!access.enabled){await localAccess.revokeUser(stored.user.uid).catch(()=>{});await fs.unlink(sessionFile).catch(()=>{});return null}const expiresAt=Number(remoteSession.expiresAt??stored.expiresAt);return {user:safeUser(stored.user.uid,user),permissions:Object.entries(access.permissions).filter(([,enabled])=>enabled).map(([key])=>key),expiresAt}}catch{return {user:stored.user,permissions:stored.permissions,expiresAt:stored.expiresAt,offline:true}}}));
  ipcMain.handle('auth:logout',async event=>{requireLocalControl(event);const generation=authTransitions.begin();pendingLogins.clear();return authTransitions.commit(generation,async assertCurrent=>{await localAdmin.logout();assertCurrent();if(localAccess.restricted){localAccess.leave();pendingLogins.clear();return true}const stored=await readStored();if(stored?.sessionId&&stored?.user?.uid)await fetch(`${databaseUrl}/users/${encodeURIComponent(stored.user.uid)}/sessions/${encodeURIComponent(stored.sessionId)}.json`,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({revoked:true,revokedAt:Date.now()})}).catch(()=>{});try{await fs.unlink(sessionFile)}catch{}assertCurrent();return true})});
  ipcMain.handle('auth:connection',async()=>{try{const response=await fetch(`${databaseUrl}/.json?shallow=true`,{signal:AbortSignal.timeout(6000)});return response.ok}catch{return false}});
  ipcMain.handle('presentation:list',(_event,options?:{archived?:boolean;trashed?:boolean})=>presentationRepository.list(options?.archived===true,options?.trashed===true));
  ipcMain.handle('presentation:create',(_event,input:{title?:string;date?:string;template?:unknown})=>presentationRepository.create(input??{}));
  ipcMain.handle('presentation:save',(_event,document:unknown)=>presentationRepository.save(document));
  ipcMain.handle('presentation:recovery-save',(_event,document:unknown)=>presentationRepository.saveRecovery(document));
  ipcMain.handle('presentation:session-start',()=>presentationRepository.beginSession());
  ipcMain.handle('presentation:load',async(_event,id?:string)=>{
    if(id)return presentationRepository.read(id);
    const state=await presentationRepository.getState();
    if(state.lastPresentationId){const current=await presentationRepository.read(state.lastPresentationId);if(current)return current}
    try{return JSON.parse(await fs.readFile(legacyPresentationFile,'utf8'))}catch{return null}
  });
  ipcMain.handle('presentation:duplicate',(_event,id:string,options?:DuplicatePresentationOptions)=>presentationRepository.duplicate(id,options));
  ipcMain.handle('presentation:rename',(_event,id:string,title:string)=>presentationRepository.rename(id,title));
  ipcMain.handle('presentation:archive',(_event,id:string,value:boolean)=>presentationRepository.setFlag(id,'archived',value));
  ipcMain.handle('presentation:trash',(_event,id:string,value:boolean)=>presentationRepository.setFlag(id,'trashed',value));
  ipcMain.handle('presentation:recovery',()=>presentationRepository.recoveryInfo());
  ipcMain.handle('presentation:mark-clean',()=>presentationRepository.markClean());
  ipcMain.handle('service-context:open',(event,position:{x:number;y:number},entries:Array<{id?:string;label?:string;type?:'normal'|'separator';enabled?:boolean;accelerator?:string;submenu?:any[]}>,theme?:'system'|'light'|'dark')=>{const owner=BrowserWindow.fromWebContents(event.sender);if(!owner)return false;const build=(items:typeof entries):MenuItemConstructorOptions[]=>items.map(entry=>entry.type==='separator'?{type:'separator'}:{label:String(entry.label??''),enabled:entry.enabled!==false,accelerator:entry.accelerator,submenu:entry.submenu?build(entry.submenu):undefined,click:()=>event.sender.send('service-context:command',entry.id)});const previous=nativeTheme.themeSource;if(theme)nativeTheme.themeSource=theme;Menu.buildFromTemplate(build(entries)).popup({window:owner,x:Math.round(position.x),y:Math.round(position.y),callback:()=>{nativeTheme.themeSource=previous}});return true});
  ipcMain.handle('slide-export:copy',(_event,dataUrl:string)=>copySlideImage(dataUrl,url=>nativeImage.createFromDataURL(url),png=>new ClipboardItem({'image/png':png}),items=>clipboard.write(items)));
  // Service report: the HTML is rendered in a hidden window without JavaScript or network access, then saved as PDF.
  ipcMain.handle('report:save-pdf',async(event,html:unknown,suggestedName:unknown)=>{
    if(!controlWindow||controlWindow.isDestroyed()||event.sender.id!==controlWindow.webContents.id||event.senderFrame!==event.sender.mainFrame)return null;
    if(typeof html!=='string'||html.length>3_000_000||!/^<!doctype html>/i.test(html))return null;
    const name=(typeof suggestedName==='string'?suggestedName:'Gottesdienst-Bericht').replace(/[^\p{L}\p{N} ._-]/gu,'').slice(0,90)||'Gottesdienst-Bericht';
    const picked=await dialog.showSaveDialog(controlWindow,{title:nativeText('saveServiceReport'),defaultPath:`${name}.pdf`,filters:[{name:nativeText('serviceReportPdf'),extensions:['pdf']}]});
    if(picked.canceled||!picked.filePath)return null;
    const renderer=new BrowserWindow({show:false,width:900,height:1200,webPreferences:{javascript:false,sandbox:true,contextIsolation:true,nodeIntegration:false,partition:'report-pdf'}});
    try{
      renderer.webContents.session.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']},(_details,callback)=>callback({cancel:true}));
      await renderer.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
      const pdf=await renderer.webContents.printToPDF({pageSize:'A4',printBackground:true,preferCSSPageSize:true});
      await fs.writeFile(picked.filePath,pdf);return picked.filePath;
    }finally{if(!renderer.isDestroyed())renderer.destroy()}
  });
  ipcMain.handle('slide-export:save',async(event,dataUrl:string,suggestedName:string,format:'png'|'jpeg'='png')=>{const owner=BrowserWindow.fromWebContents(event.sender)??controlWindow!,extension=format==='jpeg'?'jpg':'png',picked=await dialog.showSaveDialog(owner,{title:nativeText('saveSlideTitle'),defaultPath:`${suggestedName.replace(/[<>:"/\\|?*]/g,'-')}.${extension}`,filters:[{name:format==='jpeg'?nativeText('jpegImage'):nativeText('pngImage'),extensions:[extension]}]});if(picked.canceled||!picked.filePath)return null;const image=nativeImage.createFromDataURL(dataUrl);if(image.isEmpty())throw new Error('SLIDE_RENDER_FAILED');await fs.writeFile(picked.filePath,format==='jpeg'?image.toJPEG(94):image.toPNG());return picked.filePath});
  ipcMain.handle('presentation:import',async(_event,kind:'office'|'text'|'gottesdienstregie'|'all'='all')=>{const groups={office:{name:nativeText('officeFormats'),extensions:['pptx','key','odp','one','onepkg']},text:{name:nativeText('textFormats'),extensions:['txt','md']},gottesdienstregie:{name:'GottesdienstRegie',extensions:['json','grpresentation','grbackup']}},selected=kind==='all'?{name:nativeText('presentationFormats'),extensions:['pptx','key','odp','one','onepkg','txt','md','json','grpresentation','grbackup']}:groups[kind];const picked=await dialog.showOpenDialog(controlWindow!,{title:nativeText('importPresentationTitle'),properties:['openFile'],filters:[selected,{name:nativeText('allSupportedFormats'),extensions:['pptx','key','odp','one','onepkg','txt','md','json','grpresentation','grbackup']}]});if(picked.canceled||!picked.filePaths[0])return null;try{const document=await presentationRepository.importDocument(picked.filePaths[0]);if(document.importReport)await dialog.showMessageBox(controlWindow!,{type:'info',title:nativeText('importReportTitle'),message:nativeText('importReportSummary',{sourceSlides:document.importReport.sourcePages,generatedSlides:document.importReport.generatedSlides}),detail:document.importReport.warnings.map((warning:string)=>localizeImportWarning(warning,nativeText)).join('\n')});return document}catch(error){void dialog.showMessageBox(controlWindow!,{type:'error',title:nativeText('importPresentationErrorTitle'),message:nativeText('importPresentationErrorMessage'),detail:error instanceof Error&&error.message==='KEYNOTE_PREVIEW_NOT_FOUND'?nativeText('keynotePreviewMissing'):nativeText('importPresentationErrorHelp')});return null}});
  ipcMain.handle('songs:import',async(event)=>{
    const owner=BrowserWindow.fromWebContents(event.sender)??controlWindow!,picked=await dialog.showOpenDialog(owner,{title:nativeText('importSongsTitle'),properties:['openFile','multiSelections'],filters:[{name:nativeText('songTextFormats'),extensions:['txt','md','song','csv','json','usr','cho','chordpro','chopro']},{name:nativeText('allFiles'),extensions:['*']}]});
    if(picked.canceled)return [];
    const imported:Array<{title:string;author:string;lyrics:string;sections:Array<{title:string;body:string}>;fileName:string;copyright?:string;ccli?:string;songSelect?:boolean}>=[];
    for(const file of picked.filePaths){
      try{
        const extension=path.extname(file).toLowerCase(),fileName=path.basename(file),raw=(await fs.readFile(file,'utf8')).replace(/^\uFEFF/,'').trim();
        if(!raw)continue;
        let title=path.basename(file,extension),author='',lyrics=raw,sections:Array<{title:string;body:string}> = [];
        if(isSongSelectFile(raw,extension)){const song=parseSongSelect(raw,extension,title);if(song.sections.length){imported.push({title:song.title,author:song.author,lyrics:song.sections[0].body,sections:song.sections,fileName,copyright:song.copyright,ccli:song.ccli,songSelect:true});continue}}
        if(extension==='.json'){
          const parsed=JSON.parse(raw) as any,entry=Array.isArray(parsed)?parsed[0]:parsed;
          title=String(entry?.title??entry?.name??title);author=String(entry?.author??entry?.artist??'');lyrics=String(entry?.lyrics??entry?.body??'');
          if(Array.isArray(entry?.sections))sections=entry.sections.map((part:any,index:number)=>({title:String(part?.title??`Abschnitt ${index+1}`),body:String(part?.body??part?.lyrics??'')})).filter((part:any)=>part.body.trim());
        }else{
          const lines=raw.split(/\r?\n/),meta=lines.filter(line=>/^(title|titel|author|autor|artist|interpret)\s*:/i.test(line));
          const titleLine=meta.find(line=>/^(title|titel)\s*:/i.test(line)),authorLine=meta.find(line=>/^(author|autor|artist|interpret)\s*:/i.test(line));
          if(titleLine)title=titleLine.replace(/^[^:]+:\s*/,'').trim()||title;
          if(authorLine)author=authorLine.replace(/^[^:]+:\s*/,'').trim();
          lyrics=lines.filter(line=>!meta.includes(line)).join('\n').trim();
          const blocks=lyrics.split(/\n\s*\n/).map(block=>block.trim()).filter(Boolean);
          sections=blocks.map((body,index)=>{const heading=body.match(/^\[([^\]]+)\]\s*\n/);return heading?{title:heading[1],body:body.slice(heading[0].length).trim()}:{title:`Abschnitt ${index+1}`,body}});
        }
        if(!sections.length)sections=[{title:'Abschnitt 1',body:lyrics}];
        imported.push({title,author,lyrics:sections[0]?.body??lyrics,sections,fileName});
      }catch{ /* ungültige Einzeldateien werden übersprungen; gültige Importe bleiben erhalten */ }
    }
    return imported;
  });
  ipcMain.handle('presentation:export',async(_event,id:string)=>{const doc=await presentationRepository.read(id);if(!doc)return null;const picked=await dialog.showSaveDialog(controlWindow!,{title:nativeText('exportPresentationTitle'),defaultPath:`${String(doc.title||'Praesentation').replace(/[<>:"/\\|?*]/g,'-')}.grpresentation`,filters:[{name:nativeText('presentationFileFormat'),extensions:['grpresentation']}]});if(picked.canceled||!picked.filePath)return null;return presentationRepository.exportDocument(id,picked.filePath)});
  ipcMain.handle('presentation:backup',(_event,id:string)=>presentationRepository.backup(id));
  ipcMain.handle('spotify:status',()=>spotifyAuth!.status());
  ipcMain.handle('spotify:connect',()=>spotifyAuth!.connect());
  ipcMain.handle('spotify:disconnect',()=>spotifyAuth!.disconnect());
  ipcMain.handle('music-services:open',async(_event,url:unknown)=>{const normalized=normalizeMusicServiceUrl(url);await shell.openExternal(normalized.url);return true});
  ipcMain.handle('spotify:resolve',(_event,url:string)=>spotifyOEmbed.resolve(url));
  ipcMain.handle('spotify:open',async(_event,url:string)=>{const normalized=normalizeSpotifyTrackUrl(url);await shell.openExternal(normalized.url);return true});
  ipcMain.handle('spotify:search',async(_event,query:string,offset=0)=>{const token=await spotifyAuth!.accessToken(),url=new URL('https://api.spotify.com/v1/search');url.search=new URLSearchParams({q:String(query??'').trim(),type:'track',limit:'20',offset:String(Math.max(0,Math.floor(offset)))}).toString();const response=await fetch(url,{headers:{authorization:`Bearer ${token}`},signal:AbortSignal.timeout(12000)});if(response.status===429)throw new Error(`SPOTIFY_RATE_LIMIT_${response.headers.get('retry-after')??'1'}`);if(!response.ok)throw new Error(`SPOTIFY_SEARCH_FAILED_${response.status}`);const data=await response.json() as any,tracks=data.tracks??{};return{items:(tracks.items??[]).map((track:any)=>({provider:'spotify',id:String(track.id),title:String(track.name),artists:(track.artists??[]).map((artist:any)=>String(artist.name)),album:String(track.album?.name??''),durationMs:Number(track.duration_ms??0),imageUrl:String(track.album?.images?.[0]?.url??''),externalUrl:String(track.external_urls?.spotify??`https://open.spotify.com/track/${track.id}`),uri:String(track.uri??`spotify:track:${track.id}`)})),nextOffset:tracks.next?Number(offset)+20:undefined,total:Number(tracks.total??0)}});
  ipcMain.handle('external:open',async(_event,url:string)=>{const unsplashTerms=['https://unsplash.com/de/nutzungsbedingungen','https://unsplash.com/de/datenschutzregelungen','https://unsplash.com/de/plus/lizenz'].includes(url);const allowed=url.startsWith(`https://${LOCAL_MONITOR_HOSTNAME}:${remoteServer.get().securePort}/`)||unsplashTerms||/^https:\/\/(github\.com\/cmoere\/GottesdienstRegie|cmoere\.github\.io\/GottesdienstRegie)/i.test(url)||new RegExp(`^https?:\\/\\/(localhost|127\\.0\\.0\\.1|${remoteServer.get().address.replace(/\./g,'\\.')})(?::\\d+)?\\/`,'i').test(url);if(!allowed)throw new Error('EXTERNAL_URL_NOT_ALLOWED');await shell.openExternal(url);return true});
  ipcMain.handle('translation-packs:list',()=>translationPacks.list());
  ipcMain.handle('platform:appearance',()=>platformAppearance(process.platform,os.release()));
  ipcMain.handle('translation-packs:download',(_event,key:string)=>translationPacks.download(key));
  ipcMain.handle('translation-packs:cancel',(_event,key:string)=>translationPacks.cancel(key));
  ipcMain.handle('translation-packs:remove',(_event,key:string)=>translationPacks.remove(key));
  ipcMain.handle('storage:snapshot',()=>storageMaintenance.snapshot());
  ipcMain.handle('storage:clear',(_event,categories:string[])=>{
    if(outputManager.isActive())throw new Error('STORAGE_CLEAR_ON_AIR');
    if(translationPacks.activeDownloadCount()>0)throw new Error('STORAGE_CLEAR_DOWNLOAD_ACTIVE');
    if(!Array.isArray(categories)||categories.some(category=>!isStorageCategory(category)))throw new Error('UNKNOWN_STORAGE_CATEGORY');
    return storageMaintenance.clear(categories as StorageCategory[]);
  });
  ipcMain.handle('media:list',()=>mediaRepository.list());
  ipcMain.handle('media:mark-used',(_event,id:string)=>mediaRepository.markUsed(id));
  ipcMain.handle('media:import',async(event,kind?:'audio'|'video')=>{const owner=BrowserWindow.fromWebContents(event.sender)??controlWindow!,audio=kind==='audio',video=kind==='video',filter=audio?{name:nativeText('supportedAudio'),extensions:['mp3','m4a','aac','wav','flac','ogg']}:video?{name:nativeText('supportedVideo'),extensions:['mp4','mov','webm','m4v']}:{name:nativeText('media'),extensions:['png','jpg','jpeg','webp','gif','svg','mp4','mov','webm','m4v','mp3','wav','m4a','aac','ogg','flac','pdf']};const picked=await dialog.showOpenDialog(owner,{title:audio?nativeText('selectUploadAudio'):video?nativeText('selectVideo'):nativeText('selectUploadMedia'),properties:video?['openFile']:['openFile','multiSelections'],filters:[filter]});if(picked.canceled)return[];return mediaRepository.import(picked.filePaths)});
  ipcMain.handle('media:save-generated',(_event,input:{name:string;kind:'image'|'video';extension:string;data:Uint8Array;tags?:string[]})=>mediaRepository.importGenerated({...input,data:Buffer.from(input.data)}));
  ipcMain.handle('media:update',async(_event,id:string,patch:any)=>{try{return await mediaRepository.update(id,patch)}catch(error){if(!String(error).includes('MEDIA_NOT_FOUND'))throw error;const remote=(await onlineMedia.list()).find(item=>item.id===id);if(!remote)throw error;return mediaRepository.upsertRemote(remote,patch)}});
  ipcMain.handle('media:remove',(_event,id:string)=>mediaRepository.remove(id));
  ipcMain.handle('media:online-status',()=>localAccess.restricted?{provider:'local',online:false,writable:false,message:'Lokaler Notbetrieb: Es werden nur lokal gespeicherte Medien angezeigt.'}:onlineMedia.status());
  ipcMain.handle('media:online-list',()=>localAccess.restricted?[]:onlineMedia.list());
  ipcMain.handle('media:sync',async(_event,id:string)=>{const{asset,data}=await mediaRepository.data(id);await mediaRepository.update(id,{syncState:'uploading'});try{localAccess.assertCloud();const uploaded=await onlineMedia.upload({name:`${asset.name}.${asset.extension.toLowerCase()}`,kind:asset.kind,checksum:asset.checksum,data});return await mediaRepository.update(id,{syncState:'synced',github:{repository:'cmoere/GottesdienstRegie',path:uploaded.path,sha:uploaded.id,downloadUrl:uploaded.downloadUrl}})}catch(error){await mediaRepository.update(id,{syncState:'error'});throw error}});
  ipcMain.handle('media:cloud-list',async()=>{const [remote,local]=await Promise.all([localAccess.restricted?Promise.resolve([]):onlineMedia.list(),mediaRepository.list()]),remoteItems=(localAccess.restricted?[]:remote).map(item=>{const match=local.find(asset=>asset.github?.path===item.path||asset.checksum===item.checksum);return{...item,id:match?.id??item.id,name:match?.name??item.name.replace(/^[a-f0-9]{40,64}-/i,'').replace(/\.[^.]+$/,''),favorite:match?.favorite??false,tags:match?.tags??[],aiGenerated:match?.aiGenerated,lastUsedAt:match?.lastUsedAt,createdAt:match?.createdAt,updatedAt:match?.updatedAt??item.updatedAt,extension:item.path.split('.').at(-1)?.toUpperCase()??'',visibility:'team'}}),localOnly=local.filter(asset=>localAccess.restricted?Boolean(asset.fileName):!asset.github).map(asset=>({id:asset.id,name:asset.name,path:asset.fileName,kind:asset.kind,size:asset.size,checksum:asset.checksum,downloadUrl:asset.url,updatedAt:asset.updatedAt,createdAt:asset.createdAt,lastUsedAt:asset.lastUsedAt,favorite:asset.favorite,tags:asset.tags,aiGenerated:asset.aiGenerated,extension:asset.extension,visibility:'private'}));return[...localOnly,...remoteItems]});
  ipcMain.handle('media:unsplash-search',async(_event,query:string,accessKey:string,page=1)=>{const bundledAccessKey='RHfoQj6tMXFaNTUL4AjWNJBcegsRvMqySRd-kp1hrTg',resolvedKey=accessKey?.trim()||process.env.UNSPLASH_ACCESS_KEY?.trim()||bundledAccessKey;const url=new URL('https://api.unsplash.com/search/photos');url.searchParams.set('per_page','30');url.searchParams.set('page',String(Math.max(1,Math.floor(page))));url.searchParams.set('content_filter','high');url.searchParams.set('query',query?.trim()||'church worship');const response=await fetch(url,{headers:{authorization:`Client-ID ${resolvedKey}`,'accept-version':'v1','user-agent':'PGB-Present/GottesdienstRegie'},signal:AbortSignal.timeout(15000)});if(!response.ok){const detail=await response.text().catch(()=>'');throw new Error(`UNSPLASH_HTTP_${response.status}:${detail.slice(0,120)}`)}const [data,local]=await Promise.all([response.json() as Promise<{results?:Array<any>}>,mediaRepository.list()]);return(data.results??[]).map(photo=>{const match=local.find(asset=>asset.checksum===photo.id||asset.github?.path===photo.links?.html);return{id:`unsplash-${photo.id}`,name:photo.alt_description||photo.description||`Foto von ${photo.user?.name??'Unsplash'}`,path:photo.links?.html??'',kind:'image',size:0,checksum:photo.id,downloadUrl:photo.urls?.regular??photo.urls?.small,updatedAt:photo.updated_at,tags:match?.tags?.length?match.tags:[`Foto: ${photo.user?.name??'Unsplash'}`],favorite:match?.favorite??false,visibility:'community'}})});
  ipcMain.handle('media:set-remote-favorite',async(_event,asset:any,favorite:boolean)=>mediaRepository.upsertRemote({id:String(asset.id??asset.checksum),name:String(asset.name??'Unsplash-Foto'),path:String(asset.path??''),kind:asset.kind==='video'?'video':asset.kind==='audio'?'audio':asset.kind==='pdf'?'pdf':'image',size:Number(asset.size??0),checksum:String(asset.checksum??asset.id??''),downloadUrl:String(asset.downloadUrl??''),updatedAt:asset.updatedAt?String(asset.updatedAt):undefined},{favorite:Boolean(favorite),tags:Array.isArray(asset.tags)?asset.tags.map(String):[]}));
  ipcMain.handle('media:legacy-list',async()=>(await mediaRepository.list()).filter(asset=>asset.syncState!=='synced'));
  ipcMain.handle('media:cloud-remove',async(_event,id:string)=>{if(outputManager.isActive())throw new Error('MEDIA_IN_LIVE_USE');const local=(await mediaRepository.list()).find(asset=>asset.id===id);const remote=(await onlineMedia.list()).find(item=>item.path===local?.github?.path||item.id===id);if(!remote)throw new Error('MEDIA_NOT_FOUND');const references:any[]=[];for(const summary of await presentationRepository.list(true,true)){const doc=await presentationRepository.read(summary.id),raw=JSON.stringify(doc);if(raw.includes(id)||raw.includes(remote.path)||raw.includes(remote.downloadUrl))references.push(summary)}if(references.length)throw new Error(`MEDIA_IN_PRESENTATIONS:${references.map(entry=>entry.title).join('|')}`);localAccess.assertCloud();await onlineMedia.remove(remote.path,remote.id);if(local)await mediaRepository.remove(local.id);return true});
  ipcMain.handle('media-window:open',(_event,context:'manage'|'select',purpose:'item'|'background'|'foreground'|'audio',targetType?:'section'|'serviceItem',targetId?:string,mediaKind?:string)=>openMediaWindow(context,purpose,targetType,targetId,mediaKind));
  ipcMain.handle('advertising:read',(event,source:unknown)=>{const allowed=[controlWindow,mediaWindow].some(window=>window&&!window.isDestroyed()&&event.sender.id===window.webContents.id);if(!allowed||event.senderFrame!==event.sender.mainFrame)throw Error('Die Werbequelle ist nur im Medienbrowser verfügbar.');return advertisingService.read(source)});
  ipcMain.handle('media-window:select-advertising',(event,value:unknown)=>{if(!mediaWindow||mediaWindow.isDestroyed()||event.sender.id!==mediaWindow.webContents.id||event.senderFrame!==event.sender.mainFrame||mediaSelectionContext.purpose!=='item')return false;const selection=readAdSelection(value);const sent=sendToLiveWindow(controlWindow,'media:selected',{kind:'advertising',selection,...mediaSelectionContext});if(sent){controlWindow?.focus();mediaWindow.close()}return sent});
  ipcMain.handle('media-window:close',()=>{mediaWindow?.close();return true});
  ipcMain.handle('media-window:select-countdown',(event,presetId:unknown)=>{if(!mediaWindow||mediaWindow.isDestroyed()||event.senderFrame!==mediaWindow.webContents.mainFrame)return false;const selection=countdownMediaSelection(presetId,event.sender.id,mediaWindow.webContents.id,mediaSelectionContext);if(!selection)return false;const sent=sendToLiveWindow(controlWindow,'media:selected',selection);if(!sent)return false;controlWindow?.focus();mediaWindow.close();return true});
  ipcMain.handle('media-window:select-notice',(event,topic:unknown,design:unknown)=>{if(!mediaWindow||mediaWindow.isDestroyed()||event.senderFrame!==mediaWindow.webContents.mainFrame)return false;const selection=noticeMediaSelection(topic,design,event.sender.id,mediaWindow.webContents.id,mediaSelectionContext);if(!selection)return false;const sent=sendToLiveWindow(controlWindow,'media:selected',selection);if(!sent)return false;controlWindow?.focus();mediaWindow.close();return true});
  ipcMain.handle('media-window:select',(_event,asset:unknown,purpose:string)=>{if(sendToLiveWindow(controlWindow,'media:selected',{asset,purpose,...mediaSelectionContext}))controlWindow?.focus();mediaWindow?.close();return true});
  ipcMain.handle('media-window:select-audio',(_event,assets:unknown[],targetType:string,targetId:string)=>{if(sendToLiveWindow(controlWindow,'media:selected',{assets,purpose:'audio',targetType,targetId}))controlWindow?.focus();mediaWindow?.close();return true});
  ipcMain.handle('history-window:open',()=>openHistoryWindow());
  ipcMain.handle('history-window:close',()=>{historyWindow?.close();return true});
  const requireRemoteControl=(event:Electron.IpcMainInvokeEvent)=>{if(!controlWindow||controlWindow.isDestroyed()||event.sender.id!==controlWindow.webContents.id||event.senderFrame!==event.sender.mainFrame)throw Error('Remote-Einstellungen sind nur in der Regie verfügbar.')};
  let shareOutputReadyId:number|null=null;
  ipcMain.handle('remote:share-output-ready',event=>{const main=outputManager.getNativeCompositionWindows().find(e=>e.role==='main')?.window;if(!main||event.sender.id!==main.webContents.id||event.senderFrame!==event.sender.mainFrame)return false;shareOutputReadyId=event.sender.id;return true});
  ipcMain.handle('remote:share-control',(event,action:string,id:string,value:unknown)=>{requireRemoteControl(event);if(typeof id!=='string')return false;switch(action){case 'answer':return remoteServer.sharing.answer(id,value);case 'ready':return remoteServer.sharing.ready(id);case 'take':return outputManager.getNativeCompositionWindows().some(e=>e.role==='main'&&e.window.webContents.id===shareOutputReadyId)&&remoteServer.sharing.take(id);case 'stop':return remoteServer.sharing.stop(id);default:return false}});
  ipcMain.handle('remote:share-relay',(event,payload:any)=>{const active=remoteServer.sharing.current();if(!active?.onMain||payload?.id!==active.id)return false;const main=outputManager.getNativeCompositionWindows().find(e=>e.role==='main')?.window;if(!main||main.isDestroyed())return false;if(controlWindow&&!controlWindow.isDestroyed()&&event.sender.id===controlWindow.webContents.id){const description=readShareDescription(payload.description,'offer');if(!description)return false;main.webContents.send('remote:share-relay',{id:active.id,description});return true}if(event.sender.id===main.webContents.id){const description=readShareDescription(payload.description,'answer');if(!description)return false;sendToLiveWindow(controlWindow,'remote:share-relay',{id:active.id,description});return true}return false});
  ipcMain.handle('remote:next-thumbnail',(event,hash:string,slideId:number)=>{const packets=nextPreview.get(event.sender.id)?.packets;if(!packets?.some(value=>value.sourceHash===hash&&Number(value.slide?.sourceSlideId)===slideId))return null;return originalRuntime.previewThumbnail(hash,slideId)});
  ipcMain.handle('remote:next-get',event=>nextPreview.get(event.sender.id));
  ipcMain.handle('remote:next-ready',(event,revision:number)=>nextPreview.ready(event.sender.id,revision));
  ipcMain.handle('remote:get',(event)=>{requireRemoteControl(event);return remoteServer.get()});
  // Messages from the control desk to web monitors and web controls.
  remoteServer.onMessages(snapshot=>sendToLiveWindow(controlWindow,'remote:messages',snapshot));
  ipcMain.handle('remote:messages',event=>{requireRemoteControl(event);return {...remoteServer.messages.snapshot(),recipients:remoteServer.recipients()}});
  ipcMain.handle('remote:message-send',(event,text:unknown,target:unknown)=>{requireRemoteControl(event);remoteServer.sendMessage(text,target);return {...remoteServer.messages.snapshot(),recipients:remoteServer.recipients()}});
  ipcMain.handle('remote:message-clear',event=>{requireRemoteControl(event);remoteServer.messages.clear();return {...remoteServer.messages.snapshot(),recipients:remoteServer.recipients()}});
  ipcMain.handle('remote:export-certificate',async event=>{
    requireRemoteControl(event);
    const certificate=remoteServer.getPublicCertificate();
    if(!certificate||!controlWindow)return false;
    const picked=await dialog.showSaveDialog(controlWindow,{defaultPath:'GottesdienstRegie-Lokal.crt'});
    if(picked.canceled||!picked.filePath)return false;
    await fs.writeFile(picked.filePath,certificate,'utf8');
    return true;
  });
  ipcMain.handle('remote:save-monitor',(event,monitor:any)=>{requireRemoteControl(event);return remoteServer.saveMonitor(monitor)});
  ipcMain.handle('remote:remove-monitor',(event,id:string)=>{requireRemoteControl(event);return remoteServer.removeMonitor(id)});
  ipcMain.handle('remote:create-session',(event,input:any)=>{requireRemoteControl(event);return remoteServer.createSession(input)});
  ipcMain.handle('remote:revoke-session',(event,id:string)=>{requireRemoteControl(event);return remoteServer.revokeSession(id)});
  ipcMain.handle('remote:update-live',(event,state:any)=>{requireRemoteControl(event);const nextPreviewRevision=nextPreview.update(state?.next?{slide:state.next,sourceHash:state.nextSourceHash}:null,Array.isArray(state?.upcoming)?state.upcoming:undefined);remoteServer.updateLive({...state,nextPreviewRevision});return true});
  ipcMain.handle('updates:current-version',()=>app.getVersion());
  ipcMain.handle('updates:status',()=>lastUpdateStatus);
  ipcMain.handle('updates:metadata',async()=>{const stat=await fs.stat(process.execPath);return{version:app.getVersion(),installedAt:stat.birthtime.toISOString(),modifiedAt:stat.mtime.toISOString(),fileSize:stat.size,executable:path.basename(process.execPath)}});
  ipcMain.handle('updates:check',()=>checkForUpdates());
  ipcMain.handle('updates:download',()=>downloadAvailableUpdate());
  ipcMain.handle('updates:cancel-download',()=>{if(!updateCancellationToken||lastUpdateStatus.state!=='downloading')return false;updateCancellationToken.cancel();publishUpdateStatus({state:'cancelled',version:pendingUpdateVersion,message:nativeText('updateDownloadCancelled')});return true});
  ipcMain.handle('updates:install',()=>{if(lastUpdateStatus.state!=='downloaded')return false;setImmediate(()=>autoUpdater.quitAndInstall(false,true));return true});
  async function previousRelease(){const response=await fetch('https://api.github.com/repos/cmoere/GottesdienstRegie/releases?per_page=20',{headers:{'user-agent':`GottesdienstRegie/${app.getVersion()}`},signal:AbortSignal.timeout(12000)});if(!response.ok)throw new Error(`GitHub ${response.status}`);const releases=await response.json() as any[];for(const release of releases){if(release.draft||release.prerelease||!olderThan(String(release.tag_name),app.getVersion()))continue;const asset=(release.assets??[]).find((entry:any)=>/GottesdienstRegie-Setup-.*\.exe$/i.test(String(entry.name)));if(asset)return{version:String(release.tag_name).replace(/^v/,''),publishedAt:String(release.published_at??''),size:Number(asset.size??0),url:String(asset.browser_download_url)}}return null}
  let previousRequest:ReturnType<typeof previousRelease>|undefined;
  let previousExpiresAt=0;
  ipcMain.handle('updates:previous',()=>{
    if(!previousRequest||Date.now()>=previousExpiresAt){
      previousExpiresAt=Date.now()+5*60*1000;
      previousRequest=previousRelease().catch(error=>{previousRequest=undefined;throw error});
    }
    return previousRequest;
  });
  ipcMain.handle('updates:rollback',async()=>{try{const previous=await previousRelease();if(!previous)throw new Error('NO_PREVIOUS_VERSION');const response=await fetch(previous.url,{signal:AbortSignal.timeout(120000)});if(!response.ok||!response.body)throw new Error(`DOWNLOAD_${response.status}`);const total=Number(response.headers.get('content-length')??previous.size),target=path.join(app.getPath('temp'),`GottesdienstRegie-Setup-${previous.version}.exe`),file=await fs.open(target,'w');let received=0;try{const reader=response.body.getReader();for(;;){const{done,value}=await reader.read();if(done)break;await file.write(value);received+=value.byteLength;publishUpdateStatus({state:'rollback-downloading',version:previous.version,percent:total?Math.round(received/total*100):0})}}finally{await file.close()}publishUpdateStatus({state:'rollback-ready',version:previous.version,percent:100});const opened=await shell.openPath(target);if(opened)throw new Error(opened);setTimeout(()=>app.quit(),1200);return true}catch(error){publishUpdateStatus({state:'error',message:error instanceof Error?error.message:String(error)});return false}});
  const displayInfo=()=>displayManager.list();
  ipcMain.handle('displays:list',displayInfo);
  ipcMain.handle('device-settings:output-displays-read',async()=>resolveOutputDisplayProfile(await deviceSettings.readOutputDisplays(),displayInfo()));
  ipcMain.handle('device-settings:output-displays-write',async(_event,assignments:DisplayAssignments,options?:OutputDisplayWriteOptions)=>{
    const displays=displayInfo();
    const profile=await deviceSettings.writeOutputDisplays(mergeOutputDisplayProfile(await deviceSettings.readOutputDisplays(),assignments,displays,options));
    return resolveOutputDisplayProfile(profile,displays);
  });
  const notifyDisplays=()=>sendToLiveWindow(controlWindow,'displays:changed',displayInfo());
  screen.on('display-added',notifyDisplays);screen.on('display-removed',(_event,display)=>{outputManager.handleRemoved(display.id);notifyDisplays()});screen.on('display-metrics-changed',notifyDisplays);
  ipcMain.handle('displays:identify',(_event,assignments:DisplayAssignments)=>outputManager.identify(assignments));
  ipcMain.handle('outputs:preflight',(_event,assignments:DisplayAssignments,presentation:{hasPresentation?:boolean;activeSlideCount?:number;media?:string[]})=>displayManager.preflight(assignments,presentation));
  ipcMain.handle('outputs:on-air',async(_event,assignments:DisplayAssignments,payload:unknown)=>{const preflight=displayManager.preflight(assignments,{hasPresentation:true,activeSlideCount:1});if(!preflight.ok)throw new Error(preflight.errors.join('\n'));outputStarting=true;localSlideService.cancel();localImageService.cancel();localModels.pause();try{await stopOriginalPlayback();remoteServer.updateLive({current:payload,onAir:true});return await outputManager.start(assignments,payload)}finally{outputStarting=false;if(!outputManager.isActive())localModels.resume()}});
  ipcMain.handle('outputs:switch-main',(event,displayId:unknown)=>{
    if(!controlWindow||controlWindow.isDestroyed()||event.sender.id!==controlWindow.webContents.id||event.senderFrame!==event.sender.mainFrame)return false;
    return outputManager.switchMain(displayId,()=>!outputStarting&&!originalRuntime.binding()&&!remoteServer.sharing.current()?.onMain);
  });
  ipcMain.handle('outputs:send-slide',(_event,payload:unknown)=>{outputManager.send(payload);remoteServer.updateLive({current:payload});return true});
  ipcMain.on('outputs:media-ended',(_event,behavior:string)=>{sendToLiveWindow(controlWindow,'outputs:media-ended',behavior)});
  ipcMain.handle('outputs:send-role',(_event,role:OutputRole,payload:unknown)=>outputManager.sendTo(role,payload));
  ipcMain.handle('outputs:send-quick',async(_event,roles:OutputRole[],payload:unknown)=>{if(roles.includes('main'))await originalRuntime.setQuick(Boolean(payload));return outputManager.sendQuick(roles,payload)});
  ipcMain.handle('outputs:screen-test-report',(event,value:unknown)=>{if(event.senderFrame!==event.sender.mainFrame)return false;const result=outputManager.acceptScreenTestResult(event.sender.id,value);if(!result)return false;sendToLiveWindow(controlWindow,'outputs:screen-test-result',result);return true});
  ipcMain.handle('outputs:screen-test-restore',(event,runId:string,previous:unknown)=>{if(!controlWindow||controlWindow.isDestroyed()||event.sender.id!==controlWindow.webContents.id||event.senderFrame!==event.sender.mainFrame)return false;return outputManager.restoreScreenTest(runId,previous)});
  ipcMain.handle('outputs:send-banner',(event,payload:unknown)=>{if(!controlWindow||controlWindow.isDestroyed()||event.sender.id!==controlWindow.webContents.id)return false;const banner=readBannerOutputState(payload);return banner!==undefined?outputManager.setBanner(banner):false});
  ipcMain.handle('outputs:send-service-delay',(event,payload:unknown)=>{if(!controlWindow||controlWindow.isDestroyed()||event.sender.id!==controlWindow.webContents.id||event.senderFrame!==event.sender.mainFrame)return false;const state=readServiceDelaySnapshot(payload);return state===undefined?false:outputManager.setServiceDelay(state)});
  ipcMain.handle('outputs:send-weather-warnings',(event,payload:unknown)=>{if(!controlWindow||controlWindow.isDestroyed()||event.sender.id!==controlWindow.webContents.id||event.senderFrame!==event.sender.mainFrame)return false;const state=payload===null?null:readWeatherWarningState(payload);return payload!==null&&!state?false:outputManager.setWeatherWarnings(state)});
  ipcMain.handle('outputs:send-stage-message',(event,payload:unknown)=>{if(!controlWindow||controlWindow.isDestroyed()||event.sender.id!==controlWindow.webContents.id||event.senderFrame!==event.sender.mainFrame)return false;const state=readStageMessage(payload);return state===undefined?false:outputManager.setStageMessage(state)});
  ipcMain.handle('outputs:send-parent-call',(event,payload:unknown)=>{if(!controlWindow||controlWindow.isDestroyed()||event.sender.id!==controlWindow.webContents.id||event.senderFrame!==event.sender.mainFrame)return false;const state=readParentCall(payload);return state===undefined?false:outputManager.setParentCall(state)});
  ipcMain.handle('outputs:lobby-program',(event,payload:unknown)=>{if(!controlWindow||controlWindow.isDestroyed()||event.sender.id!==controlWindow.webContents.id||event.senderFrame!==event.sender.mainFrame)return false;if(payload!==null&&(!payload||typeof payload!=='object'||Array.isArray(payload)))return false;return outputManager.setLobbyProgram(payload)});
  ipcMain.handle('outputs:send-annotations',(event,payload:unknown)=>{if(!controlWindow||controlWindow.isDestroyed()||event.sender.id!==controlWindow.webContents.id||event.senderFrame!==event.sender.mainFrame)return false;const state=readAnnotationState(payload);return state===undefined?false:outputManager.setAnnotations(state)});
  ipcMain.handle('outputs:set-app-mode',(_event,state:{mode:'normal'|'test';onAir:boolean})=>{if(state.onAir){if(!outputManager.getAppMode().onAir){localSlideService.cancel();localImageService.cancel()}localModels.pause()}else localModels.resume();return outputManager.setAppMode(state)});
  ipcMain.handle('outputs:get-app-mode',()=>outputManager.getAppMode());
  ipcMain.handle('outputs:get-state',(event)=>outputManager.getStateForSender(event.sender.id));
  const requireDraftOperator=(event:Electron.IpcMainInvokeEvent)=>{
    if(!controlWindow||controlWindow.isDestroyed()||event.sender.id!==controlWindow.webContents.id||event.senderFrame!==event.sender.mainFrame)throw Error('SLIDE_DRAFT_FORBIDDEN');
  };
  ipcMain.handle('local-slides:status',async event=>{requireDraftOperator(event);return{...await (draftingBlocked()?liveSlideModelPack:slideModelPack).status(),busy:textDraftBusy()}});
  ipcMain.handle('local-models:status',event=>{requireDraftOperator(event);return localModels.status()});
  ipcMain.handle('local-models:configure',(event,value:unknown)=>{requireDraftOperator(event);if(typeof value!=='boolean')throw Error('LOCAL_MODEL_PREFERENCES_INVALID');return localModels.configure(value)});
  const modelId=(value:unknown):LocalModelId=>{if(value!=='text'&&value!=='image'&&value!=='live'&&value!=='liveImage')throw Error('LOCAL_MODEL_UNKNOWN');return value};
  ipcMain.handle('local-models:download',(event,id:unknown)=>{requireDraftOperator(event);return localModels.download(modelId(id))});
  ipcMain.handle('local-models:cancel-download',(event,id:unknown)=>{requireDraftOperator(event);return localModels.cancelDownload(modelId(id))});
  ipcMain.handle('local-models:remove',(event,id:unknown)=>{requireDraftOperator(event);return localModels.remove(modelId(id))});
  ipcMain.handle('local-slides:download',event=>{requireDraftOperator(event);return localModels.download('text')});
  ipcMain.handle('local-slides:cancel-download',event=>{requireDraftOperator(event);return localModels.cancelDownload('text')});
  ipcMain.handle('local-slides:remove',event=>{requireDraftOperator(event);return localModels.remove('text')});
  ipcMain.handle('local-slides:generate',async(event,value:unknown)=>{
    requireDraftOperator(event);
    if(localImageService.busy||textDraftBusy())throw Error('SLIDE_DRAFT_BUSY');
    const request=readSlideDraftRequest(value);
    if(!request)throw Error('SLIDE_DRAFT_REQUEST_INVALID');
    const live=draftingBlocked();
    const service=live?liveSlideService:localSlideService;
    localModels.pause();
    const cancel=()=>service.cancel();
    event.sender.once('destroyed',cancel);
    try{return request.clarify?await service.clarify(request):await service.generate(live?{...request,design:false}:request)}
    finally{event.sender.removeListener('destroyed',cancel);localModels.resume()}
  });
  ipcMain.handle('local-slides:revise',async(event,value:unknown)=>{
    requireDraftOperator(event);
    if(localImageService.busy||textDraftBusy())throw Error('SLIDE_DRAFT_BUSY');
    const service=draftingBlocked()?liveSlideService:localSlideService;
    localModels.pause();
    const cancel=()=>service.cancel();
    event.sender.once('destroyed',cancel);
    try{return await service.revise(value)}
    finally{event.sender.removeListener('destroyed',cancel);localModels.resume()}
  });
  // Manuscript import for AI slides: the user picks the file in a native dialog; only its text goes back.
  ipcMain.handle('local-slides:read-document',async event=>{
    requireDraftOperator(event);
    const picked=await dialog.showOpenDialog(controlWindow!,{properties:['openFile'],filters:[{name:'Text',extensions:['docx','pdf','txt','md']}]});
    if(picked.canceled||!picked.filePaths[0])return null;
    return readDocumentText(picked.filePaths[0]);
  });
  ipcMain.handle('local-timing:estimate',async(event,value:unknown)=>{
    requireDraftOperator(event);
    if(localImageService.busy||textDraftBusy())throw Error('SLIDE_DRAFT_BUSY');
    // During ON AIR the smaller live model runs single-threaded at below-normal priority, as for live slide drafts.
    const service=draftingBlocked()?liveSlideService:localSlideService;
    localModels.pause();
    const cancel=()=>service.cancel();
    event.sender.once('destroyed',cancel);
    try{return await service.estimateTiming(value)}
    finally{event.sender.removeListener('destroyed',cancel);localModels.resume()}
  });
  ipcMain.handle('sermon-recording:status',event=>{requireLocalControl(event);return sermonRecording.status()});
  ipcMain.handle('sermon-recording:configure',async(event,value:unknown)=>{requireLocalControl(event);const before=JSON.stringify(pickShared(sermonRecording.status().settings as unknown as Record<string,unknown>,sharedSermonKeys)),result=await sermonRecording.configure(value),after=pickShared(result.settings as unknown as Record<string,unknown>,sharedSermonKeys);if(JSON.stringify(after)!==before)sharedSettings.publish('sermonRecording',after);return result});
  // YouTube sign-in for all control PCs: one sign-in, handed to new PCs by a GitHub Actions job (no password, no PC online).
  const youtubeShare=new YouTubeShareService({token:createGitHubCredentialReader(),account:youtubeAccount,stateFile:path.join(app.getPath('userData'),'youtube-share-device.bin'),deviceName:os.hostname(),
   protect:{available:()=>safeStorage.isEncryptionAvailable(),encrypt:value=>safeStorage.encryptString(value),decrypt:value=>safeStorage.decryptString(value)},
   onStatus:status=>{if(status.state==='shared')sermonRecording.retryNow();sendToLiveWindow(controlWindow,'sermon-recording:youtube-share-state',status)}});
  void youtubeAccountReady.then(()=>youtubeShare.start());app.once('will-quit',()=>youtubeShare.stop());
  ipcMain.handle('sermon-recording:youtube-share-state',event=>{requireLocalControl(event);return youtubeShare.current()});
  ipcMain.handle('sermon-recording:youtube-share-check',async event=>{requireLocalControl(event);await youtubeShare.check();return youtubeShare.current()});
  ipcMain.handle('sermon-recording:youtube-unshare',async event=>{requireLocalControl(event);await youtubeShare.unshare();return youtubeShare.current()});
  ipcMain.handle('sermon-recording:choose-folder',async event=>{requireLocalControl(event);const picked=await dialog.showOpenDialog(controlWindow!,{properties:['openDirectory','createDirectory']});return picked.canceled||!picked.filePaths[0]?sermonRecording.status():sermonRecording.configure({...sermonRecording.status().settings,folder:picked.filePaths[0]})});
  // Sermon recording: the next screen-capture request of the control window gets the MAIN window as picture and
  // the computer's whole playback (videos, radio, music, announcements) as loopback sound. Armed for 10 s only.
  let sermonCaptureArmedUntil=0;
  ipcMain.handle('sermon-recording:arm-capture',event=>{requireLocalControl(event);sermonCaptureArmedUntil=Date.now()+10_000;return true});
  electronSession.defaultSession.setDisplayMediaRequestHandler((request,callback)=>{
   if(Date.now()>sermonCaptureArmedUntil||request.frame?.top?.url!==controlWindow?.webContents.getURL()){callback({});return}
   sermonCaptureArmedUntil=0;
   const main=outputManager.getNativeCompositionWindows().find(entry=>entry.role==='main');
   if(!main||main.window.isDestroyed()){callback({});return}
   const id=main.window.getMediaSourceId();
   void desktopCapturer.getSources({types:['window'],thumbnailSize:{width:0,height:0}}).then(sources=>{const source=sources.find(entry=>entry.id===id);source?callback({video:source,audio:'loopback'}):callback({})}).catch(()=>callback({}));
  },{useSystemPicker:false});
  ipcMain.handle('sermon-recording:source',event=>{requireLocalControl(event);const main=outputManager.getNativeCompositionWindows().find(entry=>entry.role==='main');return main&&!main.window.isDestroyed()?main.window.getMediaSourceId():null});
  ipcMain.handle('sermon-recording:begin',(event,value:{date?:unknown;title?:unknown;container?:unknown;startedAtMs?:unknown})=>{requireLocalControl(event);const date=String(value?.date??'');let preacher:string|undefined;try{sermonCatalog.start();preacher=/^\d{4}-\d{2}-\d{2}$/.test(date)?sermonPreacherDisplayName(sermonCatalog.rawSermons(),date):undefined}catch{preacher=undefined}return sermonRecording.begin({date,title:typeof value?.title==='string'?value.title.slice(0,200):undefined,preacher,container:value?.container==='mp4'?'mp4':'webm',startedAtMs:Number(value?.startedAtMs)||Date.now()})});
  ipcMain.handle('sermon-recording:append',(event,chunk:unknown)=>{requireLocalControl(event);if(!(chunk instanceof Uint8Array)||chunk.byteLength>64*1024*1024)throw Error('SERMON_RECORDING_INVALID');return sermonRecording.append(chunk)});
  ipcMain.handle('sermon-recording:finish',event=>{requireLocalControl(event);return sermonRecording.finish()});
  ipcMain.handle('sermon-recording:youtube-import',async event=>{requireLocalControl(event);
   if(!await youtubeAccount.importFromFolder(app.getPath('downloads'))){const picked=await dialog.showOpenDialog(controlWindow!,{properties:['openFile'],filters:[{name:'Google OAuth',extensions:['json']}]});if(!picked.canceled&&picked.filePaths[0]){const raw=await fs.readFile(picked.filePaths[0],'utf8').catch(()=>'');let parsed:unknown;try{parsed=JSON.parse(raw)}catch{}if(!await youtubeAccount.importClient(parsed))throw Error('YOUTUBE_CLIENT_INVALID')}}
   return sermonRecording.status()});
  ipcMain.handle('sermon-recording:youtube-connect',async event=>{requireLocalControl(event);await youtubeAccount.connect();sermonRecording.retryNow();void youtubeShare.publish().catch(()=>{});return sermonRecording.status()});
  ipcMain.handle('local-slides:cancel',event=>{requireDraftOperator(event);localSlideService.cancel();liveSlideService.cancel()});
  ipcMain.handle('local-images:status',async event=>{requireDraftOperator(event);return{...await imagePackForMode().status(),busy:localImageService.busy,progress:imageProgress}});
  ipcMain.handle('local-images:generate',async(event,prompt:unknown)=>{requireDraftOperator(event);localModels.pause();imageProgress=0;const cancel=()=>localImageService.cancel();event.sender.once('destroyed',cancel);try{return await localImageService.generate(prompt)}finally{event.sender.removeListener('destroyed',cancel);localModels.resume()}});
  ipcMain.handle('local-images:accept',(event,ids:unknown)=>{requireDraftOperator(event);return localImageService.accept(ids)});
  ipcMain.handle('local-images:discard',event=>{requireDraftOperator(event);localImageService.discard()});
  ipcMain.handle('outputs:paint-report',(event,value:unknown)=>event.senderFrame===event.sender.mainFrame&&outputManager.acceptPaintReceipt(event.sender.id,value));
  ipcMain.handle('outputs:preview-paint-report',(event,value:unknown)=>{
    if(!controlWindow||controlWindow.isDestroyed()||event.sender.id!==controlWindow.webContents.id||event.senderFrame!==event.sender.mainFrame)return false;
    return outputManager.acceptPreviewReceipt(value);
  });
  ipcMain.handle('outputs:timings',(event)=>{
    if(!controlWindow||controlWindow.isDestroyed()||event.sender.id!==controlWindow.webContents.id||event.senderFrame!==event.sender.mainFrame)return [];
    return outputManager.getTimings();
  });
  ipcMain.handle('outputs:off-air',(event)=>{requireLocalControl(event);remoteServer.updateLive({onAir:false});return stopPresentationOutputs().finally(()=>{localModels.resume();sermonRecording.retryNow()})});
  // The sermon recording must reach its folder and the cloud before the app ends; the operator can still quit at once.
  const waitForSermonUploads=async(owner:BrowserWindow)=>{
   await sermonRecording.finalizeActive().catch(()=>{});
   if(!sermonRecording.hasPendingWork())return;
   sermonRecording.retryNow();
   const controller=new AbortController(),idle=sermonRecording.whenIdle(controller.signal);
   const prompt=dialog.showMessageBox(owner,{type:'info',title:nativeText('sermonUploadQuitTitle'),message:nativeText('sermonUploadQuitTitle'),detail:nativeText('sermonUploadQuitMessage'),buttons:[nativeText('sermonUploadQuitNow')],signal:controller.signal}).catch(()=>undefined);
   await Promise.race([idle,prompt]);controller.abort();
  };
  finishClose=async()=>{
    const owner=controlWindow;if(!owner||owner.isDestroyed())return;
    const document=await new Promise<unknown>((resolve,reject)=>{
      const listener=(event:Electron.IpcMainEvent,value:unknown)=>{if(event.sender!==owner.webContents)return;clearTimeout(timer);ipcMain.removeListener('lifecycle:prepared',listener);resolve(value)};
      const timer=setTimeout(()=>{ipcMain.removeListener('lifecycle:prepared',listener);reject(new Error(nativeText('workspaceNotResponding')))},10000);
      ipcMain.on('lifecycle:prepared',listener);owner.webContents.send('lifecycle:closing');
    });
    owner.setFullScreen(false);owner.unmaximize();owner.setMinimumSize(320,480);owner.setResizable(false);owner.setMaximizable(false);owner.setContentSize(410,700);owner.center();
    try{
      await stopPresentationOutputs();
      if(document)await presentationRepository.save(document);
      await presentationRepository.markClean();
      await waitForSermonUploads(owner);
      await new Promise(resolve=>setTimeout(resolve,700));
    }catch(error){
      await dialog.showMessageBox(owner,{type:'error',title:nativeText('saveErrorTitle'),message:nativeText('saveErrorMessage'),detail:String(error)});
      throw error;
    }
  };
  createControlWindow(initialPreferences);
  let cleanQuit=false;
  app.on('before-quit',event=>{if(cleanQuit)return;event.preventDefault();if(controlWindow&&!controlCloseInProgress){controlWindow.close();return;}if(controlWindow)return;localMonitorAddress.stop();remoteServer.stop();nextPreview.stop();void stopPresentationOutputs().finally(()=>{cleanQuit=true;app.quit()})});
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createControlWindow(appPreferences.get()); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
