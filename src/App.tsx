import {refreshQuizQuestions,refreshStatisticsQuestions} from './screenQuiz/catalog';
import {skipEmptySocialTake} from './socialNetworks/navigation';
import {countdownDurationSeconds,arrivalCountdownClock,runServiceSchedule,serviceStartAtMs} from './serviceSchedule';
import {ServiceDelayController,OperatorServiceDelayNotice} from './ServiceDelayController';
import {LocalEmergencyEntry,LocalEmergencyBanner,useLocalEmergencyExpiry} from './localEmergency/LocalEmergencyControls';
import {setLocalEmergencyMode} from './localEmergency/runtime';
import {ServiceTimePopover} from './ServiceTimePopover';
import {publishLiveSlideSchedule,pauseLiveSlideSchedule,clearLiveSlideSchedule} from './LiveSlideProgress';
import {operatorSectionTitle} from '../shared/operatorTypography';
import {BackgroundAudioController} from './BackgroundAudioController';
import {LiveViewResetSettings} from './LiveViewResetSettings';
import {UiIcon} from './icons/UiIcon';
import {SermonCueIcon} from './SermonCueIcon';
import { UpdateQuickButton } from "./UpdateQuickButton";
import {NextPreviewOutput} from './NextPreviewOutput';
import {EditorModeControl} from './EditorModeControl';
import {SectionInfoSettings} from './SectionInfoSettings';
import {PreviewViewSettings} from './PreviewOverviewControls';
import {ScreenSharingController,ScreenSharingOutput} from './ScreenSharing';
import {languageOptionName} from './regional/languageOptionName';
import {SongTranslationPreview} from './SongTranslationPreview';
import {resolveRegionalText} from './regional/resources';
import {settingsExtraTemplateKeys} from "../shared/regional/settingsExtraTemplates";
import {useUpdateSettingsRequest} from './useUpdateSettingsRequest';
import {getHelpCatalog} from './help';
import {startNativeSelectionSync} from './regional/nativeSelectionSync';
import {RegionalSelector} from './regional/RegionalSelector';
import {regionalDocumentationRuntime} from './regional/documentationRuntime';
import {indexReleaseTextObjects,localizeReleaseText} from './regional/releaseIdentity';
import {sanitizeRecoveryDocument} from './presentationRecovery';
import {initializePresentationStartup,prepareStartupSession} from './presentationStartup';
import {useOutputPaintReport,type PendingOutputPaint} from './outputPaintReport';
import {LocalSlideDraftDialog} from './localSlides/LocalSlideDraftDialog';
import {LoadingStatus} from './LoadingStatus';
import {version as bundledVersion} from '../package.json';
import type {ReactNode} from 'react';
import {LocalModelSettings} from './localSlides/LocalModelSettings';
import {upcomingMedia,useMediaWarmup,type WarmupAsset} from './mediaWarmup';
import {findMissingFonts} from './fonts';
import {FontAvailabilityWarning} from './FontAvailabilityWarning';
import {useLinkedChurchEvent} from './useLinkedChurchEvent';
import {readVideoSource,webVideoEmbed} from './webVideo';
import {CommunityDataStatus} from './CommunityDataStatus';
import {startRecoveryCheckpoints} from './recoveryCheckpoints';
import './version39.css';
import './version41.css';
import './version42.css';
import './version45.css';
import {effectiveOperatorScale} from './operatorAccessibility';
import {modalBlocksCanvas} from './modalInteraction';
import {TranslationPackSettings} from './TranslationPackSettings';
import {TERMS_EFFECTIVE_DATE,TERMS_VERSION,termsDocument} from './termsContent';
import {translationModes, type SongTranslationMode} from './songTranslation';
import { LyricScrollingSettings } from './LyricScrollingSettings';
import { WindowControls } from './WindowControls';
import { startLiveSession, resolveSessionAction, type LiveSessionMode } from './liveSession';
import {captureLiveStartGuard} from './liveStartGuard';
import { LyricScrollRenderer } from './LyricScrollRenderer';
import type { LyricScrollPacket } from './lyricScrolling';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  Fragment,
  type KeyboardEvent as ReactKeyboardEvent,
  useSyncExternalStore,
} from "react";
import { DndContext, closestCenter, PointerSensor, KeyboardSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import {ResizableServiceSidebar} from './ResizableServiceSidebar';
import {ServiceDropTarget,serviceDropCollision,type ServiceDropPosition} from './ServiceDropTarget';
import './version80-workflow.css';
import {
  SortableContext,
  verticalListSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  defaultTransition,
  usePresentation,
  finishLiveCountdown,finishLiveTimedSlide,runCurrentLiveTake,isServiceStartPostponed,
  extendPostProgramProtection,
  loopRoundInterval,
  liveProtectionRemainingMs,
  firstServiceContentTarget,
  nextLiveTarget, scheduledServiceTarget, loopEntryItems, type LiveTarget,
  releaseUnavailablePostProgramTake,
  presentationDocument,
  blankPresentationDocument,
  formatDuration,
  itemDurationSeconds,
  parseDuration,
  isSermonRecordingMarker,
  type BackgroundAudioTrack,
  type DisplayRole,
  type ElementType,
  type ItemType,
  type PresentationDocument,
  type ServiceItem,
  type Slide,
  type SlideElement,
  type TransitionDirection,
  type TransitionEasing,
  type TransitionType,
} from "./store";
import { SlideRenderer } from "./SlideRenderer";
import {insertNoticeSlide} from "./noticeSlides";
import {MultiItemStylePanel} from "./MultiItemStylePanel";
import {MultiServiceController} from "./MultiServiceController";
import {ReuseItemDialog} from "./ReuseItemDialog";
import {ParentCallButton,ParentCallOverlay} from "./ParentCall";
import {slidePartBadge} from "./slidePartLabel";
import {formatClock,targetStatus,targetTimes,type TargetTime} from "./targetTimes";
import {isNoticeDesignId,isNoticeTopicId} from "../shared/noticeSlideIds";
import { canPlaceItem, isLoopItemType, isLoopSection, loopDurationMs, WEATHER_SCREEN_URL, type LoopItemType } from "./loopDomain";
import {isPostProgramSystemItem,isSystemLoopItem,isWeatherWarningSystemItem} from './postProgramSystemSlide';
import {subscribeWeatherWarningPresent,weatherWarningPresent} from './weatherWarnings/availability';
import {postProgramCandidates,unavailablePostProgramTarget} from './postProgramNavigation';
import { consumeInsertionGuard, createLoopItem } from "./loopItemFactory";
import { EventLinkStatus } from "./EventLinkStatus";
import { StorageSettings } from "./StorageSettings";
import { canInsertItem, resolveInsertionSectionId } from "./itemPlacementPolicy";
import {TimeElementDialog} from './TimeElementDialog';
import {QuickCountdownDialog} from './QuickCountdownDialog';
import { getAddElementGroups,addElementAliases } from './addElementCatalog';
import {AssignedAudioPopover} from './AssignedAudioPopover';
import {DEFAULT_OSB_SETTINGS,normalizeOsbSettings} from './osb/settingsModel';
import type {OsbSettings} from './osb/types';
import {BIBLE_TRANSLATIONS} from './bible/provider';
import { PersonalNotesPanel } from "./PersonalNotesPanel";
import { prepareStandardTranslationPacks } from "./translationPackManager";
import { LoopPreview } from "./LoopPreview";
import {unavailableLosungTarget} from './losung/navigation';
import { liveEngine } from "./LiveEngine";
import {
  authMessage,
  cancelTwoFactorWith,
  isTwoFactorChallenge,
  loginWith,
  logoutWith,
  restoreWith,
  twoFactorMessage,
  verifyTwoFactorWith,
  type AuthSession,
  type TwoFactorChallenge,
} from "./auth";
import {usePlatform} from './platform/PlatformContext';
import {MobileWorkspaceNav} from './responsive/MobileWorkspaceNav';
import {WebWorkspaceStatus} from './WebWorkspaceStatus';
import {conciseRemoteSummary} from './updateReleaseSummary';
import { useI18n, type TranslationKey, type Translator } from "./i18n";
import {
  usePreferences,
  type Language,
  type ThemeMode,
  type QuickScreenConfig,
} from "./preferences";
import { VideoInputSettings } from "./VideoInputSettings";
import { QuickScreenSettings } from "./QuickScreenSettings";
import {
  FormatToolbar,
  OutputTabs,
  ProductionTimeline,
  ProductionWorkspace,
} from "./ProductionWorkspace";
import {paginateBibleVerses} from './bibleOverlayModel';
import {quickScreenTypeForEvent} from './quickScreenUi';
import {isLoopCandidateAvailable,shouldSkipNowPlaying} from './nowPlayingModel';
import {EventService,type ChurchEvent as CommunityChurchEvent} from './community/EventService';
import {RoomService,type RawRoom} from './community/RoomService';
import {setLatestPublicEvents} from './dynamicEventSlide';
import {PostProgramRoomNoticeController,PostProgramRoomNoticeService,withPostProgramRoomNotice,type PostProgramRoomNoticeSnapshot,type PostProgramTestScenario} from './community/PostProgramRoomNoticeService';
import {ProtectedSlideNotice} from './ProtectedSlideNotice';
import {AnnouncementLiveController,isAnnouncementLoop} from './announcementLive';
import {PostProgramRoomNoticeView} from './PostProgramRoomNotice';
import {AppClock} from './community/AppClock';
import {setPostProgramPrepared} from './community/communityRuntime';
import {EventSlideDesigner} from './EventSlideDesigner';
import {AnnouncementSlideDesigner} from './AnnouncementSlideDesigner';
import {eventOverviewMinimumDuration,hydrateDynamicEventData,hydrateNowPlayingData,nowPlayingSnapshotMatches} from './liveDynamicData';
import {ExternalLoopController,startExternalLoopDemand} from './externalLoop/controller';
import {ExternalLoopContext} from './externalLoop/context';
import {isExternalLoop} from './externalLoop/model';
import {formatEventDate} from './dynamicEventSlide';
import {useLiveOutputPreview} from './liveOutputPreview';
import{WeatherWarningsController}from'./weatherWarnings/controller';
import {LiveAnnotationsController} from './LiveAnnotations';
import {remoteLiveMetadata} from './remoteLiveMetadata';
import {SlideTimingRecorder} from './SlideTimingRecorder';
import {ServiceTimingAdvice} from './ServiceTimingAdvice';
import {TimingReportDialog} from './TimingReportDialog';
import {SermonRecorder,SermonRecordingIndicator} from './SermonRecorder';
import {OfflineNotice,SystemMuteNotice} from './OfflineNotice';
import {useSpeechStatus} from './announcements/AnnouncementIndicator';
import {isAlarmQuickScreen} from './quickScreenUi';
import {setEmergencySilence,silenceMediaElements} from './emergencySilence';
import {createMediaHold,measureMediaActivity} from './announcements/mediaHold';
import {stopAnnouncementTest,stopSpecialAnnouncement} from './announcements/AnnouncementTestRequests';
import {SermonRecordingSettings} from './SermonRecordingSettings';
import {MidiSettings} from './midi/MidiSettings';
import {openTestPresentation} from './testPresentation';
import {MidiController} from './midi/MidiController';
import {SharedSettingsBridge,SharedSettingsPanel} from './SharedSettingsBridge';
import {useSlideTiming} from './slideTimingStore';
import {sermonEndsAtMs} from './serviceTimingContext';
import {sermonPreacherFor} from './sermonPreacher';
import {markSermonBoundary,useSermonSession} from './sermonRecording';
import {getCommunityRuntimeSnapshot,subscribeCommunityRuntime} from './community/communityRuntime';
import {AdvertisingController} from './advertising/controller';
import {advertisingDurationMs,advertisingRuntime,advertisingSlide,isAdvertising} from './advertising/model';
import {readAdSelection} from '../shared/advertising';
import {useOutputDisplayProfile} from './useOutputDisplayProfile';
import {useScheduledOutputSlide} from './outputPresentation';
import {NowPlayingDesigner} from './NowPlayingDesigner';
import {subscribeToUpdateStatus} from './updateStatusSubscription';
import {NORMAL_APP_MODE,setAppOnAir,type AppModeState} from './appMode';
import {insertCountdownPreset} from './countdownInsertion';
import {changedOutputLayers,type OutputStateSnapshot,type BannerOutputState} from './outputState';
import {OutputComposition} from './OutputComposition';
import {AnnouncementBannerController} from './AnnouncementBannerController';
import {AutomaticAnnouncements} from './announcements/AutomaticAnnouncements';
import {useOutputAnnouncementActive} from './announcements/AnnouncementIndicator';
import {ServiceOnAirReminder} from './ServiceOnAirReminder';
import {AnnouncementBannerSettings} from './AnnouncementBannerSettings';
import {WeatherWarningSettings} from './weatherWarnings/WeatherWarningSettings';
import {withCcliCredit} from './songCcli';
import {withClozeReveal} from './cloze';
import {expandBibleReference,expandBibleReferencesInText} from '../shared/bibleBooks';
import {LowerThirdOverlay,LowerThirdSettingsPanel,lowerThirdFor} from './lowerThird';
import {BiblePassageDialog} from './bible/BiblePassageDialog';
import {createBibleItem} from './bible/createBibleItem';
import {SongTimingController} from './songTimings';
import {deviceLocation,subscribeDeviceLocation} from './deviceLocation';
import {ServiceLogController} from './serviceReport';
import {SecondProgramButton,SecondProgramController} from './secondProgram';
import {buildStagePacket,readStageLayout,readStagePacket,StageLayoutSettings,StageMessageButton,StageView,type StageMessage} from './stageLayout';
import {CcliSettingsPanel} from './CcliSettingsPanel';
import {FollowAlongController,FollowAlongSettings} from './followAlong';
import {AnnouncementSettings} from './announcements/AnnouncementSettings';
import {HelpArticleView} from './help/HelpArticleView';
import {helpScreenshot} from './help/helpAssets';
import {TestModeWatermark,TestModeContext} from './TestModeWatermark';
import { FileMenu } from "./FileMenu";
import { MediaBrowser } from "./MediaBrowser";
import {
  BackgroundAudioPanel,
  defaultBackgroundAudio,
} from "./BackgroundAudioPanel";
import {
  backgroundAudioEngine,
} from "./BackgroundAudioEngine";
import {
  defaultKeyboardShortcuts,
  matchesShortcut,
  shortcutFromEvent,
  type ShortcutAction,
} from "./shortcuts";
import logoWhite from "./assets/logo-white.png";
import {
  resolveTransition,
  transitionLabels,
  TransitionStage,
} from "./transitions";
import { QuickOverlay } from "./QuickOverlay";
import {applyQuickScreen,quickOverridesRoomNotice} from './quickScreenUi';
import {useScreenTest,type ScreenTestBridge} from './useScreenTest';
import type {ScreenTestReceipt} from './screenTest';
import { WEB_EDITOR_URL } from "./platformLinks";
import {BibleTextDialog} from './BibleTextDialog';
import {shouldApplyOutputRevision} from './release54Model';
import {firstActiveTarget} from './release53Model';
import {audioIconStateClass,deriveAudioTimeline, type AudioTimelineEntry} from './audioTimelineModel';
import {backgroundAudioLabel} from './audioLabels';
import { allEditorFonts as editorFonts, fontStack } from "./fonts";
import {
  getChurchEvent,
  listChurchEvents,currentChurchEvents,
  updateEventDelay,
  type ChurchEvent,
} from "./events";
import { isCancelled } from "./events";
import {
  AudioRoutingSettings,
  normalizedAudioRouting,
} from "./AudioRoutingSettings";
import { AudioEqualizerSettings } from "./AudioEqualizerSettings";
import {shouldSyncBackgroundAudio} from './audioPreviewPolicy';
import { playRoutedTone, routeAvailable } from "./audioRouting";
import { installCeraPro, removeCeraPro, saveCeraPro, installEmbeddedFonts, listenForEmbeddedFonts } from "./customFonts";
import { serviceItemCommands, slideSvgDataUrl } from "./serviceItemCommands";
import { ChangeHistoryWindow } from "./ChangeHistoryWindow";
import {
  awardReward,
  RewardProfile,
  RewardSettingsPanel,
  RewardToastHost,
} from "./rewards";
import {
  DeviceSetup,
  SharedDeviceSecurity,
  useRegisteredDevice,
  type RegisteredDevice,
} from "./SharedDevice";
import { RemoteCenter } from "./RemoteCenter";

function Icon({ name }: { name: string }) {
  return (
    <UiIcon name={name} aria-hidden="true" />
  );
}
const X = () => <Icon name="close" />;
const LogOut = () => <Icon name="logout" />;
const languageOptions: {
  value: Language;
  label: TranslationKey;
  nativeName: string;
  flag: string;
}[] = [
  { value: "de", label: "languageGerman", nativeName: "Deutsch", flag: "de" },
  {
    value: "gsw",
    label: "languageSwissGerman",
    nativeName: "Schwiizerdütsch",
    flag: "ch",
  },
  { value: "en", label: "languageEnglish", nativeName: "English", flag: "gb" },
  { value: "nl", label: "languageDutch", nativeName: "Nederlands", flag: "nl" },
  { value: "da", label: "languageDanish", nativeName: "Dansk", flag: "dk" },
  { value: "no", label: "languageNorwegian", nativeName: "Norsk", flag: "no" },
  { value: "sv", label: "languageEnglish", nativeName: "Svenska", flag: "se" },
  { value: "fi", label: "languageEnglish", nativeName: "Suomi", flag: "fi" },
  { value: "fr", label: "languageEnglish", nativeName: "Français", flag: "fr" },
  { value: "it", label: "languageEnglish", nativeName: "Italiano", flag: "it" },
  { value: "es", label: "languageSpanish", nativeName: "Español", flag: "es" },
  {
    value: "uk",
    label: "languageUkrainian",
    nativeName: "Українська",
    flag: "ua",
  },
  { value: "ru", label: "languageRussian", nativeName: "Русский", flag: "ru" },
  { value: "tr", label: "languageTurkish", nativeName: "Türkçe", flag: "tr" },
  { value: "ar", label: "languageArabic", nativeName: "العربية", flag: "sa" },
  { value: "pl", label: "languagePolish", nativeName: "Polski", flag: "pl" },
  {
    value: "pt-BR",
    label: "languageEnglish",
    nativeName: "Português (Brasil)",
    flag: "br",
  },
];
function Flag({ country }: { country: string }) {
  return <span className={`css-flag flag-${country}`} aria-hidden="true" />;
}


const loginImageModules = import.meta.glob<string>(
  "./assets/login-backgrounds/*.png",
  { eager: true, query: "?url", import: "default" },
);
const knownLoginImageDetails: Record<string, string> = {
  "bielefeld.png": "Stadtmotiv, Bielefeld, Deutschland",
  "german-city-night.png": "Deutsches Stadtmotiv bei Nacht",
  "german-lake.png": "Deutsche Seenlandschaft",
};
const allLoginImages = Object.entries(loginImageModules).map(([file, src]) => {
  const name = file.split("/").at(-1) ?? "";
  return {
    src,
    details:
      knownLoginImageDetails[name] ?? "Stadt- und Naturmotiv, Deutschland",
  };
});
function randomLoginImage(theme: ThemeMode) {
  const dark =
    theme === "dark" ||
    (theme === "system" &&
      typeof matchMedia !== "undefined" &&
      matchMedia("(prefers-color-scheme: dark)").matches);
  const themed = allLoginImages.filter((_image, index) =>
    dark ? index % 2 === 0 : index % 2 === 1,
  );
  const images = themed.length ? themed : allLoginImages;
  return images[Math.floor(Math.random() * images.length)];
}

export function Login({
  authenticated,
  device,
}: {
  authenticated: (session: AuthSession) => void;
  device: RegisteredDevice;
}) {
  const {auth}=usePlatform();
  const {t, tx} = useI18n();
  const language = usePreferences((state) => state.language),
    setLanguage = usePreferences((state) => state.setLanguage);
  const theme = usePreferences((state) => state.theme),
    showLoginBackgrounds = usePreferences(
      (state) => state.showLoginBackgrounds,
    );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(device.type !== "shared");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [connected, setConnected] = useState<boolean | null>(null);
  const [twoFactor, setTwoFactor] = useState<TwoFactorChallenge | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [twoFactorError, setTwoFactorError] = useState("");
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(
    () => localStorage.getItem("gottesdienstregie.terms-accepted") === "1",
  );
  const [backgroundImage] = useState(() => randomLoginImage(theme));

  useEffect(() => {
    let active = true;
    const check = () =>
      void window.desktop?.auth
        .connection()
        .then((value) => active && setConnected(value))
        .catch(() => active && setConnected(false));
    check();
    const timer = setInterval(check, 15000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!termsAccepted) {
      setError("Bitte bestätige zuerst die Nutzungsbedingungen.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await loginWith(auth,
        email,
        password,
        device.type === "shared" ? false : remember,
      );
      setPassword("");
      if (isTwoFactorChallenge(result)) {
        setTwoFactor(result);
        setTwoFactorCode("");
        setRecoveryMode(false);
        setTwoFactorError("");
        return;
      }
      authenticated(result);
    } catch (error) {
      setPassword("");
      setError(
        authMessage(error instanceof Error ? error.message : "SERVER", t),
      );
    } finally {
      setBusy(false);
    }
  }

  async function confirmTwoFactor(e?: React.FormEvent) {
    e?.preventDefault();
    if (!twoFactor || verifyBusy) return;
    const normalized = recoveryMode
      ? twoFactorCode.toUpperCase().replace(/[^A-Z2-9]/g, "")
      : twoFactorCode.replace(/\D/g, "");
    if (
      (recoveryMode && normalized.length !== 12) ||
      (!recoveryMode && normalized.length !== 6)
    ) {
      setTwoFactorError(
        t(recoveryMode ? "recoveryIncomplete" : "codeIncomplete"),
      );
      return;
    }
    setVerifyBusy(true);
    setTwoFactorError("");
    try {
      authenticated(
        await verifyTwoFactorWith(auth,
          twoFactor.challengeId,
          twoFactorCode,
          recoveryMode,
        ),
      );
      setTwoFactor(null);
    } catch (error) {
      setTwoFactorError(
        twoFactorMessage(error instanceof Error ? error.message : "SERVER", t),
      );
      if (!recoveryMode) setTwoFactorCode("");
    } finally {
      setVerifyBusy(false);
    }
  }

  async function cancelChallenge() {
    if (twoFactor) await cancelTwoFactorWith(auth,twoFactor.challengeId);
    setTwoFactor(null);
    setTwoFactorCode("");
    setRecoveryMode(false);
    setTwoFactorError("");
  }

  const twoFactorText =
    twoFactor?.method === "totp"
      ? t("twoFactorTotp")
      : t("twoFactorSent", {
          destination: twoFactor?.destination || t("securityChannel"),
        });
  useEffect(() => {
    if (!twoFactor || recoveryMode || twoFactorCode.length !== 6 || verifyBusy)
      return;
    const timer = setTimeout(() => void confirmTwoFactor(), 220);
    return () => clearTimeout(timer);
  }, [twoFactorCode, recoveryMode, twoFactor, verifyBusy]);
  const selectedLanguage =
    languageOptions.find((option) => option.value === language) ??
    languageOptions[0];
  return (
    <>
      <main
        className={`login ${showLoginBackgrounds ? "with-background" : ""}`}
        style={
          showLoginBackgrounds
            ? ({
                "--login-image": `url("${backgroundImage.src}")`,
              } as React.CSSProperties)
            : undefined
        }
      >
        <div className="login-language-menu">
          <button
            type="button"
            className="language-flag"
            onClick={() => setLanguageOpen((value) => !value)}
            title={t("language")}
            aria-expanded={languageOpen}
          >
            <Flag country={selectedLanguage.flag} />
          </button>
          {languageOpen && (
            <div className="language-menu" role="menu">
              {languageOptions.map((option) => (
                <button
                  type="button"
                  role="menuitem"
                  className={option.value === language ? "active" : ""}
                  key={option.value}
                  onClick={() => {
                    setLanguage(option.value);
                    setLanguageOpen(false);
                  }}
                >
                  <Flag country={option.flag} />
                  <span>{languageOptionName(option.value,option.nativeName,usePreferences.getState())}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <form onSubmit={submit} className="login-panel">
          <div className="brand-mark">GR</div>
          <h1>GottesdienstRegie</h1>
          <p className="login-device">
            <b>{device.organizationName}</b>
            <span>{device.name}</span>
          </p>
          <h2>{tx("Wer verwendet GottesdienstRegie?")}</h2>
          <label>
            {t("operatorLoginIdentifier")}
            <input
              autoFocus
              type="text"
              autoCapitalize="none"
              spellCheck={false}
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label>
            {t("password")}
            <div className="password-field">
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                title={t(showPassword ? "hidePassword" : "showPassword")}
              >
                <Icon name={showPassword ? "visibility_off" : "visibility"} />
              </button>
            </div>
          </label>
          {device.type !== "shared" && (
            <label className="remember">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />{" "}
              {t("remember")}
            </label>
          )}
          {error && (
            <div className="error">
              <Icon name="error" />
              <span>{error==="Bitte bestätige zuerst die Nutzungsbedingungen."?tx("Bitte bestätige zuerst die Nutzungsbedingungen."):error}</span>
            </div>
          )}
          <label className="terms-consent">
            <input
              type="checkbox"
              checked={termsAccepted}
              onChange={(event) => {
                const accepted = event.target.checked;
                setTermsAccepted(accepted);
                if (accepted) localStorage.setItem("gottesdienstregie.terms-accepted", "1");
                else localStorage.removeItem("gottesdienstregie.terms-accepted");
              }}
            />
            <span>{tx("Ich akzeptiere die")} <button type="button" onClick={() => setTermsOpen(true)}>{tx("Nutzungsbedingungen")}</button>.</span>
          </label>
          <button className="primary" disabled={busy}>
            {t(busy ? "signingIn" : "signIn")}
          </button>
          <LocalEmergencyEntry auth={auth} accepted={termsAccepted} onEntered={authenticated}/>
          <button
            type="button"
            className="forgot"
            disabled
            title={t("notAvailable")}
          >
            {t("forgotPassword")}
          </button>
        </form>
        <div
          className={`firebase-status ${connected === true ? "connected" : connected === false ? "disconnected" : ""}`}
        >
          <span />
          {t(
            connected === null
              ? "firebaseChecking"
              : connected
                ? "firebaseConnected"
                : "firebaseDisconnected",
          )}
        </div>
        {showLoginBackgrounds && (
          <span className="image-credit">
            <Icon name="photo_camera" /> {tx(backgroundImage.details)}
          </span>
        )}
      </main>
      {twoFactor && (
        <div className="two-factor-backdrop">
          <form
            className="two-factor-dialog"
            onSubmit={confirmTwoFactor}
            role="dialog"
            aria-modal="true"
            aria-labelledby="two-factor-title"
          >
            <header>
              <div className="two-factor-icon">
                <Icon name="verified_user" />
              </div>
              <div>
                <h2 id="two-factor-title">{t("twoFactorTitle")}</h2>
                <span>{t("twoFactorSubtitle")}</span>
              </div>
            </header>
            <p>{recoveryMode ? t("recoveryIntro") : twoFactorText}</p>
            <label>
              {t(recoveryMode ? "recoveryCode" : "verificationCode")}
              <input
                autoFocus
                inputMode={recoveryMode ? "text" : "numeric"}
                autoComplete="one-time-code"
                maxLength={recoveryMode ? 14 : 6}
                placeholder={recoveryMode ? "XXXX-XXXX-XXXX" : "000000"}
                value={twoFactorCode}
                onChange={(e) => {
                  const value = recoveryMode
                    ? e.target.value
                        .toUpperCase()
                        .replace(/[^A-Z2-9-]/g, "")
                        .slice(0, 14)
                    : e.target.value.replace(/\D/g, "").slice(0, 6);
                  setTwoFactorCode(value);
                  setTwoFactorError("");
                }}
              />
            </label>
            {twoFactorError && (
              <div className="error">
                <Icon name="error" />
                <span>{twoFactorError}</span>
              </div>
            )}
            <button
              className="recovery-toggle"
              type="button"
              onClick={() => {
                setRecoveryMode((value) => !value);
                setTwoFactorCode("");
                setTwoFactorError("");
              }}
            >
              {t(recoveryMode ? "useNormalCode" : "useRecoveryCode")}
            </button>
            <div className="two-factor-actions">
              <button type="button" onClick={() => void cancelChallenge()}>
                {t("cancel")}
              </button>
              <button className="primary" disabled={verifyBusy}>
                {t(verifyBusy ? "verifying" : "confirm")}
              </button>
            </div>
            <LocalEmergencyEntry auth={auth} accepted={termsAccepted} onEntered={localSession=>{if(twoFactor)void cancelTwoFactorWith(auth,twoFactor.challengeId).catch(()=>{});setTwoFactor(null);authenticated(localSession)}}/>
          </form>
        </div>
      )}
      {termsOpen && <TermsModal close={() => setTermsOpen(false)} />}
    </>
  );
}

function TermsModal({ close }: { close: () => void }) {
  const {tx}=useI18n();
  const language=usePreferences(state=>state.language),terms=termsDocument(language);
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && close()}>
      <section className="terms-dialog" role="dialog" aria-modal="true" aria-labelledby="terms-title">
        <header><div><small>GOTTESDIENSTREGIE</small><h2 id="terms-title">{terms.title}</h2></div><button type="button" onClick={close} aria-label={terms.close}><Icon name="close" /></button></header>
        <div className="terms-body" lang={terms.locale} dir={terms.locale==='ar'?'rtl':'ltr'}><p><b>{tx("Version")} {TERMS_VERSION} · {terms.effective} {TERMS_EFFECTIVE_DATE}</b></p><p>{terms.notice}</p>{terms.sections.map(section=><section key={section.title}><h3>{section.title}</h3><ul>{section.paragraphs.map(paragraph=><li key={paragraph}>{paragraph}</li>)}</ul></section>)}</div>
        <footer><button type="button" onClick={()=>void window.desktop?.openExternal(`https://cmoere.github.io/GottesdienstRegie/terms/?lang=${terms.locale}`)}>{terms.open}</button><button type="button" className="primary" onClick={close}>{terms.close}</button></footer>
      </section>
    </div>
  );
}

function PresentationLibrary({
  close,
  opened,
}: {
  close: () => void;
  opened: (document: PresentationDocument) => void;
}) {
  const {locale, tx} = useI18n(),
    [entries, setEntries] = useState<PresentationSummary[]>([]),
    [query, setQuery] = useState(""),
    [showArchived, setShowArchived] = useState(false),
    [busy, setBusy] = useState(false);
  const refresh = async () =>
    setEntries(
      (await window.desktop?.presentation.list({ archived: showArchived })) ??
        [],
    );
  useEffect(() => {
    void refresh();
  }, [showArchived]);
  async function open(id: string) {
    const document = (await window.desktop?.presentation.load(
      id,
    )) as PresentationDocument | null;
    if (document) {
      opened(document);
      close();
    }
  }
  async function createNew() {
    const title = prompt(tx("Name der Präsentation"), "Sonntagsgottesdienst");
    if (!title) return;
    setBusy(true);
    try {
      const document = (await window.desktop?.presentation.create({
        title,
        date: new Date().toISOString().slice(0, 10),
        template: blankPresentationDocument(title),
      })) as PresentationDocument;
      opened(document);
      close();
    } finally {
      setBusy(false);
    }
  }
  const shown = entries.filter((entry) =>
    entry.title.toLocaleLowerCase().includes(query.toLocaleLowerCase()),
  );
  return (
    <div className="modal-backdrop">
      <div className="library-dialog" role="dialog" aria-modal="true">
        <header>
          <div>
            <h2>{tx("Präsentationen")}</h2>
            <p>{tx("Lokale Präsentationsbibliothek")}</p>
          </div>
          <button onClick={close} aria-label={tx("Schließen")} title={tx("Schließen")}>
            <X aria-hidden="true" />
          </button>
        </header>
        <div className="library-tools">
          <input
            autoFocus
            placeholder={tx("Präsentationen durchsuchen")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <label>
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
            />{" "}{tx("Archiv anzeigen")}</label>
          <button
            className="primary"
            disabled={busy}
            onClick={() => void createNew()}
          >
            <Icon name="add" /> {tx("NEUE PRÄSENTATION")}</button>
          <button
            onClick={async () => {
              const doc =
                (await window.desktop?.presentation.import()) as PresentationDocument | null;
              if (doc) {
                opened(doc);
                close();
              }
            }}
          >
            <Icon name="upload_file" /> {tx("IMPORTIEREN")}</button>
        </div>
        <div className="library-list">
          {shown.length ? (
            shown.map((entry) => (
              <article key={entry.id}>
                <button
                  className="library-open"
                  onDoubleClick={() => void open(entry.id)}
                  onClick={() => void open(entry.id)}
                >
                  <b>{entry.title}</b>
                  <span>
                    {formatEventDate(entry.date || entry.updatedAt)}
                  </span>
                  <small>{tx("Geändert")} {new Date(entry.updatedAt).toLocaleString(locale)}
                  </small>
                  <small className="presentation-id-text">ID {entry.id}</small>
                </button>
                <div>
                  <button
                    title={tx("Duplizieren")}
                    onClick={async () => {
                      await window.desktop?.presentation.duplicate(entry.id);
                      await refresh();
                    }}
                  >
                    <Icon name="content_copy" />
                  </button>
                  <button
                    title={tx("Umbenennen")}
                    onClick={async () => {
                      const title = prompt(tx("Neuer Name"), entry.title);
                      if (title) {
                        await window.desktop?.presentation.rename(
                          entry.id,
                          title,
                        );
                        await refresh();
                      }
                    }}
                  >
                    <Icon name="edit" />
                  </button>
                  <button
                    title={entry.archived ? tx("Wiederherstellen") : tx("Archivieren")}
                    onClick={async () => {
                      await window.desktop?.presentation.archive(
                        entry.id,
                        !entry.archived,
                      );
                      await refresh();
                    }}
                  >
                    <Icon name={entry.archived ? "unarchive" : "archive"} />
                  </button>
                  <button
                    title={tx("Papierkorb")}
                    onClick={async () => {
                      await window.desktop?.presentation.trash(entry.id, true);
                      await refresh();
                    }}
                  >
                    <Icon name="delete" />
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="library-empty">
              <Icon name="folder_open" />
              <b>{tx("Keine Präsentationen gefunden")}</b>
              <span>{tx("Erstelle eine neue Präsentation oder importiere eine vorhandene Datei.")}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MediaLibrary({
  close,
  purpose = "item",
}: {
  close: () => void;
  purpose?: "item" | "background";
}) {
  const {tx}=useI18n();
  const state = usePresentation(),
    [assets, setAssets] = useState<MediaAsset[]>([]),
    [query, setQuery] = useState(""),
    [kind, setKind] = useState<"all" | MediaAsset["kind"]>(
      purpose === "background" ? "image" : "all",
    ),
    [storage, setStorage] = useState<MediaStorageStatus | null>(null),
    [onlineCount, setOnlineCount] = useState(0),
    [busyId, setBusyId] = useState("");
  const refresh = async () => {
    setAssets((await window.desktop?.media.list()) ?? []);
    setStorage(
      (await window.desktop?.media.onlineStatus().catch(() => null)) ?? null,
    );
    setOnlineCount(
      (await window.desktop?.media.onlineList().catch(() => []))?.length ?? 0,
    );
  };
  useEffect(() => {
    void refresh();
  }, []);
  async function importFiles() {
    await window.desktop?.media.import();
    await refresh();
  }
  function useAsset(asset: MediaAsset) {
    if (purpose === "background") {
      if (asset.kind === "image")
        state.updateSlide({
          backgroundImage: asset.url,
          backgroundFit: "cover",
          backgroundPositionX: "center",
          backgroundPositionY: "center",
        });
      if (asset.kind === "video") {
        state.addElement("video");
        const current = usePresentation.getState(),
          element = current.items
            .flatMap((item) => item.slides)
            .find((entry) => entry.id === current.selectedSlideId)
            ?.elements.at(-1);
        if (element)
          current.updateElement(element.id, {
            name: "Videohintergrund",
            x: 0,
            y: 0,
            width: 1920,
            height: 1080,
            properties: {
              ...element.properties,
              src: asset.url,
              fit: "cover",
              autoplay: true,
              loop: true,
              volume: 0,
            },
          });
      }
      close();
      return;
    }
    state.addItem(
      asset.kind === "video"
        ? "video"
        : asset.kind === "audio"
          ? "audio"
          : asset.kind === "pdf"
            ? "pdf"
            : "image",
      {
        title: asset.name,
        section: "",
        body: "",
        metadata: {
          assetId: asset.id,
          url: asset.url,
          size: asset.size,
          checksum: asset.checksum,
          sourceType: "file",
        },
      },
    );
    const current = usePresentation.getState();
    if (asset.kind !== "pdf") {
      current.addElement(asset.kind);
      const next = usePresentation.getState(),
        element = next.items
          .flatMap((item) => item.slides)
          .find((entry) => entry.id === next.selectedSlideId)
          ?.elements.at(-1);
      if (element)
        next.updateElement(element.id, {
          x: 0,
          y: 0,
          width: 1920,
          height: 1080,
          properties: {
            ...element.properties,
            src: asset.url,
            fit: asset.kind === "image" ? "cover" : "contain",
            autoplay: asset.kind !== "image",
            volume: 100,
          },
        });
    }
    close();
  }
  async function sync(asset: MediaAsset) {
    setBusyId(asset.id);
    try {
      await window.desktop?.media.sync(asset.id);
    } catch (error) {
      alert(
        (error instanceof Error && error.message.includes("TOO_LARGE")?tx("Diese Videodatei ist für die kostenlose GitHub-Medienbibliothek zu groß und bleibt lokal."):tx("Das Medium konnte nicht synchronisiert werden. Prüfe GitHub-Anmeldung und Internetverbindung.")),
      );
    } finally {
      setBusyId("");
      await refresh();
    }
  }
  const shown = assets.filter(
    (asset) =>
      (kind === "all" || asset.kind === kind) &&
      asset.name.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="modal-backdrop">
      <div className="media-dialog">
        <header>
          <div>
            <h2>
              {purpose === "background"
                ? tx("Hintergrund auswählen")
                : tx("Medienbibliothek")}
            </h2>
            <p>
              {assets.length} {tx("lokal ·")} {onlineCount} {tx("in der Cloud")}</p>
          </div>
          <div
            className={`media-sync-status ${storage?.online ? "online" : "offline"}`}
          >
            <Icon name={storage?.online ? "cloud_done" : "cloud_off"} />
            <span>{(storage?.message??tx("Online-Status wird geprüft …"))}</span>
          </div>
          <button onClick={close}>
            <X />
          </button>
        </header>
        <div className="media-toolbar">
          <input
            placeholder={tx("Medien durchsuchen")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            value={kind}
            disabled={purpose === "background"}
            onChange={(e) => setKind(e.target.value as typeof kind)}
          >
            <option value="all">{tx("Alle Medien")}</option>
            <option value="image">{tx("Bilder")}</option>
            <option value="video">{tx("Videos")}</option>
            <option value="audio">{tx("Audio")}</option>
            <option value="pdf">{tx("PDF")}</option>
          </select>
          <button className="primary" onClick={() => void importFiles()}>
            <Icon name="add" /> {tx("MEDIEN IMPORTIEREN")}</button>
        </div>
        <div className="media-grid">
          {shown.map((asset) => (
            <article key={asset.id}>
              {asset.kind === "image" ? (
                <img src={asset.url} alt="" />
              ) : (
                <div className="media-placeholder">
                  <Icon
                    name={
                      asset.kind === "video"
                        ? "movie"
                        : asset.kind === "audio"
                          ? "audio_file"
                          : "picture_as_pdf"
                    }
                  />
                </div>
              )}
              <div>
                <b>{asset.name}</b>
                <small>
                  {asset.extension} · {(asset.size / 1024 / 1024).toFixed(1)} {tx("MB ·")}{" "}
                  {asset.syncState === "synced"
                    ? tx("Cloud ✓")
                    : asset.syncState === "error"
                      ? tx("Synchronisationsfehler")
                      : tx("Wird vorbereitet")}
                </small>
              </div>
              <button className="media-use" onClick={() => useAsset(asset)}>
                {purpose === "background" ? tx("ALS HINTERGRUND") : tx("Verwenden")}
              </button>
              <button
                title={tx("Mit Cloud synchronisieren")}
                disabled={
                  busyId === asset.id ||
                  asset.syncState === "synced" ||
                  !storage?.writable
                }
                onClick={() => void sync(asset)}
              >
                <Icon
                  name={
                    asset.syncState === "synced"
                      ? "cloud_done"
                      : busyId === asset.id
                        ? "sync"
                        : "cloud_upload"
                  }
                />
              </button>
              <button
                title={tx("Favorit")}
                onClick={async () => {
                  await window.desktop?.media.update(asset.id, {
                    favorite: !asset.favorite,
                  });
                  await refresh();
                }}
              >
                <Icon name={asset.favorite ? "star" : "star_outline"} />
              </button>
              <button
                title={tx("Löschen")}
                onClick={async () => {
                  if (
                    confirm(
                      tx("Medium dauerhaft aus der Medienbibliothek löschen?"),
                    )
                  ) {
                    await window.desktop?.media.remove(asset.id);
                    await refresh();
                  }
                }}
              >
                <Icon name="delete" />
              </button>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

function SortableItem({
  item,
  active,
  live,
  onSelect,
  onTake,
  onContext,
  onAudio,
  canEdit,
  audioTimeline,
  target,
}: {
  target?: {label:string;status?:'on-time'|'behind';late?:string;custom:boolean;estimated:boolean};
  item: ServiceItem;
  active: boolean;
  live: boolean;
  onSelect: (event: React.MouseEvent | React.KeyboardEvent) => void;
  onTake: () => void;
  onContext: (event: React.MouseEvent) => void;
  onAudio: (event: React.MouseEvent<HTMLButtonElement>) => void;
  canEdit: boolean;
  audioTimeline?: AudioTimelineEntry;
}) {
  const {t, tx} = useI18n();
  const state = usePresentation(),
    [editingDuration, setEditingDuration] = useState(false),
    [durationValue, setDurationValue] = useState(""),
    [renaming, setRenaming] = useState(false),
    [titleValue, setTitleValue] = useState("");
  // Proclaim: double-clicking the title renames the element (not while presenting ON AIR in preview).
  const canRename=canEdit&&!(state.onAir&&state.mode==='preview')&&!isSystemLoopItem(item);
  const commitTitle=()=>{const value=titleValue.replace(/\s+/g,' ').trim().slice(0,180);if(value&&value!==item.title)state.updateItem(item.id,{title:value});setRenaming(false)};
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id, disabled: !canEdit || isSystemLoopItem(item) });
  const icon: Record<ItemType, string> = {
    song: "music_note",
    bible: "menu_book",
    content: "title",
    image: "image",
    video: "movie",
    videoInput: "videocam",
    audio: "audio_file",
    web: "language",
    pdf: "picture_as_pdf",
    timer: "timer",
    countdown: "hourglass_bottom",
    announcement: "campaign",
    slideshow: "slideshow",
    stageMessage: "speaker_notes",
    quickScreen: "bolt",
    liveQuiz: "quiz",
    sermonRecordingStart: "record_voice_over",
    sermonRecordingEnd: "stop_circle",
    birthday: "cake",
    event: "event",
    weather: "cloud",
    loopQuiz: "quiz",
    loopCountdown: "hourglass_bottom",
    clock: "schedule",
    bibleVerse: "menu_book",
    loopQr: "qr_code_2",
    siteMap: "map",
    infoCard: "info",
    today: "today",
    nextEvents: "event_upcoming",
    nowPlaying: "graphic_eq",
    news: "newspaper",
    football: "sports_soccer",
    transit: "directions_bus",
    screenQuiz: "quiz",
    sermons: "menu_book",
    losung: "menu_book",
    socialNetworks: "share",
    donation: "volunteer_activism",
    communionOverview: "communion",
    serviceOverview: "church",
  };
  const commit = () => {
    const seconds = parseDuration(durationValue);
    if (seconds !== null)
      state.updateItem(item.id, {
        plannedDuration: seconds,
        autoAdvance: true,
        timing: {
          ...item.timing,
          mode: "slide-duration",
          slideDurationSeconds: Math.max(
            1,
            Math.round(
              seconds /
                Math.max(
                  1,
                  item.slides.filter((slide) => slide.enabled).length,
                ),
            ),
          ),
          totalDurationSeconds: seconds,
          autoAdvance: true,
        },
      });
    setEditingDuration(false);
  };
  // Sermon markers are cue points, not slides: compact divider, no thumbnail, audio or duration.
  if (isSermonRecordingMarker(item)) {
    const start = item.type === "sermonRecordingStart";
    return (
      <div
        ref={setNodeRef}
        style={{ transition }}
        role="separator"
        aria-label={start ? tx("Predigt-Aufnahme beginnt") : tx("Predigt-Aufnahme endet")}
        className={`service-item sermon-marker ${start ? "sermon-marker-start" : "sermon-marker-end"} ${live ? "live-item" : ""} ${isDragging ? "dragging" : ""}`}
        onContextMenu={onContext}
      >
        <span className="drag" {...attributes} {...listeners}><Icon name="drag_indicator" /></span>
        <span className="sermon-marker-line" aria-hidden="true" />
        <span className="sermon-marker-label"><SermonCueIcon kind={start ? "start" : "end"} />{start ? tx("Predigt-Aufnahme beginnt") : tx("Predigt-Aufnahme endet")}</span>
        <span className="sermon-marker-line" aria-hidden="true" />
        {live && <i className="live-dot" />}
      </div>
    );
  }
  return (
    <div
      ref={setNodeRef}
      style={{ transition }}
      role="button"
      tabIndex={0}
      aria-selected={active}
      className={`service-item ${active ? "active" : ""} ${live ? "live-item" : ""} ${!item.enabled ? "disabled-slide" : ""} ${isDragging ? "dragging" : ""} ${target ? "with-target" : ""}`}
      title={(audioTimeline?tx("{value1} · Start: {value2}",{value1:String((audioTimeline.state === "stops"?tx("Background Audio endet"):tx("Background Audio läuft"))),value2:String(audioTimeline.sourceTitle)}):undefined)}
      onClick={onSelect}
      onDoubleClick={onTake}
      onKeyDown={(event) => {
        if (event.key === "Enter") onSelect(event);
      }}
      onContextMenu={event=>{if(isSystemLoopItem(item)){event.preventDefault();return}onContext(event)}}
    >
      <span className="drag" {...attributes} {...listeners}>
        <Icon name={isSystemLoopItem(item)?'lock':'drag_indicator'} />
      </span>
      {target&&<time className={`service-target ${target.custom?"custom":""} ${target.status??""}`} title={target.status==='behind'?tx("{value1} hinter dem Plan",{value1:String(target.late)}):target.status==='on-time'?tx("Im Plan gestartet"):target.custom?tx("Eigene Zielzeit"):tx("Erwarteter Beginn")}>{target.status&&<i aria-hidden="true"/>}{target.label}</time>}
      <span className="service-thumb">
        {item.slides[0] && <LazyThumbnail slide={item.slides[0]} />}
      </span>
      <span className="service-copy">
        {renaming?<input className="service-title-editor" autoFocus aria-label={tx("Titel")} value={titleValue} maxLength={180} onClick={event=>event.stopPropagation()} onDoubleClick={event=>event.stopPropagation()} onPointerDown={event=>event.stopPropagation()} onChange={event=>setTitleValue(event.target.value)} onBlur={commitTitle} onKeyDown={event=>{event.stopPropagation();if(event.key==='Enter')commitTitle();if(event.key==='Escape')setRenaming(false)}}/>:
        <b onDoubleClick={event=>{if(!canRename)return;event.preventDefault();event.stopPropagation();setTitleValue(item.title);setRenaming(true)}} title={canRename?tx("Doppelklick zum Umbenennen"):undefined}>
          <Icon name={icon[item.type]} />
          <span className="service-title-text">{item.title}</span>
          {item.type==='song'&&<span className="service-song-mark" aria-hidden="true">♪</span>}
          {item.linkedContentId && <Icon name="link" />}
        </b>}
        {item.timing?.repeat&&<small><Icon name="repeat"/> {tx("Wiederholung")}</small>}
        {loopRoundInterval(item)>1&&<small className="loop-round-badge" title={tx("Wird nur in jeder {value1}. Runde angezeigt",{value1:String(loopRoundInterval(item))})}><Icon name="autorenew"/> {tx("Alle {value1} Runden",{value1:String(loopRoundInterval(item))})}</small>}
      </span>
      <button
        className={`item-audio-button ${item.backgroundAudio?.tracks.length ? "configured" : ""} ${item.audioStopCue ? "audio-stop-cue" : ""} ${audioIconStateClass(audioTimeline)}`}
        title={
          (item.audioStopCue?tx("Background Audio wird hier gestoppt"):(item.backgroundAudio?.tracks.length?tx("{value1} Titel · Background Audio",{value1:String(item.backgroundAudio.tracks.length)}):tx("Background Audio für dieses Element")))
        }
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onAudio(event);
        }}
      >
        <Icon name={item.audioStopCue ? "speaker_notes_off" : "volume_up"} />
        {item.audioStopCue && <i className="audio-stop-x">×</i>}
        {!!item.backgroundAudio?.tracks.length&&<small className="audio-track-count">{item.backgroundAudio.tracks.length}</small>}
      </button>
      {editingDuration ? (
        <input
          className="duration-editor"
          autoFocus
          value={durationValue}
          onClick={(event) => event.stopPropagation()}
          onChange={(event) => setDurationValue(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.key === "Enter") commit();
            if (event.key === "Escape") setEditingDuration(false);
          }}
        />
      ) : (
        <button
          className="item-duration"
          title={tx("Dauer bearbeiten")}
          onClick={(event) => {
            event.stopPropagation();
            setDurationValue(formatDuration(itemDurationSeconds(item) || 7));
            setEditingDuration(true);
          }}
        >
          {target?.estimated?"~":""}{formatDuration(itemDurationSeconds(item))}
        </button>
      )}
      {live && <i className="live-dot" />}
    </div>
  );
}

/** Proclaim-style group heading in the running order: triangle, name (double-click renames), loop switch. */
function ServiceGroupHeader({title,count,seconds,open,loop,canEdit,selected,onToggle,onSelect,onRename,onLoop}:{title:string;count:number;seconds:number;open:boolean;loop:boolean;canEdit:boolean;selected:boolean;onToggle:()=>void;onSelect:()=>void;onRename:(title:string)=>void;onLoop:(value:boolean)=>void}){
  const {tx}=useI18n();const [editing,setEditing]=useState(false),[value,setValue]=useState(title);
  const commit=()=>{if(value.trim()&&value.trim()!==title)onRename(value);setEditing(false)};
  return <div className={`service-group-header ${selected?"active":""}`} role="group" aria-label={tx("Gruppe {value1}",{value1:title})}>
    <button type="button" className="service-group-toggle" aria-expanded={open} title={open?tx("Gruppe einklappen"):tx("Gruppe aufklappen")} onClick={onToggle}><Icon name={open?"arrow_drop_down":"arrow_right"}/></button>
    {editing?<input className="service-title-editor" autoFocus aria-label={tx("Gruppenname")} value={value} maxLength={120} onChange={event=>setValue(event.target.value)} onBlur={commit} onKeyDown={event=>{event.stopPropagation();if(event.key==="Enter")commit();if(event.key==="Escape")setEditing(false)}}/>:
    <button type="button" className="service-group-title" title={canEdit?tx("Klick wählt die ganze Gruppe aus, Doppelklick benennt sie um"):undefined} onClick={onSelect} onDoubleClick={event=>{if(!canEdit)return;event.preventDefault();setValue(title);setEditing(true)}}>{title}</button>}
    <small>{tx("{value1} Elemente",{value1:String(count)})} · {formatDuration(seconds)}</small>
    <button type="button" className={`service-group-loop ${loop?"on":""}`} disabled={!canEdit} aria-pressed={loop} title={loop?tx("Gruppe läuft als Schleife – ausschalten"):tx("Gruppe als Schleife abspielen")} onClick={()=>onLoop(!loop)}><Icon name="repeat"/></button>
  </div>;
}

function addConfiguredVideoInput(sectionId: string, close: () => void) {
  const source = usePreferences
    .getState()
    .videoInputSources.find((item) => item.enabled && item.deviceId);
  if (!source) {
    alert(
      resolveRegionalText(usePreferences.getState(),"operatorSource_c7a22d3f72e8a87d"),
    );
    return;
  }
  const state = usePresentation.getState();
  state.addItem("videoInput", {
    title: source.name,
    section: "",
    sectionId,
    body: "",
    metadata: { sourceId: source.id, deviceId: source.deviceId },
  });
  usePresentation.getState().addElement("videoInput");
  const latest = usePresentation.getState(),
    element = latest.items
      .flatMap((item) => item.slides)
      .find((slide) => slide.id === latest.selectedSlideId)
      ?.elements.at(-1);
  if (element)
    latest.updateElement(element.id, {
      x: 0,
      y: 0,
      width: 1920,
      height: 1080,
      properties: {
        deviceId: source.deviceId,
        width: source.width,
        height: source.height,
        frameRate: source.frameRate,
        audioEnabled: source.audioEnabled,
        volume: source.volume,
        fit: source.fit,
        cropLeft: source.crop.left,
        cropRight: source.crop.right,
        cropTop: source.crop.top,
        cropBottom: source.crop.bottom,
        brightness: source.brightness,
        contrast: source.contrast,
        saturation: source.saturation,
        hue: source.hue,
      },
    });
  close();
}

type QuizCreateValue = {
  title: string;
  quizType: "quiz" | "poll";
  participation: "anonymous" | "name";
};
function QuizCreateDialog({
  cancel,
  create,
}: {
  cancel: () => void;
  create: (value: QuizCreateValue) => void;
}) {
  const {tx}=useI18n();
  const [title, setTitle] = useState("Bibelquiz"),
    [quizType, setQuizType] = useState<QuizCreateValue["quizType"]>("quiz"),
    [participation, setParticipation] =
      useState<QuizCreateValue["participation"]>("anonymous");
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const normalized = title.trim();
    if (normalized) create({ title: normalized, quizType, participation });
  };
  return (
    <div
      className="modal-backdrop quiz-create-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) cancel();
      }}
    >
      <form
        className="quiz-create-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quiz-create-title"
        onSubmit={submit}
      >
        <header>
          <div>
            <Icon name="quiz" />
            <h2 id="quiz-create-title">{tx("NEUES LIVEQUIZ")}</h2>
          </div>
          <button type="button" title={tx("Schließen")} onClick={cancel}>
            <Icon name="close" />
          </button>
        </header>
        <main>
          <label>{tx("Titel *")}<input
              autoFocus
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <label>{tx("Typ")}<select
              value={quizType}
              onChange={(event) =>
                setQuizType(event.target.value as QuizCreateValue["quizType"])
              }
            >
              <option value="quiz">{tx("Quiz")}</option>
              <option value="poll">{tx("Umfrage")}</option>
            </select>
          </label>
          <label>{tx("Teilnahme")}<select
              value={participation}
              onChange={(event) =>
                setParticipation(
                  event.target.value as QuizCreateValue["participation"],
                )
              }
            >
              <option value="anonymous">{tx("Anonym")}</option>
              <option value="name">{tx("Mit Name")}</option>
            </select>
          </label>
          <p>{tx("Beim Erstellen wird nur die Quizdefinition angelegt. Eine Live-Session und ein Teilnahmecode entstehen erst beim bewussten Live-Start.")}</p>
        </main>
        <footer>
          <button type="button" onClick={cancel}>{tx("ABBRECHEN")}</button>
          <button className="primary" type="submit" disabled={!title.trim()}>{tx("ERSTELLEN")}</button>
        </footer>
      </form>
    </div>
  );
}

function addLiveQuiz(value: QuizCreateValue, sectionId = "service") {
  const questionId = crypto.randomUUID(),
    optionIds = [
      crypto.randomUUID(),
      crypto.randomUUID(),
      crypto.randomUUID(),
      crypto.randomUUID(),
    ],
    definition = {
      id: crypto.randomUUID(),
      title: value.title,
      description: "",
      quizType: value.quizType,
      participation: value.participation,
      points: value.quizType === "quiz",
      defaultDurationSeconds: 30,
      resultVisibility: "operator",
      questions: [
        {
          id: questionId,
          type: value.quizType === "poll" ? "poll" : "single",
          question: "Neue Frage",
          options: optionIds.map((id, index) => ({
            id,
            text: `Antwort ${index + 1}`,
          })),
          correctOptionIds: value.quizType === "quiz" ? [optionIds[0]] : [],
          durationSeconds: 30,
          points: 100,
          allowAnswerChange: false,
          holdTextAnswers: true,
          disabled: false,
        },
      ],
    };
  usePresentation.getState().addItem("liveQuiz", {
    title: value.title,
    section: "",
    sectionId,
    body: `Neue Frage\n\n${definition.questions[0].options.map((option, index) => `${String.fromCharCode(65 + index)}  ${option.text}`).join("\n")}`,
    metadata: {
      quizId: definition.id,
      quizType: value.quizType,
      participation: value.participation,
      questionCount: 1,
      quizDefinition: JSON.stringify(definition),
    },
  });
}

export function AddPopover({
  close,
  targetSectionId,
}: {
  close: () => void;
  targetSectionId?: string;
}) {
  const [aiOpen,setAiOpen]=useState(false),[reuseOpen,setReuseOpen]=useState(false);
  const [timeOpen,setTimeOpen]=useState(false);
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState<"all"|"standard"|"loop">("all");
  const aiEnabled=usePreferences(state=>state.aiEnabled);
  const {t, tx} = useI18n();
  const state = usePresentation(),
    sectionId = resolveInsertionSectionId(targetSectionId,state.items.find((item) => item.id === state.selectedItemId)?.sectionId),
    activeSection = state.sections.find((section) => section.id === sectionId),
    sectionCanHostLoop = isLoopSection(activeSection),
    sectionIsLoopTarget = ["pre", "post", "preLoop", "postLoop"].includes(sectionId),
    loopAvailable = sectionCanHostLoop || sectionIsLoopTarget,
    [quizOpen, setQuizOpen] = useState(false),
    [biblePassageOpen, setBiblePassageOpen] = useState(false),
    popoverRef = useRef<HTMLDivElement>(null);
  useEffect(()=>{if(aiOpen||reuseOpen)return;const onPointer=(event:PointerEvent)=>{if(!popoverRef.current?.contains(event.target as Node))close()};window.addEventListener('pointerdown',onPointer);return()=>window.removeEventListener('pointerdown',onPointer)},[close,aiOpen,reuseOpen]);
  const options: {
    type: ItemType;
    label: string;
    title: string;
    icon: string;
  }[] = [
    {
      type: "content",
      label: t("content"),
      title: t("newContent"),
      icon: "title",
    },
    { type: "image", label: tx("Bild"), title: "Neues Bild", icon: "image" },
    { type: "video", label: tx("Video"), title: "Neues Video", icon: "movie" },
    {
      type: "videoInput",
      label: tx("Videoeingang"),
      title: "Neuer Videoeingang",
      icon: "videocam",
    },
    { type: "audio", label: tx("Audio"), title: "Neues Audio", icon: "audio_file" },
    { type: "song", label: t("song"), title: t("newSong"), icon: "music_note" },
    {
      type: "bible",
      label: t("bible"),
      title: t("newBible"),
      icon: "menu_book",
    },
    {
      type: "liveQuiz",
      label: "LiveQuiz",
      title: "Neues LiveQuiz",
      icon: "quiz",
    },
    {
      type: "web",
      label: tx("Webseite"),
      title: "Neue Webseite",
      icon: "language",
    },
    { type: "pdf", label: "PDF", title: "Neues PDF", icon: "picture_as_pdf" },
    {
      type: "countdown",
      label: `${tx("Timer")} / ${tx("Countdown")}`,
      title: "Neuer Countdown",
      icon: "hourglass_bottom",
    },
    {
      type: "announcement",
      label: tx("Ankündigung"),
      title: "Neue Ankündigung",
      icon: "campaign",
    },
    {
      type: "slideshow",
      label: tx("Slideshow"),
      title: "Neue Slideshow",
      icon: "slideshow",
    },
    {
      type: "stageMessage",
      label: tx("Stage-Nachricht"),
      title: "Neue Stage-Nachricht",
      icon: "speaker_notes",
    },
    {
      type: "quickScreen",
      label: tx("Schnellanzeige"),
      title: "Neue Schnellanzeige",
      icon: "bolt",
    },
    {
      type: "sermonRecordingStart",
      label: tx("Predigt-Aufnahme Start"),
      title: "Predigt-Aufnahme Start",
      icon: "record_voice_over",
    },
    {
      type: "sermonRecordingEnd",
      label: tx("Predigt-Aufnahme Ende"),
      title: "Predigt-Aufnahme Ende",
      icon: "stop_circle",
    },
  ];
  const loopOptions: { type: ItemType; label: string; title: string; icon: string }[] = [
    { type: "announcement", label: tx("Meldungen"), title: "Meldungen", icon: "campaign" },
    { type: "birthday", label: tx("Geburtstage"), title: "Geburtstage", icon: "cake" },
    { type: "event", label: tx("Veranstaltungen"), title: "Veranstaltungen", icon: "event" },
    { type: "weather", label: tx("Wetter"), title: "Wetter", icon: "cloud" },
    { type: "loopQuiz", label: tx("Quiz"), title: "Loop-Quiz", icon: "quiz" },
    { type: "clock", label: tx("Uhrzeit"), title: "Uhrzeit", icon: "schedule" },
    { type: "bibleVerse", label: tx("Bibelvers"), title: "Bibelvers", icon: "menu_book" },
    { type: "loopQr", label: tx("QR-Code"), title: "QR-Code", icon: "qr_code_2" },
    { type: "siteMap", label: t("siteMapTitle"), title: t("siteMapTitle"), icon: "map" },
    { type: "nowPlaying", label: tx("Läuft gerade"), title: "Läuft gerade", icon: "graphic_eq" },
    { type: "news", label: tx("Nachrichten"), title: "Nachrichten", icon: "newspaper" },
    { type: "football", label: tx("Fußball"), title: "Fußball", icon: "sports_soccer" },
    { type: "transit", label: tx("ÖPNV"), title: "ÖPNV · Beckhausstraße", icon: "directions_bus" },
    { type: "screenQuiz", label: tx("Screenquiz"), title: "Screenquiz", icon: "quiz" },
    { type: "sermons", label: tx("Predigten"), title: "Predigten", icon: "menu_book" },
    { type: "losung", label: tx("Losung"), title: "Losung", icon: "menu_book" },
    { type: "socialNetworks", label: tx("Soziale Netzwerke"), title: "Soziale Netzwerke", icon: "share" },
    { type: "donation", label: tx("Spenden"), title: "Spenden", icon: "volunteer_activism" },
    { type: "communionOverview", label: tx("Abendmahl"), title: "Abendmahl", icon: "communion" },
    { type: "serviceOverview", label: tx("Gottesdienste"), title: "Gottesdienste", icon: "church" },
  ];
  async function addImported(option: (typeof options)[number]) {
    void option;
    await (window.desktop as any)?.mediaWindow?.open("select", "item", "section", sectionId, option.type);
    close();
    return;
    /* Legacy-Direktimport entfernt: Dateien werden ausschließlich über den Cloud-Upload übernommen.
    const imported=await window.desktop?.media.import()??[],accepted=imported.filter(asset=>option.type==='slideshow'?asset.kind==='image':asset.kind===option.type);
    if(!accepted.length){alert(`Bitte wähle ${option.type==='image'?'ein Bild':option.type==='video'?'ein Video':option.type==='audio'?'eine Audiodatei':option.type==='pdf'?'eine PDF-Datei':'Bilder'} aus.`);return}
    const first=accepted[0];state.addItem(option.type,{title:option.type==='slideshow'?'Slideshow':first.name,section:'',sectionId,body:option.type==='audio'?'Audio wird bei der Live-Ausgabe wiedergegeben.':'',metadata:{assetId:first.id,url:first.url,size:first.size,checksum:first.checksum,sourceType:'file',volume:100,fadeInSeconds:0,fadeOutSeconds:0,endBehavior:'nextSlide'}});
    const addVisual=(asset:MediaAsset,page?:number)=>{const current=usePresentation.getState();current.addElement(asset.kind==='pdf'?'web':asset.kind==='video'?'video':asset.kind==='audio'?'audio':'image');const latest=usePresentation.getState(),element=latest.items.flatMap(item=>item.slides).find(slide=>slide.id===latest.selectedSlideId)?.elements.at(-1);if(element)latest.updateElement(element.id,{x:0,y:0,width:1920,height:1080,properties:{...element.properties,src:page?`${asset.url}#page=${page}`:asset.url,fit:'contain',autoplay:asset.kind==='video'||asset.kind==='audio',volume:100,endBehavior:'nextSlide'}})};
    if(option.type==='slideshow'){accepted.forEach((asset,index)=>{if(index)usePresentation.getState().addSlide();usePresentation.getState().updateSlide({title:asset.name,body:'',timing:{durationSeconds:7}});addVisual(asset)});const current=usePresentation.getState(),item=current.items.find(entry=>entry.id===current.selectedItemId);if(item)current.updateItem(item.id,{plannedDuration:accepted.length*7,autoAdvance:true,repeat:true,timing:{...item.timing,mode:'slide-duration',slideDurationSeconds:7,totalDurationSeconds:accepted.length*7,autoAdvance:true,repeat:true}})}else if(option.type==='pdf'){const range=prompt('PDF-Seiten (z. B. 1-5 oder 1)','1');if(range===null)return;const match=range.match(/^(\d+)(?:\s*-\s*(\d+))?$/),from=Math.max(1,Number(match?.[1]??1)),to=Math.max(from,Math.min(500,Number(match?.[2]??from)));for(let page=from;page<=to;page++){if(page>from)usePresentation.getState().addSlide();usePresentation.getState().updateSlide({title:`${first.name} · Seite ${page}`,body:''});addVisual(first,page)}}else addVisual(first);
    close(); */
  }
  function addStructured(option: (typeof options)[number]) {
    if (option.type === "announcement") {
      const title = prompt(tx("Titel der Ankündigung"), "Veranstaltung");
      if (!title) return;
      const description = prompt(tx("Beschreibung"), "Herzliche Einladung") ?? "",
        date = prompt(tx("Datum und Uhrzeit"), "Sonntag, 18:00 Uhr") ?? "",
        location = prompt(tx("Ort"), "Philippusgemeinde Bielefeld") ?? "",
        link = prompt(tx("Link für QR-Code (optional)"), "") ?? "";
      state.addItem("announcement", {
        title,
        section: "",
        sectionId,
        body: `${description}\n${date}\n${location}`,
        metadata: { description, date, location, link },
      });
      if (link) {
        usePresentation.getState().addElement("qr");
        const current = usePresentation.getState(),
          element = current.items
            .flatMap((item) => item.slides)
            .find((slide) => slide.id === current.selectedSlideId)
            ?.elements.at(-1);
        if (element)
          current.updateElement(element.id, {
            x: 1500,
            y: 720,
            width: 260,
            height: 260,
            properties: { ...element.properties, value: link },
          });
      }
      close();
      return;
    }
    if (option.type === "stageMessage") {
      const message = prompt(
        tx("Nachricht für die Bühne"),
        "Bitte zur Bühne kommen",
      );
      if (!message) return;
      const seconds =
        parseDuration(prompt(tx("Anzeigedauer in Sekunden"), "10") ?? "") ?? 10;
      state.addItem("stageMessage", {
        title: "Stage-Nachricht",
        section: "",
        sectionId,
        body: message,
        metadata: { target: "stage", durationSeconds: seconds },
      });
      close();
      return;
    }
    if (option.type === "quickScreen") {
      const enabled = usePreferences
        .getState()
        .quickScreens.filter((entry) => entry.enabled);
      const name = prompt(
        tx("Schnellanzeige auswählen:\n{value1}",{value1:(enabled.map((entry) => entry.name).join(", "))}),
        enabled[0]?.name ?? "Schwarz",
      );
      if (!name) return;
      const quick =
        enabled.find(
          (entry) => entry.name.toLowerCase() === name.toLowerCase(),
        ) ?? enabled[0];
      if (!quick) return;
      state.addItem("quickScreen", {
        title: quick.name,
        section: "",
        sectionId,
        body: quick.text ?? "",
        metadata: {
          quickScreenId: quick.id,
          quickScreenType: quick.type,
          targets: quick.targets.join(","),
        },
      });
      close();
      return;
    }
    addOption(option);
  }
  function addLoopElement(option: (typeof loopOptions)[number]) {
    if (!isLoopItemType(String(option.type))) return;
    const type = option.type as LoopItemType;
    // A Meldung added in the service shows one fixed message there (no rotation); loops are unaffected.
    const fixedAnnouncement=type==='announcement'&&sectionId==='service';
    const loopSectionId=fixedAnnouncement?sectionId:loopAvailable&&(!['siteMap','screenQuiz','sermons','losung','socialNetworks','donation','communionOverview','serviceOverview'].includes(type)||canPlaceItem({id:'',type,itemCategory:'loop'},state.sections.find(section=>section.id===sectionId)))?sectionId:(state.sections.find(section=>section.id==='pre')?.id??state.sections.find(section=>section.id==='post')?.id);
    if(!loopSectionId)return;
    let body = "";
    let url = "";
    if (type === "loopQr") {
      url = prompt(tx("URL für QR-Code"), "https://") ?? "";
      if (!url) return;
    } else if (type === "bibleVerse") {
      body = expandBibleReferencesInText(expandBibleReference(prompt(tx("Bibelvers"), "Johannes 3,16") ?? ""));
      if (!body) return;
    }
    if (!consumeInsertionGuard(`${loopSectionId}:${type}`)) return;
    // Adding from a dedicated pre-/post-program button is an explicit request
    // to enable loop content for that section, even when it was empty before.
    if (!fixedAnnouncement&&!isLoopSection(state.sections.find(section=>section.id===loopSectionId))) {
      usePresentation.getState().updateSection(loopSectionId, {
        supportsLoopItems: true,
        ...(loopSectionId === "pre" ? { autoLoop: true } : {}),
      });
    }
    const draft = createLoopItem(type, loopSectionId, Date.now(), { body, url });
    if(fixedAnnouncement)draft.metadata.announcementMessageId='';
    state.addItem(type, { title: type==="siteMap"?option.title:draft.title, section: "", sectionId:loopSectionId, body: draft.body, metadata: draft.metadata });
    if(type==="siteMap"||type==="socialNetworks"||type==="donation"||type==="communionOverview"||type==="serviceOverview"){close();return}
    const current = usePresentation.getState();
    current.addElement("loop");
    const latest = usePresentation.getState();
    const loopElement = latest.items.flatMap((entry) => entry.slides).find((slide) => slide.id === latest.selectedSlideId)?.elements.at(-1);
    if (loopElement) latest.updateElement(loopElement.id, { x: 0, y: 0, width: 1920, height: 1080, properties: { ...loopElement.properties, ...draft.metadata, loopType: type, title: draft.title, text: draft.body, durationMs: draft.durationMs, background: "#ffffff", color: "#000000" } });
    close();
  }
  function addOption(option: (typeof options)[number]) {
    const metadata: Record<string, string | number | boolean> = {};
    if (option.type === "web") {
      metadata.url = "";
      metadata.zoom = 100;
      metadata.reloadOnLive = true;
      metadata.interaction = false;
      metadata.audio = false;
    }
    if (option.type === "video") {
      // One question: a link (YouTube, Vimeo or a direct video address) is used right away; "Datei" opens the file picker.
      const answer = prompt(
        tx("Videoquelle: Link einfügen (YouTube, Vimeo oder direkte Video-URL) oder „Datei“ eingeben"),
        "https://",
      );
      if (!answer) return;
      const source = readVideoSource(answer);
      if (source.kind === "file") {
        void addImported(option);
        return;
      }
      const url = source.kind === "link" ? source.url : prompt(tx("Video-URL"), "https://");
      if (!url || url === "https://") return;
      const embed = webVideoEmbed(url);
      metadata.sourceType = embed?.provider ?? "url";
      metadata.url = url;
      metadata.autoplay = true;
      metadata.volume = 100;
      metadata.endBehavior = "nextSlide";
    }
    state.addItem(option.type, {
      title: option.title,
      section: "",
      sectionId,
      body: option.type === "content" ? t("editContent") : "",
      metadata,
    });
    if (option.type === "web") {
      const current = usePresentation.getState();
      current.addElement("web");
      const latest = usePresentation.getState(),
        element = latest.items
          .flatMap((item) => item.slides)
          .find((slide) => slide.id === latest.selectedSlideId)
          ?.elements.at(-1);
      if (element)
        latest.updateElement(element.id, {
          x: 0,
          y: 0,
          width: 1920,
          height: 1080,
          properties: { src: "", zoom: 100 },
        });
    }
    if (option.type === "video" && metadata.url) {
      const raw = String(metadata.url),
        embed = webVideoEmbed(raw),
        current = usePresentation.getState();
      current.addElement(embed ? "web" : "video");
      const latest = usePresentation.getState(),
        element = latest.items
          .flatMap((item) => item.slides)
          .find((slide) => slide.id === latest.selectedSlideId)
          ?.elements.at(-1);
      // YouTube and Vimeo refuse embedded players without a referrer; sound needs the autoplay permission of the web element.
      if (element)
        latest.updateElement(element.id, {
          x: 0,
          y: 0,
          width: 1920,
          height: 1080,
          properties: embed
            ? { src: embed.src, zoom: 100, referrerPolicy: "strict-origin-when-cross-origin", webAudio: true, allowInteraction: false }
            : { src: raw, autoplay: true, volume: 100 },
        });
    }
    close();
  }
  function addSong() {
    const title = prompt(tx("Songtitel"), "Neuer Song");
    if (!title) return;
    const lyrics = prompt(
      tx("Songtext – Strophen durch eine Leerzeile trennen"),
      "Strophe 1\nSongtext\n\nRefrain\nSongtext",
    );
    if (lyrics === null) return;
    const parts = lyrics.split(/\n\s*\n/).filter(Boolean);
    state.addItem("song", {
      title,
      section: "",
      sectionId,
      body: parts[0] ?? "",
    });
    parts.slice(1).forEach((part, index) => {
      usePresentation.getState().addSlide();
      usePresentation
        .getState()
        .updateSlide({ title: `Abschnitt ${index + 2}`, body: part });
    });
    const author = prompt(tx("Autor / Rechteinhaber (optional)"), "");
    usePresentation
      .getState()
      .updateItem(usePresentation.getState().selectedItemId, {
        metadata: {
          author: author ?? "",
          copyright: "",
          source: "Lokale Songbibliothek",
        },
      });
    close();
  }
  function addBible() {
    setBiblePassageOpen(true);
  }
  function createQuiz(value: QuizCreateValue) {
    addLiveQuiz(value, sectionId);
    setQuizOpen(false);
    close();
  }
  const catalogGroups = getAddElementGroups(activeSection);
  const normalizeSearch=(value:string)=>value.toLocaleLowerCase().normalize("NFKD").replace(/\p{M}/gu,"").replaceAll("ß","ss");
  const terms=normalizeSearch(query).trim().split(/\s+/).filter(Boolean);
  const matches=(label:string)=>terms.every(term=>normalizeSearch(label).includes(term));
  const aiLabel=tx("Folien mit KI erstellen");
  const showAi=category!=="loop"&&aiEnabled&&matches(aiLabel);
  const reuseLabel=tx("Element wiederverwenden"),showReuse=category!=="loop"&&matches([reuseLabel,tx("Aus früheren Präsentationen")].join(" "));
  const optionMatches=(option:(typeof options)[number])=>matches([option.label,...addElementAliases(option.type).map(label=>tx(label))].join(" "));
  const visibleOptions=category==="loop"?[]:options.filter(option=>catalogGroups[0].entries.some(e=>e.type===option.type)&&optionMatches(option));
  // Meldung also belongs to "Gottesdienst & allgemein": in the service it shows one fixed message.
  const announcementOption=loopOptions.find(option=>option.type==="announcement");
  const announcementInStandard=Boolean(announcementOption)&&(category==="standard"||(category==="all"&&!loopAvailable));
  const standardAnnouncement=announcementInStandard&&announcementOption&&optionMatches(announcementOption)?announcementOption:null;
  const visibleLoops=category==="standard"?[]:[...loopOptions.filter(option=>catalogGroups[1].entries.some(e=>e.type===option.type)&&!(announcementInStandard&&option.type==="announcement")),...(category==="loop"?options.filter(option=>option.type==="countdown"):[])].filter(optionMatches);
  const loopGroup = (
    <div className="add-popover-loop-group">
      <strong>
        {(targetSectionId?tx("{value1} · LOOP-ELEMENTE",{value1:String((activeSection?.title??tx("Bereich")))}):tx("LOOP-ELEMENTE"))}
      </strong>
      {visibleLoops.map((option) => {const entry=catalogGroups[1].entries.find(item=>item.type===option.type);return (
        <button key={`loop-${option.type}`} disabled={entry?.disabled} title={entry?.disabledReason} onClick={() => option.type==="countdown"?setTimeOpen(true):addLoopElement(option)}>
          <Icon name={option.icon} />
          <span>{option.label}</span>
        </button>
      )})}
    </div>
  );
  return (
    <>
      {!aiOpen&&!reuseOpen&&<div className="popover add-content-popover" ref={popoverRef} onKeyDown={event=>{
        if(event.key==="Escape"){event.stopPropagation();close()}
      }}>
        <div className="add-content-toolbar">
        <header>
          <b>{tx("Element hinzufügen")}</b>
          <button type="button" aria-label={tx("Schließen")} onClick={close}>
            <Icon name="close" />
          </button>
        </header>
        {!timeOpen&&<input type="search" autoFocus aria-label={tx("Elemente suchen")} placeholder={tx("Elemente suchen")} value={query} onChange={event=>setQuery(event.target.value)}/>}
        {!timeOpen&&<div className="add-content-filters" role="group" aria-label={tx("Filter")}>
          {([["all",tx("Alle")],["standard",tx("Gottesdienst & allgemein")],["loop",tx("Loop-Elemente")]] as const).map(([value,label])=>
            <button type="button" key={value} aria-pressed={category===value} onClick={()=>setCategory(value)}>{label}</button>
          )}
        </div>}
        </div>
        {timeOpen?<TimeElementDialog sectionId={category==="loop"&&!loopAvailable?(state.sections.find(s=>s.id==="pre"||s.id==="post")?.id??sectionId):sectionId} onAdded={close} onCancel={()=>setTimeOpen(false)}/>:<>
        {(showAi||showReuse||visibleOptions.length>0||standardAnnouncement)&&<div className="add-popover-loop-group add-popover-standard-group"><strong>{tx("Gottesdienst & allgemein")}</strong>
        {showAi&&<button onClick={()=>setAiOpen(true)}><Icon name="auto_awesome"/><span>{aiLabel}</span></button>}
        {showReuse&&<button onClick={()=>setReuseOpen(true)}><Icon name="history"/><span>{reuseLabel}</span></button>}
        {standardAnnouncement&&<button key="standard-announcement" onClick={()=>addLoopElement(standardAnnouncement)}><Icon name={standardAnnouncement.icon}/><span>{standardAnnouncement.label}</span></button>}
        {visibleOptions.map((option) => (
          <button
            key={option.type}
            disabled={(option.type==="sermonRecordingStart"||option.type==="sermonRecordingEnd")&&state.items.some(item=>item.type===option.type)}
            title={(option.type==="sermonRecordingStart"||option.type==="sermonRecordingEnd")&&state.items.some(item=>item.type===option.type)?tx("Schon im Ablauf – pro Ablauf nur einmal möglich"):undefined}
            onClick={() =>
              option.type==="countdown"?setTimeOpen(true):loopAvailable && isLoopItemType(String(option.type))
                ? addLoopElement(option as (typeof loopOptions)[number])
                : option.type === "liveQuiz"
                ? setQuizOpen(true)
                : option.type === "song"
                  ? (()=>{state.addItem('song',{title:'Neuer Song',section:'',sectionId,body:''});state.setMode('edit');close();})()
                  : option.type === "bible"
                    ? addBible()
                    : option.type === "videoInput"
                      ? addConfiguredVideoInput(sectionId, close)
                      : ["image", "audio", "pdf"].includes(option.type)
                        ? void addImported(option)
                        : addStructured(option)
            }
          >
            <Icon name={option.icon} />
            <span>{option.label}</span>
          </button>
        ))}</div>}
        {visibleLoops.length>0&&loopGroup}
        {!showAi&&!showReuse&&!standardAnnouncement&&!visibleOptions.length&&!visibleLoops.length&&<p className="add-content-empty" role="status">{tx("Keine passenden Elemente gefunden.")}</p>}
        </>}
      </div>}
      {aiOpen&&<LocalSlideDraftDialog sectionId={sectionId} close={close}/>}
      {reuseOpen&&<ReuseItemDialog sectionId={sectionId} close={close}/>}
      {biblePassageOpen&&<BiblePassageDialog initialTranslation={DEFAULT_OSB_SETTINGS.defaultBibleTranslationId} close={()=>{setBiblePassageOpen(false);close()}} onCreate={value=>{createBibleItem(value,sectionId);setBiblePassageOpen(false);close()}}/>}
      {quizOpen && (
        <QuizCreateDialog
          cancel={() => setQuizOpen(false)}
          create={createQuiz}
        />
      )}
    </>
  );
}


function formatServiceTime(value: string, copy:(source:string)=>string) {
  if (!value) return copy("ZEIT FESTLEGEN");
  const hour = Number(value.split(":")[0]);
  return `${value} (${hour < 12 ? "VORM." : "NACHM."})`;
}

function PresentationEventHeader() {
  const {tx}=useI18n();
  const state = usePresentation(),
    root = useRef<HTMLElement>(null),
    eventTrigger = useRef<HTMLButtonElement>(null),
    eventPickerWasOpen = useRef(false),
    [editing, setEditing] = useState(false),
    [draft, setDraft] = useState(state.title),
    [open, setOpen] = useState(false),
    [events, setEvents] = useState<ChurchEvent[]>([]),
    [pickerNow,setPickerNow] = useState(()=>Date.now()),
    [linked, setLinked] = useLinkedChurchEvent(state.eventLink?.eventKey, state.serviceTime),
    [pending, setPending] = useState<ChurchEvent | null>(null),
    [query, setQuery] = useState(""),
    [loading, setLoading] = useState(false),
    [error, setError] = useState("");
  useEffect(() => setDraft(state.title), [state.title]);

  const saveTitle = () => {
    const title = draft.trim().slice(0, 500);
    if (title && title !== state.title) state.updatePresentation({ title });
    else setDraft(state.title);
    setEditing(false);
  };
  const showPicker = () => {
    setPending(linked);
    setOpen(true);
    setLoading(true);
    setError("");
    void listChurchEvents()
      .then(setEvents)
      .catch(() =>
        setError(
          tx("Veranstaltungen konnten nicht geladen werden. Bitte prüfe die Verbindung und versuche es erneut."),
        ),
      )
      .finally(() => setLoading(false));
  };
  const saveLink = () => {
    if (!pending || isCancelled(pending)) return;
    state.updatePresentation({
      eventId: pending.eventKey,
      eventLink: {
        eventKey: pending.eventKey,
        titleSnapshot: pending.titel,
        dateSnapshot: pending.start_datum,
        timeSnapshot: pending.start_uhrzeit,
        linkedAt: new Date().toISOString(),
      },
      date: pending.start_datum,
      serviceTime: pending.start_uhrzeit,
    });
    setLinked(pending);
    setOpen(false);
  };
  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
        if (root.current && !root.current.contains(event.target as Node))
          setOpen(false);
      },
      escape = (event: KeyboardEvent) => {
        if (event.key === "Escape") setOpen(false);
      };
    addEventListener("pointerdown", close);
    addEventListener("keydown", escape);
    return () => {
      removeEventListener("pointerdown", close);
      removeEventListener("keydown", escape);
    };
  }, [open]);
  useEffect(() => {
    if (eventPickerWasOpen.current && !open) eventTrigger.current?.focus();
    eventPickerWasOpen.current = open;
  }, [open]);
  useEffect(()=>{if(!open)return;setPickerNow(Date.now());const timer=setInterval(()=>setPickerNow(Date.now()),15000);return()=>clearInterval(timer)},[open]);
  const todayDate=new Date(pickerNow),today=todayDate.toLocaleDateString('sv-SE'),
    visible=currentChurchEvents(events,todayDate).filter(event=>
      (event.titel+' '+event.start_datum+' '+event.start_uhrzeit).toLowerCase().includes(query.toLowerCase()));
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowKey = tomorrow.toLocaleDateString("sv-SE"),
    group = (event: ChurchEvent) =>
      event.start_datum <= today
        ? tx("HEUTE")
        : event.start_datum === tomorrowKey
          ? tx("MORGEN")
          : tx("KOMMEND");
  const format = (event: ChurchEvent) =>
      formatEventDate(`${event.start_datum}T12:00:00`);
  return (
    <section
      className="presentation-event-header"
      ref={root}
      onClick={(event) => event.stopPropagation()}
    >
      {editing ? (
        <input
          className="presentation-title-input"
          autoFocus
          maxLength={500}
          value={draft}
          onChange={(event) => setDraft(event.target.value.slice(0, 500))}
          onBlur={saveTitle}
          onKeyDown={(event) => {
            if (event.key === "Enter") saveTitle();
            if (event.key === "Escape") {
              setDraft(state.title);
              setEditing(false);
            }
          }}
        />
      ) : (
        <button
          className="presentation-title-button"
          title={tx("Präsentationstitel bearbeiten · maximal 500 Zeichen")}
          onClick={() => setEditing(true)}
        >
          {state.title}
        </button>
      )}
      {state.presentationId&&<PresentationIdLine id={state.presentationId}/>}
      <PersonalNotesPanel noteKey={{userId:state.historyUserId||'local',presentationId:state.presentationId||'local'}} label={tx("Präsentationsnotizen")} presentation />
      <div className="event-link-row">
        <EventLinkStatus buttonRef={eventTrigger} link={state.eventLink} event={linked} onClick={() => (open ? setOpen(false) : showPicker())} />
        <button
          className="event-help-button help-dot"
          title={tx("Hilfe: Veranstaltungsverknüpfung")}
          onClick={() =>
            window.dispatchEvent(
              new CustomEvent("gottesdienstregie:open-help", {
                detail: "Veranstaltung verknüpfen",
              }),
            )
          }
        >
          ?
        </button>
      </div>
      {open && (
        <div className="event-picker">
          <header>
            <b>{tx("Veranstaltung verknüpfen")}</b>
            <button onClick={() => setOpen(false)}>
              <Icon name="close" />
            </button>
          </header>
          {linked && (
            <div className="linked-event-actions">
              <button
                onClick={() =>
                  alert(
                    tx("{value1}\n{value2} · {value3}–{value4} Uhr{value5}",{value1:(linked.titel),value2:(format(linked)),value3:(linked.start_uhrzeit),value4:(linked.ende_uhrzeit),value5:((isCancelled(linked)?tx("\n\nWARNUNG: Diese Veranstaltung fällt aus."):""))}),
                  )
                }
              >{tx("VERANSTALTUNG ANZEIGEN")}</button>
              <button
                onClick={() => {
                  state.updatePresentation({
                    eventId: "",
                    eventLink: undefined,
                  });
                  setLinked(null);
                  setPending(null);
                }}
              >{tx("VERKNÜPFUNG LÖSEN")}</button>
            </div>
          )}
          <label>
            <Icon name="search" />
            <input
              autoFocus
              placeholder={tx("Veranstaltung suchen")}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          {loading ? (
            <p className="event-loading">
              <span className="media-loading" /> {tx("Veranstaltungen werden geladen …")}</p>
          ) : error ? (
            <p className="error">{error}</p>
          ) : visible.length ? (
            <div className="event-results">
              {visible.map((event, index) => {
                const cancelled = isCancelled(event),
                  heading = group(event),
                  previous = index ? group(visible[index - 1]) : "";
                return (
                  <div key={event.eventKey}>
                    {heading !== previous && <b>{heading}</b>}
                    <button
                      className={`${cancelled ? "cancelled " : ""}${pending?.eventKey === event.eventKey ? "selected" : ""}`}
                      disabled={cancelled}
                      aria-disabled={cancelled}
                      title={
                        cancelled
                          ? tx("Diese Veranstaltung fällt aus und kann nicht mit einer Präsentation verknüpft werden.")
                          : ""
                      }
                      onClick={() => setPending(event)}
                    >
                      <strong>
                        {event.titel}
                        {cancelled && (
                          <em className="event-cancelled-label">{tx("Fällt aus!")}</em>
                        )}
                      </strong>
                      <small>
                        {format(event)} ·{" "}
                        {(event.ganztag?tx("Ganztägig"):tx("{value1} Uhr",{value1:String(event.start_uhrzeit)}))}
                      </small>
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="event-empty">{tx("Keine passende Veranstaltung gefunden.")}</p>
          )}
          <footer>
            <button type="button" onClick={() => setOpen(false)}>{tx("ABBRECHEN")}</button>
            <button
              className="primary"
              type="button"
              disabled={
                !pending ||
                isCancelled(pending) ||
                pending.eventKey === linked?.eventKey
              }
              onClick={saveLink}
            >{tx("ÄNDERUNG SPEICHERN")}</button>
          </footer>
        </div>
      )}
    </section>
  );
}

export function OrderOfService({
  canEdit,
  onTake,
}: {
  canEdit: boolean;
  onTake: (itemId: string, slideId: string) => void;
}) {
  const {t, language, tx, locale} = useI18n(),
    state = usePresentation(),
    items = state.items,
    selected = state.selectedItemId,
    live = state.liveItemId,
    audioTimeline = useMemo(() => deriveAudioTimeline(state.sections, items), [state.sections, items]);
  // The automatic warning slide only appears in the run list while a valid DWD warning exists.
  const weatherWarningsOn = useSyncExternalStore(subscribeWeatherWarningPresent,weatherWarningPresent);
  const theme = usePreferences((value) => value.theme),
    storedServiceShortcuts = usePreferences((value) => value.keyboardShortcuts),
    serviceShortcuts = useMemo(
      () => ({ ...defaultKeyboardShortcuts, ...storedServiceShortcuts }),
      [storedServiceShortcuts],
    );
  const [adding, setAdding] = useState<string | null>(null),
    [timeEditor, setTimeEditor] = useState(false),
    [renameTarget, setRenameTarget] = useState<ServiceItem | null>(null),
    [audioPanel, setAudioPanel] = useState<{
      targetType: "section" | "serviceItem";
      targetId: string;
      initialRadio?: boolean;
    } | null>(null),
    [audioMenu, setAudioMenu] = useState<{
      targetType: "section" | "serviceItem";
      targetId: string;
      x: number;
      y: number;
      configured: boolean;
    } | null>(null),
    [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({}),
    showTargets = usePreferences((value)=>value.showTargetTimes===true),
    liveStarts = useRef<Record<string, number>>({}),
    [collapsed, setCollapsed] = useState<Record<string, boolean>>(() => {
      try {
        return JSON.parse(
          localStorage.getItem("gottesdienstregie.section-collapse") ?? "{}",
        );
      } catch {
        return {};
      }
    });
  const contextIds = useRef<string[]>([]);
  const dragSuppressedUntil=useRef(0),[draggingId,setDraggingId]=useState('');
  const sensors=useSensors(useSensor(PointerSensor,{activationConstraint:{distance:6}}),useSensor(KeyboardSensor,{coordinateGetter:sortableKeyboardCoordinates}));
  useEffect(
    () =>
      localStorage.setItem(
        "gottesdienstregie.section-collapse",
        JSON.stringify(collapsed),
      ),
    [collapsed],
  );
  function end(e: DragEndEvent) {
    dragSuppressedUntil.current=Date.now()+350;setDraggingId('');
    const drop=e.over?.data.current?.serviceDrop as ServiceDropPosition|undefined;
    if(canEdit&&drop)state.reorder(String(e.active.id),drop.anchorId,drop.sectionId,drop.position);
  }
  function toggleSection(event: React.MouseEvent, sectionId: string) {
    event.preventDefault();
    event.stopPropagation();
    setCollapsed((value) => ({ ...value, [sectionId]: !value[sectionId] }));
  }
  function openTimes(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (canEdit) setTimeEditor(true);
  }
  function openAudio(
    event: React.MouseEvent<HTMLButtonElement>,
    targetType: "section" | "serviceItem",
    targetId: string,
    configured: boolean,
  ) {
    event.preventDefault();
    event.stopPropagation();
    if (!canEdit) return;
    void configured;
    const rect = event.currentTarget.getBoundingClientRect();
    setAudioMenu({
      targetType,
      targetId,
      x: Math.max(8, Math.min(rect.left, window.innerWidth - 250)),
      y: Math.min(rect.bottom + 3, window.innerHeight - 130),
      configured,
    });
  }
  async function execute(command: string) {
    const ids = contextIds.current,
      item = items.find((entry) => entry.id === ids[0]);
    if (!item) return;
    if (command === "cut") serviceItemCommands.cut(ids);
    else if (command === "copy") serviceItemCommands.copy(ids);
    else if (command === "paste") serviceItemCommands.paste(item.id);
    else if (command === "duplicate") serviceItemCommands.duplicate(ids);
    else if (command === "delete") {
      if (
        ids.length === 1 ||
        confirm(tx("{value1} Elemente wirklich löschen?",{value1:(ids.length)}))
      )
        serviceItemCommands.remove(ids);
    } else if (command === "hide") serviceItemCommands.hide(ids, true);
    else if (command === "show") serviceItemCommands.hide(ids, false);
    else if (command === "group") serviceItemCommands.group(ids);
    else if (command === "ungroup") serviceItemCommands.ungroup(ids);
    else if (command === "undo") serviceItemCommands.undo();
    else if (command === "redo") serviceItemCommands.redo();
    else if (command === "rename") setRenameTarget(item);
    else if (command === "link") serviceItemCommands.linked(item.id);
    else if (command.startsWith("link:"))
      serviceItemCommands.linked(item.id, command.slice(5));
    else if (command === "copy-image") {
      const slide = serviceItemCommands.slideFor(item.id);
      if (slide)
        await (window.desktop as any)?.slideExport?.copy(
          slideSvgDataUrl(slide),
        );
    } else if (command === "save-image") {
      const slide = serviceItemCommands.slideFor(item.id);
      if (slide)
        await (window.desktop as any)?.slideExport?.save(
          slideSvgDataUrl(slide),
          `${state.title}_${item.title}_Folie-${String(slide.order + 1).padStart(2, "0")}`,
          "png",
        );
    } else if (command === "on-air") {
      const slide = serviceItemCommands.slideFor(item.id);
      if (slide) onTake(item.id, slide.id);
    }
  }
  useEffect(
    () =>
      (window.desktop as any)?.serviceContext?.onCommand(
        (id: string) => void execute(id),
      ),
    [items, state.history.length, state.future.length],
  );
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        !canEdit ||
        target?.matches('input,textarea,select,[contenteditable="true"]')
      )
        return;
      const mod = event.ctrlKey || event.metaKey,
        ids = state.selectedServiceItemIds.length
          ? state.selectedServiceItemIds
          : [state.selectedItemId].filter(Boolean);
      if (!ids.length) return;
      if (mod && event.key.toLowerCase() === "x") {
        event.preventDefault();
        serviceItemCommands.cut(ids);
      } else if (mod && event.key.toLowerCase() === "c") {
        event.preventDefault();
        serviceItemCommands.copy(ids);
      } else if (mod && event.key.toLowerCase() === "v") {
        event.preventDefault();
        serviceItemCommands.paste(state.selectedItemId);
      } else if (mod && event.key.toLowerCase() === "d") {
        event.preventDefault();
        serviceItemCommands.duplicate(ids);
      } else if (
        matchesShortcut(event, serviceShortcuts.renameServiceItem) &&
        ids.length === 1
      ) {
        event.preventDefault();
        const item = items.find((entry) => entry.id === ids[0]);
        if (item) setRenameTarget(item);
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [
    canEdit,
    state.selectedItemId,
    state.selectedServiceItemIds,
    items,
    serviceShortcuts.renameServiceItem,
  ]);
  const plannedTimes=useMemo(()=>showTargets?targetTimes({date:state.date,serviceTime:state.serviceTime,sections:state.sections,items:state.items}):new Map<string,TargetTime>(),[showTargets,state.date,state.serviceTime,state.sections,state.items]);
  useEffect(()=>{if(!state.onAir){liveStarts.current={};return}if(state.liveItemId&&!liveStarts.current[state.liveItemId])liveStarts.current[state.liveItemId]=AppClock.now().getTime()},[state.onAir,state.liveItemId]);
  const targetFor=(id:string)=>{const planned=plannedTimes.get(id);if(!planned)return undefined;const actual=liveStarts.current[id],status=actual?targetStatus(planned.atMs,actual):undefined;return{label:formatClock(planned.atMs,locale),custom:planned.custom,estimated:planned.estimated,...(status?{status,late:formatDuration(Math.max(0,(actual-planned.atMs)/1000))}:{})}};
  function selectItem(
    event: React.MouseEvent | React.KeyboardEvent,
    item: ServiceItem,
  ) {
    if(state.onAir&&state.mode==='preview'&&'detail' in event&&event.detail===1&&markSermonBoundary(item))return;
    // Proclaim: a single click only jumps to the element; the old behaviour (show its first slide at once) is a setting.
    if("shiftKey" in event&&event.shiftKey&&state.selectedItemId&&state.selectedItemId!==item.id){
      const order=state.sections.slice().sort((a,b)=>a.order-b.order).flatMap(section=>state.items.filter(entry=>entry.sectionId===section.id&&!isSermonRecordingMarker(entry)).sort((a,b)=>a.order-b.order)),from=order.findIndex(entry=>entry.id===state.selectedItemId),to=order.findIndex(entry=>entry.id===item.id);
      if(from>=0&&to>=0){state.selectServiceItems(order.slice(Math.min(from,to),Math.max(from,to)+1).map(entry=>entry.id),item.id);return}
    }
    if ("ctrlKey" in event && (event.ctrlKey || event.metaKey)) {
      const next = state.selectedServiceItemIds.includes(item.id)
        ? state.selectedServiceItemIds.filter((id) => id !== item.id)
        : [...state.selectedServiceItemIds, item.id];
      state.selectServiceItems(next, item.id);
      return;
    }
    state.select(item.id);
  }
  function openContext(event: React.MouseEvent, item: ServiceItem) {
    event.preventDefault();
    event.stopPropagation();
    if (!canEdit) return;
    const current =
      state.selectedServiceItemIds.includes(item.id) &&
      state.selectedServiceItemIds.length
        ? state.selectedServiceItemIds
        : [item.id];
    if (!state.selectedServiceItemIds.includes(item.id))
      state.selectServiceItems(current, item.id);
    contextIds.current = current;
    const multiple = current.length > 1,
      selectedItems = items.filter((entry) => current.includes(entry.id)),
      sameSection =
        new Set(selectedItems.map((entry) => entry.sectionId)).size === 1,
      allHidden = selectedItems.every((entry) => !entry.enabled),
      hasGroup = selectedItems.some((entry) => entry.groupId),
      visual =
        ![
          "video",
          "audio",
          "videoInput",
          "stageMessage",
          "quickScreen",
        ].includes(item.type) && !item.audioStopCue,
      linkable = [
        "content",
        "image",
        "song",
        "bible",
        "announcement",
        "slideshow",
      ].includes(item.type),
      sep = { type: "separator" as const };
    const entries: any[] = [];
    // Sermon markers are cue points: they can only be removed (moving works by dragging).
    if (!multiple && isSermonRecordingMarker(item)) {
      void (window.desktop as any)?.serviceContext?.open({ x: event.clientX, y: event.clientY }, [{ id: "delete", label: tx("Löschen") }], theme);
      return;
    }
    if (multiple)
      entries.push(
        { label: tx("{value1} ELEMENTE AUSGEWÄHLT",{value1:String(current.length)}), enabled: false },
        sep,
      );
    entries.push(
      { id: "cut", label: tx("Ausschneiden"), accelerator: "CmdOrCtrl+X" },
      { id: "copy", label: tx("Kopieren"), accelerator: "CmdOrCtrl+C" },
      {
        id: "paste",
        label: tx("Einfügen"),
        accelerator: "CmdOrCtrl+V",
        enabled: serviceItemCommands.canPaste(),
      },
      {
        id: "duplicate",
        label: (multiple?tx("{value1} Elemente duplizieren",{value1:String(current.length)}):tx("Duplizieren")),
        accelerator: "CmdOrCtrl+D",
      },
      {
        id: "delete",
        label: (multiple?tx("{value1} Elemente löschen",{value1:String(current.length)}):tx("Löschen")),
      },
      sep,
    );
    if (!multiple && linkable) {
      entries.push(
        { id: "link", label: tx("Verknüpftes Element erstellen") },
        {
          label: tx("Verknüpftes Element in"),
          submenu: state.sections
            .filter((section) => section.id !== item.sectionId && canPlaceItem(item, section))
            .map((section) => ({
              id: `link:${section.id}`,
              label: operatorSectionTitle(section),
            })),
        },
        sep,
      );
    }
    entries.push(
      {
        id: hasGroup ? "ungroup" : "group",
        label: (hasGroup?tx("Gruppierung aufheben"):tx("Gruppieren")),
        enabled: hasGroup || (multiple && sameSection),
      },
      {
        id: allHidden ? "show" : "hide",
        label: (allHidden?tx("Einblenden"):tx("Ausblenden")),
      },
      sep,
      {
        id: "undo",
        label: (state.history.length?tx("Rückgängig: Präsentation bearbeiten"):tx("Rückgängig")),
        accelerator: "CmdOrCtrl+Z",
        enabled: state.history.length > 0,
      },
      {
        id: "redo",
        label: (state.future.length?tx("Wiederholen: Präsentation bearbeiten"):tx("Wiederholen")),
        accelerator: /Mac|iPhone|iPad/.test(navigator.platform)
          ? "Cmd+Shift+Z"
          : "Ctrl+Y",
        enabled: state.future.length > 0,
      },
    );
    if (!multiple) {
      entries.push(sep, {
        id: "rename",
        label: tx("Element umbenennen …"),
        accelerator: "CmdOrCtrl+R",
      });
      if (visual)
        entries.push(
          { id: "copy-image", label: tx("Als Bild kopieren") },
          { id: "save-image", label: tx("Als Bild speichern …") },
        );
      entries.push(sep, {
        id: "on-air",
        label: tx("Mit dieser Folie ON AIR gehen"),
      });
    }
    void (window.desktop as any)?.serviceContext?.open(
      { x: event.clientX, y: event.clientY },
      entries,
      theme,
    );
  }
  const audioTarget =
      audioPanel?.targetType === "section"
        ? state.sections.find((section) => section.id === audioPanel.targetId)
        : items.find((item) => item.id === audioPanel?.targetId),
    audioConfig = audioTarget?.backgroundAudio;
  return (
    <aside
      className="service"
      onClickCapture={event=>{if(draggingId||Date.now()<dragSuppressedUntil.current){event.preventDefault();event.stopPropagation()}}}
      onDoubleClickCapture={event=>{if(draggingId||Date.now()<dragSuppressedUntil.current){event.preventDefault();event.stopPropagation()}}}
      onClick={() => {
        setAudioMenu(null);
        setTimeEditor(false);
      }}
    >
      <PresentationEventHeader />
      <header>
        <b>{t("orderOfService")}</b>
        <button type="button" className={`icon-button target-times-toggle ${showTargets?"active":""}`} aria-pressed={showTargets} title={showTargets?tx("Zielzeiten ausblenden"):tx("Zielzeiten anzeigen")} onClick={()=>usePreferences.getState().setShowTargetTimes(!showTargets)}><Icon name="schedule"/></button>
        <button
          className="icon-button"
          disabled={!canEdit}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            setAdding((value) => (value ? null : "service"));
          }}
          title={t(canEdit ? "addItem" : "noEditPermission")}
        >
          <Icon name="add" />
        </button>
        {adding && canEdit && (
          <AddPopover
            targetSectionId={adding}
            close={() => setAdding(null)}
          />
        )}
      </header>
      <div className="service-list">
        <DndContext sensors={sensors} collisionDetection={serviceDropCollision} onDragStart={event=>{setDraggingId(String(event.active.id));dragSuppressedUntil.current=Infinity}} onDragCancel={()=>{setDraggingId('');dragSuppressedUntil.current=Date.now()+350}} onDragEnd={end}>
          <SortableContext
            items={items.map((item) => item.id)}
            strategy={verticalListSortingStrategy}
          >
            {state.sections.map((section) => {
              const sectionItems = items
                  .filter((item) => item.sectionId === section.id && (weatherWarningsOn || !isWeatherWarningSystemItem(item)))
                  .sort((a, b) => a.order - b.order),
                duration = sectionItems.reduce(
                  (sum, item) => sum + itemDurationSeconds(item),
                  0,
                ),
                isCollapsed = collapsed[section.id] === true,
                audio = section.backgroundAudio,
                missing = audio?.tracks.some(
                  (track) => track.status === "missing",
                );
              return (
                <section className="service-section" key={section.id}>
                  <div className="section-label">
                    <button
                      className="section-collapse"
                      type="button"
                      title={
                        isCollapsed
                          ? tx("Abschnitt aufklappen")
                          : tx("Abschnitt einklappen")
                      }
                      onClick={(event) => toggleSection(event, section.id)}
                    >
                      <Icon
                        name={isCollapsed ? "arrow_right" : "arrow_drop_down"}
                      />
                    </button>
                    <button
                      className="section-title"
                      type="button"
                      onClick={(event) => toggleSection(event, section.id)}
                      onDoubleClick={(event)=>{event.preventDefault();event.stopPropagation();const first=sectionItems.find(item=>item.enabled&&!item.disabled)?.slides.find(slide=>slide.enabled);const owner=first&&sectionItems.find(item=>item.slides.some(slide=>slide.id===first.id));if(state.onAir&&owner&&first)state.goLive(owner.id,first.id)}}
                    >
                      {operatorSectionTitle(section)}
                    </button>
                    <div className="section-actions">
                      <button
                        className={`audio-header-button ${audio?.tracks.length ? "configured" : ""} ${audio?.muted ? "muted" : ""} ${missing ? "missing" : ""} ${section.audioStopCue?'audio-stop-cue':''}`}
                        title={
                          (missing?tx("Audio konnte nicht vorbereitet werden"):(audio?.tracks.length?tx("{value1} Titel · Background Audio",{value1:String(audio.tracks.length)}):tx("Background Audio hinzufügen")))
                        }
                        onClick={(event) =>
                          openAudio(
                            event,
                            "section",
                            section.id,
                            Boolean(audio?.tracks.length),
                          )
                        }
                      >
                        <Icon
                          name={
                            section.audioStopCue
                              ? "speaker_notes_off"
                              : missing
                              ? "warning"
                              : audio?.muted
                                ? "volume_off"
                                : "volume_up"
                          }
                        />
                        {!!audio?.tracks.length&&<small className="audio-track-count">{audio.tracks.length}</small>}
                      </button>
                      {section.id === "service" ? (
                        <div className="service-time-host">
                          <button
                            className="service-time-control"
                            type="button"
                            disabled={!canEdit}
                            onClick={openTimes}
                          >
                            <Icon name="schedule" />
                            <span>{formatServiceTime(state.serviceTime,tx)}{state.extraServiceTimes?.length?` · ${state.extraServiceTimes.join(' · ')}`:''}</span>
                          </button>
                          {timeEditor && (
                            <ServiceTimePopover
                              time={state.serviceTime}
                              onCancel={() => setTimeEditor(false)}
                              onSave={(serviceTime) => {
                                state.updatePresentation({ serviceTime });
                                setTimeEditor(false);
                              }}
                            />
                          )}
                        </div>
                      ) : (
                        <output>{formatDuration(duration)}</output>
                      )}
                    </div>
                  </div>
                  {isCollapsed&&<ServiceDropTarget sectionId={section.id} disabled={!canEdit||!draggingId||!canInsertItem(items.find(item=>item.id===draggingId)!,section)}><span className="service-section-drop-label">{(draggingId?tx("Hier am Abschnittsende einfügen"):tx("{value1} Elemente",{value1:String(sectionItems.length)}))}</span></ServiceDropTarget>}
                  {!isCollapsed &&
                    sectionItems.map((item, itemIndex) => {
                      const group=item.groupId,startsGroup=Boolean(group)&&sectionItems[itemIndex-1]?.groupId!==group,members=group?sectionItems.filter(entry=>entry.groupId===group):[];
                      const groupOpen=!group||!collapsedGroups[group]||members.some(entry=>entry.id===live||entry.id===selected);
                      return <Fragment key={item.id}>
                      {startsGroup&&group&&<ServiceGroupHeader title={String(item.metadata.groupTitle??'')||tx('Gruppe')} count={members.length} seconds={members.reduce((sum,entry)=>sum+itemDurationSeconds(entry),0)} open={groupOpen} loop={item.metadata.groupLoop===true} canEdit={canEdit} selected={members.every(entry=>state.selectedServiceItemIds.includes(entry.id))}
                        onToggle={()=>setCollapsedGroups(value=>({...value,[group]:groupOpen}))}
                        onSelect={()=>state.selectServiceItems(members.map(entry=>entry.id),members[0].id)}
                        onRename={title=>state.renameGroup(group,title)}
                        onLoop={value=>state.setGroupLoop(group,value)}/>}
                      {groupOpen&&<div className={`service-drop-row ${item.groupId?"in-group":""}`} key={item.id}>
                      <ServiceDropTarget row sectionId={section.id} anchorId={item.id} position="before" disabled={!canEdit||!draggingId||draggingId===item.id||isSystemLoopItem(item)||!canInsertItem(items.find(entry=>entry.id===draggingId)!,section)}/>
                      <ServiceDropTarget row sectionId={section.id} anchorId={item.id} position="after" disabled={!canEdit||!draggingId||draggingId===item.id||!canInsertItem(items.find(entry=>entry.id===draggingId)!,section)}/>
                      <SortableItem
                        key={item.id}
                        item={item}
                        active={
                          state.selectedServiceItemIds.includes(item.id) ||
                          selected === item.id
                        }
                        live={live === item.id}
                        canEdit={canEdit}
                        audioTimeline={audioTimeline[item.id]}
                        target={showTargets?targetFor(item.id):undefined}
                        onSelect={(event) => selectItem(event, item)}
                        onTake={()=>{if(markSermonBoundary(item))return;const first=item.slides.find(slide=>slide.enabled);if(state.onAir&&first)state.goLive(item.id,first.id)}}
                        onAudio={(event) =>
                          openAudio(
                            event,
                            "serviceItem",
                            item.id,
                            Boolean(item.backgroundAudio?.tracks.length),
                          )
                        }
                        onContext={(event) => openContext(event, item)}
                      />
                      </div>}
                      </Fragment>;
                    })}
                  {!isCollapsed&&<ServiceDropTarget sectionId={section.id} disabled={!canEdit||!draggingId||!canInsertItem(items.find(item=>item.id===draggingId)!,section)}>{sectionItems.length===0&&<span className="service-section-drop-label">{draggingId?tx("Hier einfügen"):tx("Leerer Abschnitt")}</span>}</ServiceDropTarget>}
                </section>
              );
            })}
          </SortableContext>
        </DndContext>
      </div>
      {audioMenu && (
        audioMenu.configured && (audioMenu.targetType==='section'?state.sections.find(s=>s.id===audioMenu.targetId)?.backgroundAudio:items.find(i=>i.id===audioMenu.targetId)?.backgroundAudio) ? <AssignedAudioPopover position={{x:audioMenu.x,y:audioMenu.y}} config={(audioMenu.targetType==='section'?state.sections.find(s=>s.id===audioMenu.targetId)?.backgroundAudio:items.find(i=>i.id===audioMenu.targetId)?.backgroundAudio)!} onClose={()=>setAudioMenu(null)} onChange={value=>{audioMenu.targetType==='section'?state.updateSectionAudio(audioMenu.targetId,value):state.updateItemAudio(audioMenu.targetId,value)}} onAdd={()=>{setAudioPanel({targetType:audioMenu.targetType,targetId:audioMenu.targetId});setAudioMenu(null)}}/> :
        <div
          className="audio-context-menu"
          style={{ left: audioMenu.x, top: audioMenu.y }}
          onClick={(event) => event.stopPropagation()}
        >
          <button
            onClick={() => {
              void (window.desktop as any)?.mediaWindow?.open(
                "select",
                "audio",
                audioMenu.targetType,
                audioMenu.targetId,
              );
              setAudioMenu(null);
            }}
          >
            <Icon name="audio_file" /> {tx("AUDIO DURCHSUCHEN")}</button>
          <button
            onClick={() => {
              void (window.desktop as any)?.mediaWindow?.open(
                "select",
                "audio",
                audioMenu.targetType,
                audioMenu.targetId,
              );
              setAudioMenu(null);
            }}
          >
            <Icon name="upload_file" /> {tx("IMPORTIEREN …")}</button>
          <button
            onClick={() => {
              setAudioPanel({targetType:audioMenu.targetType,targetId:audioMenu.targetId,initialRadio:true});
              setAudioMenu(null);
            }}
          >
            <Icon name="radio" /> {tx("Radiosender")}</button>
          {(audioMenu.targetType === "serviceItem" || audioMenu.targetType === "section") && (
            <button
              className="separator"
              onClick={() => {
                if(audioMenu.targetType==='section')state.toggleSectionAudioStopCue(audioMenu.targetId);else state.toggleAudioStopCue(audioMenu.targetId);
                setAudioMenu(null);
              }}
            >
              <Icon name="speaker_notes_off" />{" "}
              {(audioMenu.targetType==='section'?state.sections.find(section=>section.id===audioMenu.targetId)?.audioStopCue:items.find((item) => item.id === audioMenu.targetId)?.audioStopCue)
                ? backgroundAudioLabel('removeStop',language,tx)
                : backgroundAudioLabel('stop',language,tx)}
            </button>
          )}
        </div>
      )}
      {audioPanel && audioTarget && (
        <BackgroundAudioPanel
          title={audioPanel?.targetType==='section'?operatorSectionTitle(audioTarget):audioTarget.title}
          targetType={audioPanel.targetType}
          targetId={audioPanel.targetId}
          initialRadio={audioPanel.initialRadio}
          value={audioConfig}
          onChange={(value) =>
            audioPanel.targetType === "section"
              ? state.updateSectionAudio(audioPanel.targetId, value)
              : state.updateItemAudio(audioPanel.targetId, value)
          }
          onClose={() => setAudioPanel(null)}
        />
      )}{" "}
      {renameTarget && (
        <ServiceItemRenameDialog
          item={renameTarget}
          close={() => setRenameTarget(null)}
        />
      )}
    </aside>
  );
}

function LazyThumbnail({ slide }: { slide: Slide }) {
  const ref = useRef<HTMLDivElement>(null),
    [visible, setVisible] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "360px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className="lazy-thumbnail">
      {visible && <SlideRenderer slide={slide} mode="thumbnail" />}
    </div>
  );
}

function CanvasEditor({ slide, canEdit }: { slide: Slide; canEdit: boolean }) {
  const {tx}=useI18n();
  const state = usePresentation(),
    frame = useRef<HTMLDivElement>(null),
    drag = useRef<{
      id: string;
      kind: "move" | "resize";
      x: number;
      y: number;
      startX: number;
      startY: number;
      startW: number;
      startH: number;
    } | null>(null),
    [shapeMenu, setShapeMenu] = useState(false),
    elementContextId = useRef<string | null>(null),
    elementClipboard = useRef<SlideElement[]>([]),
    theme = usePreferences((value) => value.theme);
  useEffect(() => {
    const move = (event: PointerEvent) => {
      if(modalBlocksCanvas()){drag.current=null;return}
      const active = drag.current,
        rect = frame.current?.getBoundingClientRect();
      if (!active || !rect) return;
      const dx = ((event.clientX - active.x) / rect.width) * 1920,
        dy = ((event.clientY - active.y) / rect.height) * 1080;
      if (active.kind === "move")
        state.updateElement(active.id, {
          x: Math.max(0, Math.min(1920 - active.startW, active.startX + dx)),
          y: Math.max(0, Math.min(1080 - active.startH, active.startY + dy)),
        });
      else
        state.updateElement(active.id, {
          width: Math.max(
            32,
            Math.min(1920 - active.startX, active.startW + dx),
          ),
          height: Math.max(
            20,
            Math.min(1080 - active.startY, active.startH + dy),
          ),
        });
    };
    const up = () => {
      drag.current = null;
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    return () => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
    };
  }, []);
  function begin(
    event: React.PointerEvent,
    id: string,
    kind: "move" | "resize",
  ) {
    if (!canEdit||modalBlocksCanvas()) return;
    event.preventDefault();
    event.stopPropagation();
    const element = slide.elements.find((entry) => entry.id === id);
    if (!element || element.locked) return;
    state.selectElements(
      event.shiftKey ? [...new Set([...state.selectedElementIds, id])] : [id],
    );
    drag.current = {
      id,
      kind,
      x: event.clientX,
      y: event.clientY,
      startX: element.x,
      startY: element.y,
      startW: element.width,
      startH: element.height,
    };
  }
  const tool: { type: ElementType; icon: string; label: string }[] = [
    { type: "text", icon: "text_fields", label: tx("Text") },
    { type: "image", icon: "image", label: tx("Bild") },
    { type: "line", icon: "horizontal_rule", label: tx("Linie") },
    { type: "video", icon: "movie", label: tx("Video") },
    { type: "qr", icon: "qr_code_2", label: tx("QR-Code") },
  ];
  const shapes = [
    ["rectangle", "Rechteck", "rectangle"],
    ["rounded", "Abgerundet", "rounded_corner"],
    ["ellipse", "Kreis / Ellipse", "circle"],
    ["triangle", "Dreieck", "change_history"],
    ["diamond", "Raute", "diamond"],
    ["pentagon", "Fünfeck", "pentagon"],
    ["hexagon", "Sechseck", "hexagon"],
    ["octagon", "Achteck", "stop"],
    ["star", "Stern", "star"],
    ["burst", "Strahlenform", "brightness_7"],
    ["arrow", "Pfeil", "arrow_right_alt"],
    ["chevron", "Chevron", "chevron_right"],
    ["speech", "Sprechblase", "chat_bubble"],
    ["cross", "Kreuz", "add"],
    ["parallelogram", "Parallelogramm", "view_week"],
    ["trapezoid", "Trapez", "details"],
    ["heart", "Herz", "favorite"],
    ["lightning", "Blitz", "bolt"],
    ["shield", "Schild", "shield"],
    ["cloud", "Wolke", "cloud"],
    ["home", "Haus", "home"],
    ["moon", "Halbmond", "dark_mode"],
  ] as const;
  function addShape(kind: (typeof shapes)[number][0], name: string) {
    state.addShape(kind, name);
    setShapeMenu(false);
  }
  useEffect(() => {
    const unsubscribe = (window.desktop as any)?.serviceContext?.onCommand?.(
      (command: string) => {
        if (!command.startsWith("element:")) return;
        const id = elementContextId.current;
        if (!id) return;
        const selected = slide.elements.find((element) => element.id === id);
        if (!selected && command !== "element:paste") return;
        if (command === "element:cut" && selected) {
          elementClipboard.current = [structuredClone(selected)];
          state.removeElement(id);
        } else if (command === "element:copy" && selected) {
          elementClipboard.current = [structuredClone(selected)];
        } else if (command === "element:paste") {
          state.pasteElements(elementClipboard.current);
        } else if (command === "element:duplicate" && selected) {
          state.duplicateElements([id]);
        } else if (command === "element:delete" && selected) {
          state.removeElement(id);
        } else if (command === "element:undo") state.undo();
        else if (command === "element:redo") state.redo();
        else if (command === "element:move-scale") state.selectElements([id]);
        else if (command === "element:reset-mask" && selected) {
          state.updateElement(id, {
            properties: {
              ...selected.properties,
              mask: "none",
              crop: "",
              fit: "cover",
              zoom: 1,
            },
          });
        } else if (command === "element:forward") state.moveElementLayer(id, 1);
        else if (command === "element:backward") state.moveElementLayer(id, -1);
        else if (command === "element:front") state.moveElementToFront(id);
        else if (command === "element:back") state.moveElementToBack(id);
        else if (command === "element:text") state.addElement("text");
        else if (command === "element:all-slides")
          state.showElementOnAllSlides(id);
      },
    );
    return typeof unsubscribe === "function" ? unsubscribe : undefined;
  }, [slide.elements, state, slide.id]);
  function openElementContext(event: React.MouseEvent, element: SlideElement) {
    event.preventDefault();
    event.stopPropagation();
    if (!canEdit) return;
    state.selectElements([element.id]);
    elementContextId.current = element.id;
    const isImage = element.type === "image" || element.type === "video";
    const entries = [
      { id: "element:cut", label: tx("Ausschneiden"), accelerator: "CmdOrCtrl+X" },
      { id: "element:copy", label: tx("Kopieren"), accelerator: "CmdOrCtrl+C" },
      {
        id: "element:paste",
        label: tx("Einfügen"),
        accelerator: "CmdOrCtrl+V",
        enabled: elementClipboard.current.length > 0,
      },
      { id: "element:duplicate", label: tx("Duplizieren"), accelerator: "CmdOrCtrl+D" },
      { id: "element:delete", label: tx("Löschen") },
      { type: "separator" as const },
      { id: "element:undo", label: tx("Rückgängig"), accelerator: "CmdOrCtrl+Z", enabled: state.history.length > 0 },
      { id: "element:redo", label: tx("Wiederholen"), accelerator: /Mac|iPhone|iPad/.test(navigator.platform) ? "Cmd+Shift+Z" : "Ctrl+Y", enabled: state.future.length > 0 },
      { type: "separator" as const },
      { id: "element:move-scale", label: tx("Verschieben und skalieren") },
      ...(isImage ? [{ id: "element:reset-mask", label: tx("Maske zurücksetzen") }] : []),
      { type: "separator" as const },
      { id: "element:forward", label: tx("Eine Ebene nach vorn") },
      { id: "element:backward", label: tx("Eine Ebene nach hinten") },
      { id: "element:front", label: tx("Ganz nach vorn") },
      { id: "element:back", label: tx("Ganz nach hinten") },
      { type: "separator" as const },
      { id: "element:text", label: tx("Textfeld hinzufügen") },
      { id: "element:all-slides", label: tx("Auf allen Folien anzeigen"), enabled: (state.items.find((item) => item.slides.some((entry) => entry.id === slide.id))?.slides.length ?? 0) > 1 },
    ];
    void (window.desktop as any)?.serviceContext?.open(
      { x: event.clientX, y: event.clientY },
      entries,
      theme,
    );
  }
  return (
    <div className="editor-shell">
      <div className="canvas-tools">
        {tool.slice(0, 2).map((entry) => (
          <button
            disabled={!canEdit}
            key={entry.type}
            title={tx("{value1} hinzufügen",{value1:String(entry.label)})}
            onClick={() => state.addElement(entry.type)}
          >
            <Icon name={entry.icon} />
            <span>{entry.label}</span>
          </button>
        ))}
        <span className="shape-tool-host">
          <button
            disabled={!canEdit}
            className={shapeMenu ? "active" : ""}
            title={tx("2D-Objekt hinzufügen")}
            onClick={() => setShapeMenu((value) => !value)}
          >
            <Icon name="category" />
            <span>{tx("2D-OBJEKT")}</span>
            <Icon name="arrow_drop_down" />
          </button>
          {shapeMenu && (
            <div className="shape-palette">
              {shapes.map(([kind, name, icon]) => (
                <button key={kind} onClick={() => addShape(kind, name)}>
                  <Icon name={icon} />
                  <span>{tx(name)}</span>
                </button>
              ))}
            </div>
          )}
        </span>
        {tool.slice(2).map((entry) => (
          <button
            disabled={!canEdit}
            key={entry.type}
            title={tx("{value1} hinzufügen",{value1:String(entry.label)})}
            onClick={() => state.addElement(entry.type)}
          >
            <Icon name={entry.icon} />
            <span>{entry.label}</span>
          </button>
        ))}
        <i />
        <button
          disabled={!state.selectedElementIds.length}
          onClick={state.removeElements}
          title={tx("Auswahl löschen")}
        >
          <Icon name="delete" />
        </button>
      </div>
      <div className="canvas-stage">
        <div
          className="canvas-wrap canvas-editor"
          ref={frame}
          onPointerDown={() => {
            setShapeMenu(false);
            state.selectElements([]);
          }}
        >
          <SlideRenderer slide={slide} mode="editor" />
          {slide.elements
            .filter((element) => element.visible)
            .map((element) => {
              const selected = state.selectedElementIds.includes(element.id);
              return (
                <div
                  key={element.id}
                  className={`element-hit ${selected ? "selected" : ""} ${element.locked ? "locked" : ""}`}
                  style={{
                    left: `${element.x / 19.2}%`,
                    top: `${element.y / 10.8}%`,
                    width: `${element.width / 19.2}%`,
                    height: `${element.height / 10.8}%`,
                    zIndex: 100 + element.zIndex,
                    transform: `rotate(${element.rotation}deg)`,
                  }}
                  onPointerDown={(event) => begin(event, element.id, "move")}
                  onContextMenu={(event) => openElementContext(event, element)}
                >
                  {selected && !element.locked && (
                    <i
                      className="resize-handle"
                      onPointerDown={(event) =>
                        begin(event, element.id, "resize")
                      }
                    />
                  )}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}

function Workspace({
  canEdit,
  quick = null,
}: {
  canEdit: boolean;
  quick?: QuickScreenConfig | null;
}) {
  const { t ,tx} = useI18n();
  const state = usePresentation();
  const audioTimeline = useMemo(() => deriveAudioTimeline(state.sections, state.items), [state.sections, state.items]);
  const itemId =
      state.mode === "preview" ? state.previewItemId : state.selectedItemId,
    slideId =
      state.mode === "preview" ? state.previewSlideId : state.selectedSlideId;
  const item =
    state.items.find((entry) => entry.id === itemId) ?? state.items[0];
  const slide =
    item?.slides.find((entry) => entry.id === slideId) ?? item?.slides[0];
  if (!slide)
    return <section className="workspace empty">{t("noSlides")}</section>;
  if (state.mode === "preview")
    return (
      <section
        className={`workspace preview-workspace ${state.previewLayout === "grid" ? "preview-grid" : ""}`}
        style={{ "--grid-size": `${state.gridSize}px` } as React.CSSProperties}
      >
        <div className="preview-toolbar">
          <div>
            <button
              className={state.previewLayout === "single" ? "active" : ""}
              onClick={() => state.setPreviewLayout("single")}
            >
              {t("singleView")}
            </button>
            <button
              className={state.previewLayout === "grid" ? "active" : ""}
              onClick={() => state.setPreviewLayout("grid")}
            >
              {t("slideOverview")}
            </button>
          </div>
          <label>
            MAIN{" "}
            <select aria-label="MAIN">
              <option>MAIN</option>
            </select>
          </label>
          <label className="thumbnail-size">
            <span>{t("previewSize")}</span>
            <Icon name="zoom_out" />
            <input
              type="range"
              min="160"
              max="440"
              step="40"
              list="thumbnail-steps"
              value={state.gridSize}
              onChange={(event) =>
                state.setGridSize(Number(event.target.value))
              }
            />
            <datalist id="thumbnail-steps">
              {[160, 200, 240, 280, 320, 360, 400, 440].map((value) => (
                <option key={value} value={value} />
              ))}
            </datalist>
            <Icon name="zoom_in" />
          </label>
        </div>
        {state.previewLayout === "single" ? (
          <div className="preview-single">
            <div className="canvas-wrap">
              <SlideRenderer slide={slide} mode="preview" />
            </div>
          </div>
        ) : (
          <div className="preview-scroll">
            {state.sections.map((section) => {
              const entries = state.items.filter(
                (entry) => entry.sectionId === section.id,
              );
              return entries.length ? (
                <div className="preview-section" key={section.id}>
                  <h2>{operatorSectionTitle(section)}</h2>
                  {entries.map((entry) => (
                    <div className="grid-item" key={entry.id}>
                      <h3>{entry.title}</h3>
                      <div className="grid-slides">
                        {entry.slides.map((current, index) => {
                          const preview =
                              current.id === state.previewSlideId &&
                              entry.id === state.previewItemId,
                            live =
                              state.onAir &&
                              current.id === state.liveSlideId &&
                              entry.id === state.liveItemId,
                            canTakeLive =
                              entry.enabled &&
                              !entry.disabled &&
                              current.enabled;
                          return (
                            <div
                              key={current.id}
                              className={`grid-slide ${preview ? "selected" : ""} ${live ? "live-slide" : ""} ${!canTakeLive ? "disabled-slide" : ""}`}
                              title={(audioTimeline[entry.id]?tx("{value1} · Start: {value2}",{value1:String((audioTimeline[entry.id].state === "stops"?tx("Background Audio endet"):tx("Background Audio läuft"))),value2:String(audioTimeline[entry.id].sourceTitle)}):undefined)}
                            >
                              <button
                                className="thumbnail-hit"
                                onClick={() =>
                                  state.onAir
                                    ? canTakeLive &&
                                      state.goLive(entry.id, current.id)
                                    : state.selectPreview(entry.id, current.id)
                                }
                                aria-label={`${entry.title}, ${t("slide")} ${index + 1}`}
                              >
                                <LazyThumbnail slide={current} />
                              </button>
                              <span className="thumbnail-number">
                                {index + 1}
                              </span>
                              {live && <b className="slide-live-badge">LIVE</b>}
                              <div className="thumbnail-actions">
                                <button
                                  onClick={() =>
                                    state.selectPreview(entry.id, current.id)
                                  }
                                >
                                  {t("preview")}
                                </button>
                                <button
                                  disabled={!canEdit}
                                  onClick={() => {
                                    state.select(entry.id, current.id);
                                    state.setMode("edit");
                                  }}
                                >
                                  {t("edit")}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : null;
            })}
          </div>
        )}
      </section>
    );
  return (
    <section className="workspace editor-workspace">
      <CanvasEditor slide={slide} canEdit={canEdit} />
    </section>
  );
}

function Inspector({ canEdit }: { canEdit: boolean }) {
  const {t, tx} = useI18n(),
    state = usePresentation(),
    showTargetTimes = usePreferences((value)=>value.showTargetTimes===true),
    [tab, setTab] = useState<"properties" | "layers">("properties"),
    item = state.items.find((entry) => entry.id === state.selectedItemId),
    slide = item?.slides.find((entry) => entry.id === state.selectedSlideId),
    selectedElement = slide?.elements.find((element) =>
      state.selectedElementIds.includes(element.id),
    );
  if (!slide)
    return (
      <aside className="inspector">
        <header>
          <b>{t("properties")}</b>
        </header>
      </aside>
    );
  return (
    <aside className="inspector">
      <header>
        <button
          className={tab === "properties" ? "active" : ""}
          onClick={() => setTab("properties")}
        >
          <b>{t("properties")}</b>
        </button>
        <button
          className={tab === "layers" ? "active" : ""}
          onClick={() => setTab("layers")}
        >
          {t("layers")}
        </button>
      </header>
      {tab === "properties" ? (
        <div className="fields">
          <MultiItemStylePanel canEdit={canEdit}/>
          {item && (
            <>
              <label>{tx("Elementname")}<input
                  disabled={!canEdit}
                  value={item.title}
                  onChange={(e) =>
                    state.updateItem(item.id, { title: e.target.value })
                  }
                />
              </label>
              {showTargetTimes&&!isSystemLoopItem(item)&&<label>{tx("Zielzeit (geplanter Beginn)")}<input type="time" disabled={!canEdit} value={typeof item.metadata.targetStart==='string'?item.metadata.targetStart:''} onChange={(e)=>{const {targetStart:_old,...rest}=item.metadata;state.updateItem(item.id,{metadata:e.target.value?{...rest,targetStart:e.target.value}:rest})}}/><small>{tx("Leer lassen, dann wird die Zeit aus den Dauern davor berechnet.")}</small></label>}
              <label>{tx("Abschnitt")}<select
                  disabled={!canEdit}
                  value={item.sectionId}
                  onChange={(e) =>
                    state.moveItemToSection(item.id, e.target.value)
                  }
                >
                  {state.sections.map((section) => (
                    <option key={section.id} value={section.id}>
                      {operatorSectionTitle(section)}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          {selectedElement ? (
            <>
              <h4>{selectedElement.name}</h4>
              {selectedElement.type === "text" && (
                <label>
                  {t("text")}
                  <textarea
                    disabled={!canEdit}
                    rows={6}
                    value={String(selectedElement.properties.text ?? "")}
                    onChange={(e) =>
                      state.updateElement(selectedElement.id, {
                        properties: {
                          ...selectedElement.properties,
                          text: e.target.value,
                        },
                      })
                    }
                  />
                </label>
              )}
              <div className="field-grid">
                <label>{tx("X")}<input
                    type="number"
                    value={Math.round(selectedElement.x)}
                    onChange={(e) =>
                      state.updateElement(selectedElement.id, {
                        x: Number(e.target.value),
                      })
                    }
                  />
                </label>
                <label>{tx("Y")}<input
                    type="number"
                    value={Math.round(selectedElement.y)}
                    onChange={(e) =>
                      state.updateElement(selectedElement.id, {
                        y: Number(e.target.value),
                      })
                    }
                  />
                </label>
                <label>{tx("Breite")}<input
                    type="number"
                    value={Math.round(selectedElement.width)}
                    onChange={(e) =>
                      state.updateElement(selectedElement.id, {
                        width: Number(e.target.value),
                      })
                    }
                  />
                </label>
                <label>{tx("Höhe")}<input
                    type="number"
                    value={Math.round(selectedElement.height)}
                    onChange={(e) =>
                      state.updateElement(selectedElement.id, {
                        height: Number(e.target.value),
                      })
                    }
                  />
                </label>
              </div>
            </>
          ) : (
            <>
              <label>
                {t("title")}
                <input
                  disabled={!canEdit}
                  value={slide.title}
                  onChange={(e) => state.updateSlide({ title: e.target.value })}
                />
              </label>
              <label>
                {t("text")}
                <textarea
                  disabled={!canEdit}
                  rows={5}
                  value={slide.body}
                  onChange={(e) => state.updateSlide({ body: e.target.value })}
                />
              </label>
              <label>
                {t("background")}
                <input
                  disabled={!canEdit}
                  type="color"
                  value={slide.background}
                  onChange={(e) =>
                    state.updateSlide({ background: e.target.value })
                  }
                />
              </label>
            </>
          )}
          {item && (
            <div className="timing-fields">
              <h4>{tx("WIEDERGABE & ZEIT")}</h4>
              <label>{tx("Modus")}<select
                  disabled={!canEdit}
                  value={item.timing.mode}
                  onChange={(e) =>
                    state.updateItem(item.id, {
                      timing: {
                        ...item.timing,
                        mode: e.target.value as ServiceItem["timing"]["mode"],
                      },
                    })
                  }
                >
                  <option value="manual">{tx("Manuell")}</option>
                  <option value="slide-duration">{tx("Folienzeit")}</option>
                  <option value="media-duration">{tx("Mediendauer")}</option>
                  <option value="scheduled">{tx("Zeitgesteuert")}</option>
                </select>
              </label>
              <label>{tx("Standard-Folienzeit")}<input
                  disabled={!canEdit || item.itemCategory === "loop"}
                  type="number"
                  min="1"
                  value={item.itemCategory === "loop" ? Math.round(loopDurationMs(item) / 1000) : item.timing.slideDurationSeconds}
                  onChange={(e) =>
                    state.updateItem(item.id, {
                      plannedDuration:
                        Number(e.target.value) *
                        Math.max(1, item.slides.length),
                      timing: {
                        ...item.timing,
                        slideDurationSeconds: Math.max(
                          1,
                          Number(e.target.value),
                        ),
                      },
                    })
                  }
                />
              </label>
              <label className="setting-check">
                <input
                  disabled={!canEdit}
                  type="checkbox"
                  checked={item.timing.autoAdvance}
                  onChange={(e) =>
                    state.updateItem(item.id, {
                      autoAdvance: e.target.checked,
                      timing: { ...item.timing, autoAdvance: e.target.checked },
                    })
                  }
                />
                <span>{tx("Automatisch weiterschalten")}</span>
              </label>
              <label className="setting-check">
                <input
                  disabled={!canEdit}
                  type="checkbox"
                  checked={item.timing.repeat}
                  onChange={(e) =>
                    state.updateItem(item.id, {
                      repeat: e.target.checked,
                      timing: { ...item.timing, repeat: e.target.checked },
                    })
                  }
                />
                <span>{tx("Wiederholen")}</span>
              </label>
              <label className="setting-check">
                <input
                  disabled={!canEdit}
                  type="checkbox"
                  checked={item.timing.shuffle}
                  onChange={(e) =>
                    state.updateItem(item.id, {
                      timing: { ...item.timing, shuffle: e.target.checked },
                    })
                  }
                />
                <span>{tx("Zufällige Reihenfolge")}</span>
              </label>
              <label>{tx("Diese Folie (Sekunden)")}<input
                  disabled={!canEdit}
                  type="number"
                  min="1"
                  value={slide.timing?.durationSeconds ?? ""}
                  placeholder={String(item.timing.slideDurationSeconds)}
                  onChange={(e) =>
                    state.updateSlide({
                      timing: {
                        durationSeconds: e.target.value
                          ? Math.max(1, Number(e.target.value))
                          : undefined,
                      },
                    })
                  }
                />
              </label>
            </div>
          )}
          {item?.itemCategory === "loop" && (
            <div className="loop-item-fields">
              <h4>{tx("LOOP-ELEMENT")}</h4>
              <LoopPreview item={item} />
              <p className="muted">{tx("Automatische Anzeige ausschließlich in einem unterstützten Loop-Bereich.")}</p>
              {item.type === "weather" ? (
                <>
                  <label>{tx("Quelle")}<input readOnly value={WEATHER_SCREEN_URL} /></label>
                  <label>{tx("Anzeigedauer (Sekunden)")}<input disabled={!canEdit} type="number" min="1" max="300" step="1" value={Math.round(loopDurationMs(item) / 1000)} onChange={(event) => { const seconds = Math.max(1, Math.min(300, Number(event.target.value) || 1)); state.updateItem(item.id, { plannedDuration: seconds * 1000, timing: { ...item.timing, slideDurationSeconds: seconds, totalDurationSeconds: seconds, autoAdvance: true }, metadata: { ...item.metadata, weatherDurationMs: seconds * 1000 }, autoAdvance: true }); }} /><span className="field-hint">{tx("Empfehlung: 20 Sekunden · änderbar")}</span></label>
                  <p className="status-ready">{tx("● Wetterscreen wird vor der Anzeige vorgeladen und bei Fehler übersprungen.")}</p>
                </>
              ) : (
                <label>{tx("Anzeigedauer")}<select disabled={!canEdit} value={String(Math.round(loopDurationMs(item) / 1000))} onChange={(event) => { const seconds = Number(event.target.value); state.updateItem(item.id, { plannedDuration: seconds * 1000, timing: { ...item.timing, slideDurationSeconds: seconds, totalDurationSeconds: seconds, autoAdvance: true }, autoAdvance: true }); }}>
                    {[5, 10, 15, 20, 30, 45, 60].map((seconds) => <option key={seconds} value={seconds}>{seconds} {tx("Sekunden")}</option>)}
                  </select>
                </label>
              )}
              {item.type === "loopQr" && <label>{tx("QR-Code-URL")}<input disabled={!canEdit} value={String(item.metadata.url ?? "")} onChange={(event) => state.updateItem(item.id, { metadata: { ...item.metadata, url: event.target.value } })} /></label>}
              {item.type === "nowPlaying" && <NowPlayingDesigner item={item} canEdit={canEdit}/>}
              {(item.type === "event" || item.type === "nextEvents" || item.type === "today") && <EventSlideDesigner item={item} canEdit={canEdit}/>}
              {item.type==='announcement'&&<AnnouncementSlideDesigner item={item} canEdit={canEdit}/>}
            </div>
          )}
          {item?.type === "web" && (
            <>
              <label>{tx("URL")}<input
                  value={String(item.metadata.url ?? "")}
                  onChange={(e) =>
                    state.updateItem(item.id, {
                      metadata: { ...item.metadata, url: e.target.value },
                    })
                  }
                />
              </label>
              <label>{tx("Zoom")}<input
                  type="number"
                  min="25"
                  max="300"
                  value={Number(item.metadata.zoom ?? 100)}
                  onChange={(e) =>
                    state.updateItem(item.id, {
                      metadata: {
                        ...item.metadata,
                        zoom: Number(e.target.value),
                      },
                    })
                  }
                />
              </label>
            </>
          )}
          {(item?.type === "video" || item?.type === "audio") && (
            <>
              <label>{tx("Medienquelle")}<input
                  value={String(item.metadata.url ?? "")}
                  onChange={(e) =>
                    state.updateItem(item.id, {
                      metadata: { ...item.metadata, url: e.target.value },
                    })
                  }
                />
              </label>
              <label>{tx("Lautstärke")}<input
                  type="range"
                  min="0"
                  max="100"
                  value={Number(item.metadata.volume ?? 100)}
                  onChange={(e) =>
                    state.updateItem(item.id, {
                      metadata: {
                        ...item.metadata,
                        volume: Number(e.target.value),
                      },
                    })
                  }
                />
              </label>
            </>
          )}
        </div>
      ) : (
        <div className="layers-list">
          {[...slide.elements]
            .sort((a, b) => b.zIndex - a.zIndex)
            .map((element) => (
              <div
                className={
                  state.selectedElementIds.includes(element.id) ? "active" : ""
                }
                key={element.id}
                onClick={() => state.selectElements([element.id])}
              >
                <Icon
                  name={
                    element.type === "text"
                      ? "text_fields"
                      : element.type === "image"
                        ? "image"
                        : element.type === "video"
                          ? "movie"
                          : element.type === "qr"
                            ? "qr_code_2"
                            : "category"
                  }
                />
                <span>{element.name}</span>
                <button
                  title={tx("Sichtbarkeit")}
                  onClick={(event) => {
                    event.stopPropagation();
                    state.toggleElementVisible(element.id);
                  }}
                >
                  <Icon
                    name={element.visible ? "visibility" : "visibility_off"}
                  />
                </button>
                <button
                  title={tx("Sperren")}
                  onClick={(event) => {
                    event.stopPropagation();
                    state.toggleElementLocked(element.id);
                  }}
                >
                  <Icon name={element.locked ? "lock" : "lock_open"} />
                </button>
                <button
                  title={tx("Nach vorn")}
                  onClick={(event) => {
                    event.stopPropagation();
                    state.moveElementLayer(element.id, 1);
                  }}
                >
                  <Icon name="arrow_upward" />
                </button>
                <button
                  title={tx("Nach hinten")}
                  onClick={(event) => {
                    event.stopPropagation();
                    state.moveElementLayer(element.id, -1);
                  }}
                >
                  <Icon name="arrow_downward" />
                </button>
              </div>
            ))}
        </div>
      )}
    </aside>
  );
}

function SortableSlide({
  slide,
  index,
  itemId,
}: {
  slide: Slide;
  index: number;
  itemId: string;
}) {
  const state = usePresentation(),
    { attributes, listeners, setNodeRef, transform, transition, isDragging } =
      useSortable({ id: slide.id });
  return (
    <button
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`${slide.id === state.selectedSlideId ? "active" : ""} ${state.onAir && slide.id === state.liveSlideId ? "live-slide" : ""} ${!slide.enabled ? "disabled-slide" : ""} ${isDragging ? "dragging" : ""}`}
      onClick={() => state.select(itemId, slide.id)}
      {...attributes}
      {...listeners}
    >
      <SlideRenderer slide={slide} mode="thumbnail" />
      <span>{index + 1}</span>
      {state.onAir && slide.id === state.liveSlideId && <b className="slide-live-badge">LIVE</b>}
    </button>
  );
}
/** Proclaim: one strip with every slide of the service, grouped by element, song parts marked in colour. */
function ServiceSlideStrip(){
  const {tx}=useI18n(),state=usePresentation(),strip=useRef<HTMLDivElement>(null);
  const ordered=state.sections.slice().sort((a,b)=>a.order-b.order).flatMap(section=>state.items.filter(item=>item.sectionId===section.id&&!isSermonRecordingMarker(item)).sort((a,b)=>a.order-b.order));
  useEffect(()=>{const target=strip.current?.querySelector<HTMLElement>(state.onAir&&state.liveSlideId?`[data-slide-id="${state.liveSlideId}"]`:`[data-slide-id="${state.selectedSlideId}"]`);target?.scrollIntoView?.({block:'nearest',inline:'nearest'})},[state.selectedSlideId,state.liveSlideId,state.onAir]);
  return <div className="service-slide-strip" ref={strip} role="list" aria-label={tx("Alle Folien des Gottesdienstes")}>
    {ordered.map(item=><section key={item.id} className={`service-slide-strip-item ${item.id===state.selectedItemId?'active':''}`} role="listitem" aria-label={item.title}>
      <header title={item.title}>{item.title}</header>
      <div>{item.slides.slice().sort((a,b)=>a.order-b.order).map((slide,index)=>{const badge=slidePartBadge(slide.title,index,item.type==='song');const live=state.onAir&&slide.id===state.liveSlideId;return <button type="button" key={slide.id} data-slide-id={slide.id} className={`${slide.id===state.selectedSlideId?'active':''} ${live?'live-slide':''} ${!slide.enabled?'disabled-slide':''}`} title={slide.title||tx("Folie {value1}",{value1:String(index+1)})} onClick={()=>state.select(item.id,slide.id)} onDoubleClick={()=>{if(state.onAir&&slide.enabled)state.goLive(item.id,slide.id)}}>
        <LazyThumbnail slide={slide}/><span className={`slide-part-badge part-${badge.kind}`}>{badge.label}</span>{live&&<b className="slide-live-badge">LIVE</b>}
      </button>})}</div>
    </section>)}
  </div>;
}
function Filmstrip() {
  const {t, tx} = useI18n(),
    state = usePresentation(),
    scope = usePreferences((value) => value.filmstripScope ?? 'service'),
    item = state.items.find((entry) => entry.id === state.selectedItemId);
  function end(event: DragEndEvent) {
    if (event.over && event.active.id !== event.over.id)
      state.reorderSlides(String(event.active.id), String(event.over.id));
  }
  return (
    <div className="filmstrip">
      <header>
        <b>{t("slides")}</b>
        <div className="filmstrip-scope" role="group" aria-label={tx("Folienleiste")}>
          <button type="button" aria-pressed={scope==='service'} className={scope==='service'?'active':''} onClick={()=>usePreferences.getState().setFilmstripScope('service')}>{tx("Ganzer Gottesdienst")}</button>
          <button type="button" aria-pressed={scope==='item'} className={scope==='item'?'active':''} onClick={()=>usePreferences.getState().setFilmstripScope('item')}>{tx("Dieses Element")}</button>
        </div>
        <div className="slide-actions">
          <button onClick={state.addSlide} title={tx("Neue Folie")}>
            <Icon name="add" />
          </button>
          <button onClick={state.duplicateSlide} title={tx("Duplizieren")}>
            <Icon name="content_copy" />
          </button>
          <button onClick={state.copySlide} title={tx("Kopieren")}>
            <Icon name="file_copy" />
          </button>
          <button
            onClick={state.pasteSlide}
            disabled={!state.clipboard}
            title={tx("Einfügen")}
          >
            <Icon name="content_paste" />
          </button>
          <button onClick={() => state.moveSlide(-1)} title={tx("Nach links")}>
            <Icon name="arrow_back" />
          </button>
          <button onClick={() => state.moveSlide(1)} title={tx("Nach rechts")}>
            <Icon name="arrow_forward" />
          </button>
          <button onClick={state.toggleSlide} title={tx("Aktivieren/Deaktivieren")}>
            <Icon name="visibility" />
          </button>
          <button
            className="danger-icon"
            onClick={state.removeSlide}
            title={tx("Löschen")}
          >
            <Icon name="delete" />
          </button>
        </div>
      </header>
      {scope==='service'?<ServiceSlideStrip/>:<DndContext collisionDetection={closestCenter} onDragEnd={end}>
        <SortableContext items={item?.slides.map((slide) => slide.id) ?? []}>
          <div>
            {item?.slides.map((slide, index) => (
              <SortableSlide
                key={slide.id}
                slide={slide}
                index={index}
                itemId={item.id}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>}
    </div>
  );
}

function ExpandableItem({ title, body }: { title: string; body: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="expandable-item">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        <b>{open ? "−" : "+"}</b>
        <span>{title}</span>
      </button>
      {open && <p>{body}</p>}
    </div>
  );
}
function VersionItem({
  version,
  items,
  latest = false,
}: {
  version: string;
  items: { title: string; details: string[] }[];
  latest?: boolean;
}) {
  const {tx}=useI18n();
  const [open, setOpen] = useState(latest);
  return (
    <div className={`version-item ${latest ? "latest" : ""}`}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        <b>{open ? "−" : "+"}</b>
        <span>{tx("Version")} {version}</span>
        {latest && <Icon name="new_releases" />}
      </button>
      {open && (
        <div className="version-item-content">
          {items.map((item) => (
            <section key={item.title}>
              <h5>{item.title}</h5>
              <ul>
                {item.details.map((detail) => (
                  <li key={detail}>{detail}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
type ReleaseText = Record<string, string>;
type ReleaseEntry = { label: ReleaseText; text: ReleaseText };
type ReleaseBuild = {
  overview?: ReleaseEntry;
  version: string;
  releaseDate: string;
  current?: boolean;
  sections: Record<string, ReleaseEntry[]>;
};
type ReleaseFile = { versions: { line: string; builds: ReleaseBuild[] }[] };
let releaseFileRequest:Promise<ReleaseFile>|undefined;
function loadReleaseFile(){
  releaseFileRequest??=fetch("./releases.json",{signal:AbortSignal.timeout(10000)})
    .then(response=>{
      if(!response.ok)throw new Error(String(response.status));
      return response.json() as Promise<ReleaseFile>;
    }).then(data=>{
      if(!Array.isArray(data?.versions))throw new Error();
      return data;
    }).catch(error=>{releaseFileRequest=undefined;throw error});
  return releaseFileRequest;
}
const updateCategoryLabels: Partial<Record<Language, Record<string, string>>> =
  {
    de: {
      new: "Neu",
      improved: "Verbessert",
      fixed: "Fehlerbehebungen",
      security: "Sicherheit",
    },
    gsw: {
      new: "Neu",
      improved: "Verbesseret",
      fixed: "Fehlerbehebige",
      security: "Sicherheit",
    },
    en: {
      new: "New",
      improved: "Improved",
      fixed: "Bug fixes",
      security: "Security",
    },
    nl: {
      new: "Nieuw",
      improved: "Verbeterd",
      fixed: "Foutoplossingen",
      security: "Beveiliging",
    },
    da: {
      new: "Nyt",
      improved: "Forbedret",
      fixed: "Fejlrettelser",
      security: "Sikkerhed",
    },
    no: {
      new: "Nytt",
      improved: "Forbedret",
      fixed: "Feilrettinger",
      security: "Sikkerhet",
    },
    sv: {
      new: "Nytt",
      improved: "Förbättrat",
      fixed: "Felkorrigeringar",
      security: "Säkerhet",
    },
    fi: {
      new: "Uutta",
      improved: "Parannettu",
      fixed: "Korjaukset",
      security: "Tietoturva",
    },
    fr: {
      new: "Nouveautés",
      improved: "Améliorations",
      fixed: "Corrections",
      security: "Sécurité",
    },
    es: {
      new: "Novedades",
      improved: "Mejoras",
      fixed: "Correcciones",
      security: "Seguridad",
    },
    it: {
      new: "Novità",
      improved: "Miglioramenti",
      fixed: "Correzioni",
      security: "Sicurezza",
    },
    pl: {
      new: "Nowości",
      improved: "Ulepszenia",
      fixed: "Poprawki błędów",
      security: "Bezpieczeństwo",
    },
    "pt-BR": {
      new: "Novidades",
      improved: "Melhorias",
      fixed: "Correções",
      security: "Segurança",
    },
    uk: {
      new: "Нове",
      improved: "Покращено",
      fixed: "Виправлення",
      security: "Безпека",
    },
    ru: {
      new: "Новое",
      improved: "Улучшено",
      fixed: "Исправления",
      security: "Безопасность",
    },
    tr: {
      new: "Yenilikler",
      improved: "İyileştirmeler",
      fixed: "Hata düzeltmeleri",
      security: "Güvenlik",
    },
    ar: {
      new: "الجديد",
      improved: "تحسينات",
      fixed: "إصلاحات",
      security: "الأمان",
    },
  };
function conciseReleaseSummary(
  data: ReleaseFile,
  version: string,
  language: Language,
  germanRegion:ReturnType<typeof usePreferences.getState>["germanRegion"]=null,
  copy:(source:string)=>string=source=>source,
) {
  const build = data.versions
    .flatMap((line) => line.builds)
    .find((entry) => entry.version === version);
  if (!build) return "";
  const labels = updateCategoryLabels[language] ?? updateCategoryLabels.en!,
    identity=indexReleaseTextObjects(data),regional=regionalDocumentationRuntime.get({language,germanRegion})?.releases,
    local = (value: ReleaseText) =>localizeReleaseText(value,language,identity.paths.get(value),regional);
  return Object.entries(build.sections)
    .filter(([, entries]) => entries.length)
    .slice(0, 3)
    .map(
      ([key, entries]) =>
        `${language==='de'?copy(labels[key]??key):(labels[key]??key)}: ${entries
          .slice(0, 2)
          .map((entry) => local(entry.label))
          .join(", ")}`,
    )
    .join(" · ");
}
function isPrerelease(version: string) {
  return /-(?:beta|rc)\.\d+$/i.test(version);
}
function versionLabel(version: string) {
  const match = version.match(/^(\d+\.\d+\.\d+)-(beta|rc)\.(\d+)$/i);
  return match
    ? `Version ${match[1]} ${match[2].toLowerCase() === "beta" ? "Beta" : "RC"} ${match[3]}`
    : `Version ${version}`;
}
function ReleaseDetails({className,initiallyOpen,summary,children}:{
  className:string;initiallyOpen:boolean;summary:ReactNode;children:()=>ReactNode;
}){
  const [open,setOpen]=useState(initiallyOpen);
  return <details className={className} open={open} onToggle={event=>{
    if(event.target===event.currentTarget)setOpen(event.currentTarget.open);
  }}>
    <summary>{summary}</summary>
    {open&&children()}
  </details>;
}
function ReleaseNotesView({webAction=true,onLoaded}:{webAction?:boolean;onLoaded?:(data:ReleaseFile)=>void}) {
  const {language, locale, germanRegion, tx} = useI18n(),
    [data, setData] = useState<ReleaseFile | null>(null);
  const [failed,setFailed]=useState(false),[attempt,setAttempt]=useState(0);
  const releaseIdentity=useMemo(()=>indexReleaseTextObjects(data),[data]);
  const regionalReleaseTexts=regionalDocumentationRuntime.get({language,germanRegion})?.releases;
  useEffect(() => {
    let active=true;
    setFailed(false);
    void loadReleaseFile().then(value=>{if(active){setData(value);onLoaded?.(value)}})
      .catch(()=>{if(active)setFailed(true)});
    return()=>{active=false};
  }, [attempt,onLoaded]);
  const local = (value: ReleaseText) =>
      localizeReleaseText(value,language,releaseIdentity.paths.get(value),regionalReleaseTexts),
    categories: Record<string, string> = {
      new: language === "de" ? tx("Neu") : "New",
      improved: language === "de" ? tx("Verbessert") : "Improved",
      fixed: language === "de" ? tx("Behoben") : "Fixed",
      security: language === "de" ? tx("Sicherheit") : "Security",
      knownIssues: language === "de" ? tx("Bekannte Probleme") : "Known issues",
      known: language === "de" ? tx("Noch offen / Hinweise") : "Limitations / Notes",
    };
  if(failed)return <p role="alert">{tx("Versionshinweise konnten nicht geladen werden.")}{" "}
    <button type="button" onClick={()=>setAttempt(value=>value+1)}>{tx("Erneut versuchen")}</button>
  </p>;
  if (!data) return <LoadingStatus>{tx("Versionsinformationen werden geladen …")}</LoadingStatus>;
  return (
    <div className="structured-releases">
      {webAction && (
        <button
          className="external-action"
          onClick={() =>
            void window.desktop?.openExternal(
              `https://cmoere.github.io/GottesdienstRegie/release-notes/?lang=${encodeURIComponent(language)}`,
            )
          }
        >{tx("RELEASE NOTES IM WEB ÖFFNEN")} <Icon name="open_in_new" />
        </button>
      )}
      {data.versions.map((line, lineIndex) => (
        <ReleaseDetails
          key={line.line}
          initiallyOpen={lineIndex === 0}
          className="release-line"
          summary={<>{tx("Version")} {line.line}</>}
        >
          {()=>line.builds.map((build, buildIndex) => (
            <ReleaseDetails
              key={build.version}
              initiallyOpen={
                build.current === true || (lineIndex === 0 && buildIndex === 0)
              }
              className="release-build"
              summary={<>
                <span>
                  {versionLabel(build.version)}
                  {isPrerelease(build.version) && (
                    <em className="beta-badge">{tx("BETA")}</em>
                  )}
                </span>
                <small>
                  {formatEventDate(build.releaseDate)}
                  {build.current ? tx("· Aktuelle Version") : ""}
                </small>
              </>}
            >
              {()=> <>
              {build.overview&&<section><h4>{local(build.overview.label)}</h4><p>{local(build.overview.text)}</p></section>}
              {Object.entries(build.sections)
                .filter(([, entries]) => entries.length)
                .map(([key, entries]) => (
                  <section key={key}>
                    <h4>{categories[key] ?? key}</h4>
                    {entries.map((entry, index) => (
                      <p key={index}>
                        <b>{local(entry.label)}:</b>
                        <span>{local(entry.text)}</span>
                      </p>
                    ))}
                  </section>
                ))}
              </>}
            </ReleaseDetails>
          ))}
        </ReleaseDetails>
      ))}
    </div>
  );
}

function versionHistory(t: Translator, L: Record<string, string>) {
  return [
    {
      version: "0.6.0",
      items: [
        {
          title: t("showLoginBackgrounds"),
          details: [
            t("showLoginBackgroundsHelp"),
            t("language"),
            t("helpTitle"),
          ],
        },
        {
          title: t("updatesTitle"),
          details: [
            t("releaseNotes"),
            t("updateDownloading", { percent: 100 }),
          ],
        },
      ],
    },
    {
      version: "0.5.0",
      items: [
        {
          title: t("slideOverview"),
          details: [t("previewSize"), t("preview"), t("edit")],
        },
        {
          title: t("displayTitle"),
          details: [
            t("displayHelp"),
            "DisplayManager · OutputWindowManager · LiveEngine",
          ],
        },
      ],
    },
    {
      version: "0.4.0",
      items: [
        {
          title: t("presentation"),
          details: [t("slides"), t("helpShortcutsBody")],
        },
        {
          title: t("audio"),
          details: [L.audioHelp, L.noiseSuppression, L.echoCancellation],
        },
        {
          title: t("accessibility"),
          details: [L.highContrast, L.largeText, L.strongFocus, L.dyslexia],
        },
      ],
    },
    {
      version: "0.3.1",
      items: [
        {
          title: t("updatesTitle"),
          details: [t("updateInstall"), t("onlineReleaseNotes")],
        },
      ],
    },
    {
      version: "0.3.0",
      items: [
        { title: t("language"), details: [t("releaseNoteLanguagesBody")] },
        { title: t("helpSecurity"), details: [t("releaseNoteSecurityBody")] },
      ],
    },
    {
      version: "0.2.0",
      items: [
        {
          title: t("updatesTitle"),
          details: [t("checkUpdates"), t("updateDownload"), t("updateInstall")],
        },
      ],
    },
    {
      version: "0.1.0",
      items: [
        {
          title: "GottesdienstRegie",
          details: [t("loginSubtitle"), t("orderOfService"), t("presentation")],
        },
      ],
    },
  ];
}

function plainReleaseNotes(value: string) {
  if (!/<[a-z][\s\S]*>/i.test(value)) return value;
  const document = new DOMParser().parseFromString(value, "text/html");
  document.querySelectorAll("br").forEach((node) => node.replaceWith("\n"));
  document.querySelectorAll("li").forEach((node) => node.prepend("• "));
  document
    .querySelectorAll("h1,h2,h3,h4,p,li")
    .forEach((node) => node.append("\n"));
  return (document.body.textContent ?? value)
    .replace(/\n\s*\n\s*\n/g, "\n\n")
    .trim();
}

type SettingsTab =
  | "general"
  | "security"
  | "accessibility"
  | "shortcuts"
  | "updates"
  | "rewards"
  | "sharedSettings"
  | "display"
  | "audio"
  | "audioRouting"
  | "audioEqualizer"
  | "videoInput"
  | "songTranslations"
  | "presentation"
  | "slides"
  | "quickScreens"
  | "fonts"
  | "remote"
  | "announcements"
  | "notices"
  | "sermonRecording"
  | "localAi"
  | "lightingMidi";



/** Compares settings headings independent of case, spacing and punctuation. */
export function settingsHeadingKey(value: string) {
  return value.toLocaleLowerCase("de").replace(/[^\p{L}\p{N}]+/gu, "");
}

function KeyboardShortcutSettings() {
  const {tx}=useI18n();
  const shortcutRows: Array<{
  action: ShortcutAction;
  label: string;
  description: string;
}> = [
  {
    action: "save",
    label: tx("Speichern"),
    description: tx("Speichert die geöffnete Präsentation sofort."),
  },
  {
    action: "undo",
    label: tx("Rückgängig"),
    description: tx("Nimmt die letzte Änderung im Editor zurück."),
  },
  {
    action: "redo",
    label: tx("Wiederholen"),
    description: tx("Stellt eine zurückgenommene Änderung wieder her."),
  },
  {
    action: "nextLive",
    label: tx("Nächste Live-Folie"),
    description: tx("Schaltet während ON AIR zur nächsten aktiven Folie."),
  },
  {
    action: "previousLive",
    label: tx("Vorherige Live-Folie"),
    description: tx("Schaltet während ON AIR zur vorherigen aktiven Folie."),
  },
  {
    action: "toggleMode",
    label: tx("Bearbeiten / Vorschau"),
    description: tx("Wechselt zwischen Bearbeitungs- und Vorschau-Modus."),
  },
  {
    action: "toggleFullscreen",
    label: tx("Vollbild"),
    description:
      tx("Schaltet das Bedienfenster vorübergehend in den Vollbildmodus."),
  },
  {
    action: "toggleOnAir",
    label: "ON AIR / OFF AIR",
    description: tx("Startet oder beendet die echte Präsentationsausgabe."),
  },
  {
    action: "renameServiceItem",
    label: tx("Element umbenennen"),
    description: tx("Benennt das ausgewählte Ablauf-Element um."),
  },
  {
    action: "openHelp",
    label: tx("Hilfe öffnen"),
    description: tx("Öffnet das integrierte Hilfezentrum."),
  },
  {
    action: "openSettings",
    label: tx("Einstellungen öffnen"),
    description: tx("Öffnet die Anwendungseinstellungen."),
  },
  {
    action: "openLibrary",
    label: tx("Präsentationsbibliothek"),
    description: tx("Öffnet die vorhandenen Präsentationen."),
  },
  {
    action: "openMediaLibrary",
    label: tx("Medienbibliothek"),
    description: tx("Öffnet die zentrale Medienbibliothek."),
  },
  {
    action: "previewGrid",
    label: tx("Folienübersicht"),
    description: tx("Wechselt in Vorschau und öffnet die Folienübersicht."),
  },
  {
    action: "preflight",
    label: tx("Preflight prüfen"),
    description: tx("Prüft Ausgänge und Inhalte, ohne ON AIR zu starten."),
  },
];
  const storedShortcuts = usePreferences((state) => state.keyboardShortcuts),
    shortcuts = useMemo(
      () => ({ ...defaultKeyboardShortcuts, ...storedShortcuts }),
      [storedShortcuts],
    ),
    setShortcut = usePreferences((state) => state.setKeyboardShortcut),
    reset = usePreferences((state) => state.resetKeyboardShortcuts),
    [recording, setRecording] = useState<ShortcutAction | null>(null),
    [confirmReset, setConfirmReset] = useState(false);
  const capture = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
    action: ShortcutAction,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Escape") {
      setRecording(null);
      return;
    }
    const value = shortcutFromEvent(event);
    if (!value) return;
    const conflict = shortcutRows.find(
      (row) => row.action !== action && shortcuts[row.action] === value,
    );
    if (conflict) {
      alert(tx("„{shortcut}“ wird bereits für „{action}“ verwendet.",{shortcut:value,action:conflict.label}));
      return;
    }
    setShortcut(action, value);
    setRecording(null);
  };
  return (
    <section className="shortcut-settings">
      <h3>{tx("Tastenkürzel")}</h3>
      <p>{tx("Klicke auf ein Kürzel und drücke anschließend die gewünschte Tastenkombination. Änderungen werden auf diesem Gerät gespeichert und sofort angewendet. Escape beendet die Eingabe ohne Änderung.")}</p>
      <div className="shortcut-list">
        {shortcutRows.map((row) => (
          <div className="shortcut-row" key={row.action}>
            <span>
              <b>{row.label}</b>
              <small>{row.description}</small>
            </span>
            <button
              className={recording === row.action ? "recording" : ""}
              onClick={() => setRecording(row.action)}
              onKeyDown={(event) =>
                recording === row.action && capture(event, row.action)
              }
            >
              {recording === row.action
                ? tx("TASTEN DRÜCKEN …")
                : shortcuts[row.action]}
            </button>
          </div>
        ))}
      </div>
      <div className="shortcut-actions">
        <button onClick={() => setConfirmReset(true)}>{tx("AUF STANDARD ZURÜCKSETZEN")}</button>
      </div>
      <p className="shortcut-note">
        <Icon name="warning" /> {tx("Das Kürzel für ON AIR sollte bewusst gewählt werden. Der Live-Start führt weiterhin den normalen Preflight durch.")}</p>
      {confirmReset && (
        <div className="modal-backdrop shortcut-reset-confirm">
          <div className="confirm-dialog" role="alertdialog" aria-modal="true">
            <div className="confirm-icon">
              <Icon name="keyboard" />
            </div>
            <h2>{tx("TASTENKÜRZEL ZURÜCKSETZEN?")}</h2>
            <p>{tx("Alle eigenen Belegungen werden durch die Standardkürzel ersetzt. Diese Änderung betrifft nur diesen Rechner.")}</p>
            <div>
              <button onClick={() => setConfirmReset(false)}>{tx("ABBRECHEN")}</button>
              <button
                className="primary"
                onClick={() => {
                  reset();
                  setConfirmReset(false);
                }}
              >{tx("JETZT ZURÜCKSETZEN")}</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function CeraFontSettings() {
  const {tx}=useI18n();
  const prefs = usePreferences();
  const pick = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      await saveCeraPro(file);
      prefs.setCeraProFileName(file.name);
    } catch (error) {
      alert(tx("Die Schrift konnte nicht eingebettet werden.\n\n{value1}",{value1:(String(error))}));
    }
  };
  return (
    <section className="cera-font-settings">
      <h3>Cera Pro</h3>
      <p>
        <b>{tx("Mit der Anwendung bereitgestellt:")}</b> {tx("Thin, Light, Regular, Medium, Bold und Black – jeweils normal und kursiv. Cera Pro funktioniert damit auf jedem Rechner auch ohne Systeminstallation.")}</p>
      <p>{tx("Optional kannst du bitte eine andere lizenzierte Cera-Pro-Datei nur für dieses Gerät hinterlegen.")}</p>
      <label className="font-file-button">
        <Icon name="font_download" /> {tx("EIGENE CERA-PRO-DATEI AUSWÄHLEN")}<input
          type="file"
          accept=".woff2,.woff,.ttf,.otf"
          onChange={(event) => void pick(event)}
        />
      </label>
      <p>
        {(prefs.ceraProFileName?tx("Lokale Ergänzung aktiv: {value1}",{value1:String(prefs.ceraProFileName)}):tx("Die mitgelieferte vollständige Schriftfamilie ist aktiv."))}
      </p>
      {prefs.ceraProFileName && (
        <button
          onClick={() =>
            void removeCeraPro().then(() => prefs.setCeraProFileName(""))
          }
        >{tx("LOKALE ERGÄNZUNG ENTFERNEN")}</button>
      )}
    </section>
  );
}

function FontSettings() {
  const {tx}=useI18n();
  const prefs = usePreferences(),
    state = usePresentation(),
    { defaultFont, defaultFontSize, defaultFontWeight, defaultFontStyle } =
      prefs,
    slide = state.items
      .flatMap((item) => item.slides)
      .find((entry) => entry.id === state.selectedSlideId);
  const applyToSlide = () => {
    for (const element of slide?.elements.filter(
      (entry) => entry.type === "text",
    ) ?? [])
      state.updateElement(element.id, {
        properties: {
          ...element.properties,
          fontFamily: defaultFont,
          fontSize: defaultFontSize,
          fontWeight: defaultFontWeight,
          fontStyle: defaultFontStyle,
        },
      });
  };
  return (
    <section className="font-settings">
      <h3>{tx("Schriftarten")}</h3>
      <p>{tx("Lege fest, wie neue Texte und neue Folien beginnen. Folien und Webseiten verwenden Inter; die Schrift wird mitgeliefert und funktioniert auf jedem Rechner. Die Bedienoberfläche verwendet die Systemschrift.")}</p>
      <div className="settings-group">
        <h4>{tx("STANDARD FÜR NEUE TEXTE")}</h4>
        <label>{tx("Standardschrift")}<select
            value={defaultFont}
            onChange={(event) => prefs.setDefaultFont(event.target.value)}
          >
            {editorFonts.map((font) => (
              <option
                value={font}
                key={font}
                style={{ fontFamily: fontStack(font) }}
              >
                {font}
              </option>
            ))}
          </select>
        </label>
        <div className="font-default-grid">
          <label>{tx("Schriftgröße")}<input
              type="number"
              min="12"
              max="240"
              value={defaultFontSize}
              onChange={(event) =>
                prefs.setDefaultFontSize(Number(event.target.value))
              }
            />
          </label>
          <label>{tx("Schriftgewicht")}<select
              value={defaultFontWeight}
              onChange={(event) =>
                prefs.setDefaultFontWeight(Number(event.target.value))
              }
            >
              <option value="100">{tx("Dünn")}</option>
              <option value="300">{tx("Leicht")}</option>
              <option value="400">{tx("Normal")}</option>
              <option value="500">{tx("Medium")}</option>
              <option value="600">{tx("Halbfett")}</option>
              <option value="700">{tx("Fett")}</option>
              <option value="800">{tx("Extra fett")}</option>
              <option value="900">{tx("Schwarz")}</option>
            </select>
          </label>
          <label>{tx("Schriftstil")}<select
              value={defaultFontStyle}
              onChange={(event) =>
                prefs.setDefaultFontStyle(
                  event.target.value as "normal" | "italic",
                )
              }
            >
              <option value="normal">{tx("Normal")}</option>
              <option value="italic">{tx("Kursiv")}</option>
            </select>
          </label>
        </div>
        <div
          className="font-settings-preview"
          style={{
            fontFamily: fontStack(defaultFont),
            fontSize: `${Math.min(46, Math.max(22, defaultFontSize / 2))}px`,
            fontWeight: defaultFontWeight,
            fontStyle: defaultFontStyle,
          }}
        >
          <span>{tx("Inter · GottesdienstRegie")}</span>
          <small>{tx("So sehen neue Texte in der Präsentation aus.")}</small>
        </div>
        <button
          className="primary"
          disabled={!slide?.elements.some((entry) => entry.type === "text")}
          onClick={applyToSlide}
        >{tx("AUF ALLE TEXTE DER AKTUELLEN FOLIE ANWENDEN")}</button>
      </div>
      <div className="settings-group">
        <h4>{tx("VERFÜGBARE SCHRIFTEN")}</h4>
        <p>
          {editorFonts.length} {tx("auswählbare Schriftfamilien. Systemschriften werden verwendet, wenn sie auf diesem Gerät installiert sind.")}</p>
        <div className="font-chip-list">
          {editorFonts.map((font) => (
            <span key={font} style={{ fontFamily: fontStack(font) }}>
              {font}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

function TimelineSettings() {
  const {tx}=useI18n();
  const enabled = usePreferences((state) => state.timelineThumbnails),
    setEnabled = usePreferences((state) => state.setTimelineThumbnails);
  return (
    <section className="settings-group timeline-settings">
      <h3>{tx("TIMELINE")}</h3>
      <label className="setting-check">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => setEnabled(event.target.checked)}
        />
        <span>
          <b>{tx("Kleine Folienvorschaubilder anzeigen")}</b>
          <small>{tx("Zeigt die erste Folie jedes Ablauf-Elements in der aufgeklappten Timeline. Ausschalten spart Platz und Rechenleistung.")}</small>
        </span>
      </label>
    </section>
  );
}

function PresentationTransitionSettings() {
  const {tx}=useI18n();
  const state = usePresentation(),
    transition = state.transitionDefault,
    slide = state.items
      .flatMap((item) => item.slides)
      .find((entry) => entry.id === state.selectedSlideId),
    [previewToken, setPreviewToken] = useState(0),
    update = (patch: Partial<typeof transition>) =>
      state.updatePresentation({
        transitionDefault: { ...transition, ...patch },
      });
  const previewSlide: Slide = slide ?? {
    id: "settings-transition-preview",
    itemId: "settings",
    order: 0,
    enabled: true,
    title: "Übergangsvorschau",
    body: "GottesdienstRegie",
    background: "#35626b",
    elements: [],
    transition: "fade",
    transitionDuration: 500,
    notes: "",
  };
  return (
    <section>
      <h3>{tx("Präsentation")}</h3>
      <LyricScrollingSettings />
      <p>{tx("Lege den Standardübergang für MAIN fest. Einzelne Ablauf-Elemente und Folien können ihn im Editor überschreiben.")}</p>
      <div className="settings-group transition-default-settings">
        <h4>{tx("STANDARDÜBERGANG")}</h4>
        <div className="transition-setting-layout">
          <div className="transition-setting-fields">
            <label>{tx("Effekt")}<select
                value={transition.type}
                onChange={(event) =>
                  update({ type: event.target.value as TransitionType })
                }
              >
                {Object.entries(transitionLabels).map(([key, label]) => (
                  <option key={key} value={key}>
                    {tx(label)}
                  </option>
                ))}
              </select>
            </label>
            <label>{tx("Dauer")}<div className="duration-input">
                <input
                  aria-label={tx("Übergangsdauer in Sekunden")}
                  type="number"
                  inputMode="decimal"
                  min="0.1"
                  max="5"
                  step="0.1"
                  disabled={transition.type === "cut"}
                  value={Number((transition.durationMs / 1000).toFixed(1))}
                  onChange={(event) => {
                    const seconds = Number(event.target.value);
                    if (Number.isFinite(seconds))
                      update({
                        durationMs: Math.round(
                          Math.max(0.1, Math.min(5, seconds)) * 1000,
                        ),
                      });
                  }}
                />
                <span>{tx("Sek.")}</span>
              </div>
            </label>
            {(["slide", "wipe", "push", "cube"] as TransitionType[]).includes(
              transition.type,
            ) && (
              <label>{tx("Richtung")}<select
                  value={transition.direction}
                  onChange={(event) =>
                    update({
                      direction: event.target.value as TransitionDirection,
                    })
                  }
                >
                  <option value="left">{tx("Nach links")}</option>
                  <option value="right">{tx("Nach rechts")}</option>
                  <option value="up">{tx("Nach oben")}</option>
                  <option value="down">{tx("Nach unten")}</option>
                </select>
              </label>
            )}
            <label>{tx("Bewegung")}<select
                disabled={transition.type === "cut"}
                value={transition.easing}
                onChange={(event) =>
                  update({ easing: event.target.value as TransitionEasing })
                }
              >
                <option value="standard">{tx("Standard")}</option>
                <option value="linear">{tx("Linear")}</option>
                <option value="ease-in">{tx("Sanft starten")}</option>
                <option value="ease-out">{tx("Sanft enden")}</option>
                <option value="ease-in-out">{tx("Sanft starten & enden")}</option>
              </select>
            </label>
            <label className="setting-check">
              <input
                type="checkbox"
                checked={transition.reverseOnPrevious}
                onChange={(event) =>
                  update({ reverseOnPrevious: event.target.checked })
                }
              />
              <span>
                <b>{tx("Richtung beim Zurückschalten umkehren")}</b>
              </span>
            </label>
          </div>
          <div className="settings-transition-preview">
            <b>{tx("KLEINE VORSCHAU")}</b>
            <div>
              <TransitionStage
                slide={previewSlide}
                transition={transition}
                role="operator"
                previewToken={previewToken}
              />
            </div>
            <button
              disabled={transition.type === "cut"}
              onClick={() => setPreviewToken((value) => value + 1)}
            >
              <Icon name="play_arrow" /> {tx("VORSCHAU ANSEHEN")}</button>
          </div>
        </div>
        <button
          onClick={() =>
            state.updatePresentation({
              transitionDefault: { ...defaultTransition },
            })
          }
        >{tx("AUF STANDARD ZURÜCKSETZEN")}</button>
        <p>{tx("Die Vorschau funktioniert auch ohne ausgewählte Folie und verändert MAIN nicht.")}</p>
      </div>
    </section>
  );
}

export function SettingsModal({
  close,
  canConfigure,
  canEditPresentation=false,
  onOpenTerms,
  device = null,
  openUpdatesRequest = 0,
}: {
  close: () => void;
  canConfigure: boolean;
  canEditPresentation?: boolean;
  onOpenTerms?: () => void;
  device?: RegisteredDevice | null;
  openUpdatesRequest?: number;
}) {
  const [registeredDevice] = useRegisteredDevice();
  device = device ?? registeredDevice ?? null;
  const {t, locale, tx} = useI18n();
  const [tab, setTab] = useState<SettingsTab>("general");
  const [openSettingGroups, setOpenSettingGroups] = useState<Record<string, boolean>>({ AUDIO: false });
  const [displays, setDisplays] = useState<DesktopDisplay[]>([]);
  const [displaysLoading,setDisplaysLoading]=useState(false);
  const [currentVersion, setCurrentVersion] = useState(bundledVersion);
  const [versionMetadata, setVersionMetadata] =
    useState<DesktopVersionMetadata | null>(null);
  const [versionMetadataFailed,setVersionMetadataFailed]=useState(false);
  const [settingsReleaseFile,setSettingsReleaseFile]=useState<ReleaseFile|null>(null);
  const releaseDate=useMemo(()=>settingsReleaseFile?.versions.flatMap(line=>line.builds).find(build=>build.version===currentVersion)?.releaseDate,[settingsReleaseFile,currentVersion]);
  const [previousVersion, setPreviousVersion] = useState<
    DesktopPreviousVersion | null | undefined
  >(undefined);
  const [previousVersionFailed,setPreviousVersionFailed]=useState(false);
  const [previousVersionAttempt,setPreviousVersionAttempt]=useState(0);
  const [updateStatus, setUpdateStatus] = useState<DesktopUpdateStatus>({
    state: "idle",
  });
  const [updateSummary, setUpdateSummary] = useState("");
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [audioDevicesLoading,setAudioDevicesLoading]=useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micTesting, setMicTesting] = useState(false);
  const [operatorPrefs, setOperatorPrefs] =
    useState<DesktopOperatorPreferences>({
      preventDisplaySleep: true,
      windowStartMode: "fullscreen",
      operatorDisplayTarget: "primary",
      automaticUpdates: true,
      openAtLogin: false,
      checkUpdatesAtLogin: false,
      autoDownloadUpdates: true,
      installUpdatesOnQuit: false,
      betaUpdates: false,
      betaWarningAccepted: false,
    });
  const [betaConfirm, setBetaConfirm] = useState(false);
  const microphoneStream = useRef<MediaStream | null>(null);
  const contentRef = useRef<HTMLElement | null>(null);
  const checkingUpdates=useRef(false);
  const updateStatusEvents=useRef(0);
  const displayRoles = usePresentation((state) => state.displayRoles),
    setDisplayRole = usePresentation((state) => state.setDisplayRole);
  const prefs = usePreferences();
  const {
    language,
    theme,
    blackWhite,
    reduceMotion,
    compactMode,
    showLoginBackgrounds,
    reopenLastPresentation,
    highContrast,
    largeText,
    strongFocus,
    dyslexiaFriendly,
    audioOutputDevice,
    audioInputDevice,
    outputVolume,
    inputGain,
    noiseSuppression,
    echoCancellation,
    playAudioInPreview,
  } = prefs;
  const {
    setLanguage,
    setTheme,
    setBlackWhite,
    setReduceMotion,
    setCompactMode,
    setShowLoginBackgrounds,
  } = prefs;
  const L = Object.fromEntries(Object.entries(settingsExtraTemplateKeys).map(([key,templateKey])=>[key,t(templateKey)]));
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (betaConfirm) setBetaConfirm(false);
      else close();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [betaConfirm, close]);
  useEffect(() => {
    void (window.desktop as any)?.operator
      ?.getPreferences()
      .then(setOperatorPrefs).catch(()=>{});
    const displayDispose = window.desktop?.onDisplaysChanged?.(setDisplays);
    const applyUpdateStatus=(status:DesktopUpdateStatus) => {
      if(checkingUpdates.current&&status.state==="idle")return;
      if(status.state!=="checking")updateStatusEvents.current++;
      setUpdateStatus(status);
    };
    const dispose = window.desktop?.updates
      ? subscribeToUpdateStatus(window.desktop.updates,applyUpdateStatus)
      : undefined;
    return () => {
      dispose?.();
      displayDispose?.();
      microphoneStream.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);
  useEffect(()=>{
    if(tab!=="updates"||!window.desktop?.updates)return;
    let active=true;
    const updates=window.desktop.updates;
    void updates.currentVersion().then(value=>{if(active)setCurrentVersion(value)}).catch(()=>{});
    if(!versionMetadata){
      setVersionMetadataFailed(false);
      void updates.metadata().then(value=>{if(active)setVersionMetadata(value)})
        .catch(()=>{if(active)setVersionMetadataFailed(true)});
    }
    return()=>{active=false};
  },[tab]);
  useEffect(()=>{
    if(tab!=="updates"||!window.desktop?.updates||previousVersion!==undefined)return;
    let active=true;
    setPreviousVersionFailed(false);
    void window.desktop.updates.previous().then(value=>{if(active)setPreviousVersion(value)})
      .catch(()=>{if(active)setPreviousVersionFailed(true)});
    return()=>{active=false};
  },[tab,previousVersionAttempt]);
  useEffect(()=>{
    if(tab!=="audio"||!navigator.mediaDevices?.enumerateDevices)return;
    let active=true;
    setAudioDevicesLoading(true);
    void navigator.mediaDevices.enumerateDevices().then(value=>{if(active)setAudioDevices(value)})
      .catch(()=>{}).finally(()=>{if(active)setAudioDevicesLoading(false)});
    return()=>{active=false};
  },[tab]);
  useEffect(()=>{
    if(tab!=="display"||!window.desktop)return;
    let active=true;
    setDisplaysLoading(true);
    void window.desktop.displays().then(value=>{if(active)setDisplays(value)})
      .catch(()=>{}).finally(()=>{if(active)setDisplaysLoading(false)});
    return()=>{active=false};
  },[tab]);
  useEffect(() => {
    const version = updateStatus.version;
    if (tab !== "updates" || updateStatus.state !== "available" || !version) {
      setUpdateSummary("");
      return;
    }
    let active = true;
    setUpdateSummary(conciseRemoteSummary(updateStatus.releaseNotes??""));
    void loadReleaseFile()
      .then((data) => {
        if (active)
          setUpdateSummary(
            conciseReleaseSummary(data, version, language,prefs.germanRegion,tx) ||
              conciseRemoteSummary(updateStatus.releaseNotes ?? ""),
          );
      })
      .catch(() => {
        if (active)
          setUpdateSummary(
            conciseRemoteSummary(updateStatus.releaseNotes ?? ""),
          );
      });
    return () => {
      active = false;
    };
  }, [
    tab,
    updateStatus.state,
    updateStatus.version,
    updateStatus.releaseNotes,
    language,
    prefs.germanRegion,
    regionalDocumentationRuntime.getSnapshot(),
  ]);
  async function testSpeakers() {
    const context = new AudioContext(),
      oscillator = context.createOscillator(),
      gain = context.createGain(),
      destination = context.createMediaStreamDestination(),
      audio = new Audio(),
      sinkAudio = audio as HTMLAudioElement & {
        setSinkId?: (id: string) => Promise<void>;
      };
    gain.gain.value = Math.max(0, Math.min(1, outputVolume / 100));
    oscillator.frequency.value = 523.25;
    oscillator.connect(gain).connect(destination);
    audio.srcObject = destination.stream;
    if (audioOutputDevice !== "default" && sinkAudio.setSinkId)
      await sinkAudio.setSinkId(audioOutputDevice);
    await audio.play();
    oscillator.start();
    oscillator.stop(context.currentTime + 0.65);
    setTimeout(() => {
      audio.pause();
      void context.close();
    }, 900);
  }
  async function toggleMicrophone() {
    if (microphoneStream.current) {
      microphoneStream.current.getTracks().forEach((track) => track.stop());
      microphoneStream.current = null;
      setMicTesting(false);
      setMicLevel(0);
      return;
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        deviceId:
          audioInputDevice === "default"
            ? undefined
            : { exact: audioInputDevice },
        noiseSuppression,
        echoCancellation,
        autoGainControl: false,
      },
    });
    microphoneStream.current = stream;
    setAudioDevices(await navigator.mediaDevices.enumerateDevices());
    setMicTesting(true);
    const context = new AudioContext(),
      source = context.createMediaStreamSource(stream),
      analyser = context.createAnalyser(),
      values = new Uint8Array(analyser.frequencyBinCount);
    source.connect(analyser);
    const tick = () => {
      if (microphoneStream.current !== stream) {
        void context.close();
        return;
      }
      analyser.getByteTimeDomainData(values);
      let sum = 0;
      for (const value of values) {
        const normalized = (value - 128) / 128;
        sum += normalized * normalized;
      }
      setMicLevel(
        Math.min(100, Math.round(Math.sqrt(sum / values.length) * inputGain)),
      );
      requestAnimationFrame(tick);
    };
    tick();
  }
  const themeOptions: { value: ThemeMode; label: TranslationKey }[] = [
    { value: "system", label: "themeSystem" },
    { value: "light", label: "themeLight" },
    { value: "dark", label: "themeDark" },
  ];
  const etaText =
    updateStatus.etaSeconds === undefined
      ? tx("Restzeit wird berechnet …")
      : updateStatus.etaSeconds < 60
        ? tx("ca. {value1} Sek. verbleibend",{value1:String(Math.max(1, updateStatus.etaSeconds))})
        : tx("ca. {value1} Min. verbleibend",{value1:String(Math.max(1, Math.ceil(updateStatus.etaSeconds / 60)))});
  const updateText =
    updateStatus.state === "checking"
      ? t("updateChecking")
      : updateStatus.state === "available"
        ? t("updateAvailable", { version: updateStatus.version ?? "" })
        : updateStatus.state === "not-available"
          ? t("updateCurrent")
          : updateStatus.state === "downloading"
            ? `${t("updateDownloading", { percent: updateStatus.percent ?? 0 })} · ${etaText}`
            : updateStatus.state === "rollback-downloading"
              ? `${L.rollbackDownloading}: ${updateStatus.percent ?? 0} %`
              : updateStatus.state === "cancelled"
                ? (updateStatus.message ??
                  tx("Der Update-Download wurde abgebrochen."))
                : updateStatus.state === "downloaded"
                  ? t("updateDownloaded", {
                      version: updateStatus.version ?? "",
                    })
                  : updateStatus.state === "error"
                    ? t("updateError", {
                        detail: updateStatus.message ?? t("authUnknown"),
                      })
                    : updateStatus.state === "development"
                      ? t("updateDevelopment")
                      : "";
  const setOperatorPreference = async (
    patch: Partial<DesktopOperatorPreferences>,
  ) => {
    setOperatorPrefs((value) => ({ ...value, ...patch }));
    const saved = await (window.desktop as any)?.operator?.setPreferences(
      patch,
    );
    if (saved) setOperatorPrefs(saved);
  };
  const pageBodyRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const body = pageBodyRef.current;
    if (!body) return;
    const title = settingsHeadingKey(tabName(tab));
    let frame = 0;
    const mark = () => {
      frame = 0;
      const sections = Array.from(body.children).filter((child) => !child.classList.contains("notice"));
      for (const section of sections) {
        const heading = section.querySelector(":scope > h3, :scope > header > h3");
        const redundant = Boolean(heading) && (settingsHeadingKey(heading!.textContent ?? "") === title || sections.length === 1);
        heading?.classList.toggle("settings-redundant-title", redundant);
        const parts = Array.from(section.children).filter((child) => child !== heading && child.tagName !== "P");
        section.classList.toggle("settings-container", redundant && parts.length > 0 && parts.every((child) => child.matches(".settings-group, section, fieldset, .settings-card")));
      }
    };
    mark();
    const observer = new MutationObserver(() => { if (!frame) frame = requestAnimationFrame(mark); });
    observer.observe(body, { childList: true, subtree: true });
    return () => { observer.disconnect(); if (frame) cancelAnimationFrame(frame); };
  }, [tab]);
  const switchTab = (next: SettingsTab) => {
    setTab(next);
    const group = settingGroups.find((entry) => entry.tabs.includes(next));
    if (group) setOpenSettingGroups((current) => ({ ...current, [group.title]: true }));
    requestAnimationFrame(()=>{if(contentRef.current)contentRef.current.scrollTop=0});
  };
  useEffect(()=>{if(openUpdatesRequest>0)switchTab('updates')},[openUpdatesRequest]);
  const installedIsBeta = isPrerelease(currentVersion);
  const safeRollback = async () => {
    if (!previousVersion) return;
    const incompatible = usePresentation
      .getState()
      .items.some((item) => item.type === "videoInput" || item.type === "web");
    if (incompatible) {
      const backup = confirm(
        tx("Diese Präsentation verwendet Funktionen, die die ältere Version eventuell nicht versteht. Vor dem Wechsel wird dringend ein Backup empfohlen. Jetzt Backup erstellen?"),
      );
      if (!backup) return;
      const id = usePresentation.getState().presentationId;
      if (id) await window.desktop?.presentation.backup(id);
    }
    if (
      confirm(
        tx("{value1}\n\nDu möchtest GottesdienstRegie {value2} installieren.\n\nDeine Präsentationen und Medien bleiben erhalten. Die Anwendung wird anschließend neu gestartet.",{value1:((installedIsBeta?tx("ZUR STABILEN VERSION ZURÜCKKEHREN"):tx("VORHERIGE VERSION INSTALLIEREN"))),value2:(previousVersion.version)}),
      )
    )
      await window.desktop?.updates.rollback();
  };
  const checkForUpdates = async () => {
    if (!window.desktop||checkingUpdates.current) return;
    checkingUpdates.current=true;
    const events=updateStatusEvents.current;
    setUpdateStatus({ state: "checking" });
    try{
      const result=await window.desktop.updates.check();
      if(updateStatusEvents.current===events)setUpdateStatus(result);
    }catch(error){
      if(updateStatusEvents.current===events)setUpdateStatus({state:"error",message:error instanceof Error?error.message:undefined});
    }finally{checkingUpdates.current=false}
  };
  const settingGroups: { title: string; tabs: SettingsTab[] }[] = [
    { title: tx("ALLGEMEIN"), tabs: ["general", "security", "accessibility", "shortcuts", "updates", "rewards", "sharedSettings"] },
    { title: tx("AUSGABE"), tabs: ["display", "remote", "videoInput"] },
    { title: tx("AUDIO"), tabs: ["audio", "audioRouting", "audioEqualizer"] },
    { title: tx("PRÄSENTATION"), tabs: ["presentation", "slides", "songTranslations", "quickScreens", "fonts"] },
    { title: tx("ANSAGEN & HINWEISE"), tabs: ["announcements", "notices"] },
    { title: tx("AUFNAHME & KI"), tabs: ["sermonRecording", "localAi"] },
    { title: tx("STEUERUNG"), tabs: ["lightingMidi"] },
  ];
  const settingsTabInfo: Record<SettingsTab, { icon: string; name: string; description: string }> = {
    general: { icon: "settings", name: t("general"), description: tx("Sprache, Darstellung, Start und Speicher dieses PCs.") },
    security: { icon: "lock", name: tx("Sicherheit"), description: tx("Anmeldung, automatisches Abmelden und gemeinsam genutzte Geräte.") },
    accessibility: { icon: "visibility", name: t("accessibility"), description: tx("Bedienhilfen für diesen PC.") },
    shortcuts: { icon: "keyboard", name: tx("Tastenkürzel"), description: tx("Tastenkombinationen für häufige Aktionen.") },
    updates: { icon: "cloud_download", name: t("updates"), description: tx("Installierte Version, Update-Kanal und Installation.") },
    rewards: { icon: "emoji_events", name: tx("Belohnungen"), description: tx("Fortschritt und Auszeichnungen.") },
    sharedSettings: { icon: "sync", name: tx("Alle Regie-PCs"), description: tx("Einstellungen, die auf allen Regie-PCs gleich sind und über GitHub abgeglichen werden.") },
    display: { icon: "monitor", name: tx("Bildschirme"), description: tx("Angeschlossene Bildschirme den Ausgängen zuweisen.") },
    remote: { icon: "phone_iphone", name: tx("Monitore & Web-Steuerung"), description: tx("Personal Monitore, Web-Steuerung und Bildschirmfreigabe.") },
    videoInput: { icon: "videocam", name: t("videoInput"), description: tx("Kameras und andere Videoquellen dieses PCs.") },
    audio: { icon: "volume_up", name: t("audio"), description: tx("Audiogeräte und Mikrofon dieses PCs.") },
    audioRouting: { icon: "cast", name: tx("Audioausgänge"), description: tx("Wohin Musik, Videos und Ansagen ausgegeben werden.") },
    audioEqualizer: { icon: "graphic_eq", name: "Equalizer", description: tx("Klang der Ausgänge anpassen.") },
    presentation: { icon: "preview", name: tx("Ansicht"), description: tx("Vorschau, Liveansicht, MAIN-Infoleiste und Timeline.") },
    slides: { icon: "animation", name: tx("Folien & Übergänge"), description: tx("Standardübergang und Song-Scrolling für neue Folien.") },
    songTranslations: { icon: "music_note", name: tx("Song-Übersetzungen"), description: tx("Darstellung von Übersetzungen und lokale Sprachpakete.") },
    quickScreens: { icon: "bolt", name: t("quickScreens"), description: tx("Anzeigen, die du jederzeit schnell auf MAIN legen kannst.") },
    fonts: { icon: "text_fields", name: t("fonts"), description: tx("Schriften für Folien und Vorgaben für neue Texte.") },
    announcements: { icon: "record_voice_over", name: tx("Ansagen"), description: tx("Automatische Ansagen, Sprachen, Vorlesen und Sonderansagen.") },
    notices: { icon: "warning", name: tx("Meldungen & Warnungen"), description: tx("Meldungsbanner, Wetterwarnungen und Hinweise offizieller Stellen.") },
    sermonRecording: { icon: "podcasts", name: tx("Predigtaufnahme"), description: tx("Aufnahme, Qualität, Ablage und YouTube-Upload der Predigt.") },
    localAi: { icon: "smart_toy", name: tx("Lokale KI"), description: tx("Lokale Modelle, die ohne Internet auf diesem PC laufen.") },
    lightingMidi: { icon: "lightbulb", name: tx("Licht & MIDI"), description: tx("MIDI-Geräte, Tastenbelegung und Lichtsteuerung.") },
  };
  const tabName = (key: SettingsTab) => settingsTabInfo[key].name;
  return (
    <>
      <div className="modal-backdrop">
        <div className="modal settings-modal">
          <header>
            <h2>{t("settings")}</h2>
            <button onClick={close} title={t("cancel")}>
              <X />
            </button>
          </header>
          <div className="modal-body">
            <nav>
              {settingGroups.map((group) => (
                <div className="settings-nav-group" key={group.title}>
                  <button
                    className="settings-nav-group-toggle"
                    aria-expanded={openSettingGroups[group.title] !== false}
                    onClick={() => setOpenSettingGroups((current) => ({ ...current, [group.title]: current[group.title] === false }))}
                  >
                    <b>{group.title}</b>
                    <Icon name={openSettingGroups[group.title] === false ? "expand_more" : "expand_less"} />
                  </button>
                  {openSettingGroups[group.title] !== false && group.tabs.map((key) => (
                    <button className={tab === key ? "active" : ""} key={key} aria-current={tab === key ? "page" : undefined} onClick={() => switchTab(key)}>
                      <Icon name={settingsTabInfo[key].icon} /><span>{tabName(key)}</span>
                    </button>
                  ))}
                </div>
              ))}
            </nav>
            <main ref={contentRef} className="settings-content">
              <header className="settings-page-header">
                <span className="settings-page-icon"><Icon name={settingsTabInfo[tab].icon} /></span>
                <div><h2>{tabName(tab)}</h2><p>{settingsTabInfo[tab].description}</p></div>
              </header>
              <div className="settings-page-body" ref={pageBodyRef} key={tab}>
              {tab === "general" ? (
                <section>
                  <h3>{t("general")}</h3>
                  <p>{t("generalHelp")}</p>
                  <div className="settings-group">
                    <h4>{t("language")}</h4>
                    <label>
                      {t("language")}
                      <select
                        value={language}
                        onChange={(e) =>
                          setLanguage(e.target.value as Language)
                        }
                      >
                        {languageOptions.map((option) => (
                          <option value={option.value} key={option.value}>
                            {languageOptionName(option.value,option.nativeName,usePreferences.getState())}
                          </option>
                        ))}
                      </select>
                    </label>
                    <RegionalSelector/>
                  </div>
                  <div className="settings-group">
                    <h4>{t("appearance")}</h4>
                    <label>
                      {t("theme")}
                      <select
                        value={theme}
                        onChange={(e) => setTheme(e.target.value as ThemeMode)}
                      >
                        {themeOptions.map((option) => (
                          <option value={option.value} key={option.value}>
                            {t(option.label)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="setting-check">
                      <input
                        type="checkbox"
                        checked={blackWhite}
                        onChange={(e) => setBlackWhite(e.target.checked)}
                      />
                      <span>
                        <b>{t("blackWhite")}</b>
                        <small>{t("blackWhiteHelp")}</small>
                      </span>
                    </label>
                    <label className="setting-check">
                      <input
                        type="checkbox"
                        checked={showLoginBackgrounds}
                        onChange={(e) =>
                          setShowLoginBackgrounds(e.target.checked)
                        }
                      />
                      <span>
                        <b>{t("showLoginBackgrounds")}</b>
                        <small>{t("showLoginBackgroundsHelp")}</small>
                      </span>
                    </label>
                    <label className="setting-check">
                      <input
                        type="checkbox"
                        checked={reopenLastPresentation}
                        onChange={(e) =>
                          prefs.setReopenLastPresentation(e.target.checked)
                        }
                      />
                      <span>
                        <b>{tx("Zuletzt geöffnete Präsentation wieder öffnen")}</b>
                        <small>{tx("Öffnet beim nächsten Programmstart automatisch das zuletzt verwendete lokale Dokument.")}</small>
                      </span>
                    </label>
                  </div>
                </section>
              ) : tab === "accessibility" ? (
                <section>
                  <h3>{t("accessibility")}</h3>
                  <p>{t("accessibilityHelp")}</p>
                  <label className="setting-check">
                    <input
                      type="checkbox"
                      checked={reduceMotion}
                      onChange={(e) => setReduceMotion(e.target.checked)}
                    />
                    <span>
                      <b>{t("reduceMotion")}</b>
                      <small>{t("reduceMotionHelp")}</small>
                    </span>
                  </label>
                  <label className="setting-field"><span><b>{tx("Anzeigegröße")}</b><small>{tx("Fünf feste Stufen verändern ausschließlich die Bedienoberfläche.")}</small></span><input type="range" min="0" max="4" step="1" value={prefs.operatorScale} onChange={event=>prefs.setOperatorScale(Number(event.target.value) as 0|1|2|3|4)}/><output>{[tx("Sehr klein"),tx("Klein"),tx("Standard"),tx("Groß"),tx("Sehr groß")][prefs.operatorScale]}</output></label>
                  <label className="setting-check">
                    <input
                      type="checkbox"
                      checked={compactMode}
                      onChange={(e) => setCompactMode(e.target.checked)}
                    />
                    <span>
                      <b>{t("compactMode")}</b>
                      <small>{t("compactModeHelp")}</small>
                    </span>
                  </label>
                  <label className="setting-check">
                    <input
                      type="checkbox"
                      checked={highContrast}
                      onChange={(e) => prefs.setHighContrast(e.target.checked)}
                    />
                    <span>
                      <b>{L.highContrast}</b>
                      <small>{L.highContrastHelp}</small>
                    </span>
                  </label>
                  <label className="setting-check">
                    <input
                      type="checkbox"
                      checked={largeText}
                      onChange={(e) => prefs.setLargeText(e.target.checked)}
                    />
                    <span>
                      <b>{L.largeText}</b>
                      <small>{L.largeTextHelp}</small>
                    </span>
                  </label>
                  <label className="setting-check">
                    <input
                      type="checkbox"
                      checked={strongFocus}
                      onChange={(e) => prefs.setStrongFocus(e.target.checked)}
                    />
                    <span>
                      <b>{L.strongFocus}</b>
                      <small>{L.strongFocusHelp}</small>
                    </span>
                  </label>
                  <label className="setting-check">
                    <input
                      type="checkbox"
                      checked={dyslexiaFriendly}
                      onChange={(e) =>
                        prefs.setDyslexiaFriendly(e.target.checked)
                      }
                    />
                    <span>
                      <b>{L.dyslexia}</b>
                      <small>{L.dyslexiaHelp}</small>
                    </span>
                  </label>
                </section>
              ) : tab === "security" ? (
                <>
                  <SharedDeviceSecurity device={device} />
                  <section className="settings-group">
                    <h4>{tx("AUTOMATISCHES ABMELDEN")}</h4>
                    <label className="setting-check">
                      <input
                        type="checkbox"
                        checked={prefs.sharedDeviceAutoLogout}
                        onChange={(e) =>
                          prefs.setSharedDeviceSecurity({
                            sharedDeviceAutoLogout: e.target.checked,
                          })
                        }
                      />
                      <span>
                        <b>{tx("Benutzer bei Inaktivität automatisch abmelden")}</b>
                        <small>{tx("Nie während ON AIR, Recording, Background Audio oder kritischen Vorgängen.")}</small>
                      </span>
                    </label>
                    <label>{tx("Nach")}<select
                        value={prefs.sharedDeviceTimeoutMinutes}
                        onChange={(e) =>
                          prefs.setSharedDeviceSecurity({
                            sharedDeviceTimeoutMinutes: Number(e.target.value),
                          })
                        }
                      >
                        <option value="15">{tx("15 Minuten")}</option>
                        <option value="30">{tx("30 Minuten")}</option>
                        <option value="60">{tx("60 Minuten")}</option>
                        <option value="120">{tx("2 Stunden")}</option>
                      </select>
                    </label>
                    <label className="setting-check">
                      <input
                        type="checkbox"
                        checked={prefs.logoutAfterOffAir}
                        onChange={(e) =>
                          prefs.setSharedDeviceSecurity({
                            logoutAfterOffAir: e.target.checked,
                          })
                        }
                      />
                      <span>
                        <b>{tx("Nach Ende des Livebetriebs automatisch abmelden")}</b>
                        <small>{tx("Der Timer beginnt erst nach OFF AIR und nur ohne laufende kritische Wiedergabe.")}</small>
                      </span>
                    </label>
                  </section>
                </>
              ) : tab === "shortcuts" ? (
                <KeyboardShortcutSettings />
              ) : tab === "rewards" ? (
                <RewardSettingsPanel />
              ) : tab === "updates" ? (
                <section>
                  <h3>{t("updatesTitle")}</h3>
                  <p>
                    {t("currentVersion")}: <b>{currentVersion}</b>
                  </p>
                  {window.desktop?.updates&&!versionMetadata&&!versionMetadataFailed&&
                    <LoadingStatus>{tx("Installationsdetails werden geladen …")}</LoadingStatus>}
                  {versionMetadataFailed&&<p>{L.versionDetails} · {tx("Nicht verfügbar")}</p>}
                  {versionMetadata && (
                    <div className="version-details">
                      <h4>{L.versionDetails}</h4>
                      <dl>
                        <dt>{L.installedAt}</dt>
                        <dd>
                          {new Date(versionMetadata.installedAt).toLocaleString(
                            locale,
                          )}
                        </dd>
                        <dt>{L.modifiedAt}</dt>
                        <dd>
                          {new Date(versionMetadata.modifiedAt).toLocaleString(
                            locale,
                          )}
                        </dd>
                        <dt>{L.fileSize}</dt>
                        <dd>
                          {new Intl.NumberFormat(locale, {
                            style: "unit",
                            unit: "megabyte",
                            maximumFractionDigits: 1,
                          }).format(versionMetadata.fileSize / 1024 / 1024)}
                        </dd>
                        <dt>{L.executable}</dt>
                        <dd>{versionMetadata.executable}</dd>
                      </dl>
                    </div>
                  )}
                  {updateText && (
                    <div
                      className={`update-state ${updateStatus.state}`}
                      role={
                        updateStatus.state.includes("downloading")
                          ? "progressbar"
                          : undefined
                      }
                      aria-valuenow={updateStatus.percent}
                    >
                      <i style={{ width: `${updateStatus.percent ?? 0}%` }} />
                      {updateStatus.state==="checking"?<LoadingStatus>{updateText}</LoadingStatus>:<span>{updateText}</span>}
                      {updateStatus.state === "available" && updateSummary && (
                        <small className="update-brief">{updateSummary}</small>
                      )}
                      {updateStatus.state === "downloading" && (
                        <button
                          className="update-cancel"
                          title={tx("Download abbrechen")}
                          aria-label={tx("Update-Download abbrechen")}
                          onClick={() =>
                            void window.desktop?.updates.cancelDownload()
                          }
                        >
                          <Icon name="close" />
                        </button>
                      )}
                    </div>
                  )}
                  <div className="update-actions">
                    <button
                      className="primary"
                      disabled={
                        updateStatus.state === "checking" ||
                        updateStatus.state === "downloading" ||
                        updateStatus.state === "rollback-downloading"
                      }
                      onClick={() => void checkForUpdates()}
                    >
                      {t("checkUpdates")}
                    </button>
                    {(updateStatus.state === "available" ||
                      updateStatus.state === "cancelled") && (
                      <button
                        className="primary"
                        onClick={() => void window.desktop?.updates.download()}
                      >
                        {t("updateDownload")}
                      </button>
                    )}
                    {updateStatus.state === "downloaded" && (
                      <button
                        className="primary"
                        onClick={() => void window.desktop?.updates.install()}
                      >
                        {t("updateInstall")}
                      </button>
                    )}
                  </div>
                  {(updateStatus.state === "available" ||
                    updateStatus.state === "cancelled") && (
                    <p className="update-terms-notice">{tx("Mit der Aktualisierung stimmst du den")}{" "}
                      <button type="button" onClick={onOpenTerms}>{tx("Nutzungsbedingungen")}</button>{" "}{tx("zu.")}</p>
                  )}
                  <div className="rollback-box">
                    <h4>{L.previousVersion}</h4>
                    {previousVersion ? (
                      <>
                        <p>
                          <b>{previousVersion.version}</b> ·{" "}
                          {formatEventDate(previousVersion.publishedAt)}{" "}
                          ·{" "}
                          {new Intl.NumberFormat(locale, {
                            style: "unit",
                            unit: "megabyte",
                            maximumFractionDigits: 1,
                          }).format(previousVersion.size / 1024 / 1024)}
                        </p>
                        <button
                          disabled={
                            updateStatus.state === "rollback-downloading"
                          }
                          onClick={() => {
                            if (confirm(L.rollbackConfirm))
                              void window.desktop?.updates.rollback();
                          }}
                        >
                          {L.rollback}
                        </button>
                      </>
                    ) : previousVersionFailed ? (
                      <p role="alert">{tx("Vorherige Version konnte nicht geladen werden.")}{" "}
                        <button type="button" onClick={()=>setPreviousVersionAttempt(value=>value+1)}>{tx("Erneut versuchen")}</button>
                      </p>
                    ) : previousVersion === null||!window.desktop?.updates ? (
                      <p>{L.noPrevious}</p>
                    ) : (
                      <LoadingStatus>{tx("Vorherige Version wird gesucht …")}</LoadingStatus>
                    )}
                  </div>
                  <h4>{t("releaseNotes")}</h4>
                  <ReleaseNotesView onLoaded={setSettingsReleaseFile}/>
                  {updateStatus.releaseNotes && (
                    <div className="remote-release-notes">
                      <h4>{t("onlineReleaseNotes")}</h4>
                      <p>{plainReleaseNotes(updateStatus.releaseNotes)}</p>
                    </div>
                  )}
                </section>
              ) : tab === "audio" ? (
                <section>
                  <h3>{t("audio")}</h3>
                  <p>{L.audioHelp}</p>
                  {audioDevicesLoading&&<LoadingStatus>{tx("Audiogeräte werden geladen …")}</LoadingStatus>}
                  <div className="audio-settings">
                    <label>
                      {L.speakers}
                      <select
                        value={audioOutputDevice}
                        onChange={(e) =>
                          prefs.setAudioOutputDevice(e.target.value)
                        }
                      >
                        <option value="default">{L.systemDefault}</option>
                        {audioDevices
                          .filter(
                            (device) =>
                              device.kind === "audiooutput" &&
                              device.deviceId !== "default",
                          )
                          .map((device, index) => (
                            <option
                              key={device.deviceId}
                              value={device.deviceId}
                            >
                              {device.label || `${L.speakers} ${index + 1}`}
                            </option>
                          ))}
                      </select>
                    </label>
                    <label>
                      {L.microphone}
                      <select
                        value={audioInputDevice}
                        onChange={(e) =>
                          prefs.setAudioInputDevice(e.target.value)
                        }
                      >
                        <option value="default">{L.systemDefault}</option>
                        {audioDevices
                          .filter(
                            (device) =>
                              device.kind === "audioinput" &&
                              device.deviceId !== "default",
                          )
                          .map((device, index) => (
                            <option
                              key={device.deviceId}
                              value={device.deviceId}
                            >
                              {device.label || `${L.microphone} ${index + 1}`}
                            </option>
                          ))}
                      </select>
                    </label>
                    <label>
                      {L.volume}
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={outputVolume}
                        onChange={(e) =>
                          prefs.setOutputVolume(Number(e.target.value))
                        }
                      />
                      <output>{outputVolume}%</output>
                    </label>
                    <label>
                      {L.inputGain}
                      <input
                        type="range"
                        min="0"
                        max="200"
                        value={inputGain}
                        onChange={(e) =>
                          prefs.setInputGain(Number(e.target.value))
                        }
                      />
                      <output>{inputGain}%</output>
                    </label>
                    <label className="setting-check">
                      <input
                        type="checkbox"
                        checked={noiseSuppression}
                        onChange={(e) =>
                          prefs.setNoiseSuppression(e.target.checked)
                        }
                      />
                      <span>
                        <b>{L.noiseSuppression}</b>
                      </span>
                    </label>
                    <label className="setting-check">
                      <input
                        type="checkbox"
                        checked={echoCancellation}
                        onChange={(e) =>
                          prefs.setEchoCancellation(e.target.checked)
                        }
                      />
                      <span>
                        <b>{L.echoCancellation}</b>
                      </span>
                    </label>
                    <label className="setting-check audio-preview-setting">
                      <input type="checkbox" checked={playAudioInPreview} onChange={(event)=>prefs.setPlayAudioInPreview(event.target.checked)}/>
                      <span><b>{tx("Radio und Audio in der Vorschau wiedergeben")}</b><small>{tx("Ist diese Option aus, startet verknüpftes Audio erst bei ON AIR. Manuelles Vorhören bleibt möglich.")}</small></span>
                    </label>
                    <div className="audio-test">
                      <button onClick={() => void testSpeakers()}>
                        {L.testSpeaker}
                      </button>
                      <button
                        className={micTesting ? "danger-button" : ""}
                        onClick={() => void toggleMicrophone()}
                      >
                        {micTesting ? L.stopTest : L.testMicrophone}
                      </button>
                    </div>
                    <label>
                      {L.micLevel}
                      <div className="mic-meter">
                        <i style={{ width: `${micLevel}%` }} />
                      </div>
                    </label>
                  </div>
                </section>
              ) : tab === "display" ? (
                <>
                <section>
                  {displaysLoading&&<LoadingStatus>{tx("Bildschirme werden geladen …")}</LoadingStatus>}
                  <h3>{t("displayTitle")}</h3>
                  <p>{t("displayHelp")}</p>
                  <div className="display-heading">
                    <h4>{tx("Bildschirme")}</h4>
                    <button
                      title={tx("Anzeigen identifizieren")}
                      disabled={!window.desktop}
                      onClick={() =>
                        void window.desktop?.identifyDisplays(displayRoles)
                      }
                    >
                      <Icon name="desktop_windows" /> {tx("Anzeigen identifizieren")}</button>
                  </div>
                  <div className="display-list">
                    {displays.map((display, index) => {
                      const current = (
                        display.primary
                          ? "operator"
                          : (displayRoles[String(display.id)] ?? "unused")
                      ) as DisplayRole;
                      return (
                        <article className="display-card" key={display.id}>
                          <b>{index + 1}</b>
                          <div>
                            <strong>
                              {display.label ||
                                t("displayNumber", { number: index + 1 })}
                            </strong>
                            <span>
                              {display.bounds.width} × {display.bounds.height} ·{" "}
                              {display.scaleFactor}{tx("× · X")} {display.bounds.x} {tx("/ Y")}{" "}
                              {display.bounds.y} · {display.rotation}°
                            </span>
                            {display.primary && (
                              <small>{t("controlSurface")}</small>
                            )}
                          </div>
                          <label>{tx("Verwendung")}<select
                              disabled={!canConfigure || display.primary}
                              value={current}
                              onChange={(event) =>
                                setDisplayRole(
                                  display.id,
                                  event.target.value as DisplayRole,
                                )
                              }
                            >
                              <option value="unused">{t("unassigned")}</option>
                              <option value="operator">
                                {t("controlSurface")}
                              </option>
                              <option value="main">MAIN</option>
                              <option value="stage">STAGE</option>
                              <option value="notes">{tx("NOTES")}</option>
                              <option value="livestream">LIVESTREAM</option>
                              <option value="lobby">{tx("LOBBY")}</option>
                            </select>
                          </label>
                        </article>
                      );
                    })}
                  </div>
                  {!canConfigure && (
                    <div className="notice">{t("noPermission")}</div>
                  )}
                  {!window.desktop && (
                    <div className="notice">{t("displayDesktopOnly")}</div>
                  )}
                </section>
                <StageLayoutSettings />
                </>
              ) : tab === "audioRouting" ? (
                <AudioRoutingSettings />
              ) : tab === "audioEqualizer" ? (
                <AudioEqualizerSettings />
              ) : tab === "songTranslations" ? null : tab === "presentation" ? (
                <>
                  <PreviewViewSettings />
                  <LiveViewResetSettings />
                  <SectionInfoSettings canEdit={canEditPresentation}/>
                  <TimelineSettings />
                </>
              ) : tab === "slides" ? (
                <PresentationTransitionSettings />
              ) : tab === "announcements" ? (
                <AnnouncementSettings />
              ) : tab === "notices" ? (
                <>
                  <AnnouncementBannerSettings />
                  <WeatherWarningSettings />
                  <CcliSettingsPanel />
                  <FollowAlongSettings />
                  <LowerThirdSettingsPanel />
                  <section className="settings-group"><h3>{tx("Hinweise offizieller Stellen")}</h3><p>{tx("Optionale, trackingfreie Hinweise offizieller Stellen für Vor- und Nachprogramm. Inhalte können nicht redaktionell verändert werden und sind standardmäßig deaktiviert.")}</p><label><input type="checkbox" checked={prefs.publicInterest.enabled} onChange={event=>prefs.setPublicInterest({enabled:event.target.checked})}/> {tx("Gemeinwohl-Hinweise aktivieren")}</label><label><input type="checkbox" checked={prefs.publicInterest.preLoop} onChange={event=>prefs.setPublicInterest({preLoop:event.target.checked})}/> {tx("Im Vorprogramm")}</label><label><input type="checkbox" checked={prefs.publicInterest.postLoop} onChange={event=>prefs.setPublicInterest({postLoop:event.target.checked})}/> {tx("Im Nachprogramm")}</label><label>{tx("Einblenddauer")} <input className="settings-number-input" type="number" min="8" max="30" value={prefs.publicInterest.durationSeconds} onChange={event=>prefs.setPublicInterest({durationSeconds:Number(event.target.value)})}/> {tx("Sekunden")}</label><label>{tx("Häufigkeit")}<select value={prefs.publicInterest.interval} onChange={event=>prefs.setPublicInterest({interval:Number(event.target.value) as 3|5|10})}><option value="3">{tx("Nach 3 Loop-Elementen")}</option><option value="5">{tx("Nach 5 Loop-Elementen")}</option><option value="10">{tx("Nach 10 Loop-Elementen")}</option></select></label><label><input type="checkbox" checked={prefs.publicInterest.showQr} onChange={event=>prefs.setPublicInterest({showQr:event.target.checked})}/> {tx("QR-Code zur offiziellen Quelle anzeigen")}</label></section>
                </>
              ) : tab === "sermonRecording" ? (
                <SermonRecordingSettings />
              ) : tab === "localAi" ? (
                <LocalModelSettings />
              ) : tab === "lightingMidi" ? (
                <MidiSettings />
              ) : tab === "sharedSettings" ? (
                <SharedSettingsPanel />
              ) : tab === "remote" ? (
                <RemoteCenter />
              ) : tab === "videoInput" ? (
                <VideoInputSettings />
              ) : tab === "quickScreens" ? (
                <QuickScreenSettings />
              ) : tab === "fonts" ? (
                <>
                  {/* Slides use Inter now; the former Cera Pro file option is no longer shown. */}
                  <FontSettings />
                </>
              ) : (
                <section>
                  <h3>{tabName(tab)}</h3>
                  <p>{t("sectionUnavailable")}</p>
                </section>
              )}
              {tab === "songTranslations" && <section className="settings-group">
                <h3>{tx("SONG · ÜBERSETZUNGEN")}</h3>
                <p>{tx("Füge im Song-Editor unter INHALT eine Übersetzung zu den jeweiligen Lyrics hinzu. Der Originaltext bleibt unverändert; diese Einstellung bestimmt die Darstellung auf diesem Gerät.")}</p>
                <div className="song-translation-setting"><label>{tx("Übersetzungen anzeigen")}<select value={prefs.songTranslationMode} onChange={event=>prefs.setSongTranslationMode(event.target.value as SongTranslationMode)}>{translationModes.map(mode=><option key={mode.value} value={mode.value}>{tx(mode.label)}</option>)}</select></label><SongTranslationPreview mode={prefs.songTranslationMode}/></div>
                <p>{tx("Standard ist die Übersetzung unter der Strophe in Klammern. Ohne Übersetzung erscheint immer der Originaltext, auch bei „Nur Übersetzung“. Bei zeilenweiser Darstellung sollten Original und Übersetzung gleich viele Zeilen haben. Prüfe vor ON AIR, ob beide Texte in die Folienfläche passen.")}</p>
                <p>{tx("Eine Änderung wird für eine bereits live geschaltete Folie erst beim erneuten Senden wirksam. Die STAGE-Akkordansicht bleibt beim Originaltext.")}</p>
                <TranslationPackSettings />
              </section>}
              {tab === "general" && (
                <>
                <section className="settings-group window-start-settings">
                  <h4>{tx("FENSTER & START")}</h4>
                  <label><input type="checkbox" checked={operatorPrefs.openAtLogin===true} disabled={!operatorPrefs.loginStartupSupported} onChange={event=>void setOperatorPreference({openAtLogin:event.target.checked})}/> {tx("GottesdienstRegie bei der Windows-Anmeldung öffnen")}</label>
                  <label><input type="checkbox" checked={operatorPrefs.checkUpdatesAtLogin===true} disabled={!operatorPrefs.loginStartupSupported} onChange={event=>void setOperatorPreference({checkUpdatesAtLogin:event.target.checked})}/> {tx("Bei der Windows-Anmeldung im Hintergrund nach Updates suchen")}</label>
                  <p>{tx("Beide Optionen sind standardmäßig aus und gelten für die installierte Windows-App. Die Hintergrundprüfung öffnet keine Bedienoberfläche und keine Ausgänge, startet kein Audio und beendet sich nach der Prüfung. Ein verfügbares Update wird über Windows gemeldet; die Installation wählst du selbst. Sind beide Optionen aktiv, öffnet sich die App einmal normal. Die automatische Updatesuche beim normalen Programmstart bleibt separat unter „Updates“ einstellbar.")}</p>
                  <label><input type="checkbox" checked={operatorPrefs.preventDisplaySleep!==false} onChange={event=>void setOperatorPreference({preventDisplaySleep:event.target.checked})}/> {tx("Bildschirmschoner und automatisches Ausschalten des Bildschirms verhindern")}</label>
                  <p>{tx("Standardmäßig aktiv, solange GottesdienstRegie geöffnet ist. Beim Beenden wird der Schutz freigegeben. Manuelles Sperren, Zuklappen und verbindliche Sicherheitsrichtlinien werden nicht umgangen.")}</p>
                  <label>{tx("Startmodus")}<select
                      value={operatorPrefs.windowStartMode}
                      onChange={(e) =>
                        void setOperatorPreference({
                          windowStartMode: e.target
                            .value as DesktopOperatorPreferences["windowStartMode"],
                        })
                      }
                    >
                      <option value="fullscreen">{tx("Vollbild")}</option>
                      <option value="maximized">{tx("Maximiert")}</option>
                      <option value="window">{tx("Fenster")}</option>
                      <option value="restore">{tx("Letzten Fensterzustand wiederherstellen")}</option>
                    </select>
                  </label>
                  <label>{tx("Bedienoberfläche beim Programmstart auf")}<select
                      value={operatorPrefs.operatorDisplayTarget}
                      onChange={(e) =>
                        void setOperatorPreference({
                          operatorDisplayTarget: e.target
                            .value as DesktopOperatorPreferences["operatorDisplayTarget"],
                        })
                      }
                    >
                      <option value="primary">{tx("Primärer Bildschirm")}</option>
                      <option value="last">{tx("Letzter Bedienbildschirm")}</option>
                    </select>
                  </label>
                  <p>{tx("F11 schaltet das Bedienfenster vorübergehend in den Vollbildmodus oder zurück. MAIN, STAGE, Videos und Timer bleiben dabei unverändert.")}</p>
                </section>
                <StorageSettings />
                </>
              )}
              {tab === "updates" && (
                <section className="update-product-details">
                  <div className="settings-group">
                    <h4>{tx("AKTUELLE VERSION")}</h4>
                    <dl>
                      <dt>{tx("Produkt")}</dt>
                      <dd>
                        {versionLabel(currentVersion)}{" "}
                        {installedIsBeta && (
                          <em className="beta-badge">{tx("BETA")}</em>
                        )}
                      </dd>
                      <dt>{tx("Veröffentlicht")}</dt>
                      <dd>{releaseDate?formatEventDate(releaseDate):"—"}</dd>
                      <dt>{tx("Update-Kanal")}</dt>
                      <dd>{operatorPrefs.betaUpdates ? tx("BETA") : tx("Stabil")}</dd>
                      <dt>{tx("Status")}</dt>
                      <dd>{tx("Aktuell")}</dd>
                    </dl>
                    <label className="setting-check">
                      <input
                        type="checkbox"
                        checked={operatorPrefs.automaticUpdates}
                        onChange={(e) =>
                          void setOperatorPreference({
                            automaticUpdates: e.target.checked,
                          })
                        }
                      />
                      <span>
                        <b>{tx("Automatisch nach Updates suchen")}</b>
                      </span>
                    </label>
                    <label className="setting-check">
                      <input
                        type="checkbox"
                        checked={operatorPrefs.autoDownloadUpdates}
                        onChange={(e) =>
                          void setOperatorPreference({
                            autoDownloadUpdates: e.target.checked,
                          })
                        }
                      />
                      <span>
                        <b>{tx("Updates automatisch herunterladen")}</b>
                      </span>
                    </label>
                    <label className="setting-check">
                      <input
                        type="checkbox"
                        checked={operatorPrefs.installUpdatesOnQuit}
                        onChange={(e) =>
                          void setOperatorPreference({
                            installUpdatesOnQuit: e.target.checked,
                          })
                        }
                      />
                      <span>
                        <b>{tx("Heruntergeladene Updates beim Beenden installieren")}</b>
                        <small>{tx("Die Anwendung installiert das fertige Update automatisch, sobald GottesdienstRegie beendet wird.")}</small>
                      </span>
                    </label>
                  </div>
                  <div className="settings-group update-channel">
                    <h4>{tx("Update-Kanal")}</h4>
                    <div className="channel-row">
                      <span>
                        <b>{tx("Stabile Updates")}</b>
                        <small>{tx("Standardmäßig aktiviert")}</small>
                      </span>
                    </div>
                    <label className="setting-check">
                      <input
                        type="checkbox"
                        checked={operatorPrefs.betaUpdates}
                        onChange={(event) => {
                          if (!event.target.checked)
                            void setOperatorPreference({ betaUpdates: false });
                          else if (operatorPrefs.betaWarningAccepted)
                            void setOperatorPreference({ betaUpdates: true });
                          else setBetaConfirm(true);
                        }}
                      />
                      <span>
                        <b>{tx("Beta-Updates erhalten")}</b>
                        <small>{tx("Erhalte Vorabversionen mit neuen Funktionen und Verbesserungen, bevor sie regulär veröffentlicht werden. Beta-Versionen können noch Fehler enthalten.")}</small>
                      </span>
                    </label>
                    <dl>
                      <dt>{tx("Aktueller Kanal")}</dt>
                      <dd>
                        {operatorPrefs.betaUpdates ? tx("BETA") : tx("Stabil")}{" "}
                        {operatorPrefs.betaUpdates && (
                          <em className="beta-badge">{tx("BETA")}</em>
                        )}
                      </dd>
                    </dl>
                  </div>
                  {previousVersion && (
                    <div className="settings-group previous-version-detail">
                      <h4>
                        {installedIsBeta
                          ? tx("STABILE VERSION")
                          : tx("Vorherige Version")}
                      </h4>
                      <dl>
                        <dt>{tx("Version")}</dt>
                        <dd>{previousVersion.version}</dd>
                        <dt>{tx("Veröffentlicht")}</dt>
                        <dd>
                          {formatEventDate(previousVersion.publishedAt)}
                        </dd>
                        <dt>{tx("Build")}</dt>
                        <dd>{previousVersion.version}</dd>
                        <dt>{tx("Downloadgröße")}</dt>
                        <dd>
                          {new Intl.NumberFormat(locale, {
                            style: "unit",
                            unit: "megabyte",
                            maximumFractionDigits: 1,
                          }).format(previousVersion.size / 1024 / 1024)}
                        </dd>
                        <dt>{tx("Installierte Architektur")}</dt>
                        <dd>{tx("Windows x64")}</dd>
                        <dt>{tx("Veröffentlichungskanal")}</dt>
                        <dd>{tx("Stabil")}</dd>
                        <dt>{tx("Status")}</dt>
                        <dd>{tx("Für eine Wiederherstellung verfügbar")}</dd>
                      </dl>
                      <p>{tx("Diese Version kann installiert werden, wenn nach einem Update Probleme auftreten. Vor dem Wechsel werden Kompatibilität und Präsentationsformat geprüft; bei möglichen Einschränkungen wird ein Backup angeboten.")}</p>
                      <button
                        disabled={updateStatus.state === "rollback-downloading"}
                        onClick={() => void safeRollback()}
                      >
                        {installedIsBeta
                          ? tx("ZUR STABILEN VERSION ZURÜCKKEHREN")
                          : tx("VORHERIGE VERSION INSTALLIEREN")}
                      </button>
                    </div>
                  )}
                </section>
              )}
              </div>
            </main>
          </div>
        </div>
      </div>
      {betaConfirm && (
        <div className="modal-backdrop beta-confirm-layer">
          <div
            className="beta-confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="beta-confirm-title"
          >
            <header>
              <Icon name="experiment" />
              <h2 id="beta-confirm-title">{tx("BETA-UPDATES AKTIVIEREN")}</h2>
            </header>
            <p>{tx("Beta-Versionen enthalten neue Funktionen früher, können aber noch Fehler oder unfertige Bereiche enthalten.")}</p>
            <p>{tx("Du kannst jederzeit wieder zum stabilen Update-Kanal wechseln.")}</p>
            <footer>
              <button onClick={() => setBetaConfirm(false)}>{tx("ABBRECHEN")}</button>
              <button
                className="primary"
                onClick={() => {
                  setBetaConfirm(false);
                  void setOperatorPreference({
                    betaUpdates: true,
                    betaWarningAccepted: true,
                  });
                }}
              >{tx("BETA-UPDATES AKTIVIEREN")}</button>
            </footer>
          </div>
        </div>
      )}
    </>
  );
}

function roleLabel(t: Translator, role: string) {
  const labels: Record<string, TranslationKey> = {
    viewer: "roleViewer",
    presenter: "rolePresenter",
    editor: "roleEditor",
    admin: "roleAdmin",
  };
  return labels[role] ? t(labels[role]) : role.toUpperCase();
}

function HelpModal({ close }: { close: () => void }) {
  const { t, language, germanRegion } = useI18n();
  const catalog = getHelpCatalog(language,germanRegion);
  const [query,setQuery]=useState('');
  const [selected,setSelected]=useState(()=>localStorage.getItem('gottesdienstregie.help-topic')||'Erste Schritte');
  const article=catalog.topics.find(topic=>topic.id===selected)??catalog.topics[0];
  const filtered=catalog.topics.filter(topic=>(topic.title+' '+topic.body).toLocaleLowerCase(language==='gsw'?'de-CH':language).includes(query.toLocaleLowerCase(language==='gsw'?'de-CH':language)));
  useEffect(()=>{const key=(event:KeyboardEvent)=>{if(event.key==='Escape')close()};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[close]);
  useEffect(()=>{localStorage.setItem('gottesdienstregie.help-topic',selected)},[selected]);
  const screenshot = helpScreenshot(article.id);
  return <div className="modal-backdrop">
    <div className="help-dialog documentation" role="dialog" aria-modal="true" aria-label={catalog.ui.title} lang={language} dir={language==='ar'?'rtl':'ltr'}>
      <header><h2>{catalog.ui.title}</h2><label><Icon name="search"/><input aria-label={catalog.ui.searchPlaceholder} placeholder={catalog.ui.searchPlaceholder} value={query} onChange={event=>setQuery(event.target.value)}/></label><button onClick={close} title={t('close')}><X/></button></header>
      <div className="help-layout">
        <nav>{filtered.length===0&&<p>{catalog.ui.noResults}</p>}{filtered.map(topic=><button key={topic.id} className={`${selected===topic.id?'active ':''}${topic.section?'help-section-title':''}`} onClick={()=>setSelected(topic.id)}>{topic.title}</button>)}</nav>
        <article key={article.id}>
          <HelpArticleView article={article} locale={language} germanRegion={germanRegion} onOpenTopic={setSelected} screenshot={screenshot?{src:'./help/'+screenshot,caption:`${catalog.ui.screenshotLabel} · ${article.title}`,alt:article.title}:undefined}/>
          {article.id==='Versionsinformationen'&&<ReleaseNotesView/>}
          {article.id==='Support'&&<button onClick={()=>void window.desktop?.openExternal('https://cmoere.github.io/GottesdienstRegie/report/')}>{article.title} <Icon name="open_in_new"/></button>}
        </article>
      </div>
    </div>
  </div>;
}

function LogoutDialog({
  cancel,
  confirm,
}: {
  cancel: () => void;
  confirm: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="modal-backdrop">
      <div
        className="confirm-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="logout-title"
      >
        <div className="confirm-icon">
          <Icon name="logout" />
        </div>
        <h2 id="logout-title">{t("logoutConfirmTitle")}</h2>
        <p>{t("logoutConfirmText")}</p>
        <div>
          <button onClick={cancel}>{t("staySignedIn")}</button>
          <button className="danger-button" onClick={confirm}>
            {t("logoutNow")}
          </button>
        </div>
      </div>
    </div>
  );
}

function ServiceItemRenameDialog({
  item,
  close,
}: {
  item: ServiceItem;
  close: () => void;
}) {
  const {tx}=useI18n();
  const [title, setTitle] = useState(item.title);
  const save = () => {
    const value = title.trim();
    if (!value) return;
    usePresentation.getState().updateItem(item.id, { title: value });
    close();
  };
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [close]);
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <form
        className="rename-item-dialog"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <h2>{tx("ELEMENT UMBENENNEN")}</h2>
        <p>{tx("Der neue Name erscheint sofort im Ablauf und wird über Autosave und Synchronisation gespeichert.")}</p>
        <label>{tx("Elementname")}<input
            autoFocus
            maxLength={160}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onFocus={(event) => event.currentTarget.select()}
          />
        </label>
        <footer>
          <button type="button" onClick={close}>{tx("ABBRECHEN")}</button>
          <button className="primary" disabled={!title.trim()}>{tx("Umbenennen")}</button>
        </footer>
      </form>
    </div>
  );
}


function InterfaceTour({ close }: { close: () => void }) {
  const {tx}=useI18n();
const tourSteps = [
  {
    title: tx("Willkommen in GottesdienstRegie"),
    image: "./help/operator-workspace.png",
    focus: "center",
    text: tx("Hier planst du den vollständigen Gottesdienst, bereitest Folien vor und steuerst die getrennte Publikumsausgabe. Auswahl, Vorschau und MAIN sind bewusst voneinander getrennt."),
    points: [
      tx("Links: Ablauf mit Vor-, Haupt- und Nachprogramm"),
      tx("Mitte: Folien und große Arbeitsvorschau"),
      tx("Oben: Bearbeiten, Vorschau, Preflight und ON AIR"),
    ],
  },
  {
    title: tx("Minimum Viable Product (MVP)"),
    image: "./help/operator-workspace.png",
    focus: "center",
    text: tx("Die Software wurde als Minimum Viable Product (MVP) entwickelt. Sie wurde als erste minimal funktionsfähige Version veröffentlicht, um Nutzerfeedback zu sammeln und die Weiterentwicklung direkt an den Anforderungen der Nutzer:innen auszurichten."),
    points: [
      tx("Rückmeldungen helfen, Fehlentwicklungen zu vermeiden"),
      tx("Die Weiterentwicklung orientiert sich am tatsächlichen Bedarf"),
      tx("Wir freuen uns über jede Rückmeldung, damit die Software so wird, wie ihr sie braucht"),
    ],
  },
  {
    title: tx("Präsentation und Veranstaltung"),
    image: "./help/operator-workspace.png",
    focus: "left",
    text: tx("Der Präsentationskopf verbindet den geöffneten Ablauf mit dem passenden Termin. Die Verknüpfung ist Voraussetzung für ON AIR und übernimmt Datum sowie planmäßige Servicezeit."),
    points: [
      tx("Titel anklicken, um ihn direkt zu bearbeiten"),
      tx("Veranstaltung auswählen und Änderung speichern"),
      tx("Ausfallende Termine bleiben sichtbar, sind aber gesperrt"),
    ],
  },
  {
    title: tx("Inhalte sicher vorbereiten"),
    image: "./help/operator-workspace.png",
    focus: "left",
    text: tx("ServiceItems lassen sich auswählen, ziehen, gruppieren, ausblenden oder über das Rechtsklickmenü bearbeiten. Editoränderungen verändern eine bereits live sichtbare Folie nicht rückwirkend."),
    points: [
      tx("Strg-Klick für Mehrfachauswahl"),
      tx("Strg+R öffnet den eigenen Umbenennen-Dialog"),
      tx("Rechtsklick bietet nur passende Aktionen"),
    ],
  },
  {
    title: tx("Medien finden und verwenden"),
    image: "./help/media-library.png",
    focus: "center",
    text: tx("Die Medienbibliothek trennt Team-Cloud, Community und Unsplash. Suche, Dateityp, Favoriten und zuletzt verwendete Medien können kombiniert werden."),
    points: [
      tx("Unsplash besitzt einen eingerichteten App-Zugang"),
      tx("Filter ohne Treffer lassen sich mit einem Klick zurücksetzen"),
      tx("Mehr laden erweitert die Ergebnisliste in überschaubaren Schritten"),
    ],
  },
  {
    title: tx("Ausgänge und Audio prüfen"),
    image: "./help/settings-window.png",
    focus: "center",
    text: tx("Richte MAIN und die getrennten Audioausgänge vor dem Gottesdienst ein. Preflight meldet fehlende Geräte, Medien und Verknüpfungen, bevor etwas live geschaltet wird."),
    points: [
      tx("MAIN ist die Publikumsausgabe"),
      tx("Preview/Vorhören gehört auf den Bedienkopfhörer"),
      tx("Ein grüner Status erscheint erst nach echter Bestätigung"),
    ],
  },
  {
    title: tx("Vorschau und ON AIR"),
    image: "./help/operator-workspace.png",
    focus: "top",
    text: tx("In der Vorschau kontrollierst du Folien, ohne MAIN zu verändern. Erst ON AIR beziehungsweise „Mit dieser Folie ON AIR gehen“ übernimmt den Inhalt in die Live-Ausgabe."),
    points: [
      tx("Umschalt+F5 startet oder beendet ON AIR"),
      tx("Pfeiltasten navigieren während des Livebetriebs"),
      tx("OFF AIR beendet auch Background Audio sicher"),
    ],
  },
];

  const [step, setStep] = useState(0),
    current = tourSteps[step];
  const finish = () => {
    localStorage.setItem("gottesdienstregie.interface-tour", "done");
    close();
  };
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish();
      if (event.key === "ArrowRight")
        setStep((value) => Math.min(tourSteps.length - 1, value + 1));
      if (event.key === "ArrowLeft") setStep((value) => Math.max(0, value - 1));
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  return (
    <div className="modal-backdrop">
      <section className="tour-dialog">
        <header>
          <div>
            <Icon name="explore" />
            <h2>{tx("BENUTZEROBERFLÄCHE KENNENLERNEN")}</h2>
          </div>
          <small>
            {step + 1} / {tourSteps.length}
          </small>
        </header>
        <div className="tour-body">
          <div className={`tour-visual tour-focus-${current.focus}`}>
            <img
              src={current.image}
              alt={tx("Echte Aufnahme der GottesdienstRegie-Oberfläche")}
            />
          </div>
          <article className="tour-copy">
            <span className="eyebrow">{tx("SCHRITT")} {step + 1}</span>
            <h3>{current.title}</h3>
            <p>{current.text}</p>
            <ul>
              {current.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <p>
              <b>{tx("Tipp:")}</b> {tx("Öffne später Hilfe → Benutzeroberfläche kennenlernen, um diese Einführung jederzeit erneut anzusehen.")}</p>
          </article>
        </div>
        <footer>
          <div className="tour-dots">
            {tourSteps.map((_, index) => (
              <i className={index === step ? "active" : ""} key={index} />
            ))}
          </div>
          <button onClick={finish}>{tx("ÜBERSPRINGEN")}</button>
          <button
            disabled={step === 0}
            onClick={() => setStep((value) => value - 1)}
          >{tx("ZURÜCK")}</button>
          {step < tourSteps.length - 1 ? (
            <button
              className="primary"
              onClick={() => setStep((value) => value + 1)}
            >{tx("WEITER")}</button>
          ) : (
            <button className="primary" onClick={finish}>{tx("FERTIG")}</button>
          )}
        </footer>
      </section>
    </div>
  );
}

const reportText: Record<
  Language,
  [string, string, string, string, string, string, string, string, string]
> = {
  de: [
    "FEHLER MELDEN",
    "Beschreibe das Problem so genau, dass es nachvollzogen werden kann. Passwörter, Anmeldecodes und vertrauliche Inhalte dürfen nicht enthalten sein.",
    "Kurztitel",
    "Was ist passiert?",
    "Schritte zum Nachstellen",
    "Was sollte stattdessen passieren?",
    "Diagnoseinformationen beifügen",
    "ABBRECHEN",
    "BERICHT AUF GITHUB ÖFFNEN",
  ],
  gsw: [
    "FÄHLER MELDE",
    "Beschriib s Problem möglichst genau. Kei Passwörter oder Amäldecode iifüege.",
    "Kurztitel",
    "Was isch passiert?",
    "Schritt zum Nachstelle",
    "Was sött passiere?",
    "Diagnoseinformatione aahänge",
    "ABBRÄCHE",
    "BERICHT UF GITHUB ÖFFNE",
  ],
  en: [
    "REPORT A BUG",
    "Describe the problem clearly enough to reproduce it. Never include passwords, sign-in codes or confidential content.",
    "Short title",
    "What happened?",
    "Steps to reproduce",
    "What should have happened?",
    "Include diagnostics",
    "CANCEL",
    "OPEN REPORT ON GITHUB",
  ],
  da: [
    "RAPPORTÉR EN FEJL",
    "Beskriv problemet, så det kan genskabes. Medtag aldrig adgangskoder eller fortrolige oplysninger.",
    "Kort titel",
    "Hvad skete der?",
    "Trin til at genskabe",
    "Hvad skulle der ske?",
    "Medtag diagnostik",
    "ANNULLER",
    "ÅBN RAPPORT PÅ GITHUB",
  ],
  sv: [
    "RAPPORTERA ETT FEL",
    "Beskriv problemet så att det kan återskapas. Ta aldrig med lösenord eller känsliga uppgifter.",
    "Kort titel",
    "Vad hände?",
    "Steg för att återskapa",
    "Vad skulle ha hänt?",
    "Inkludera diagnostik",
    "AVBRYT",
    "ÖPPNA RAPPORT PÅ GITHUB",
  ],
  no: [
    "RAPPORTER EN FEIL",
    "Beskriv problemet slik at det kan gjenskapes. Ikke ta med passord eller fortrolige data.",
    "Kort tittel",
    "Hva skjedde?",
    "Trinn for å gjenskape",
    "Hva skulle ha skjedd?",
    "Ta med diagnostikk",
    "AVBRYT",
    "ÅPNE RAPPORT PÅ GITHUB",
  ],
  fi: [
    "ILMOITA VIRHEESTÄ",
    "Kuvaile ongelma niin, että se voidaan toistaa. Älä lisää salasanoja tai luottamuksellisia tietoja.",
    "Lyhyt otsikko",
    "Mitä tapahtui?",
    "Toistamisvaiheet",
    "Mitä olisi pitänyt tapahtua?",
    "Liitä diagnostiikka",
    "PERUUTA",
    "AVAA RAPORTTI GITHUBISSA",
  ],
  nl: [
    "FOUT MELDEN",
    "Beschrijf het probleem zodat het kan worden gereproduceerd. Voeg nooit wachtwoorden of vertrouwelijke gegevens toe.",
    "Korte titel",
    "Wat is er gebeurd?",
    "Stappen om te reproduceren",
    "Wat had er moeten gebeuren?",
    "Diagnostiek toevoegen",
    "ANNULEREN",
    "RAPPORT OP GITHUB OPENEN",
  ],
  fr: [
    "SIGNALER UN BUG",
    "Décrivez le problème afin de pouvoir le reproduire. N’ajoutez jamais de mots de passe ni de données confidentielles.",
    "Titre court",
    "Que s’est-il passé ?",
    "Étapes de reproduction",
    "Que devait-il se passer ?",
    "Joindre le diagnostic",
    "ANNULER",
    "OUVRIR SUR GITHUB",
  ],
  es: [
    "INFORMAR DE UN ERROR",
    "Describe el problema para poder reproducirlo. No incluyas contraseñas ni datos confidenciales.",
    "Título breve",
    "¿Qué ocurrió?",
    "Pasos para reproducirlo",
    "¿Qué debería haber ocurrido?",
    "Incluir diagnóstico",
    "CANCELAR",
    "ABRIR INFORME EN GITHUB",
  ],
  it: [
    "SEGNALA UN ERRORE",
    "Descrivi il problema in modo riproducibile. Non includere password o dati riservati.",
    "Titolo breve",
    "Che cosa è successo?",
    "Passaggi per riprodurre",
    "Che cosa doveva succedere?",
    "Includi diagnostica",
    "ANNULLA",
    "APRI SU GITHUB",
  ],
  pl: [
    "ZGŁOŚ BŁĄD",
    "Opisz problem tak, aby można go było odtworzyć. Nie podawaj haseł ani poufnych danych.",
    "Krótki tytuł",
    "Co się stało?",
    "Kroki odtworzenia",
    "Co powinno się stać?",
    "Dołącz diagnostykę",
    "ANULUJ",
    "OTWÓRZ W GITHUB",
  ],
  "pt-BR": [
    "RELATAR UM ERRO",
    "Descreva o problema para que possa ser reproduzido. Não inclua senhas nem dados confidenciais.",
    "Título curto",
    "O que aconteceu?",
    "Etapas para reproduzir",
    "O que deveria acontecer?",
    "Incluir diagnóstico",
    "CANCELAR",
    "ABRIR NO GITHUB",
  ],
  uk: [
    "ПОВІДОМИТИ ПРО ПОМИЛКУ",
    "Опишіть проблему так, щоб її можна було відтворити. Не додавайте паролі чи конфіденційні дані.",
    "Короткий заголовок",
    "Що сталося?",
    "Кроки відтворення",
    "Що мало статися?",
    "Додати діагностику",
    "СКАСУВАТИ",
    "ВІДКРИТИ В GITHUB",
  ],
  ru: [
    "СООБЩИТЬ ОБ ОШИБКЕ",
    "Опишите проблему так, чтобы её можно было воспроизвести. Не добавляйте пароли и конфиденциальные данные.",
    "Краткий заголовок",
    "Что произошло?",
    "Шаги воспроизведения",
    "Что должно было произойти?",
    "Добавить диагностику",
    "ОТМЕНА",
    "ОТКРЫТЬ В GITHUB",
  ],
  tr: [
    "HATA BİLDİR",
    "Sorunu yeniden oluşturulabilecek şekilde açıklayın. Parola veya gizli bilgi eklemeyin.",
    "Kısa başlık",
    "Ne oldu?",
    "Yeniden oluşturma adımları",
    "Ne olması gerekiyordu?",
    "Tanı bilgilerini ekle",
    "İPTAL",
    "GITHUB’DA AÇ",
  ],
  ar: [
    "الإبلاغ عن خطأ",
    "صِف المشكلة بحيث يمكن إعادة إنتاجها. لا تُضف كلمات مرور أو بيانات سرية.",
    "عنوان مختصر",
    "ماذا حدث؟",
    "خطوات إعادة الإنتاج",
    "ماذا كان يجب أن يحدث؟",
    "إرفاق معلومات التشخيص",
    "إلغاء",
    "فتح البلاغ على GITHUB",
  ],
};
type FeedbackType = "bug" | "change" | "feature";
function ReportIssueDialog({
  close,
  initialType = "bug",
}: {
  close: () => void;
  initialType?: FeedbackType;
}) {
  const {tx}=useI18n();
  const language = usePreferences((state) => state.language),
    T = language === "de" ? reportText.de.map(text=>tx(text)) : reportText[language] ?? reportText.en,
    [type, setType] = useState<FeedbackType>(initialType),
    [title, setTitle] = useState(""),
    [actual, setActual] = useState(""),
    [steps, setSteps] = useState(""),
    [expected, setExpected] = useState(""),
    [diagnostics, setDiagnostics] = useState(true),
    [media, setMedia] = useState<File[]>([]),
    isBug = type === "bug";
  async function submit() {
    const version =
        (await window.desktop?.updates.currentVersion().catch(() => "?")) ??
        "?",
      payload = {
        type,
        title: title.trim(),
        actual,
        steps,
        expected,
        description: actual,
        reason: steps,
        media: media.map((file) => ({
          name: file.name,
          type: file.type,
          size: file.size,
        })),
        diagnostics: diagnostics
          ? { version, platform: navigator.platform, language }
          : null,
      },
      fragment = encodeURIComponent(JSON.stringify(payload)),
      url = `https://cmoere.github.io/GottesdienstRegie/report/#${fragment}`;
    if (
      media.length &&
      navigator.canShare?.({ files: media }) &&
      navigator.share
    ) {
      const text = `${title}\n\n${actual}\n\n${steps}\n\n${expected}`;
      await navigator.share({
        title: `GottesdienstRegie: ${title}`,
        text,
        files: media,
      });
      close();
      return;
    }
    await window.desktop?.openExternal(url);
    close();
  }
  return (
    <div className="modal-backdrop report-issue-backdrop">
      <form
        className="report-issue-dialog"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <header>
          <div>
            <Icon
              name={
                type === "bug"
                  ? "bug_report"
                  : type === "feature"
                    ? "lightbulb"
                    : "rate_review"
              }
            />
            <h2>
              {type === "bug"
                ? T[0]
                : type === "feature"
                  ? tx("FEATUREWUNSCH EINREICHEN")
                  : tx("ÄNDERUNG VORSCHLAGEN")}
            </h2>
          </div>
          <button type="button" onClick={close}>
            <Icon name="close" />
          </button>
        </header>
        <div className="feedback-type-tabs">
          <button
            type="button"
            className={type === "bug" ? "active" : ""}
            onClick={() => setType("bug")}
          >
            <Icon name="bug_report" /> {tx("FEHLER")}</button>
          <button
            type="button"
            className={type === "change" ? "active" : ""}
            onClick={() => setType("change")}
          >
            <Icon name="rate_review" /> {tx("ÄNDERUNG")}</button>
          <button
            type="button"
            className={type === "feature" ? "active" : ""}
            onClick={() => setType("feature")}
          >
            <Icon name="lightbulb" /> {tx("FEATUREWUNSCH")}</button>
        </div>
        <label>
          {isBug ? T[2] : tx("Kurzer Titel")}
          <input
            autoFocus
            required
            maxLength={160}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={
              isBug
                ? tx("Kurz zusammenfassen, was nicht funktioniert")
                : type === "feature"
                  ? tx("Welche neue Funktion wünschst du dir?")
                  : tx("Was sollte geändert werden?")
            }
          />
        </label>
        <label>
          {isBug ? T[3] : tx("Beschreibe deinen Wunsch möglichst genau")}
          <textarea
            required
            rows={5}
            value={actual}
            onChange={(event) => setActual(event.target.value)}
            placeholder={
              isBug
                ? tx("Was hast du gesehen? Nenne bitte auch die betroffene Ansicht oder das Element.")
                : tx("Was soll künftig möglich sein und wie soll es sich bedienen lassen?")
            }
          />
        </label>
        <label>
          {isBug ? T[4] : tx("Warum ist diese Änderung hilfreich?")}
          <textarea
            required
            rows={4}
            value={steps}
            onChange={(event) => setSteps(event.target.value)}
            placeholder={
              isBug
                ? tx("1. Ansicht öffnen\n2. Aktion ausführen\n3. Fehler beobachten")
                : tx("Beschreibe bitte den konkreten Einsatzfall.")
            }
          />
        </label>
        <label>
          {isBug ? T[5] : tx("Gewünschtes Verhalten oder Beispiel")}
          <textarea
            rows={3}
            value={expected}
            onChange={(event) => setExpected(event.target.value)}
            placeholder={
              isBug
                ? tx("Was sollte nach dieser Aktion korrekt passieren?")
                : tx("Optional: Beispiel, Ablauf oder gewünschte Darstellung")
            }
          />
        </label>
        <label className="report-media">
          <span>{tx("Medien beifügen")} <small>{media.length}/4</small>
          </span>
          <input
            type="file"
            accept="image/*,video/*"
            multiple
            onChange={(event) => {
              const next = Array.from(event.target.files ?? []).slice(0, 4);
              setMedia(next);
              if ((event.target.files?.length ?? 0) > 4)
                alert(tx("Du kannst höchstens vier Medien beifügen."));
            }}
          />
          <small>{tx("Bis zu vier Screenshots, Bilder oder kurze Videos auswählen.")}</small>
        </label>
        {media.length > 0 && (
          <div className="report-media-list">
            {media.map((file, index) => (
              <span key={`${file.name}-${index}`}>
                <Icon
                  name={file.type.startsWith("video/") ? "movie" : "image"}
                />
                {file.name}
                <button
                  type="button"
                  title={tx("Entfernen")}
                  onClick={() =>
                    setMedia((files) =>
                      files.filter((_, fileIndex) => fileIndex !== index),
                    )
                  }
                >
                  <Icon name="close" />
                </button>
              </span>
            ))}
          </div>
        )}
        <label className="report-check">
          <input
            type="checkbox"
            checked={diagnostics}
            onChange={(event) => setDiagnostics(event.target.checked)}
          />
          {T[6]}
        </label>
        <footer>
          <button type="button" onClick={close}>
            {T[7]}
          </button>
          <button
            className="primary"
            disabled={!title.trim() || !actual.trim() || !steps.trim()}
          >{tx("ANLIEGEN PRÜFEN UND SENDEN")}</button>
        </footer>
      </form>
    </div>
  );
}

function UserProfileDialog({
  user,
  close,
  opened,
}: {
  user: AuthSession["user"];
  close: () => void;
  opened: (document: PresentationDocument) => void;
}) {
  const {tx}=useI18n();
  const displayName =
      [user.firstname, user.lastName].filter(Boolean).join(" ") || user.email,
    username = String(
      user.settings?.username ?? user.email.split("@")[0] ?? user.uid,
    ),
    photoUrl = String(user.profile?.photoUrl ?? ""),
    [showPresentations, setShowPresentations] = useState(false),
    [entries, setEntries] = useState<PresentationSummary[]>([]),
    [documents, setDocuments] = useState<Record<string, PresentationDocument>>(
      {},
    ),
    [query, setQuery] = useState(""),
    [filter, setFilter] = useState<"all" | "active" | "archived">("active"),
    [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!showPresentations) return;
    setLoading(true);
    void (async () => {
      const list =
        (await window.desktop?.presentation.list({ archived: true })) ?? [];
      setEntries(list);
      const pairs = await Promise.all(
          list
            .slice(0, 80)
            .map(
              async (entry) =>
                [
                  entry.id,
                  await window.desktop?.presentation.load(entry.id),
                ] as const,
            ),
        ),
        loaded: Record<string, PresentationDocument> = {};
      for (const [id, document] of pairs)
        if (document) loaded[id] = document as PresentationDocument;
      setDocuments(loaded);
    })().finally(() => setLoading(false));
  }, [showPresentations]);
  const shown = entries
    .filter(
      (entry) =>
        (filter === "all" ||
          (filter === "archived" ? entry.archived : !entry.archived)) &&
        entry.title.toLowerCase().includes(query.toLowerCase()),
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const open = async (id: string) => {
    const document =
      documents[id] ??
      ((await window.desktop?.presentation.load(
        id,
      )) as PresentationDocument | null);
    if (document) {
      opened(document);
      close();
    }
  };
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && close()}
    >
      <section
        className={`user-profile-dialog ${showPresentations ? "with-presentations" : ""}`}
        role="dialog"
        aria-modal="true"
      >
        <header>
          <b>{showPresentations ? tx("MEINE PRÄSENTATIONEN") : tx("MEIN PROFIL")}</b>
          <button onClick={close} aria-label={tx("Schließen")}>
            <Icon name="close" />
          </button>
        </header>
        {!showPresentations ? (
          <>
            <div className="user-profile-hero">
              {photoUrl ? (
                <img src={photoUrl} alt={tx("Profilbild")} />
              ) : (
                <span>{displayName.slice(0, 1).toUpperCase()}</span>
              )}
              <div>
                <h2>{displayName}</h2>
                <p>@{username}</p>
              </div>
            </div>
            <dl>
              <dt>{tx("E-Mail-Adresse")}</dt>
              <dd>{user.email}</dd>
              <dt>{tx("Benutzername")}</dt>
              <dd>@{username}</dd>
              <dt>{tx("Rolle")}</dt>
              <dd>{user.appAccess.gottesdienstRegie.role}</dd>
              <dt>{tx("Organisation")}</dt>
              <dd>{tx("Philippus Gemeinde Bielefeld e. V.")}</dd>
              <dt>{tx("Benutzer-ID")}</dt>
              <dd title={user.uid}>{user.uid}</dd>
            </dl>
            <div className="profile-actions">
              <button
                className="primary"
                onClick={() => setShowPresentations(true)}
              >
                <Icon name="slideshow" /> {tx("MEINE PRÄSENTATIONEN")}</button>
            </div>
          </>
        ) : (
          <>
            <div className="profile-presentation-tools">
              <label>
                <Icon name="search" />
                <input
                  autoFocus
                  placeholder={tx("Präsentationen durchsuchen")}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
              <select
                value={filter}
                onChange={(event) =>
                  setFilter(event.target.value as typeof filter)
                }
              >
                <option value="active">{tx("Aktive Präsentationen")}</option>
                <option value="archived">{tx("Archivierte Präsentationen")}</option>
                <option value="all">{tx("Alle Präsentationen")}</option>
              </select>
            </div>
            {loading ? (
              <div className="profile-presentations-empty">
                <span className="media-loading" /> {tx("Präsentationen werden geladen …")}</div>
            ) : shown.length ? (
              <div className="profile-presentations">
                {shown.map((entry) => {
                  const document = documents[entry.id],
                    firstSlide = document?.items
                      .flatMap((item) => item.slides)
                      .sort((a, b) => a.order - b.order)[0],
                    size = document
                      ? new TextEncoder().encode(JSON.stringify(document))
                          .byteLength
                      : 0;
                  return (
                    <button key={entry.id} onClick={() => void open(entry.id)}>
                      <span className="profile-presentation-thumb">
                        {firstSlide ? (
                          <SlideRenderer slide={firstSlide} mode="thumbnail" />
                        ) : (
                          <Icon name="slideshow" />
                        )}
                      </span>
                      <span>
                        <b>{entry.title}</b>
                        <small>
                          {formatEventDate(entry.date || entry.updatedAt)}{" "}{tx("· Präsentation")}</small>
                        <small>
                          {(size?tx("{value1} KB · ",{value1:String(Math.max(1, Math.round(size / 1024)))}):"")}{tx("Geändert $")}{new Date(entry.updatedAt).toLocaleString("de-DE")}
                        </small>
                      </span>
                      <Icon name="arrow_forward" />
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="profile-presentations-empty">
                <Icon name="search_off" /> {tx("Keine passende Präsentation gefunden.")}</div>
            )}
          </>
        )}
        <footer>
          {showPresentations && (
            <button onClick={() => setShowPresentations(false)}>{tx("ZURÜCK ZUM PROFIL")}</button>
          )}
          <button onClick={close}>{tx("SCHLIESSEN")}</button>
        </footer>
      </section>
    </div>
  );
}

type MenuAction = {
  label: string;
  icon?: string;
  shortcut?: string;
  action: () => void;
  disabled?: boolean;
  separator?: boolean;
  external?: boolean;
};
function MenuPopup({
  items,
  close,
  className = "",
}: {
  items: MenuAction[];
  close: () => void;
  className?: string;
}) {
  return (
    <div
      className={`menu-popup ${className} ${items.some((item) => item.icon === "bug_report") ? "help-menu-popup" : ""}`}
      onClick={(event) => event.stopPropagation()}
    >
      {items.map((item, index) => (
        <button
          key={`${item.label}-${index}`}
          className={item.separator ? "separator" : ""}
          disabled={item.disabled}
          onClick={() => {
            close();
            item.action();
          }}
        >
          {item.icon && <Icon name={item.icon} />}
          <span>{item.label}</span>
          {item.shortcut ? (
            <kbd>{item.shortcut}</kbd>
          ) : (
            item.external && <Icon name="open_in_new" />
          )}
        </button>
      ))}
    </div>
  );
}


function PresentationInfoDialog({ close }: { close: () => void }) {
  const {tx}=useI18n();
  const state = usePresentation(),
    [title, setTitle] = useState(state.title),
    [date, setDate] = useState(state.date),
    [createdBy, setCreatedBy] = useState(state.createdBy),
    [eventId, setEventId] = useState(state.eventLink?.eventKey??state.eventId);
  const duration = state.items.reduce(
      (sum, item) => sum + itemDurationSeconds(item),
      0,
    ),
    locale = navigator.language || "de-DE";
  const format = (value: string) =>
    value ? new Date(value).toLocaleString(locale) : "—";
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && close()}
    >
      <form
        className="presentation-info-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="presentation-info-title"
        onSubmit={(event) => {
          event.preventDefault();
          state.updatePresentation({
            title: title.trim() || state.title,
            date,
            createdBy: createdBy.trim(),
            eventId: eventId.trim(),
          });
          close();
        }}
      >
        <header>
          <div>
            <Icon name="info" />
            <span>
              <h2 id="presentation-info-title">{tx("PRÄSENTATIONSINFORMATIONEN")}</h2>
              <small>{tx("Details und letzte Bearbeitungen")}</small>
            </span>
          </div>
          <button type="button" onClick={close} title={tx("Schließen")}>
            <X />
          </button>
        </header>
        <main>
          <section className="presentation-info-fields">
            <label>{tx("Titel")}<input
                autoFocus
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
            </label>
            <label>{tx("Datum")}<input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </label>
            <label>{tx("Erstellt von")}<input
                value={createdBy}
                placeholder={tx("Name des Erstellers")}
                onChange={(event) => setCreatedBy(event.target.value)}
              />
            </label>
            <label>{tx("Veranstaltungs-ID")}<input
                value={eventId}
                placeholder={tx("Optional")}
                onChange={(event) => setEventId(event.target.value)}
              />
            </label>
          </section>
          <section className="presentation-info-facts">
            <div>
              <small>{tx("ERSTELLT AM")}</small>
              <b>{format(state.createdAt)}</b>
            </div>
            <div>
              <small>{tx("ZULETZT BEARBEITET")}</small>
              <b>{format(state.updatedAt)}</b>
            </div>
            <div>
              <small>{tx("Inhalt")}</small>
              <b>{tx("Präsentation")}</b>
            </div>
            <div>
              <small>{tx("GEPLANTE DAUER")}</small>
              <b>{formatDuration(duration)}</b>
            </div>
            <div>
              <small>{tx("PRÄSENTATIONS-ID")}</small>
              <b title={state.presentationId}>{state.presentationId || "—"}</b>
            </div>
            <div>
              <small>{tx("VORLAGE")}</small>
              <b>{state.templateId ? tx("Eigene Vorlage") : tx("Standard / keine")}</b>
            </div>
          </section>
          <section className="presentation-history">
            <header>
              <h3>{tx("BEARBEITUNGSHISTORIE")}</h3>
              <span>{state.editHistory.length} {tx("von 60 Einträgen")}</span>
            </header>
            {state.editHistory.length ? (
              <ol>
                {[...state.editHistory].reverse().map((entry, index) => (
                  <li key={`${entry.timestamp}-${index}`}>
                    <Icon name="edit_note" />
                    <span>
                      <b>{entry.action}</b>
                      <small>
                        {entry.actor} · {format(entry.timestamp)}
                      </small>
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p>{tx("Noch keine Bearbeitungen in dieser Präsentation gespeichert.")}</p>
            )}
          </section>
        </main>
        <footer>
          <button type="button" onClick={close}>{tx("ABBRECHEN")}</button>
          <button className="primary">{tx("ÄNDERUNGEN SPEICHERN")}</button>
        </footer>
      </form>
    </div>
  );
}

function CloudHealth({ status }: { status: MediaStorageStatus | null }) {
 const {tx}=useI18n();
  return (
    <div
      className={`top-cloud-health ${status?.online ? "online" : "offline"}`}
      title={(status?.message??tx("Cloudstatus wird geprüft"))}
      aria-label={status?.online ? tx("Cloud verfügbar") : tx("Cloud offline")}
    >
      <Icon name={status?.online ? "cloud_done" : "cloud_off"} />
    </div>
  );
}

/** The presentation's unique id, visible and copyable (e.g. for support or linking). */
function PresentationIdLine({id}:{id:string}){
  const {tx}=useI18n(),[copied,setCopied]=useState(false);
  return <div className="presentation-id-line"><span>{tx("Präsentations-ID")}</span><code title={id}>{id}</code><button type="button" aria-label={tx("Präsentations-ID kopieren")} title={copied?tx("Kopiert"):tx("Präsentations-ID kopieren")} onClick={()=>{void navigator.clipboard?.writeText(id).then(()=>{setCopied(true);setTimeout(()=>setCopied(false),1500)}).catch(()=>{})}}><Icon name={copied?"check_circle":"content_copy"}/></button></div>;
}

export function AppShell({
  session,
  onLogout,
  device,
}: {
  session: AuthSession;
  onLogout: () => void;
  device: RegisteredDevice | null;
}) {
  const {auth,presentations,media,desktop,target}=usePlatform();
  const {t, locale, tx} = useI18n();
  const state = usePresentation();
  const outputProfileWarning=useOutputDisplayProfile();
  const [loopForecast,setLoopForecast]=useState<{revision:number;target:LiveTarget|undefined;dueAtMs?:number}>();
  const announcementController=useRef(new AnnouncementLiveController());
  const externalController=useRef(new ExternalLoopController(request=>window.desktop?.externalLoop?.read(request)??Promise.resolve({snapshot:null,status:'unavailable'}),()=>AppClock.now().getTime()));
  // The PC location arrives a moment after start (and may change); weather requests depend on it, so the demand is
  // restarted with it. Otherwise data would be prepared only for the fallback place and the weather item skipped.
  const deviceLocationValue=useSyncExternalStore(subscribeDeviceLocation,deviceLocation);
  useEffect(()=>startExternalLoopDemand(externalController.current,state.items),[state.items,state.presentationId,deviceLocationValue]);
  useEffect(()=>{const dispose=()=>externalController.current.dispose();window.addEventListener('beforeunload',dispose);return()=>window.removeEventListener('beforeunload',dispose)},[]);
  const [protectedSlideOpen,setProtectedSlideOpen]=useState(false);
  useEffect(()=>{const show=()=>setProtectedSlideOpen(true);window.addEventListener('gottesdienstregie:protected-slide',show);return()=>window.removeEventListener('gottesdienstregie:protected-slide',show)},[]);
  useEffect(()=>{const bridge=(window.desktop as unknown as {community?:{onAnnouncements:(listener:(rows:import('./community/AnnouncementService').RawAnnouncement[])=>void)=>()=>void}})?.community;return bridge?.onAnnouncements(rows=>announcementController.current.setRecords(rows))},[]);
  const availableForOutput=(item:ServiceItem|undefined)=>isLoopCandidateAvailable(item)&&(!item||advertisingRuntime.eligible(item,usePresentation.getState().liveItemId,AppClock.now().getTime()))&&(!isAnnouncementLoop(item)||announcementController.current.hasEligible(item,AppClock.now()))&&(!item||!isExternalLoop(item)||externalController.current.hasEligible(item));
  const communityEventService=useRef(new EventService());
  const postProgramNoticeController=useRef(new PostProgramRoomNoticeController(new PostProgramRoomNoticeService(communityEventService.current)));
  useEffect(()=>{
    const refresh=()=>{const current=usePresentation.getState(),item=current.items.find(entry=>entry.id===current.liveItemId);if(item?.sectionId==='post'){postProgramNoticeController.current.prepare({presentationId:current.presentationId,eventLink:current.eventLink},AppClock.now(),{mode:current.testPostProgramScenario?'test':'normal',scenario:current.testPostProgramScenario??'automatic'})}else if(current.onAir)postProgramNoticeController.current.leavePostProgram()};
    refresh();const timer=setInterval(refresh,10000);return()=>clearInterval(timer);
  },[state.liveItemId]);
  const airBusy = useRef(false);
  const [airStarting, setAirStarting] = useState(false);
  const [appMode,setAppMode]=useState<AppModeState>(NORMAL_APP_MODE);
  // Runtime-only: presentations and restarts never persist test mode.
  useEffect(()=>setAppMode(current=>current.onAir===state.onAir?current:setAppOnAir(current,state.onAir)),[state.onAir]);
  useEffect(()=>{void (window.desktop as any)?.setOutputAppMode?.(appMode)},[appMode]);
  const quickScreens = usePreferences((s) => s.quickScreens),
    songTranslationMode=usePreferences((s)=>s.songTranslationMode),
    playAudioInPreview=usePreferences((s)=>s.playAudioInPreview),
    storedShortcuts = usePreferences((s) => s.keyboardShortcuts),
    shortcuts = useMemo(
      () => ({ ...defaultKeyboardShortcuts, ...storedShortcuts }),
      [storedShortcuts],
    ),
    [previewQuick, setPreviewQuick] = useState<QuickScreenConfig | null>(null),
    [countdownPick, setCountdownPick] = useState<QuickScreenConfig | null>(null),
    [settingsOpen, setSettingsOpen] = useState(false),
    [settingsUpdatesRequest,setSettingsUpdatesRequest] = useState(0),
    [bibleTextOpen,setBibleTextOpen]=useState(false),
    [osbSettings,setOsbSettings]=useState<OsbSettings>(DEFAULT_OSB_SETTINGS),
    [termsOpen, setTermsOpen] = useState(false),
    [helpOpen, setHelpOpen] = useState(false),
    [tourOpen, setTourOpen] = useState(
      () => localStorage.getItem("gottesdienstregie.interface-tour") !== "done",
    ),
    [reportOpen, setReportOpen] = useState(false),
    [feedbackType, setFeedbackType] = useState<FeedbackType>("bug"),
    [presentationInfoOpen, setPresentationInfoOpen] = useState(false),
    [profileOpen, setProfileOpen] = useState(false),
    [rewardProfileOpen, setRewardProfileOpen] = useState(false),
    [libraryOpen, setLibraryOpen] = useState(
      !state.presentationId &&
        localStorage.getItem("gottesdienstregie.interface-tour") === "done",
    ),
    [logoutConfirm, setLogoutConfirm] = useState(false),
    [quizCreateOpen, setQuizCreateOpen] = useState(false),
    [menuOpen, setMenuOpen] = useState<string | null>(null),
    [displays, setDisplays] = useState<DesktopDisplay[]>([]),
    [outputState, setOutputState] = useState<Record<string, string>>({}),
    [mediaStorage, setMediaStorage] = useState<MediaStorageStatus | null>(null),
    [communityConnection,setCommunityConnection]=useState<{connected:boolean;mode:string;updatedAt:number}|null>(null),
    [syncProgress, setSyncProgress] = useState<{
      state: "idle" | "syncing" | "saved" | "error";
      step: number;
      text: string;
    }>({ state: "idle", step: 0, text: "" });
  const openUpdateSettings=useCallback(()=>{setSettingsUpdatesRequest(value=>value+1);setSettingsOpen(true)},[]);
  useUpdateSettingsRequest(openUpdateSettings);
  useEffect(()=>{if(!settingsOpen)setSettingsUpdatesRequest(0)},[settingsOpen]);
  const screenTestBridge=useMemo<ScreenTestBridge|undefined>(()=>{const bridge=window.desktop as any;return bridge?.screenTest?.onResult&&bridge.screenTest.restore?{sendQuick:(roles,quick)=>bridge.sendQuick(roles,quick),restore:(runId,quick)=>bridge.screenTest.restore(runId,quick),onResult:callback=>bridge.screenTest.onResult(callback)}:undefined},[]);
  const screenTest=useScreenTest({current:previewQuick,onAir:state.onAir,setQuick:setPreviewQuick,bridge:screenTestBridge});
  // Fire or threat alarm on MAIN: stop music, announcements, gongs and all media sound at once.
  const emergencyAlarmOn=state.onAir&&isAlarmQuickScreen(previewQuick);
  useEffect(()=>{
    setEmergencySilence(emergencyAlarmOn);
    if(emergencyAlarmOn){void backgroundAudioEngine.stop(0);stopAnnouncementTest();stopSpecialAnnouncement()}
  },[emergencyAlarmOn]);
  useEffect(()=>()=>setEmergencySilence(false),[]);
  useEffect(()=>{void (window.desktop as any)?.deviceSettings?.readOsb?.().then((value:unknown)=>setOsbSettings(normalizeOsbSettings(value,[...BIBLE_TRANSLATIONS])))},[]);
  useMediaWarmup(useMemo(()=>upcomingMedia(state.items,state.onAir?state.liveSlideId:state.previewSlideId||state.selectedSlideId,state.sections.map(section=>section.id)),[state.items,state.onAir,state.liveSlideId,state.previewSlideId,state.selectedSlideId,state.sections]));
  const [checkpointError,setCheckpointError]=useState(false);
  useEffect(()=>{
    const save=window.desktop?.presentation.saveRecovery;if(!save)return;
    return startRecoveryCheckpoints(usePresentation.subscribe,usePresentation.getState,snapshot=>save(presentationDocument(snapshot)).then(()=>setCheckpointError(false)),()=>setCheckpointError(true));
  },[]);
  useEffect(()=>{const bridge=(window.desktop as any)?.community;if(!bridge)return;const stop=bridge.onConnection((value:{connected:boolean;mode:string;updatedAt:number})=>setCommunityConnection(value));void bridge.start();return stop},[]);
  useEffect(()=>{const bridge=(window.desktop as any)?.community;if(!bridge?.onEvents)return;let rows:CommunityChurchEvent[]=[],rooms:RawRoom[]=[];const publish=()=>{const service=communityEventService.current;service.setEvents(rows);service.setRooms(new RoomService(rooms));const publicEvents=service.getDisplayEvents().slice(0,50).map(event=>service.toPublicEvent(event));setLatestPublicEvents(publicEvents);postProgramNoticeController.current.prepare({presentationId:usePresentation.getState().presentationId,eventLink:usePresentation.getState().eventLink},AppClock.now(),{mode:usePresentation.getState().testPostProgramScenario?'test':'normal',scenario:usePresentation.getState().testPostProgramScenario??'automatic'});setPostProgramPrepared(true);window.dispatchEvent(new CustomEvent('gottesdienstregie:community-events',{detail:publicEvents}))};const stopEvents=bridge.onEvents((value:CommunityChurchEvent[])=>{rows=Array.isArray(value)?value:[];publish()}),stopRooms=bridge.onRooms?.((value:RawRoom[])=>{rooms=Array.isArray(value)?value:[];publish()});return()=>{stopEvents?.();stopRooms?.()}},[]);
  const audioSessionRef = useRef<{
    onAir: boolean;
    mode: "edit" | "preview";
    previewKey: string;
    previewSuppressed: boolean;
  }>({ onAir: false, mode: "edit", previewKey: "", previewSuppressed: false });
  const previousTourOpen = useRef(tourOpen);
  const syncingRef = useRef(false),
    syncMessageTimer = useRef<number | undefined>(undefined);
  const openMedia = (
    purpose: "item" | "background" = "item",
    context: "manage" | "select" = "select",
  ) => void (window.desktop as any)?.mediaWindow?.open(context, purpose);
  const addVideo = async () => {
    const imported: MediaAsset[] =
        (await (window.desktop?.media as any)?.import("video")) ?? [],
      asset = imported.find((entry) => entry.kind === "video");
    if (!asset) return;
    const current = usePresentation.getState();
    current.addItem("video", {
      title: asset.name,
      section: "",
      body: "",
      metadata: {
        assetId: asset.id,
        url: asset.url,
        sourceType: "file",
        autoplay: true,
        volume: 100,
        endBehavior: "nextSlide",
      },
    });
    usePresentation.getState().addElement("video");
    const next = usePresentation.getState(),
      element = next.items
        .flatMap((item) => item.slides)
        .find((slide) => slide.id === next.selectedSlideId)
        ?.elements.at(-1);
    if (element)
      next.updateElement(element.id, {
        x: 0,
        y: 0,
        width: 1920,
        height: 1080,
        properties: {
          ...element.properties,
          src: asset.url,
          fit: "contain",
          autoplay: true,
          volume: 100,
        },
      });
  };
  const localExpired=useLocalEmergencyExpiry(session.localEmergency?session.expiresAt:undefined);
  useEffect(()=>{if(!localExpired)return;const current=usePresentation.getState();current.setLiveTimerPaused(current.liveSlideId);void window.desktop?.powerPoint?.command('pause').catch(()=>{})},[localExpired]);
  const user = session.user,
    access = user.appAccess.gottesdienstRegie,
    can = (permission: string) => !localExpired&&session.permissions.includes(permission),
    canEdit = can("presentationEdit"),
    canConfigure = can("outputSettings") || can("appSettings");
  const displayName =
    [user.firstname, user.lastName].filter(Boolean).join(" ") || user.email;
  const selected = state.items.find((item) => item.id === state.selectedItemId),
    slideCount = selected?.slides.length ?? 0,
    slideIndex =
      Math.max(
        0,
        selected?.slides.findIndex(
          (slide) => slide.id === state.selectedSlideId,
        ) ?? 0,
      ) + 1;
  const saveNow = useCallback(async () => {
    const current = usePresentation.getState();
    if (!current.presentationId || syncingRef.current) return;
    syncingRef.current = true;
    if (syncMessageTimer.current) window.clearTimeout(syncMessageTimer.current);
    current.markSaving();
    try {
      setSyncProgress({
        state: "syncing",
        step: 1,
        text: "Synchronisation … 1/4 · Änderungen vorbereiten",
      });
      await new Promise((resolve) => window.setTimeout(resolve, 180));
      setSyncProgress({
        state: "syncing",
        step: 2,
        text: "Synchronisation … 2/4 · Präsentation speichern",
      });
      await presentations.save(presentationDocument(usePresentation.getState()));
      usePresentation.getState().markSaved();
      setSyncProgress({
        state: "syncing",
        step: 3,
        text: "Synchronisation … 3/4 · Cloud-Verbindung prüfen",
      });
      const storage = await media.status().catch(() => null);
      if (storage) setMediaStorage(storage);
      setSyncProgress({
        state: "syncing",
        step: 4,
        text: "Synchronisation … 4/4 · Abschließen",
      });
      await new Promise((resolve) => window.setTimeout(resolve, 180));
      setSyncProgress({
        state: "saved",
        step: 4,
        text: storage?.online ? "Gespeichert" : "Gespeichert · Cloud offline",
      });
      syncMessageTimer.current = window.setTimeout(
        () => setSyncProgress((value) => ({ ...value, text: "" })),
        2800,
      );
    } catch {
      usePresentation.getState().markSaveError();
      setSyncProgress({
        state: "error",
        step: 0,
        text: "Speichern fehlgeschlagen",
      });
    } finally {
      syncingRef.current = false;
    }
  }, [presentations,media]);
  useEffect(() => {
    if (previousTourOpen.current && !tourOpen && !state.presentationId)
      setLibraryOpen(true);
    previousTourOpen.current = tourOpen;
  }, [tourOpen, state.presentationId]);
  useEffect(() => {
    const current = usePresentation.getState();
    current.setHistoryActor(user.uid, displayName, device?.id, device?.name);
    if (current.presentationId && !current.createdBy)
      current.updatePresentation({ createdBy: displayName });
  }, [user.uid, displayName, device?.id, device?.name, state.presentationId]);
  useEffect(() => {
    if (
      !state.presentationId ||
      state.createdBy !== displayName ||
      Date.now() - Date.parse(state.createdAt) > 120000
    )
      return;
    awardReward({
      userId: user.uid,
      type: "presentationCreated",
      presentationId: state.presentationId,
      scope: state.presentationId,
      points: 5,
      title: "ERSTE SCHRITTE",
      description: "Präsentation erstellt.",
    });
  }, [
    state.presentationId,
    state.createdAt,
    state.createdBy,
    user.uid,
    displayName,
  ]);
  useEffect(() => {
    const entry = state.editHistory.at(-1);
    if (!entry || entry.userId !== user.uid) return;
    if (entry.category === "SERVICEITEMS" && entry.actionType === "ERSTELLT")
      awardReward({
        userId: user.uid,
        type: "serviceItemAdded",
        presentationId: state.presentationId,
        serviceItemId: entry.entityId,
        scope: entry.entityId,
        points: 3,
        title: "Inhalt vorbereitet",
        description: "Ein ServiceItem wurde sinnvoll hinzugefügt.",
      });
    if (entry.category === "VERANSTALTUNG" && entry.actionType === "VERKNÜPFT")
      awardReward({
        userId: user.uid,
        type: "eventLinked",
        presentationId: state.presentationId,
        scope: state.presentationId,
        points: 10,
        title: "VERKNÜPFT",
        description: "Präsentation mit einer Veranstaltung verknüpft.",
      });
  }, [state.editHistory.at(-1)?.id, user.uid, state.presentationId]);
  useEffect(() => {
    const latest = state.editHistory.at(-1);
    if (
      state.saveState === "saved" &&
      latest?.syncStatus === "SYNCED" &&
      latest.userId === user.uid
    )
      awardReward({
        userId: user.uid,
        type: "presentationSynced",
        presentationId: state.presentationId,
        scope: state.presentationId,
        points: 2,
        title: "Synchronisiert",
        description: "Änderungen wurden erfolgreich gespeichert.",
      });
  }, [
    state.saveState,
    state.editHistory.at(-1)?.syncStatus,
    user.uid,
    state.presentationId,
  ]);
  useEffect(() => {
    const roles = Object.values(state.displayRoles);
    if (roles.includes("stage"))
      awardReward({
        userId: user.uid,
        type: "stageSetup",
        presentationId: state.presentationId,
        scope: "account",
        points: 5,
        title: "BÜHNENBLICK",
        description: "STAGE-Ausgabe eingerichtet.",
      });
    if (roles.includes("livestream"))
      awardReward({
        userId: user.uid,
        type: "streamSetup",
        presentationId: state.presentationId,
        scope: "account",
        points: 5,
        title: "STREAM READY",
        description: "LIVESTREAM-Ausgabe eingerichtet.",
      });
  }, [JSON.stringify(state.displayRoles), user.uid, state.presentationId]);
  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = usePresentation.getState();
      if(current.saveState==='dirty'&&current.presentationId&&!syncingRef.current){
        const document=presentationDocument(current);syncingRef.current=true;
        void presentations.save(document).then(()=>{const latest=usePresentation.getState();if(latest.presentationId===document.presentationId&&latest.updatedAt===document.updatedAt)latest.markSaved()}).catch(()=>usePresentation.getState().markSaveError()).finally(()=>{syncingRef.current=false});
      }
    }, 15_000);
    return () => {
      window.clearInterval(timer);
      if (syncMessageTimer.current)
        window.clearTimeout(syncMessageTimer.current);
    };
  }, [saveNow]);
  useEffect(() => {
    void desktop.displays().then(setDisplays).catch(()=>setDisplays([]));
    const refreshCloud = () =>
      void media
        .status()
        .then(setMediaStorage)
        .catch(() => setMediaStorage(null));
    refreshCloud();
    const cloudTimer = window.setInterval(refreshCloud, 300_000),
      disposeDisplays = window.desktop?.onDisplaysChanged(setDisplays),
      disposeOutputs = window.desktop?.onOutputStatus((status) =>
        setOutputState((current) => ({
          ...current,
          [status.role]: status.state,
        })),
      );
    return () => {
      window.clearInterval(cloudTimer);
      disposeDisplays?.();
      disposeOutputs?.();
    };
  }, []);
  useEffect(() => {
    const openHelp = (event: Event) => {
      const topic = (event as CustomEvent<string>).detail || "Erste Schritte";
      localStorage.setItem("gottesdienstregie.help-topic", topic);
      setHelpOpen(true);
    };
    window.addEventListener("gottesdienstregie:open-help", openHelp);
    return () =>
      window.removeEventListener("gottesdienstregie:open-help", openHelp);
  }, []);
  useEffect(() => {
    const showQuizJoin = (event: Event) => {
      const quick = (event as CustomEvent<QuickScreenConfig>).detail;
      if (!quick) return;
      screenTest.interrupt();
      setPreviewQuick(quick);
      if (usePresentation.getState().onAir)
        void (window.desktop as any)?.sendQuick(quick.targets, quick);
    };
    addEventListener("gottesdienstregie:show-quiz-join", showQuizJoin);
    return () =>
      removeEventListener("gottesdienstregie:show-quiz-join", showQuizJoin);
  }, []);
  useEffect(() => {
    if (previewQuick?.type !== "amen") return;
    const targets = previewQuick.targets,
      timer = window.setTimeout(
        () => {
          setPreviewQuick(null);
          if (usePresentation.getState().onAir)
            void (window.desktop as any)?.sendQuick(targets, null);
        },
        Math.max(1, previewQuick.duration ?? 6) * 1000,
      );
    return () => window.clearTimeout(timer);
  }, [previewQuick]);
  useEffect(
    () =>
      (window.desktop as any)?.mediaWindow?.onSelected(
        (payload: {
          kind?: 'countdown-preset'|'advertising'|'notice-slide';
          topic?: string;
          design?: string;
          selection?: import('../shared/advertising').AdSelection;
          presetId?: string;
          asset?: CloudMediaAsset;
          assets?: CloudMediaAsset[];
          purpose: "item" | "background" | "foreground" | "audio";
          targetType?: "section" | "serviceItem";
          targetId?: string;
          mediaKind?: string;
        }) => {
          if(payload.kind==='advertising'){
            try{const selection=readAdSelection(payload.selection),current=usePresentation.getState(),sectionId=selection.sectionId??'pre';
             if(!current.sections.some(section=>section.id===sectionId)){alert(tx("Der ausgewählte Vor-/Nachprogrammbereich wurde nicht gefunden."));return}
             current.addItem('content',{title:'Externe Werbung',section:'',sectionId,body:'',metadata:{externalAdvertising:true,advertisingIntervalMinutes:selection.intervalMinutes,advertisingCreativesJson:JSON.stringify(selection.creatives),...(selection.source?{advertisingSourceJson:JSON.stringify(selection.source)}:{})}});
             const latest=usePresentation.getState(),item=latest.items.find(item=>item.id===latest.selectedItemId);if(item)latest.updateItem(item.id,{slides:[advertisingSlide(item.slides[0],selection.creatives[0])],itemCategory:'loop',placementPolicy:'loopOnly',autoAdvance:true,repeat:true,plannedDuration:selection.creatives[0].durationSeconds*1000,timing:{...item.timing,autoAdvance:true,repeat:true,slideDurationSeconds:selection.creatives[0].durationSeconds}});
            }catch{alert(tx("Die Werbeauswahl konnte nicht übernommen werden. Bitte Quelle und Bereich erneut prüfen."))}return;
          }
          if(payload.kind==='notice-slide'){
            const current=usePresentation.getState(),sectionId=payload.targetType==='section'?payload.targetId:current.items.find(item=>item.id===payload.targetId)?.sectionId;
            if(payload.targetId&&!sectionId||!isNoticeTopicId(payload.topic)||!isNoticeDesignId(payload.design)||!insertNoticeSlide(payload.topic,payload.design,sectionId,usePreferences.getState().defaultFont||'Inter'))alert(tx('Die Hinweisfolie konnte hier nicht eingefügt werden. Bitte einen anderen Bereich wählen.'));return;
          }
          if(payload.kind==='countdown-preset'){
            const current=usePresentation.getState(),sectionId=payload.targetType==='section'?payload.targetId:current.items.find(item=>item.id===payload.targetId)?.sectionId;
            if(payload.targetId&&!sectionId||!insertCountdownPreset(payload.presetId??'',sectionId))alert(tx('Der Countdown konnte nicht hinzugefügt werden. Bitte den Zielbereich erneut auswählen.'));return;
          }
          if (
            payload.purpose === "audio" &&
            payload.assets &&
            payload.targetId
          ) {
            const tracks: BackgroundAudioTrack[] = payload.assets
                .filter((asset) => asset.kind === "audio")
                .map((asset) => ({
                  assetId: asset.id,
                  name: asset.name,
                  url: asset.downloadUrl,
                  artist: asset.tags?.[0],
                  format: asset.extension,
                  size: asset.size,
                  status: "ready",
                })),
              current = usePresentation.getState();
            if (payload.targetType === "section") {
              const existing = current.sections.find(
                (section) => section.id === payload.targetId,
              )?.backgroundAudio;
              current.updateSectionAudio(payload.targetId, {
                ...(existing ?? defaultBackgroundAudio()),
                tracks: [...(existing?.tracks ?? []), ...tracks],
              });
            } else {
              const existing = current.items.find(
                (item) => item.id === payload.targetId,
              )?.backgroundAudio;
              current.updateItemAudio(payload.targetId, {
                ...(existing ?? defaultBackgroundAudio()),
                tracks: [...(existing?.tracks ?? []), ...tracks],
              });
            }
            return;
          }
          const asset = payload.asset;
          if (!asset) return;
          if (payload.mediaKind && payload.mediaKind !== 'slideshow' && asset.kind !== payload.mediaKind) { alert(tx("Bitte wähle ein Medium des angeforderten Typs aus.")); return; }
          const url = asset.downloadUrl;
          if (payload.purpose === "background") {
            const current = usePresentation.getState();
            if (asset.kind === "image")
              current.updateSlide({
                backgroundImage: url,
                backgroundFit: "cover",
                backgroundPositionX: "center",
                backgroundPositionY: "center",
              });
            if (asset.kind === "video") {
              current.addElement("video");
              const next = usePresentation.getState(),
                element = next.items
                  .flatMap((item) => item.slides)
                  .find((entry) => entry.id === next.selectedSlideId)
                  ?.elements.at(-1);
              if (element)
                next.updateElement(element.id, {
                  name: "Videohintergrund",
                  x: 0,
                  y: 0,
                  width: 1920,
                  height: 1080,
                  properties: {
                    ...element.properties,
                    src: url,
                    fit: "cover",
                    autoplay: true,
                    loop: true,
                    volume: 0,
                  },
                });
            }
            return;
          }
          if (payload.purpose === "foreground") {
            if (asset.kind !== "image") return;
            const current = usePresentation.getState();
            current.addElement("image");
            const next = usePresentation.getState(),
              element = next.items
                .flatMap((item) => item.slides)
                .find((entry) => entry.id === next.selectedSlideId)
                ?.elements.at(-1);
            if (element)
              next.updateElement(element.id, {
                name: "Vordergrundbild",
                x: 1180,
                y: 160,
                width: 600,
                height: 760,
                properties: { ...element.properties, src: url, fit: "contain" },
              });
            return;
          }
          const current = usePresentation.getState();
          current.addItem(
            asset.kind === "video"
              ? "video"
              : asset.kind === "audio"
                ? "audio"
                : asset.kind === "pdf"
                  ? "pdf"
                  : "image",
            {
              title: asset.name,
              section: "",
              sectionId: payload.targetId,
              body: "",
              metadata: {
                assetId: asset.id,
                url,
                size: asset.size,
                checksum: asset.checksum,
                sourceType: "cloud",
              },
            },
          );
          if (asset.kind !== "pdf") {
            usePresentation.getState().addElement(asset.kind);
            const next = usePresentation.getState(),
              element = next.items
                .flatMap((item) => item.slides)
                .find((entry) => entry.id === next.selectedSlideId)
                ?.elements.at(-1);
            if (element)
              next.updateElement(element.id, {
                x: 0,
                y: 0,
                width: 1920,
                height: 1080,
                properties: {
                  ...element.properties,
                  src: url,
                  fit: asset.kind === "image" ? "cover" : "contain",
                  autoplay: asset.kind !== "image",
                  volume: 100,
                },
              });
          }
        },
      ),
    [],
  );
  const liveOutputItem=state.items.find(entry=>entry.id===state.liveItemId);
  useEffect(() => {
    if (!state.onAir || !state.liveSlideId) return;
    const item = state.items.find((entry) => entry.id === state.liveItemId),
      liveSlide = item?.slides.find((slide) => slide.id === state.liveSlideId);
    if (liveSlide){
      let base={
        ...liveSlide,
        transitionOverride: resolveTransition(
          liveSlide,
          item,
          "main",
          state.transitionDefault,
        ),
      };
      if(item&&(isAnnouncementLoop(item)||isExternalLoop(item))){
        const prepared=isExternalLoop(item)?externalController.current.outputForTake(item,base,state.liveTransitionRevision,AppClock.now().getTime()):announcementController.current.outputForTake(item,base,state.liveTransitionRevision,AppClock.now());
        if(!prepared){
          const noticeReady=Boolean(postProgramNoticeController.current.prepare({presentationId:state.presentationId,eventLink:state.eventLink},AppClock.now(),{mode:state.testPostProgramScenario?'test':'normal',scenario:state.testPostProgramScenario??'automatic'}));
          const candidates=state.items.filter(entry=>entry.id!==item.id&&availableForOutput(entry)&&(!isPostProgramSystemItem(entry)||noticeReady)&&entry.slides.some(slide=>slide.enabled));
          const next=candidates.find(entry=>entry.sectionId===item.sectionId&&entry.order>item.order)??candidates.find(entry=>entry.sectionId===item.sectionId)??candidates[0];
          const slide=next?.slides.find(entry=>entry.enabled);
          if(next&&slide)state.goLive(next.id,slide.id);
          else state.setLiveTimerPaused(state.liveSlideId);
          return;
        }
        base={...prepared,transitionOverride:base.transitionOverride};
      }
      if(item?.sectionId==='post'){
        postProgramNoticeController.current.enterPostProgram();
        const notice=postProgramNoticeController.current.prepare({presentationId:state.presentationId,eventLink:state.eventLink},AppClock.now(),{mode:state.testPostProgramScenario?'test':'normal',scenario:state.testPostProgramScenario??'automatic'});
        if(isPostProgramSystemItem(item)&&!notice){
          releaseUnavailablePostProgramTake(item.id,liveSlide.id,state.liveTransitionRevision);
          const target=unavailablePostProgramTarget(state.items,availableForOutput);
          if(target){state.goLive(target.itemId,target.slideId);if(state.items.find(entry=>entry.id===target.itemId)?.sectionId!=='post')state.setLiveTimerPaused(target.slideId)}
          else state.setLiveTimerPaused(state.liveSlideId);
          return;
        }
      }
      const output=item&&isAdvertising(item)?advertisingRuntime.take(item,base,state.liveTransitionRevision,AppClock.now().getTime()):isPostProgramSystemItem(item)?postProgramNoticeController.current.outputForTake(base,state.liveTransitionRevision):base;
      if(isPostProgramSystemItem(item))extendPostProgramProtection((output as import('./store').Slide&{postProgramRoomNotice?:{minDurationMs?:number}}).postProgramRoomNotice?.minDurationMs??60000);
      if(item?.sectionId!=='post')postProgramNoticeController.current.leavePostProgram();
      if(output){const current=usePresentation.getState(),revealed=withClozeReveal(output,current.liveRevealStep??0),credited=item?.type==='song'?withCcliCredit(item,revealed,usePreferences.getState().ccli):revealed,lowerThird=item?lowerThirdFor(item,liveSlide,usePreferences.getState().lowerThirds,current.liveTakenAtMs??Date.now()):undefined;const stageLayout=readStageLayout(usePreferences.getState().stageLayout),stage=item&&stageLayout.enabled?{...buildStagePacket(current.items,item,liveSlide,Date.now(),stageLayout.chordsAlways),layout:stageLayout,language:usePreferences.getState().language}:undefined;void liveEngine.show({...credited,...(lowerThird?{_lowerThird:lowerThird}:{}),...(stage?{_stage:stage}:{})} as typeof credited)}
    }
  }, [state.liveTransitionRevision,state.liveRevealStep,state.liveSlideId,state.liveItemId,state.onAir,liveOutputItem?.slides,liveOutputItem?.metadata,liveOutputItem?.transitionDefault,liveOutputItem?.updatedAt,state.transitionDefault,state.lyricScrolling,songTranslationMode]);
  useEffect(()=>{
    const reconcile=()=>{
      const current=usePresentation.getState(),item=current.items.find(entry=>entry.id===current.liveItemId);
      const target=unavailableLosungTarget(current,availableForOutput,AppClock.now().getTime());
      if(target){current.goLive(target.itemId,target.slideId);return}
      if(!current.onAir||item?.type!=='nowPlaying')return;
      const slide=item.slides.find(entry=>entry.id===current.liveSlideId);if(!slide)return;
      const prepared=hydrateNowPlayingData(slide);
      if(nowPlayingSnapshotMatches(useLiveOutputPreview.getState().slide,prepared))return;
      void liveEngine.show({...prepared,transitionOverride:resolveTransition(prepared,item,'main',current.transitionDefault)});
    };
    window.addEventListener('gottesdienstregie:background-audio',reconcile);
    const timer=setInterval(reconcile,1000);
    return()=>{window.removeEventListener('gottesdienstregie:background-audio',reconcile);clearInterval(timer)};
  },[]);
  useEffect(() => {
    const previous = audioSessionRef.current,
      previewKey = `${state.previewItemId}:${state.previewSlideId}`,
      wentOffAir = previous.onAir && !state.onAir;
    if (state.onAir) {
      const item = state.items.find((entry) => entry.id === state.liveItemId),
        section = state.sections.find((entry) => entry.id === item?.sectionId);
      const audioItem=isPostProgramSystemItem(item)&&state.postProgramPendingTarget?state.items.find(entry=>entry.id===state.postProgramPendingTarget!.itemId)??item:item;
      void backgroundAudioEngine.sync(audioItem, section);
      const slide = item?.slides.find(
          (entry) => entry.id === state.liveSlideId,
        ),
        audibleVideo = Boolean(
          slide?.elements.some(
            (element) =>
              element.visible &&
              element.type === "video" &&
              Number(element.properties.volume ?? 100) > 0,
          ),
        );
      void backgroundAudioEngine.setDucked(audibleVideo);
      audioSessionRef.current = {
        onAir: true,
        mode: state.mode,
        previewKey,
        previewSuppressed: false,
      };
      return;
    }
    if (!shouldSyncBackgroundAudio({onAir:state.onAir,mode:state.mode,playInPreview:playAudioInPreview})) {
      void backgroundAudioEngine.stop();
      audioSessionRef.current = {
        onAir: false,
        mode: "edit",
        previewKey,
        previewSuppressed: false,
      };
      return;
    }
    let previewSuppressed = previous.previewSuppressed;
    if (
      !wentOffAir &&
      (previous.mode !== "preview" || previous.previewKey !== previewKey)
    )
      previewSuppressed = false;
    if (wentOffAir) previewSuppressed = true;
    audioSessionRef.current = {
      onAir: false,
      mode: "preview",
      previewKey,
      previewSuppressed,
    };
    if (previewSuppressed) {
      void backgroundAudioEngine.stop();
      return;
    }
    const item = state.items.find((entry) => entry.id === state.previewItemId),
      section = state.sections.find((entry) => entry.id === item?.sectionId);
    void backgroundAudioEngine.sync(item, section);
    const slide = item?.slides.find(
        (entry) => entry.id === state.previewSlideId,
      ),
      audibleVideo = Boolean(
        slide?.elements.some(
          (element) =>
            element.visible &&
            element.type === "video" &&
            Number(element.properties.volume ?? 100) > 0,
        ),
      );
    void backgroundAudioEngine.setDucked(audibleVideo);
  }, [
    state.onAir,
    state.mode,
    state.liveItemId,
    state.liveSlideId,
    state.previewItemId,
    state.previewSlideId,
    state.items,
    state.sections,
    playAudioInPreview,
    appMode.mode,
  ]);
  useEffect(() => {
    if(!state.onAir){clearLiveSlideSchedule();return;}
    if(state.liveTimerPausedSlideId===state.liveSlideId){pauseLiveSlideSchedule();return;}
    clearLiveSlideSchedule();
    const publishSchedule=(totalMs:number,dueAtMs:number)=>publishLiveSlideSchedule({itemId:state.liveItemId,slideId:state.liveSlideId,revision:state.liveTransitionRevision,startedAtMs:dueAtMs-totalMs,dueAtMs,totalMs});
    const item = state.items.find((entry) => entry.id === state.liveItemId),
      slide = item?.slides.find((entry) => entry.id === state.liveSlideId);
    if(item?.metadata.importMode==='original'&&item.metadata.powerPointSourceHash)return;
    if(item?.type==='socialNetworks'&&slide&&!isLoopCandidateAvailable(item)){const timer=window.setTimeout(()=>skipEmptySocialTake(item.id,slide.id,state.liveTransitionRevision),0);return()=>window.clearTimeout(timer)}
    if(item&&shouldSkipNowPlaying(item)){const timer=window.setTimeout(()=>usePresentation.getState().nextLive(),0);return()=>window.clearTimeout(timer)}
    if(item?.type==='countdown'&&slide){
      const duration=countdownDurationSeconds(item,slide);
      if(Number.isFinite(duration)&&duration>0){
        const clock=arrivalCountdownClock(state,item,slide,AppClock.now().getTime()),started=clock?.startedAtMs??state.liveTakenAtMs??AppClock.now().getTime();
        publishSchedule(duration*1000,started+duration*1000);
        const timer=window.setTimeout(()=>runCurrentLiveTake(item.id,slide.id,state.liveTransitionRevision,()=>finishLiveCountdown(item.id,slide.id)),Math.max(0,started+duration*1000-AppClock.now().getTime()));
        return()=>window.clearTimeout(timer);
      }
    }
    if (item?.itemCategory === "loop") {
      const sectionItems = item.sectionId==='post'?postProgramCandidates(state.items.filter(availableForOutput),Boolean(postProgramNoticeController.current.prepare({presentationId:state.presentationId,eventLink:state.eventLink},AppClock.now(),{mode:state.testPostProgramScenario?'test':'normal',scenario:state.testPostProgramScenario??'automatic'}))):state.items
        .filter((entry) => entry.sectionId === item.sectionId && entry.itemCategory === "loop" && availableForOutput(entry)&&!shouldSkipNowPlaying(entry))
        .sort((a, b) => a.order - b.order);
      const duration=item&&isAdvertising(item)&&slide
        ? advertisingDurationMs(item,advertisingRuntime.take(item,slide,state.liveTransitionRevision,AppClock.now().getTime()),sectionItems.length===1)
        : item&&isExternalLoop(item)&&slide
        ? (externalController.current.outputForTake(item,slide,state.liveTransitionRevision,AppClock.now().getTime())?.timing?.durationSeconds??loopDurationMs(item)/1000)*1000
        : isAnnouncementLoop(item)&&slide
        ? (announcementController.current.outputForTake(item,slide,state.liveTransitionRevision,AppClock.now())?.timing?.durationSeconds??loopDurationMs(item)/1000)*1000
        : Math.max(loopDurationMs(item),eventOverviewMinimumDuration(slide),liveProtectionRemainingMs(state),isPostProgramSystemItem(item)?postProgramNoticeController.current.current()?.minDurationMs??0:0);
      const resolve=(atMs:number)=>nextLiveTarget(usePresentation.getState(),{items:sectionItems.filter(availableForOutput),atMs});
      const continuation=Boolean(isAnnouncementLoop(item)&&slide&&announcementController.current.hasContinuation(item.id));
      const dueAt=AppClock.now().getTime()+duration;
      publishSchedule(duration,dueAt);
      const forecast=scheduledServiceTarget(state,dueAt)??(continuation&&slide?{itemId:item.id,slideId:slide.id}:resolve(dueAt));
      setLoopForecast({revision:state.liveTransitionRevision,target:forecast,dueAtMs:dueAt});
      const timer=window.setTimeout(() => runCurrentLiveTake(item.id,state.liveSlideId,state.liveTransitionRevision,current=>{
        const now=AppClock.now().getTime();
        const scheduled=scheduledServiceTarget(current,now);
        if(!scheduled&&isAnnouncementLoop(item)&&slide&&announcementController.current.hasContinuation(item.id)){
          current.goLive(item.id,slide.id);return;
        }
        const target=scheduled??resolve(now);
        if(target)current.goLive(target.itemId,target.slideId,target.loopRound);
        else current.nextLive();
      }),Math.max(0,dueAt-AppClock.now().getTime()));
      return ()=>window.clearTimeout(timer);
    }
    if (
      !item?.timing.autoAdvance ||
      item.type === "video" ||
      item.type === "audio"
    )
      return;
    const arrivalClock=slide?arrivalCountdownClock(state,item,slide,AppClock.now().getTime()):undefined;
    const seconds = arrivalClock?arrivalClock.durationMs/1000:Math.max(
        1,
        slide?.timing?.durationSeconds ??
          item.timing.slideDurationSeconds ??
          item.plannedDuration ??
          8,
      ),
      dueAtMs=arrivalClock?.dueAtMs??AppClock.now().getTime()+seconds*1000,
      timer = setTimeout(
        () => finishLiveTimedSlide(item.id,state.liveSlideId,state.liveTransitionRevision),
        Math.max(0,dueAtMs-AppClock.now().getTime()),
      );
    publishSchedule(seconds*1000,dueAtMs);
    return () => clearTimeout(timer);
  }, [
    state.onAir,
    state.liveItemId,
    state.liveSlideId,
    state.liveTimerPausedSlideId,
    state.liveTransitionRevision,
    state.serviceTime,
    state.date,
    state.items,
  ]);
  useEffect(()=>{
    if(!state.onAir||previewQuick?.type!=='countdown'||!Number.isFinite(previewQuick.startedAtMs))return;
    const quick=previewQuick,duration=Number(quick.duration??0);
    if(!Number.isFinite(duration)||duration<=0)return;
    const timer=window.setTimeout(()=>{
      const current=usePresentation.getState();if(!current.onAir)return;
      setPreviewQuick(null);void(window.desktop as any)?.sendQuick(quick.targets,null);
      const live=current.items.find(item=>item.id===current.liveItemId),postponed=isServiceStartPostponed(current);
      if(postponed)usePresentation.setState({serviceSession:{...current.serviceSession,countdownComplete:true}});
      if(!postponed&&!current.serviceSession?.deferred&&(serviceStartAtMs(current)===undefined||AppClock.now().getTime()>=serviceStartAtMs(current)!)&&(live?.sectionId==='pre'||live?.sectionId==='warmup')){
        const target=firstServiceContentTarget(current);if(target)current.goLive(target.itemId,target.slideId);
      }
    },Math.max(0,quick.startedAtMs!+duration*1000-AppClock.now().getTime()));
    return()=>window.clearTimeout(timer);
  },[state.onAir,previewQuick]);
  useEffect(
    () =>
      (window.desktop as any)?.onMediaEnded((behavior: string) => {
        if (usePresentation.getState().onAir && behavior === "nextSlide")
          usePresentation.getState().nextLive();
      }),
    [],
  );
  useEffect(() => {
    if (!state.onAir || !state.serviceTime) return;
    return runServiceSchedule({state:usePresentation.getState,now:()=>AppClock.now().getTime(),resolve:scheduledServiceTarget,take:target=>usePresentation.getState().goLive(target.itemId,target.slideId)});
  }, [state.onAir, state.serviceTime, state.date, state.items]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      const target = event.target as HTMLElement | null,
        isInput = target?.matches(
          'input,textarea,select,[contenteditable="true"]',
        );
      if(target?.closest('[role="dialog"],[role="alertdialog"],.modal'))return;
      if (matchesShortcut(event, shortcuts.save)) {
        event.preventDefault();
        void saveNow();
        return;
      }
      if (matchesShortcut(event, shortcuts.undo)) {
        event.preventDefault();
        state.undo();
        return;
      }
      if (matchesShortcut(event, shortcuts.redo)) {
        event.preventDefault();
        state.redo();
        return;
      }
      if (matchesShortcut(event, shortcuts.toggleFullscreen)) {
        event.preventDefault();
        void (window.desktop as any)?.operator?.toggleFullscreen();
        return;
      }
      if (isInput) return;
      const quickType=quickScreenTypeForEvent(event,shortcuts);
      if(quickType){
        const quick=quickScreens.find(entry=>entry.enabled&&entry.type===quickType);
        if(quick){event.preventDefault();screenTest.interrupt(quick.type==='bible');if(quick.type==='bible')setBibleTextOpen(true);else if(quick.type==='countdown'&&previewQuick?.id!==quick.id)setCountdownPick(quick);else{const next=previewQuick?.id===quick.id?null:quick;setPreviewQuick(next);if(usePresentation.getState().onAir)void(window.desktop as any)?.sendQuick(quick.targets,next)}}
        return;
      }
      if (matchesShortcut(event, shortcuts.openHelp)) {
        event.preventDefault();
        setHelpOpen(true);
        return;
      }
      if (matchesShortcut(event, shortcuts.openSettings)) {
        event.preventDefault();
        setSettingsOpen(true);
        return;
      }
      if (matchesShortcut(event, shortcuts.openLibrary)) {
        event.preventDefault();
        setLibraryOpen(true);
        return;
      }
      if (matchesShortcut(event, shortcuts.openMediaLibrary)) {
        event.preventDefault();
        openMedia("item", "manage");
        return;
      }
      if (matchesShortcut(event, shortcuts.previewGrid)) {
        event.preventDefault();
        state.setMode("preview");
        state.setPreviewLayout("grid");
        return;
      }
      if (matchesShortcut(event, shortcuts.preflight)) {
        event.preventDefault();
        void air(true);
        return;
      }
      if (matchesShortcut(event, shortcuts.toggleMode)) {
        event.preventDefault();
        state.setMode(state.mode === "edit" ? "preview" : "edit");
        return;
      }
      if (matchesShortcut(event, shortcuts.toggleOnAir)) {
        event.preventDefault();
        void air();
        return;
      }
      if (!state.onAir) return;
      if (matchesShortcut(event, shortcuts.nextLive)) {
        event.preventDefault();
        state.nextLive();
        return;
      }
      if (matchesShortcut(event, shortcuts.previousLive)) {
        event.preventDefault();
        state.previousLive();
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [
    shortcuts,
    state.onAir,
    state.mode,
    state.mainDisplayId,
    state.previewSlideId,
    state.selectedSlideId,
    quickScreens,
    previewQuick,
    saveNow,
  ]);
  async function leave() {
    if(session.localEmergency)await saveNow();
    if (state.onAir) {
      await backgroundAudioEngine.stop();
      await window.desktop?.goOffAir();
      state.setOnAir(false);
    }
    await logoutWith(auth);
    onLogout();
  }
  useEffect(() => {
    const api = (window.desktop as any)?.remote;
    if (!api) return;
    const dispose = api.onCommand((payload: { action: string; itemId?: string; slideId?: string }) => {
      const state = usePresentation.getState();
      if (!state.onAir) return;
      if (payload.action === "next") state.nextLive();
      if (payload.action === "previous") state.previousLive();
      // Slide grid of the web control: only slides of the element that is live right now.
      if (payload.action === "goto" && payload.itemId === state.liveItemId && typeof payload.slideId === "string" && state.items.find((item) => item.id === payload.itemId)?.slides.some((slide) => slide.id === payload.slideId))
        state.goLive(payload.itemId, payload.slideId);
    });
    return dispose;
  }, []);
  const speechStartedAt=useRef<number|undefined>(undefined),speechActive=useSpeechStatus(s=>s.active),speechTexts=useSpeechStatus(s=>s.texts);
  const timingHistory=useSlideTiming(s=>s.history),timingAi=useSlideTiming(s=>s.ai),sermonSessionState=useSermonSession(s=>s.session);
  useEffect(() => {
    const update=()=>{
      const announcements=announcementController.current.forkPreview(),external=externalController.current.forkPreview(),post=postProgramNoticeController.current.forkPreview();
      const now=AppClock.now().getTime();
      const metadata=remoteLiveMetadata(state,getCommunityRuntimeSnapshot().events,loopForecast,{nowMs:now,available:availableForOutput,prepareSlide:(item,slide,index,atMs)=>{
        const revision=state.liveTransitionRevision+index+1;
        let output=isAnnouncementLoop(item)?announcements.outputForTake(item,slide,revision,new Date(atMs)):isExternalLoop(item)?external.outputForTake(item,slide,revision,atMs):slide;
        if(!output)return null;
        if(isPostProgramSystemItem(item)){post.prepare({presentationId:state.presentationId,eventLink:state.eventLink},new Date(atMs),{mode:state.testPostProgramScenario?'test':'normal',scenario:state.testPostProgramScenario??'automatic'});output=post.outputForTake(output,revision)}
        const prepared=hydrateDynamicEventData(hydrateNowPlayingData(output));
        if(item.itemCategory==='loop'&&!isAnnouncementLoop(item)&&!isExternalLoop(item))prepared.timing={...prepared.timing,durationSeconds:Math.ceil(Math.max(loopDurationMs(item),eventOverviewMinimumDuration(prepared),isPostProgramSystemItem(item)?post.current()?.minDurationMs??60000:0)/1000)};
        return prepared;
      }});
      const timing=useSlideTiming.getState(),sermonSession=useSermonSession.getState().session,sermonEndsAt=sermonEndsAtMs(state,getCommunityRuntimeSnapshot().events,{history:timing.history,ai:timing.ai,sermonPreacher:sermonPreacherFor(state.date),sermonStartedAtMs:sermonSession.endedAtMs===undefined?sermonSession.startedAtMs:undefined},now);
      // Video, audio and running announcements are shown with their duration in the web control.
      const liveItem=state.items.find(entry=>entry.id===state.liveItemId),speech=useSpeechStatus.getState();
      const media=speech.active?{kind:'announcement',durationSeconds:null,startedAtMs:speechStartedAt.current??=now,texts:usePreferences.getState().remoteAnnouncementTicker===false?[]:speech.texts}:liveItem&&(liveItem.type==='video'||liveItem.type==='audio')?{kind:liveItem.type,durationSeconds:Number(liveItem.timing?.mediaDurationSeconds)||null,startedAtMs:state.liveTakenAtMs??now}:undefined;
      if(!speech.active)speechStartedAt.current=undefined;
      void(window.desktop as any)?.remote?.updateLive({...metadata,quickActive:Boolean(previewQuick),sermonEndsAtMs:sermonEndsAt??null,media});
    };
    update();const offCommunity=subscribeCommunityRuntime(update),offExternal=externalController.current.subscribe(update);return()=>{offCommunity();offExternal()};
  }, [
    state.title,
    state.onAir,
    state.serviceTime,
    state.liveSlideId,
    state.liveTakenAtMs,
    state.previewSlideId,
    state.items,
    previewQuick,
    loopForecast,
    state.date,state.liveLoopRound,state.liveTransitionRevision,state.eventLink,state.testPostProgramScenario,
    state.serviceSession?.plannedAtMs,state.serviceSession?.startedAtMs,state.serviceSession?.announcedAtMs,timingHistory,timingAi,sermonSessionState,speechActive,speechTexts,
  ]);
  useEffect(() => {
    if (
      device?.type !== "shared" ||
      !usePreferences.getState().sharedDeviceAutoLogout
    )
      return;
    let last = Date.now();
    const active = () => {
      last = Date.now();
    };
    for (const name of ["pointerdown", "keydown", "wheel"] as const)
      addEventListener(name, active, { passive: true });
    const timer = setInterval(() => {
      const current = usePresentation.getState(),
        audio = backgroundAudioEngine.getState();
      if (current.onAir || audio.active) {
        last = Date.now();
        return;
      }
      if (
        Date.now() - last >=
        usePreferences.getState().sharedDeviceTimeoutMinutes * 60000
      )
        void leave();
    }, 15000);
    return () => {
      clearInterval(timer);
      for (const name of ["pointerdown", "keydown", "wheel"] as const)
        removeEventListener(name, active);
    };
  }, [device?.type]);
  const exitApplication = async () => {
    if (state.onAir) {
      await backgroundAudioEngine.stop();
      await liveEngine.stop();
      state.setOnAir(false);
    }
    await saveNow();
    await window.desktop?.presentation.markClean();
    window.close();
  };
  const showTemporary = async (
    title: string,
    body: string,
    background: string,
    role?: string,
  ) => {
    const slide: Slide = {
      id: `temporary-${Date.now()}`,
      itemId: "temporary",
      order: 0,
      enabled: true,
      title,
      body,
      background,
      elements: [],
      transition: "fade",
      transitionDuration: 200,
      notes: "",
    };
    if (role) await (window.desktop as any)?.sendOutputRole(role, slide);
    else await liveEngine.show(slide);
  };
  const applyQuick = async (quick: QuickScreenConfig | null,chosen=false) => {
    if(quick?.type==='screenTest'){screenTest.request();return}
    // The MAIN countdown asks for its length (1–120 minutes) before it starts.
    if(quick?.type==='countdown'&&!chosen&&previewQuick?.id!==quick.id){setCountdownPick(quick);return}
    // Emergency screens need a deliberate second confirmation so a slip of the mouse never shows an alarm.
    if(isAlarmQuickScreen(quick)&&!window.confirm(quick!.type==='fireAlarm'?tx('Feueralarm jetzt auf MAIN anzeigen?'):tx('Amokalarm jetzt auf MAIN anzeigen?')))return;
    screenTest.interrupt(quick?.type==='bible'&&!quick.pages?.length&&!quick.text?.trim());
    await applyQuickScreen(quick,{onAir:usePresentation.getState().onAir,openBible:()=>setBibleTextOpen(true),setQuick:setPreviewQuick,sendQuick:async(roles,value)=>(window.desktop as any)?.sendQuick(roles,value)});
  };
  const importSongs = async () => {
    const imported = (await window.desktop?.songs?.import()) ?? [];
    if (!imported.length) return;
    const sectionId = state.items.find((item) => item.id === state.selectedItemId)?.sectionId ?? "service";
    for (const song of imported) {
      const sections = song.sections?.length
        ? song.sections
        : [{ title: "Abschnitt 1", body: song.lyrics }];
      state.addItem("song", {
        title: song.title,
        section: "",
        sectionId,
        body: sections[0]?.body ?? song.lyrics,
        metadata: {
          author: song.author ?? "",
          source: song.songSelect ? "SongSelect" : "Import aus der Songbibliothek",
          ...(song.copyright ? { copyright: song.copyright } : {}),
          ...(song.ccli ? { ccli: song.ccli, ccliLicensed: true } : {}),
        },
      });
      for (const section of sections.slice(1)) {
        usePresentation.getState().addSlide();
        usePresentation.getState().updateSlide({
          title: section.title,
          body: section.body,
        });
      }
    }
    state.setMode("edit");
    alert(tx("{value1} Song{value2} importiert.",{value1:(imported.length),value2:((imported.length === 1?"":"s"))}));
  };
  const menuItems: Record<string, MenuAction[]> = {
    file: [
      {
        label: tx("Neue Präsentation"),
        icon: "note_add",
        action: async () => {
          const title = prompt(tx("Name der Präsentation"), "Sonntagsgottesdienst");
          if (!title) return;
          const doc = (await window.desktop?.presentation.create({
            title,
            date: new Date().toISOString().slice(0, 10),
            template: blankPresentationDocument(title),
          })) as PresentationDocument;
          state.loadDocument(doc);
        },
      },
      {
        label: tx("Präsentation öffnen"),
        icon: "folder_open",
        action: () => setLibraryOpen(true),
      },
      {
        label: tx("Testpräsentation öffnen"),
        icon: "experiment",
        action: () => {void openTestPresentation().catch(error=>alert(error instanceof Error?error.message:String(error)))},
      },
      {
        label: tx("Duplizieren"),
        icon: "content_copy",
        disabled: !state.presentationId,
        action: async () => {
          const doc = (await window.desktop?.presentation.duplicate(
            state.presentationId,
          )) as PresentationDocument;
          state.loadDocument(doc);
        },
      },
      {
        label: tx("Umbenennen"),
        icon: "edit",
        disabled: !state.presentationId,
        action: async () => {
          const title = prompt(tx("Neuer Name"), state.title);
          if (title) {
            await window.desktop?.presentation.rename(
              state.presentationId,
              title,
            );
            state.updatePresentation({ title });
          }
        },
      },
      {
        label: tx("Importieren"),
        icon: "upload_file",
        separator: true,
        action: async () => {
          const doc =
            (await window.desktop?.presentation.import()) as PresentationDocument | null;
          if (doc) state.loadDocument(doc);
        },
      },
      {
        label: tx("Exportieren"),
        icon: "download",
        disabled: !state.presentationId,
        action: () =>
          void window.desktop?.presentation.export(state.presentationId),
      },
      {
        label: tx("Backup erstellen"),
        icon: "backup",
        disabled: !state.presentationId,
        action: async () => {
          const target = await window.desktop?.presentation.backup(
            state.presentationId,
          );
          if(target)alert(tx("Backup erstellt:\n{value1}",{value1:target}));
        },
      },
      {
        label: tx("Präsentation schließen"),
        icon: "close",
        separator: true,
        disabled: !state.presentationId,
        action: () => {
          saveNow();
          state.loadDocument(blankPresentationDocument("", state.date));
          setLibraryOpen(true);
        },
      },
      {
        label: tx("Beenden"),
        icon: "power_settings_new",
        action: () => window.close(),
      },
    ],
    media: [
      {
        label: tx("Medienbibliothek"),
        icon: "photo_library",
        action: () => openMedia("item", "manage"),
      },
      {
        label: tx("Medien hochladen"),
        icon: "cloud_upload",
        action: () => openMedia("item", "manage"),
      },
      {
        label: tx("Zuletzt verwendet"),
        icon: "history",
        action: () => openMedia("item", "manage"),
      },
      {
        label: tx("Favoriten"),
        icon: "star",
        action: () => openMedia("item", "manage"),
      },
      {
        label: tx("Fehlende Medien anzeigen"),
        icon: "broken_image",
        action: () => void air(true),
      },
    ],
    edit: [
      {
        label: tx("Rückgängig"),
        icon: "undo",
        shortcut: "Strg+Z",
        disabled: !state.history.length,
        action: state.undo,
      },
      {
        label: tx("Wiederholen"),
        icon: "redo",
        shortcut: "Strg+Y",
        disabled: !state.future.length,
        action: state.redo,
      },
      {
        label: tx("Ausschneiden"),
        icon: "content_cut",
        shortcut: "Strg+X",
        separator: true,
        disabled: !state.selectedItemId,
        action: () =>
          serviceItemCommands.cut(
            state.selectedServiceItemIds.length
              ? state.selectedServiceItemIds
              : [state.selectedItemId],
          ),
      },
      {
        label: tx("Kopieren"),
        icon: "content_copy",
        shortcut: "Strg+C",
        disabled: !state.selectedItemId,
        action: () =>
          serviceItemCommands.copy(
            state.selectedServiceItemIds.length
              ? state.selectedServiceItemIds
              : [state.selectedItemId],
          ),
      },
      {
        label: tx("Einfügen"),
        icon: "content_paste",
        shortcut: "Strg+V",
        disabled: !state.selectedItemId || !serviceItemCommands.canPaste(),
        action: () => serviceItemCommands.paste(state.selectedItemId),
      },
      {
        label: tx("Duplizieren"),
        icon: "file_copy",
        shortcut: "Strg+D",
        disabled: !state.selectedItemId,
        action: () =>
          serviceItemCommands.duplicate(
            state.selectedServiceItemIds.length
              ? state.selectedServiceItemIds
              : [state.selectedItemId],
          ),
      },
      {
        label: tx("Folie hinzufügen"),
        icon: "add_to_photos",
        separator: true,
        disabled: !state.selectedItemId,
        action: state.addSlide,
      },
      {
        label: tx("Folie duplizieren"),
        icon: "control_point_duplicate",
        disabled: !state.selectedSlideId,
        action: state.duplicateSlide,
      },
      {
        label: tx("Auswahl löschen"),
        icon: "delete",
        disabled: !state.selectedItemId,
        action: () =>
          serviceItemCommands.remove(
            state.selectedServiceItemIds.length
              ? state.selectedServiceItemIds
              : [state.selectedItemId],
          ),
      },
    ],
    add: [
      {
        label: tx("Inhalt"),
        icon: "title",
        action: () =>
          state.addItem("content", {
            title: "Neuer Inhalt",
            section: "",
            body: "",
          }),
      },
      {
        label: tx("Ankündigung"),
        icon: "campaign",
        action: () =>
          state.addItem("announcement", {
            title: "Neue Ankündigung",
            section: "",
            body: "",
          }),
      },
      {
        label: tx("Song"),
        icon: "music_note",
        action: () =>
          state.addItem("song", {
            title: "Neuer Song",
            section: "",
            body: "Songtext",
          }),
      },
      {
        label: tx("Bibeltext anzeigen"),
        icon: "menu_book",
        action: () => setBibleTextOpen(true),
      },
      {
        label: tx("Bild"),
        icon: "image",
        separator: true,
        action: () => openMedia(),
      },
      { label: tx("Video"), icon: "movie", action: () => void addVideo() },
      { label: tx("Audio"), icon: "audio_file", action: () => openMedia() },
      {
        label: tx("Slideshow"),
        icon: "slideshow",
        action: () =>
          state.addItem("slideshow", {
            title: "Neue Slideshow",
            section: "",
            body: "",
          }),
      },
      { label: "PDF", icon: "picture_as_pdf", action: () => openMedia() },
      {
        label: tx("Webseite"),
        icon: "language",
        separator: true,
        action: () => {
          state.addItem("web", {
            title: "Neue Webseite",
            section: "",
            body: "",
            metadata: { url: "", zoom: 100, reloadOnLive: true },
          });
          usePresentation.getState().addElement("web");
        },
      },
      {
        label: tx("Timer"),
        icon: "timer",
        action: () =>
          state.addItem("timer", {
            title: "Neuer Timer",
            section: "",
            body: "05:00",
            metadata: { durationSeconds: 300 },
          }),
      },
      {
        label: tx("Countdown"),
        icon: "hourglass_bottom",
        action: () =>
          state.addItem("countdown", {
            title: "Neuer Countdown",
            section: "",
            body: "05:00",
            metadata: { durationSeconds: 300 },
          }),
      },
      {
        label: tx("Videoeingang"),
        icon: "videocam",
        action: () => addConfiguredVideoInput("service", () => {}),
      },
      {
        label: tx("Stage-Nachricht"),
        icon: "speaker_notes",
        action: () =>
          state.addItem("stageMessage", {
            title: "Neue Stage-Nachricht",
            section: "",
            body: "Bitte Nachricht eingeben",
          }),
      },
      {
        label: tx("Schnellanzeige"),
        icon: "bolt",
        action: () =>
          state.addItem("quickScreen", {
            title: "Neue Schnellanzeige",
            section: "",
            body: "",
          }),
      },
      {
        label: "LiveQuiz",
        icon: "quiz",
        action: () => setQuizCreateOpen(true),
      },
    ],
    songs: [
      {
        label: tx("Songbibliothek öffnen"),
        icon: "library_music",
        action: () => {
          const first = state.items.find((item) => item.type === "song");
          if (first) {
            state.select(first.id);
            state.setMode("edit");
          } else
            state.addItem("song", {
              title: "Neuer Song",
              section: "",
              body: "Strophe 1\nSongtext",
            });
        },
      },
      {
        label: tx("Songs importieren …"),
        icon: "upload_file",
        action: () => void importSongs(),
      },
      {
        label: tx("Neuen Song erstellen"),
        icon: "add",
        action: () =>
          state.addItem("song", {
            title: "Neuer Song",
            section: "",
            body: "Strophe 1\nSongtext",
          }),
      },
    ],
    presentation: [
      {
        label: tx("Präsentationsinformationen"),
        icon: "info",
        action: () => setPresentationInfoOpen(true),
      },
      {
        label: tx("Änderungshistorie"),
        icon: "history",
        action: () => void window.desktop?.historyWindow?.open(),
      },
      {
        label: tx("Belohnungen & Fortschritt"),
        icon: "workspace_premium",
        action: () => setRewardProfileOpen(true),
      },
      {
        label: tx("Servicezeit"),
        icon: "schedule",
        action: () => {
          const value = prompt(
            tx("Servicezeit (HH:MM)"),
            state.serviceTime || "10:30",
          );
          if (value !== null && /^([01]\d|2[0-3]):[0-5]\d$/.test(value))
            state.updatePresentation({ serviceTime: value });
        },
      },
      {
        label: state.onAir&&appMode.mode==='normal' ? "OFF AIR" : "ON AIR",
        icon: "cast",
        separator: true,
        action: () => void air(),
      },
    ],
    view: [
      { label: tx("Bearbeiten"), action: () => state.setMode("edit") },
      { label: tx("Vorschau"), action: () => state.setMode("preview") },
      {
        label: tx("Folienübersicht"),
        action: () => {
          state.setMode("preview");
          state.setPreviewLayout("grid");
        },
      },
      {
        label: tx("Workspace maximieren"),
        action: () =>
          document.documentElement.toggleAttribute("data-workspace-maximized"),
      },
    ],
    tools: [
      {
        label: tx("Timer"),
        icon: "timer",
        action: () =>
          state.addItem("timer", {
            title: "Timer",
            section: "",
            body: "00:05:00",
          }),
      },
      {
        label: tx("Stage-Nachricht senden"),
        icon: "speaker_notes",
        action: () => {
          const message = prompt(tx("Stage-Nachricht"));
          if (message) void showTemporary("STAGE", message, "#162d36", "stage");
        },
      },
      {
        label: tx("Quick Screen: Schwarz"),
        icon: "contrast",
        action: () => void showTemporary("", "", "#000000"),
      },
      {
        label: tx("Quick Screen: Logo"),
        icon: "church",
        action: () =>
          void showTemporary(
            "GottesdienstRegie",
            "Philippusgemeinde",
            "#35626b",
          ),
      },
      {
        label: tx("Schnellanzeige beenden"),
        icon: "restore",
        action: () => {
          const live = state.items
            .flatMap((item) => item.slides)
            .find((slide) => slide.id === state.liveSlideId);
          if (live) void liveEngine.show(live);
        },
      },
      {
        label: tx("Preflight"),
        icon: "fact_check",
        separator: true,
        action: () => void air(true),
      },
      {
        label: tx("Ausgänge"),
        icon: "desktop_windows",
        action: () => setSettingsOpen(true),
      },
      {
        label: tx("Diagnose"),
        icon: "troubleshoot",
        action: async () => {
          const diagnosticVersion=(await window.desktop?.updates.currentVersion().catch(()=>'?'))??'?';
          alert(
            tx("GottesdienstRegie Diagnose\nVersion: {value1}\nPräsentation: {value2}\nElemente: {value3}\nMAIN: {value4}\nGitHub-Medien: {value5}\nKeine vertraulichen Anmeldeinformationen enthalten.",{value1:(diagnosticVersion),value2:(state.title || "keine"),value3:(state.items.length),value4:((state.mainDisplayId?tx("zugeordnet"):tx("nicht zugeordnet"))),value5:((mediaStorage?.online?tx("verbunden"):tx("offline")))}),
          );
        },
      },
    ],
    help: [
      { label: t("helpTitle"), icon: "help", action: () => setHelpOpen(true) },
      ...(window.desktop ? [{
        label: tx("Webversion öffnen"),
        icon: "language",
        external: true,
        action: () => void window.desktop?.openExternal(WEB_EDITOR_URL),
      }] : []),
      {
        label: tx("Nutzungsbedingungen"),
        icon: "policy",
        external: true,
        action: () => {
          const url="https://cmoere.github.io/GottesdienstRegie/terms/";
          if(window.desktop)void window.desktop.openExternal(url);else window.open(url,"_blank","noopener,noreferrer");
        },
      },
      {
        label: tx("Benutzeroberfläche kennenlernen"),
        icon: "explore",
        action: () => setTourOpen(true),
      },
      {
        label: t("helpShortcuts"),
        icon: "keyboard",
        action: () => {
          localStorage.setItem("gottesdienstregie.help-topic", "Tastenkürzel");
          setHelpOpen(true);
        },
      },
      {
        label: t("releaseNotes"),
        icon: "new_releases",
        separator: true,
        action: () => setHelpOpen(true),
      },
      {
        label: t("onlineReleaseNotes"),
        icon: "open_in_new",
        external: true,
        action: () =>
          void window.desktop?.openExternal(
            `https://cmoere.github.io/GottesdienstRegie/release-notes/?lang=${usePreferences.getState().language}`,
          ),
      },
      {
        label: tx("Änderung vorschlagen …"),
        icon: "rate_review",
        separator: true,
        action: () => {
          setFeedbackType("change");
          setReportOpen(true);
        },
      },
      {
        label: tx("Feature wünschen …"),
        icon: "lightbulb",
        action: () => {
          setFeedbackType("feature");
          setReportOpen(true);
        },
      },
      {
        label:
          reportText[usePreferences.getState().language]?.[0] ??
          reportText.en[0],
        icon: "bug_report",
        action: () => {
          setFeedbackType("bug");
          setReportOpen(true);
        },
      },
      {
        label: "GottesdienstRegie",
        icon: "info",
        separator: true,
        action: () => setHelpOpen(true),
      },
    ],
    profile: [
      {
        label: tx("Mein Profil"),
        icon: "account_circle",
        action: () => setProfileOpen(true),
      },
      {
        label: tx("Belohnungen & Fortschritt"),
        icon: "workspace_premium",
        action: () => setRewardProfileOpen(true),
      },
      {
        label: tx("Einstellungen"),
        icon: "settings",
        separator: true,
        action: () => setSettingsOpen(true),
      },
      {
        label: tx("Abmelden"),
        icon: "logout",
        separator: true,
        action: () => setLogoutConfirm(true),
      },
    ],
  };
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (tourOpen) {
        localStorage.setItem("gottesdienstregie.interface-tour", "done");
        setTourOpen(false);
        return;
      }
      if (logoutConfirm) {
        setLogoutConfirm(false);
        return;
      }
      if (reportOpen) {
        setReportOpen(false);
        return;
      }
      if (presentationInfoOpen) {
        setPresentationInfoOpen(false);
        return;
      }
      if (profileOpen) {
        setProfileOpen(false);
        return;
      }
      if (rewardProfileOpen) {
        setRewardProfileOpen(false);
        return;
      }
      if (quizCreateOpen) {
        setQuizCreateOpen(false);
        return;
      }
      if (libraryOpen) {
        setLibraryOpen(false);
        return;
      }
      if (helpOpen) {
        setHelpOpen(false);
        return;
      }
      if (settingsOpen) {
        setSettingsOpen(false);
        return;
      }
      if (menuOpen) setMenuOpen(null);
    };
    addEventListener("keydown", escape);
    return () => removeEventListener("keydown", escape);
  }, [
    tourOpen,
    logoutConfirm,
    reportOpen,
    presentationInfoOpen,
    profileOpen,
    rewardProfileOpen,
    quizCreateOpen,
    libraryOpen,
    helpOpen,
    settingsOpen,
    menuOpen,
  ]);
  async function air(
    preflightOnly = false,
    target?: { itemId: string; slideId: string },
    requestedMode: LiveSessionMode = 'live',
    testScenario: PostProgramTestScenario = 'automatic',
  ) {
    if (airBusy.current || (!can("presentationLive")&&(!usePresentation.getState().onAir||preflightOnly)) || !window.desktop) return;
    const state=usePresentation.getState(),startGuard=captureLiveStartGuard(state);
    airBusy.current = true;
    setAirStarting(true);
    try {
    const sessionAction=resolveSessionAction({...appMode,onAir:state.onAir},requestedMode);
    if(!can('presentationLive')&&sessionAction!=='stop')return;
    if(!preflightOnly&&sessionAction==='confirm-production'&&!confirm(tx("Testbetrieb beenden und die verknüpfte Veranstaltung wirklich ON AIR starten?")))return;
    if (sessionAction==='stop' && !preflightOnly) {
      screenTest.interrupt();
      await backgroundAudioEngine.stop();
      await liveEngine.stop();
      state.setOnAir(false);
      setPreviewQuick(null);
      setOutputState({});
      setAppMode(NORMAL_APP_MODE);
      return;
    }
    const sessionMode = requestedMode;
    const first=firstActiveTarget(loopEntryItems(state.items.filter(availableForOutput))),
      itemId = first?.itemId ?? "",
      slideId = first?.slideId ?? "",
      slide = state.items
        .find((item) => item.id === itemId)
        ?.slides.find((entry) => entry.id === slideId);
    const startAssignments = { ...state.displayRoles };
    const outcome = await startLiveSession({
      mode: sessionMode, permitted: can('presentationLive'),
      desktopAvailable: !!window.desktop, eventKey: state.eventLink?.eventKey,
      assignments: startAssignments, preflightOnly,
    }, {
      preflight: async (assignments) => {
    const enabledSlides = state.items
      .filter((item) => item.enabled && !item.disabled)
      .flatMap((item) => item.slides.filter((entry) => entry.enabled));
    const videoInputElements = enabledSlides.flatMap((entry) =>
      entry.elements.filter(
        (element) => element.visible && element.type === "videoInput",
      ),
    );
    const warnings: string[] = [],
      audioTracks = [
        ...state.sections.flatMap(
          (section) => section.backgroundAudio?.tracks ?? [],
        ),
        ...state.items.flatMap((item) => item.backgroundAudio?.tracks ?? []),
      ];
    const fonts=await findMissingFonts(state.items);
    if(fonts.missing.length)warnings.push(tx("Fehlende Schriftarten: {value1}. Die Ausgabe verwendet Ersatzschriften.",{value1:String(fonts.missing.join(', '))}));
    if(fonts.unchecked.length)warnings.push(tx("Schriftprüfung nicht vollständig verfügbar: {value1}",{value1:String(fonts.unchecked.join(', '))}));
    const routing = normalizedAudioRouting(
      usePreferences.getState().audioRouting,
    );
    let audioOutputs: MediaDeviceInfo[] = [];
    try {
      audioOutputs = (await navigator.mediaDevices.enumerateDevices()).filter(
        (device) => device.kind === "audiooutput",
      );
    } catch {}
    const mediaWithAudio = enabledSlides.some((entry) =>
      entry.elements.some(
        (element) =>
          element.visible &&
          (element.type === "video" ||
            element.type === "audio" ||
            (element.type === "videoInput" &&
              element.properties.audioEnabled === true)),
      ),
    );
    if (mediaWithAudio && !routeAvailable(routing, "video", audioOutputs))
      warnings.push(
        tx("Audioausgang für Medien / Videos ist nicht verfügbar. Fallback: Systemstandard."),
      );
    if (
      audioTracks.length &&
      !routeAvailable(routing, "background", audioOutputs)
    )
      warnings.push(
        tx("Background-Audio-Ausgang ist nicht verfügbar. Fallback: Systemstandard."),
      );
    if (!routeAvailable(routing, "preview", audioOutputs))
      warnings.push(
        tx("Preview-Ausgang ist nicht verfügbar. Dies blockiert MAIN nicht; Fallback: Systemstandard."),
      );
    if (!routeAvailable(routing, "notification", audioOutputs))
      warnings.push(
        tx("Systembenachrichtigungsausgang ist nicht verfügbar. Dies blockiert MAIN nicht; Fallback: Systemstandard."),
      );
    const linkedEvent = sessionMode !== 'test' && state.eventLink?.eventKey
      ? await getChurchEvent(state.eventLink.eventKey).catch(() => null)
      : null;
    if(!state.eventLink?.eventKey&&(sessionMode!=='test'||testScenario==='automatic'))warnings.push(tx("Ohne verknüpfte Veranstaltung kann kein automatischer Raumhinweis im Nachprogramm ermittelt werden."));
    if (isCancelled(linkedEvent))
      warnings.push(
        tx("Die verknüpfte Veranstaltung fällt aus. Die Verbindung bleibt bestehen; bitte prüfe den Live-Start."),
      );
    for (const track of audioTracks)
      if (!track.url || track.status === "missing")
        warnings.push(
          tx("Background Audio „{value1}“ ist nicht für die Live-Ausgabe verfügbar.",{value1:String(track.name)}),
        );
    if (videoInputElements.length) {
      try {
        const available = await navigator.mediaDevices.enumerateDevices(),
          ids = new Set(
            available
              .filter((device) => device.kind === "videoinput")
              .map((device) => device.deviceId),
          );
        for (const element of videoInputElements)
          if (!ids.has(String(element.properties.deviceId ?? "")))
            warnings.push(
              tx("Für den Videoeingang „{value1}“ ist die konfigurierte Quelle derzeit nicht verfügbar.",{value1:String(element.name)}),
            );
      } catch {
        warnings.push(
          tx("Die verfügbaren Videoeingänge konnten vor ON AIR nicht geprüft werden."),
        );
      }
    }
    const preflight = await liveEngine.preflight(assignments, {
      hasPresentation: !!state.presentationId && state.items.length > 0,
      activeSlideCount: enabledSlides.length,
      media: enabledSlides
        .flatMap((entry) =>
          entry.elements
            .filter(
              (element) =>
                element.visible &&
                (element.type === "image" || element.type === "video"),
            )
            .map((element) =>
              String(element.properties.src ?? element.properties.url ?? ""),
            ),
        )
        .filter(Boolean),
    },tx);
    await externalController.current.prepareForPreflight(state.items);
    preflight.warnings.push(...warnings,...externalController.current.preflightWarnings(state.items,tx));
    if (!slide || !enabledSlides.some(entry => entry.id === slide.id)) {
      preflight.ok = false;
      preflight.errors.push(tx("Bitte eine aktive Folie für den Start auswählen."));
    }
    return preflight;
      },
      displays: () => window.desktop!.displays(),
      copy:tx,
      confirm: message => confirm(message),
      isCurrent: () => {
        const current = usePresentation.getState();
        return startGuard(current,can('presentationLive'));
      },
      start: async assignments => {
        const current=usePresentation.getState(),selectedItem=current.items.find(entry=>entry.id===itemId);
        let fallback=availableForOutput(selectedItem)?{itemId,slideId}:firstActiveTarget(loopEntryItems(current.items.filter(availableForOutput)));
        if(isPostProgramSystemItem(current.items.find(entry=>entry.id===fallback?.itemId))&&!postProgramNoticeController.current.prepare({presentationId:current.presentationId,eventLink:current.eventLink},AppClock.now(),{mode:sessionMode==='test'?'test':'normal',scenario:testScenario})){
          fallback=unavailablePostProgramTarget(current.items,availableForOutput)??null;
        }
        if(!fallback){
          throw new Error(tx("Für den automatischen Raumhinweis fehlen Veranstaltungsdaten. Bitte eine eigene Folie hinzufügen oder im Testbetrieb ein Testszenario wählen."));
        }
        const startItemId=fallback.itemId,startSlideId=fallback.slideId,item=current.items.find(entry=>entry.id===startItemId),startSlide=item?.slides.find(entry=>entry.id===startSlideId);
        if (!startSlide) return false;
        try {
          // Close the marked rehearsal output before switching its global mode.
          if(appMode.mode==='test'&&current.onAir&&sessionMode==='live'){
            await backgroundAudioEngine.stop();
            await liveEngine.stop();
            state.setOnAir(false);
          }
          const nextMode:AppModeState={mode:sessionMode==='test'?'test':'normal',onAir:true};
          await (window.desktop as any)?.setOutputAppMode?.(nextMode);
          // The first physical packet must already be the mandatory room notice;
          // redirecting store navigation afterwards would briefly expose the requested item.
          const startingNotice=sessionMode==='live'&&item?.sectionId==='post'?current.items.find(isPostProgramSystemItem):undefined;
          const firstItem=startingNotice??item,firstSlide=startingNotice?.slides.find(entry=>entry.enabled)??startSlide;
          const firstRevision=(current.liveTransitionRevision??0)+(startingNotice&&!isPostProgramSystemItem(item)?2:1);
          let preparedStart=firstItem&&isAdvertising(firstItem)?advertisingRuntime.take(firstItem,firstSlide,firstRevision,AppClock.now().getTime()):firstItem&&isExternalLoop(firstItem)?externalController.current.outputForTake(firstItem,firstSlide,firstRevision,AppClock.now().getTime()):isAnnouncementLoop(firstItem)?announcementController.current.outputForTake(firstItem,firstSlide,firstRevision,AppClock.now()):firstSlide;
          if(isPostProgramSystemItem(firstItem)){
            postProgramNoticeController.current.prepare({presentationId:current.presentationId,eventLink:current.eventLink},AppClock.now(),{mode:sessionMode==='test'?'test':'normal',scenario:testScenario});
            preparedStart=postProgramNoticeController.current.outputForTake(firstSlide,firstRevision);
          }
          if(!preparedStart)throw new Error(tx("Zurzeit sind keine freigegebenen dynamischen Inhalte verfügbar."));
          const started = await liveEngine.start(assignments, {
            ...preparedStart, transitionOverride: resolveTransition(firstSlide, firstItem, 'main', current.transitionDefault),
          });
          if (!started) throw new Error(tx("Die Ausgabe konnte nicht gestartet werden."));
          state.setTestPostProgramScenario(sessionMode==='test'?testScenario:undefined);
          setAppMode(nextMode);
          state.goLive(startItemId, startSlideId);
          state.setMode('preview');
          state.setOnAir(true);
          return true;
        } catch (error) {
          await liveEngine.stop().catch(() => false);
          state.setOnAir(false);
          const stoppedMode:AppModeState={...appMode,onAir:false};
          setAppMode(stoppedMode);
          await (window.desktop as any)?.setOutputAppMode?.(stoppedMode).catch(()=>{});
          throw error;
        }
      },
    });
    const preflight = outcome.preflight;
    if (outcome.error || (preflight && (!preflight.ok || preflightOnly))) {
      alert(outcome.error ? tx(outcome.error) : `${preflight!.ok ? tx('Preflight erfolgreich.') : tx('Preflight nicht bestanden.')}${preflight!.errors.length ? '\n\n'+preflight!.errors.join('\n') : ''}${preflight!.warnings.length ? '\n\n'+tx('Hinweise:')+'\n'+preflight!.warnings.join('\n') : ''}`);
    }
    // Optional rewards cannot break a successful output start; tests earn none.
    if (outcome.started && sessionMode === 'live' && preflight?.ok) try {
      awardReward({
        userId: user.uid,
        type: "preflightReady",
        presentationId: state.presentationId,
        scope: state.presentationId,
        points: 5,
        title: "BEREIT",
        description: "Preflight ohne kritische Fehler abgeschlossen.",
      });
    if (outcome.started && outcome.allowRewards) awardReward({
      userId: user.uid,
      type: "firstOnAir",
      presentationId: state.presentationId,
      scope: "account",
      points: 10,
      title: "ON AIR",
      description: "Erste Präsentation erfolgreich live verwendet.",
    });
    } catch (error) { console.warn('Optionale Belohnung konnte nicht gespeichert werden.', error); }
    } catch (error) {
      alert((error instanceof Error?error.message:tx("Die Ausgabe konnte nicht umgeschaltet werden.")));
    } finally {
      airBusy.current = false;
      setAirStarting(false);
    }
  }
  const menuOrder: { label?: string; key?: TranslationKey; id: string }[] = [
    { label: tx("Bearbeiten"), id: "edit" },
    { label: t("operatorAddElement"), id: "add" },
    { key: "media", id: "media" },
    { label: t("operatorSongLibrary"), id: "songs" },
    { key: "presentation", id: "presentation" },
    { key: "view", id: "view" },
    { key: "tools", id: "tools" },
  ];
  const canUndo = state.history.length > 0,
    canRedo = state.future.length > 0,
    lastEdit = state.editHistory.at(-1);
  return (
    <div
      className={`app production-app ${session.localEmergency?'local-emergency-mode':''} ${target==='web'?'web-editor':''} mode-${state.mode} ${state.onAir ? "is-on-air" : ""} ${state.items.find(item=>item.id===state.selectedItemId)?.metadata.importMode==='original'?'has-original-powerpoint':''}`}
      onClick={() => setMenuOpen(null)}
    >
      <AnnouncementBannerController quick={previewQuick}/>
      <AutomaticAnnouncements quick={previewQuick}/>
      <WeatherWarningsController quick={previewQuick}/>
      <MultiServiceController/>
      <ServiceDelayController showOperatorNotice={false} quick={previewQuick} canSync={can('presentationLive')&&!session.localEmergency&&appMode.mode==='normal'}/>
      <TimingReportDialog/>
      <MidiController/>
      <SharedSettingsBridge/>
      <FollowAlongController/>
      <SecondProgramController/>
      <SongTimingController/>
      <ServiceLogController/>
      <SermonRecorder canSync={can('presentationLive')&&!session.localEmergency&&appMode.mode==='normal'}/>
      <SlideTimingRecorder quick={previewQuick} canSync={can('presentationLive')&&!session.localEmergency&&appMode.mode==='normal'}/>
      <ScreenSharingController/><LiveAnnotationsController quickActive={Boolean(previewQuick)}/><AdvertisingController/>
      {screenTest.dialog}
      <QuizCatalogController/>
      <ServiceOnAirReminder onGoOnAir={()=>void air()}/>
      {session.localEmergency&&<LocalEmergencyBanner session={session} onSave={()=>void saveNow()} onStop={()=>void air(false,undefined,appMode.mode==='test'?'test':'live')} onLeave={()=>setLogoutConfirm(true)}/>}
      <div className="menubar">
        <WindowControls />
        <FileMenu
          open={menuOpen === "file"}
          label={t("file")}
          currentId={state.presentationId}
          currentTitle={state.title}
          onAir={state.onAir}
          onToggle={() =>
            setMenuOpen((value) => (value === "file" ? null : "file"))
          }
          onClose={() => setMenuOpen(null)}
          onOpened={(document) => state.loadDocument(document)}
          onSave={saveNow}
          onExit={exitApplication}
          creatorName={
            [user.firstname, user.lastName].filter(Boolean).join(" ") ||
            user.email
          }
        />
        {menuOrder.map((menu) => (
          <div className="menu-root" key={menu.id}>
            <button
              onClick={(event) => {
                event.stopPropagation();
                setMenuOpen((value) => (value === menu.id ? null : menu.id));
              }}
            >
              {menu.label ?? t(menu.key!)}
            </button>
            {menuOpen === menu.id && (
              <MenuPopup
                items={menuItems[menu.id]}
                close={() => setMenuOpen(null)}
              />
            )}
          </div>
        ))}
        <button onClick={() => setSettingsOpen(true)}>{t("settings")}</button>
        <div className="menu-root">
          <button
            onClick={(event) => {
              event.stopPropagation();
              setMenuOpen((value) => (value === "help" ? null : "help"));
            }}
          >
            {t("help")}
          </button>
          {menuOpen === "help" && (
            <MenuPopup items={menuItems.help} close={() => setMenuOpen(null)} />
          )}
        </div>
        <button
          className="menu-icon"
          title={canUndo ? tx("Rückgängig") : tx("Rückgängig, nicht verfügbar")}
          aria-label={canUndo ? tx("Rückgängig") : tx("Rückgängig, nicht verfügbar")}
          disabled={!canUndo}
          onClick={state.undo}
        >
          <Icon name="undo" />
        </button>
        <button
          className="menu-icon"
          title={canRedo ? tx("Wiederholen") : tx("Wiederholen, nicht verfügbar")}
          aria-label={canRedo ? tx("Wiederholen") : tx("Wiederholen, nicht verfügbar")}
          disabled={!canRedo}
          onClick={state.redo}
        >
          <Icon name="redo" />
        </button>
        <span />
        <button
          className="menu-icon"
          title={tx("Preflight")}
          onClick={() => void air(true)}
        >
          <Icon name="fact_check" />
        </button>
        <button
          className="menu-icon contextual-help"
          title={tx("Hilfe zu Preflight")}
          aria-label={tx("Hilfe zu Preflight")}
          onClick={() =>
            window.dispatchEvent(
              new CustomEvent("gottesdienstregie:open-help", {
                detail: "Preflight",
              }),
            )
          }
        >
          ?
        </button>
        <UpdateQuickButton />
        <StageMessageButton />
        <ParentCallButton />
        <SecondProgramButton />
        <div className={`sync-control ${syncProgress.state}`}>
          <button
            className="menu-icon"
            title={tx("Jetzt speichern und Synchronisationsstatus prüfen")}
            aria-label={tx("Speichern und synchronisieren")}
            onClick={() => void saveNow()}
          >
            <Icon
              name={
                syncProgress.state === "syncing"
                  ? "sync"
                  : syncProgress.state === "error"
                    ? "sync_problem"
                    : "cloud_done"
              }
            />
          </button>
          {syncProgress.text && (
            <small>
              <span>{tx(syncProgress.text)}</span>
              {syncProgress.state === "syncing" && (
                <i style={{ width: `${syncProgress.step * 25}%` }} />
              )}
            </small>
          )}
        </div>
        <button
          title={tx("GottesdienstRegie: {value1} · {value2}",{value1:String(roleLabel(t, access.role)),value2:String(t("logout"))})}
          onClick={() => setLogoutConfirm(true)}
        >
          <LogOut /> {user.firstname ?? user.email}
        </button>
      </div>
      <div className="top-profile-root">
        <button
          className="top-profile-button"
          title={tx("Profil öffnen")}
          onClick={(event) => {
            event.stopPropagation();
            setMenuOpen((value) => (value === "profile" ? null : "profile"));
          }}
        >
          {/* Small profile picture next to the name; initials while no picture is stored. */}
          {String(user.profile?.photoUrl??'')?<img className="top-profile-avatar" src={String(user.profile?.photoUrl)} alt="" aria-hidden="true" referrerPolicy="no-referrer"/>:<span className="top-profile-avatar top-profile-initial" aria-hidden="true">{String(user.firstname??user.email).slice(0,1).toUpperCase()}</span>}
          <span>{user.firstname ?? user.email}</span>
          <Icon name="arrow_drop_down" />
        </button>
        {menuOpen === "profile" && (
          <MenuPopup
            items={menuItems.profile}
            close={() => setMenuOpen(null)}
          />
        )}
      </div>
      <button
        className="edit-history-quick"
        title={tx("Änderungshistorie in eigenem Fenster öffnen")}
        onClick={() => void window.desktop?.historyWindow?.open()}
      >
        <Icon name="history" />
        <span>
          <b>{tx("ÄNDERUNGEN")}</b>
          <small>
            {lastEdit
              ? `${lastEdit.action} · ${new Date(lastEdit.timestamp).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })}`
              : tx("Noch keine protokollierten Änderungen")}
          </small>
        </span>
        <em>{state.editHistory.length}</em>
      </button>
      <CloudHealth status={mediaStorage} />
      <div className="toolbar">
        <div className="operator-toolbar-notice"><OfflineNotice/><SystemMuteNotice/><OperatorServiceDelayNotice/><ServiceTimingAdvice/><SermonRecordingIndicator/></div>
        <div className="live-session-controls">
        <EditorModeControl />
        <button
          className={`onair ${state.onAir&&appMode.mode==='normal' ? "live" : ""}`}
          disabled={
            airStarting ||
            (!can("presentationLive")&&!(state.onAir&&appMode.mode==='normal')) ||
            !window.desktop ||
            ((!state.onAir||appMode.mode==='test') && (!state.mainDisplayId || !state.eventLink?.eventKey))
          }
          title={
            !can("presentationLive")
              ? t("noLivePermission")
              : !state.onAir && !state.mainDisplayId
                ? t("assignMain")
                : (!state.onAir||appMode.mode==='test') && !state.eventLink?.eventKey
                  ? t("operatorLinkEventFirst")
                  : ""
          }
          onClick={() => void air()}
        >
          {state.onAir&&appMode.mode==='normal' ? 'OFF AIR' : 'ON AIR'}
        </button>
        </div>
      </div>
      {state.mode === "edit" && (
        <>
          <OutputTabs />
          {state.items.find(item=>item.id===state.selectedItemId)?.metadata.importMode!=='original'&&!isSystemLoopItem(state.items.find(item=>item.id===state.selectedItemId))&&<FormatToolbar openBackgroundMedia={() => openMedia("background")} />}
        </>
      )}
      {target==='web'&&<WebWorkspaceStatus saveState={state.saveState}/>}
      <div className="main">
        <ResizableServiceSidebar>
        <OrderOfService
          canEdit={canEdit}
          onTake={(itemId, slideId) => {
            if (state.onAir) state.goLive(itemId, slideId);
            else void air(false, { itemId, slideId });
          }}
        />
        </ResizableServiceSidebar>
        <div
          className={`workspace-quick-host ${previewQuick?.type === "noText" ? "quick-no-text" : ""}`}
        >
          <ExternalLoopContext.Provider value={externalController.current}><TestModeContext.Provider value={appMode.mode==='test'}><ProductionWorkspace
            canEdit={canEdit}
            quickScreens={quickScreens}
            activeQuick={previewQuick}
            onQuick={(quick) => void applyQuick(quick)}
            loopForecast={loopForecast}
          /></TestModeContext.Provider></ExternalLoopContext.Provider>
        </div>
      </div>
      <BackgroundAudioController />
      <ProductionTimeline />
      <div className="status">
        <span>
          {state.saveState === "error" ? t("authUnknown") : t("ready")}
        </span>
        {outputProfileWarning&&<span title={outputProfileWarning}>⚠ {outputProfileWarning}</span>}
        <span>
          {state.saveState === "saving"
            ? t("operatorSaving")
            : state.saveState === "error"
              ? t("operatorSaveError")
              : t("operatorSaved")}
        </span>
        <span>{mediaStorage?.online ? tx("Cloud ✓") : tx("Cloud offline")}</span>
        <CommunityDataStatus connection={communityConnection}/>
        <FontAvailabilityWarning items={state.items}/>
        {checkpointError&&<span title={tx("Die normale Speicherfunktion bleibt verfügbar.")}>{tx("Wiederherstellung konnte nicht gesichert werden")}</span>}
        <span>
          STAGE{" "}
          {Object.entries(state.displayRoles).some(
            ([, role]) => role === "stage",
          )
            ? outputState.stage === "missing"
              ? tx("FEHLT")
              : t("ready")
            : "—"}
        </span>
        <i />
        <span>{roleLabel(t, access.role)}</span>
        <Clock locale={locale} />
      </div>
      <RewardToastHost onAir={state.onAir} />
      {profileOpen && (
        <UserProfileDialog
          user={user}
          close={() => setProfileOpen(false)}
          opened={(document) => state.loadDocument(document)}
        />
      )}{" "}
      {rewardProfileOpen && (
        <RewardProfile
          userId={user.uid}
          displayName={displayName}
          close={() => setRewardProfileOpen(false)}
        />
      )}{" "}
      {presentationInfoOpen && (
        <PresentationInfoDialog close={() => setPresentationInfoOpen(false)} />
      )}{" "}
      {settingsOpen && (
        <SettingsModal
          canEditPresentation={canEdit}
          canConfigure={canConfigure}
          openUpdatesRequest={settingsUpdatesRequest}
          close={() => setSettingsOpen(false)}
          onOpenTerms={() => setTermsOpen(true)}
        />
      )}{" "}
      {termsOpen && <TermsModal close={() => setTermsOpen(false)} />}{" "}
      {helpOpen && <HelpModal close={() => setHelpOpen(false)} />}{" "}
      {protectedSlideOpen&&<ProtectedSlideNotice onClose={()=>setProtectedSlideOpen(false)}/>}
      {tourOpen && <InterfaceTour close={() => setTourOpen(false)} />}{" "}
      {reportOpen && (
        <ReportIssueDialog
          initialType={feedbackType}
          close={() => setReportOpen(false)}
        />
      )}{" "}
      {libraryOpen && (
        <PresentationLibrary
          close={() => setLibraryOpen(false)}
          opened={(document) => state.loadDocument(document)}
        />
      )}{" "}
      {quizCreateOpen && (
        <QuizCreateDialog
          cancel={() => setQuizCreateOpen(false)}
          create={(value) => {
            addLiveQuiz(value);
            setQuizCreateOpen(false);
          }}
        />
      )}{" "}
      {logoutConfirm && (
        <LogoutDialog
          cancel={() => setLogoutConfirm(false)}
          confirm={() => void leave()}
        />
      )}
      {countdownPick&&<QuickCountdownDialog quick={countdownPick} onCancel={()=>setCountdownPick(null)} onStart={value=>{setCountdownPick(null);void applyQuick(value,true)}}/>}
      {bibleTextOpen&&<BibleTextDialog initialTranslation={osbSettings.defaultBibleTranslationId} allowTranslationChange={osbSettings.allowTranslationChangeInQuickScreen} close={()=>setBibleTextOpen(false)} onShow={value=>{const quick:QuickScreenConfig={id:`bible-${Date.now()}`,type:'bible',name:value.reference,enabled:true,targets:['main'],text:value.text,pages:paginateBibleVerses(value.text.split('\n').filter(Boolean)),pageIndex:0,reference:value.reference,translation:value.translation,background:'#2d241b',order:0,osb:osbSettings};void(async()=>{if(!usePresentation.getState().onAir)return;setPreviewQuick(quick);await(window.desktop as any)?.sendQuick(['main'],quick);setBibleTextOpen(false)})()}}/>}
      <MobileWorkspaceNav mode={state.mode}
        onModeChange={target==='web' ? state.setMode : undefined}
        showSong={target!=='web' || state.items.find(item=>item.id===state.selectedItemId)?.type==='song'}
      />
    </div>
  );
}

function Clock({ locale }: { locale: string }) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <span>
      {now.toLocaleTimeString(locale, {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })}
    </span>
  );
}
/** Output window: reports audible slide videos/audio to the control window and pauses them during announcements. */
function useAnnouncementMediaBridge(){
  useEffect(()=>{
    const bridge=window.desktop?.announcementMedia;if(!bridge)return;
    const hold=createMediaHold();let last='';
    const report=()=>{const value=measureMediaActivity(),key=JSON.stringify(value);if(key!==last||value.playing){last=key;bridge.report(value)}};
    const timer=window.setInterval(report,1000);report();
    const off=bridge.onHold(value=>{const raw=value as {held?:unknown;resume?:unknown}|null;if(raw?.held===true)hold.hold();else if(raw?.held===false)hold.release(raw.resume===true);report()});
    return()=>{window.clearInterval(timer);off();hold.release(false)};
  },[]);
}
function Output() {
  const [pendingPaint,setPendingPaint]=useState<PendingOutputPaint|null>(null);
  const reportPaint=useCallback((receipt:import('../shared/outputTiming').OutputPaintReceipt)=>{void window.desktop?.outputTiming?.report(receipt).catch(()=>{})},[]);
  const announcementActive=useOutputAnnouncementActive();
  const reportScreenTest=useCallback((receipt:ScreenTestReceipt)=>{void(window.desktop as any)?.screenTest?.report(receipt).catch(()=>{})},[]);
  const previousStateRef=useRef<OutputStateSnapshot|null>(null);
  const [outputBanner,setOutputBanner]=useState<BannerOutputState|null>(null);
  const [outputAnnotations,setOutputAnnotations]=useState<import('../shared/liveAnnotations').AnnotationState|null>(null);
  const [outputServiceDelay,setOutputServiceDelay]=useState<import('../shared/serviceDelay').ServiceDelaySnapshot|null>(null);
  const [outputParentCall,setOutputParentCall]=useState<import('../shared/parentCall').ParentCallState|null>(null);
  const [outputWeatherWarnings,setOutputWeatherWarnings]=useState<import('../shared/weatherWarnings').WeatherWarningState|null>(null);
  const [outputStageMessage,setOutputStageMessage]=useState<StageMessage>(null);
  const stateRevisionRef=useRef(-1);
  const outputRevisionRef=useRef(0);
  const [slide, setSlide] = useScheduledOutputSlide(),
    [quick, setQuick] = useState<QuickScreenConfig | null>(null),
    [outputAppMode,setOutputAppMode]=useState<AppModeState>(NORMAL_APP_MODE),
    role = useMemo(
      () =>
        (new URLSearchParams(location.hash.split("?")[1] ?? "").get("role") ??
          "main") as DisplayRole,
      [],
    );
  useMediaWarmup((slide as (Slide&{_mediaWarmup?:WarmupAsset[]})|null)?._mediaWarmup??[]);
  useOutputPaintReport(slide,pendingPaint,reportPaint);
  useAnnouncementMediaBridge();
  useEffect(() => {
    const bridge=window.desktop as any;
    if(bridge?.getOutputState&&bridge?.onOutputState){
      let disposed=false;
      const apply=(state:import('./outputState').OutputStateSnapshot|null)=>{
        if(disposed||!state||!Number.isFinite(state.revision)||state.revision<=stateRevisionRef.current)return;
        stateRevisionRef.current=state.revision;
        const changed=changedOutputLayers(previousStateRef.current,state);previousStateRef.current=state;
        setOutputAnnotations(current=>current?.revision===state.annotations?.revision&&current?.takeId===state.annotations?.takeId?current:state.annotations??null);
        if(changed.slide){
          setPendingPaint(state.delivery?{slide:state.slide,delivery:state.delivery,receivedAtMs:Date.now()}:null);
          setSlide(state.slide as Slide|null);
        }
        if(changed.quick)setQuick(state.quick as QuickScreenConfig|null);
        if(changed.banner)setOutputBanner(state.banner??null);
        if(changed.serviceDelay)setOutputServiceDelay(state.serviceDelay??null);
        if(changed.weatherWarnings)setOutputWeatherWarnings(state.weatherWarnings??null);
        if(changed.stageMessage)setOutputStageMessage(state.stageMessage??null);
        if(changed.parentCall)setOutputParentCall(state.parentCall??null);
        if(changed.appMode)setOutputAppMode(state.appMode);
      };
      const off=bridge.onOutputState(apply);
      void bridge.getOutputState().then(apply).catch(()=>{});
      return()=>{disposed=true;off?.()};
    }
    const disposeSlide = window.desktop?.onLiveSlide((payload) => {const incoming=payload as Slide&{_outputRevision?:number},revision=incoming._outputRevision??outputRevisionRef.current+1;if(!shouldApplyOutputRevision(outputRevisionRef.current,revision))return;outputRevisionRef.current=revision;setSlide(incoming)}),
      disposeQuick = (window.desktop as any)?.onQuick?.(
        (payload: QuickScreenConfig | null) => setQuick(payload),
      ),disposeAppMode=(window.desktop as any)?.onOutputAppMode?.((payload:AppModeState)=>{modeReceived=true;setOutputAppMode(payload)});
    let modeReceived=false,disposed=false;
    void (window.desktop as any)?.getOutputAppMode?.().then((payload:AppModeState)=>{if(!disposed&&!modeReceived)setOutputAppMode(payload)});
    return () => {
      disposeSlide?.();
      disposeQuick?.();
      disposeAppMode?.();
      disposed=true;
    };
  }, []);
  // Output windows: while a fire or threat alarm is shown, no video or audio on this screen makes a sound.
  const outputAlarm=isAlarmQuickScreen(quick);
  useEffect(()=>{if(!outputAlarm)return;silenceMediaElements();const timer=window.setInterval(()=>silenceMediaElements(),400);return()=>window.clearInterval(timer)},[outputAlarm]);
  const songOutput=(slide as (Slide & {songOutput?:{chords:string;stageRows?:{chords:string;lyrics:string}[];showChords:boolean;currentNext:boolean;next:string;lowerThird:boolean}})|null)?.songOutput;
  const lyricScroll=(slide as (Slide & {lyricScroll?:LyricScrollPacket})|null)?.lyricScroll;
  const postProgramRoomNotice=(slide as (Slide&{postProgramRoomNotice?:PostProgramRoomNoticeSnapshot})|null)?.postProgramRoomNotice;
  const renderedSlide=slide && songOutput?.lowerThird && role==='livestream'?{...slide,background:'transparent',backgroundImage:undefined,elements:slide.elements.filter(element=>element.type==='text').map(element=>({...element,x:140,y:800,width:1640,height:240,properties:{...element.properties,fontSize:52}}))}:slide;
  return (
    <div
      className={`output ${quick?.type === "noText" ? "quick-no-text" : ""}`}
    >
      <OutputComposition serviceDelay={role==='main'&&outputAppMode.onAir?outputServiceDelay:null} hideServiceDelay={Boolean(quick&&quick.type!=='countdown')} sectionInfo={role==="main"&&(!quick||quick.type==="countdown")?(slide as import("./liveOutputPreview").LiveOutputSlide|null)?.sectionInfo:undefined} annotations={quick?null:outputAnnotations} announcementActive={announcementActive} weatherWarnings={role==='main'&&(!quick||quick.type==='countdown')?outputWeatherWarnings:null} hideCountdown={Boolean(quick)} serviceCountdownAtMs={role==='main'?(slide as import('./liveOutputPreview').LiveOutputSlide|null)?._serviceCountdownAtMs:undefined} banner={role==='main'&&quick?.type!=='screenTest'?outputBanner:null} testOverlay={<TestModeWatermark role={role} visible={outputAppMode.mode==='test'}/> }>
      {role==='main'&&outputAppMode.onAir&&<ParentCallOverlay value={outputParentCall}/>}
      {role==='livestream'&&<LowerThirdOverlay value={(slide as (Slide&{_lowerThird?:import('./lowerThird').LowerThird})|null)?._lowerThird}/>}
      {role==='stage' && readStagePacket((slide as (Slide&{_stage?:unknown})|null)?._stage) ? <StageView packet={readStagePacket((slide as (Slide&{_stage?:unknown})|null)?._stage)} message={outputStageMessage} layout={readStageLayout(((slide as (Slide&{_stage?:unknown})|null)?._stage as {layout?:unknown}).layout)} language={String(((slide as (Slide&{_stage?:unknown})|null)?._stage as {language?:unknown}).language??'de')}/> : slide && role==='stage' && songOutput ? <div className="stage-song-shell"><header className="stage-song-header"><span>STAGE</span><strong>{slide.title}</strong></header><section className="stage-song-current"><small>JETZT</small>{songOutput.showChords && songOutput.stageRows?.length ? <div className="stage-song-rows">{songOutput.stageRows.map((row,index)=><div className="stage-song-row" key={`${index}-${row.lyrics}`}><span className="stage-song-chords">{row.chords}</span><span>{row.lyrics}</span></div>)}</div> : <div className="stage-song-lyrics">{slide.body}</div>}</section>{songOutput.currentNext && <section className="stage-song-next"><small>ALS NÄCHSTES</small><div>{songOutput.next || '—'}</div></section>}</div> : renderedSlide && (
        lyricScroll && role==='main' ? <LyricScrollRenderer packet={lyricScroll} live/> : <TransitionStage
          slide={renderedSlide}
          transition={
            renderedSlide.transitionOverride ??
            resolveTransition(renderedSlide, undefined, role)
          }
          role={role}
        />
      )}
      <QuickOverlay quick={quick} onScreenTestResult={role==='main'?reportScreenTest:undefined}/>
      {postProgramRoomNotice&&!quickOverridesRoomNotice(quick)&&<PostProgramRoomNoticeView snapshot={postProgramRoomNotice}/>}
      {role==='main'&&<ScreenSharingOutput hidden={Boolean(quick)}/> }
      </OutputComposition>
      <span hidden data-output-mode={outputAppMode.mode} data-output-on-air={String(outputAppMode.onAir)}/>
      <span hidden data-output-banner-revision={outputBanner?.revision}/>
    </div>
  );
}

export function App() {
  const {auth,presentations,target}=usePlatform();
  const [session, setSession] = useState<AuthSession | null | undefined>(
    undefined,
  );
  setLocalEmergencyMode(Boolean(session?.localEmergency));
  const [device, setDevice] = useRegisteredDevice();
  const [startupProgress, setStartupProgress] = useState(0);
  const [closing, setClosing] = useState(false);
  useEffect(() => (window.desktop as any)?.lifecycle?.onClosing(() => {
    setClosing(true);
    const current=usePresentation.getState();
    (window.desktop as any)?.lifecycle?.prepared(current.presentationId ? presentationDocument(current) : null);
  }), []);
  useEffect(() => {
    if(session !== undefined && device !== undefined) (window.desktop as any)?.lifecycle?.ready();
  }, [session, device]);
  const startupSkipped = useRef(false);
  const startupTimer = useRef<ReturnType<typeof setInterval> | undefined>(
    undefined,
  );
  const startupReady = useRef<Promise<AuthSession | null> | null>(null);
  const language = usePreferences((state) => state.language),
    theme = usePreferences((state) => state.theme),
    blackWhite = usePreferences((state) => state.blackWhite),
    reduceMotion = usePreferences((state) => state.reduceMotion),
    compactMode = usePreferences((state) => state.compactMode),
    highContrast = usePreferences((state) => state.highContrast),
    largeText = usePreferences((state) => state.largeText),
    strongFocus = usePreferences((state) => state.strongFocus),
    dyslexiaFriendly = usePreferences((state) => state.dyslexiaFriendly);
  const operatorScale=usePreferences(state=>state.operatorScale);
  const { t ,tx} = useI18n();
  const output = useMemo(() => location.hash.startsWith("#output"), []),
    mediaBrowser = useMemo(() => location.hash.startsWith("#media"), []),
    historyWindow = useMemo(() => location.hash.startsWith("#history"), []);
  useEffect(()=>{
    if(output||mediaBrowser||historyWindow||!window.desktop?.regionalSettings)return;
    return startNativeSelectionSync(usePreferences,window.desktop.regionalSettings,error=>console.error('Native Sprachauswahl konnte nicht gespeichert werden.',error));
  },[output,mediaBrowser,historyWindow]);
  useEffect(()=>{if(output)return;void (window.desktop as any)?.platform?.appearance?.().then((value:{liquidGlass?:boolean})=>{document.documentElement.dataset.liquidGlass=String(Boolean(value?.liquidGlass))})},[output]);
  useEffect(() => {
    void installCeraPro().catch(() => false);
    void installEmbeddedFonts().catch(() => 0);
    if (!output) prepareStandardTranslationPacks();
    return listenForEmbeddedFonts();
  }, []);
  useEffect(() => {
    const syncPreferences = (event: StorageEvent) => {
      if (event.key === "gottesdienstregie.preferences")
        void usePreferences.persist.rehydrate();
    };
    addEventListener("storage", syncPreferences);
    return () => removeEventListener("storage", syncPreferences);
  }, []);
  useEffect(() => {
    document.documentElement.lang = language === "gsw" ? "de-CH" : language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    void (window.desktop as any)?.spelling?.setLanguage?.(language);
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.bw = String(!output && blackWhite);
    document.documentElement.dataset.reduceMotion = String(
      !output && reduceMotion,
    );
    document.documentElement.dataset.compact = String(compactMode);
    document.documentElement.dataset.contrast = String(highContrast);
    document.documentElement.dataset.largeText = String(largeText);
    document.documentElement.dataset.strongFocus = String(strongFocus);
    document.documentElement.dataset.dyslexia = String(dyslexiaFriendly);
    document.documentElement.style.setProperty('--operator-scale',String(effectiveOperatorScale(operatorScale,output)));
  }, [
    language,
    theme,
    blackWhite,
    reduceMotion,
    compactMode,
    highContrast,
    largeText,
    strongFocus,
    dyslexiaFriendly,
    operatorScale,
    output,
  ]);
  useEffect(() => {
    if (output || mediaBrowser || historyWindow) return;
    if (
      import.meta.env.DEV &&
      new URLSearchParams(location.search).has("demo")
    ) {
      const presentation = usePresentation.getState();
      if (!presentation.items.length) {
        presentation.newDocument("Sonntagsgottesdienst");
        presentation.addItem("content", {
          title: "Willkommen",
          section: "",
          sectionId: "pre",
          body: "Herzlich willkommen\nzum Gottesdienst",
        });
        presentation.addItem("video", {
          title: "Intro Video",
          section: "",
          sectionId: "warmup",
          body: "",
        });
        presentation.addItem("song", {
          title: "Du großer Gott",
          section: "",
          sectionId: "service",
          body: "Du großer Gott, wenn ich die Welt betrachte",
        });
        presentation.addSlide();
        presentation.updateSlide({
          title: "Refrain 1",
          body: "Dann jauchzt mein Herz\ndir großer Herrscher, zu dir",
        });
        presentation.addSlide();
        presentation.updateSlide({
          title: "Strophe 2",
          body: "Blick ich empor zu jenen lichten Welten",
        });
        presentation.updatePresentation({ serviceTime: "10:30" });
      }
      setSession({
        user: {
          uid: "demo",
          email: "demo@localhost",
          firstname: "Corbin",
          role: "admin",
          appAccess: {
            gottesdienstRegie: {
              enabled: true,
              authMode: "sso",
              role: "admin",
              permissions: {
                presentationView: true,
                presentationCreate: true,
                presentationEdit: true,
                presentationLive: true,
                outputSettings: true,
                appSettings: true,
              },
            },
          },
        },
        permissions: [
          "presentationView",
          "presentationCreate",
          "presentationEdit",
          "presentationLive",
          "outputSettings",
          "appSettings",
        ],
        expiresAt: Date.now() + 3600000,
      });
      return;
    }
    let active = true;
    const started = Date.now(),
      timer = setInterval(() => {
        const elapsed = Date.now() - started;
        setStartupProgress(Math.min(94, Math.round((elapsed / 10000) * 94)));
      }, 100);
    startupTimer.current = timer;
    void (async () => {
      const reopen = usePreferences.getState().reopenLastPresentation;
      const restoredPromise = restoreWith(auth).catch(() => null);
      const browserLoad=target==='web'?presentations.list().then(async entries=>entries[0]?(await presentations.load(entries[0].id))?.document??null:(await presentations.create({title:'Meine Web-Präsentation'})).document):Promise.resolve(null);
      const ready=initializePresentationStartup(
        prepareStartupSession(restoredPromise,[
          ()=>window.desktop?.displays()??Promise.resolve([]),
          ()=>window.desktop?.updates.currentVersion()??Promise.resolve(""),
          ()=>window.desktop?.auth.connection()??Promise.resolve(false),
        ]),
        target==='web'?browserLoad:reopen
          ? window.desktop?.presentation.load().catch(() => null)??Promise.resolve(null)
          : Promise.resolve(null),
        window.desktop?.presentation.beginSession().catch(() => null)??Promise.resolve(null),
        (loaded,recoveryCopy)=>{
      if (!active) return;
      if (loaded) usePresentation.getState().loadDocument(loaded);
      const recoveryDocument=sanitizeRecoveryDocument(recoveryCopy?.document);
      if (
        recoveryCopy && recoveryDocument &&
        confirm(
          tx("GottesdienstRegie wurde zuvor nicht ordnungsgemäß beendet.\n\nWiederherstellung für „{value1}“ öffnen?",{value1:String(recoveryCopy.summary.title)}),
        )
      ) {
        usePresentation.getState().loadDocument(recoveryDocument);
        usePresentation.setState({saveState:'dirty'});
      }
        },
      );
      startupReady.current=ready;
      const restored=await ready;
      if(!active)return;
      clearInterval(timer);
      startupTimer.current = undefined;
      if (active && !startupSkipped.current) {
        setStartupProgress(100);
        setSession(restored);
      }
      if(startupReady.current===ready)startupReady.current = null;
    })();
    return () => {
      active = false;
      clearInterval(timer);
      startupReady.current = null;
    };
  }, [output, mediaBrowser, historyWindow]);
  const signedIn = !!session;
  useEffect(() => {
    if (!signedIn) return;
    let active = true;
    const check = async () => {
      const refreshed = await restoreWith(auth,true);
      if (!active) return;
      if (!refreshed) {
        setSession(null);
        return;
      }
      setSession((current) => {
        if (!current) return refreshed;
        const currentAccess = current.user.appAccess.gottesdienstRegie,
          nextAccess = refreshed.user.appAccess.gottesdienstRegie;
        const changed =
          current.expiresAt !== refreshed.expiresAt ||
          current.user.uid !== refreshed.user.uid ||
          currentAccess.enabled !== nextAccess.enabled ||
          currentAccess.role !== nextAccess.role ||
          JSON.stringify(current.permissions) !==
            JSON.stringify(refreshed.permissions);
        return changed ? refreshed : current;
      });
    };
    const timer = setInterval(() => void check(), 120_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [signedIn]);
  if(location.hash.startsWith('#output-next-preview'))return <NextPreviewOutput/>;
  if (output) return <Output />;
  if (mediaBrowser) return <MediaBrowser />;
  if (historyWindow) return <ChangeHistoryWindow />;
  if (closing || session === undefined || device === undefined)
    return (
      <div className="boot production-boot">
        <div className="boot-panel">
          {!closing && <button
            className="boot-close"
            title={tx("Schließen")}
            onClick={() => window.close()}
          >
            <Icon name="close" />
          </button>}
          <img src={logoWhite} alt="GottesdienstRegie" />
          <div
            className="boot-spinner"
            role="status"
            aria-live="polite"
            aria-label={t("accountLoading")}
          >
            <i />
          </div>
          <p>
            {(closing?tx("Änderungen werden gespeichert …"):(startupProgress < 20?tx("Konto wird geprüft …"):(startupProgress < 42?tx("Cloud wird verbunden …"):(startupProgress < 66?tx("Präsentationsdaten werden geladen …"):(startupProgress < 86?tx("Arbeitsbereich wird vorbereitet …"):tx("GottesdienstRegie wird gestartet …"))))))}
          </p>
          {!closing && <button
            type="button"
            className="boot-skip"
            onClick={() => {
              startupSkipped.current = true;
              if (startupTimer.current) clearInterval(startupTimer.current);
              setStartupProgress(100);
              const ready = startupReady.current;
              if (ready) void ready.then((restored) => {
                if(startupReady.current===ready)setSession(restored);
              });
            }}
          >
            {tx("SYNCHRONISIERUNG ÜBERSPRINGEN")}</button>}
          <strong>GottesdienstRegie</strong>
        </div>
      </div>
    );
  if (!device) return <DeviceSetup complete={setDevice} />;
  return session ? (
    <AppShell
      session={session}
      device={device}
      onLogout={() => setSession(null)}
    />
  ) : (
    <Login device={device} authenticated={setSession} />
  );
}

function QuizCatalogController(){const needed=usePresentation(s=>s.items.some(i=>i.type==='screenQuiz'||i.metadata.screenQuiz===true)),quick=usePreferences(s=>s.quickScreens.some(q=>q.screenQuiz===true));useEffect(()=>{if(!needed&&!quick)return;void refreshQuizQuestions();void refreshStatisticsQuestions();const timer=setInterval(()=>{void refreshQuizQuestions();void refreshStatisticsQuestions()},25000);return()=>clearInterval(timer)},[needed,quick]);return null}
