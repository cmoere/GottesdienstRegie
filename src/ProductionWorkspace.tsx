import {BibleReferenceChips} from './bible/BibleReferenceChips';
import {AiReviseMenu} from './localSlides/AiReviseMenu';
import {SongTimingPanel} from './songTimings';
import {MediaLibraryDialog} from './MediaLibraryDialog';
import {contrastWithDarken,parseColor,relativeLuminance,sampleImageLuminance,suggestedDarken} from './imageContrast';
import {SocialNetworksDesigner} from './socialNetworks/SocialNetworksDesigner';
import {DonationDesigner} from './donation/DonationDesigner';
import {ChurchOverviewDesigner} from './churchOverview/ChurchOverviewDesigner';
import {MidiCueEditor} from './midi/MidiCueEditor';
import {useLiveSlideProgress} from './LiveSlideProgress';
import './midi/midi.css';
import {SpecialAnnouncementsAction} from './announcements/SpecialAnnouncementsDialog';
import {RegieMessageAction} from './RegieMessages';
import {useServiceDelay} from './ServiceDelayController';
import {operatorSectionTitle} from '../shared/operatorTypography';
import {useLiveViewRevision} from './liveViewRecovery';
import {UiIcon} from './icons/UiIcon';
import {AlarmQuickScreen} from './AlarmQuickScreen';
import {SermonCueIcon} from './SermonCueIcon';
import {subscribeWeatherWarningPresent,weatherWarningPresent} from './weatherWarnings/availability';
import {SiteMapDesigner} from './SiteMapDesigner';
import {ScreenSharingMirror} from './ScreenSharing';
import {usePreviewOptions} from './PreviewOverviewControls';
import {useI18n} from './i18n';
import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  useSyncExternalStore,
} from "react";
import QRCode from "qrcode";
import {MOTION_BACKGROUNDS,type MotionBackgroundId} from "./motionBackgrounds";
import {isAdvertising} from './advertising/model';
import {AdvertisingDesigner} from './advertising/AdvertisingDesigner';
import { lyricPacket } from "./lyricScrolling";
import { LyricScrollRenderer } from "./LyricScrollRenderer";
import {
  autoSplitSongSection,
  parseLyricSheet,
  songSectionKind,
  readSong,
  songPatch,
  shortSection,
  transposeChords,
  sectionShortcut,
  orderFromShortcuts,
  type SongStructure,
} from "./songStructure";
import { estimateLyricLines } from "./songLayout";
import { getUserOverlayElements } from "./loopCoreLayer";
import { PersonalNotesPanel } from "./PersonalNotesPanel";
import { localTranslate } from "./translationDraft";
import { LanguagePicker } from "./LanguagePicker";
import { ShapeGallery } from "./ShapeGallery";
import {shapeCatalog,shapeByKind} from './shapeCatalog';
import {frameThickness} from './frameGeometry';
import {shapeLabel,shapeCategoryLabel} from './shapeLabels';
import {ColorSelection} from './ColorSelection';
import {readPaint,alpha} from './colorModel';
import { SlideRenderer } from "./SlideRenderer";
import {
  defaultTransition,
  canAdvanceLive,
  formatDuration,
  itemDurationSeconds,
  isSermonRecordingMarker,
  nextLiveTarget, loopRoundInterval, type LiveTarget,
  usePresentation,
  type ServiceItem,
  type Slide,
  type SlideTransition,
  type TransitionDirection,
  type TransitionEasing,
  type TransitionType,
} from "./store";
import {
  itemTransitionDefault,
  resolveTransition,
  transitionLabels,
  TransitionStage,
} from "./transitions";
import {
  createLiveQuizSession,
  endLiveQuizSession,
  openLiveQuizQuestion,
  quizJoinUrl,
  returnLiveQuizToLobby,
  storedLiveQuizSessionId,
  watchLiveQuizAnswers,
  watchLiveQuizSession,
  type LiveQuizAnswer,
  type LiveQuizSession,
} from "./liveQuizClient";
import type { QuickScreenConfig } from "./preferences";
import logoWhite from "./assets/logo-white.png";
import { allEditorFonts as editorFonts, fontStack } from "./fonts";
import { QuickOverlay } from "./QuickOverlay";
import { usePreferences } from "./preferences";
import { defaultAudioRouting } from "./audioRouting";
import { playOperatorTone } from "./operatorSounds";
import { snapPosition, snapRect } from "./canvasGeometry";
import { canHideSlideContent } from "./quickScreenAvailability";
import { nextTimerHold, timerProgress } from "./previewTimer";
import { shouldHandlePreviewArrow } from "./previewKeyboard";
import { MainLivePreview } from "./MainLivePreview";
import {TestModeWatermark} from './TestModeWatermark';
import { quickScreenShortcut,quickOverridesRoomNotice,operatorQuickScreenName } from "./quickScreenUi";
import {ScreenTestPattern} from './ScreenTestPattern';
import {TechnicalIssueScreen} from './TechnicalIssueScreen';
import { usesAutomaticLoopEditor } from "./loopEditorModel";
import {PowerPointPlaybackPanel,PowerPointStaticPreview} from './PowerPointPlaybackPanel';
import { NowPlayingDesigner } from "./NowPlayingDesigner";
import { EventSlideDesigner } from "./EventSlideDesigner";
import { AnnouncementSlideDesigner } from './AnnouncementSlideDesigner';
import {LosungDesigner} from './losung/LosungDesigner';
import {SermonDesigner} from './sermons/SermonDesigner';
import {ScreenQuizDesigner} from './screenQuiz/ScreenQuizDesigner';
import {screenQuizCountdownPatch} from './screenQuiz/model';
import {ExternalLoopDesigner} from './externalLoop/Designer';
import {ClockLoopDesigner} from './clockLoop/ClockLoopDesigner';
import {useLiveOutputPreview} from './liveOutputPreview';
import {OutputComposition} from './OutputComposition';
import{useWeatherWarnings}from'./weatherWarnings/controller';
import {useAnnouncementBanner} from './AnnouncementBannerController';
import {PostProgramRoomNoticeView} from './PostProgramRoomNotice';
import {PostProgramNoticeOverview} from './PostProgramNoticeOverview';
import {isPostProgramSystemItem,isWeatherWarningSystemItem} from './postProgramSystemSlide';

const Icon = ({ name }: { name: string }) => (
  <UiIcon name={name} aria-hidden="true" />
);

function selected(state: ReturnType<typeof usePresentation.getState>) {
  const item =
    state.items.find((entry) => entry.id === state.selectedItemId) ??
    state.items[0];
  const slide =
    item?.slides.find((entry) => entry.id === state.selectedSlideId) ??
    item?.slides[0];
  return { item, slide };
}

function slideLabel(slide: Slide, index: number, copy: (source:string, values:Record<string,string>)=>string) {
  return slide.title?.trim() || copy("Folie {value1}",{value1:String(index+1)});
}

function lyricCapacity(slide: Slide) {
  const text = slide.elements.find(
    (element) => element.visible && element.type === "text",
  );
  if (!text) return { maxLines: 0, charactersPerLine: 0 };
  const properties = text.properties;
  const fontSize = Math.max(1, Number(properties.fontSize ?? 72));
  const lineHeight = Math.max(0.8, Number(properties.lineHeight ?? 1.15));
  const padding = Math.max(0, Number(properties.padding ?? 0));
  return {
    maxLines: Math.max(
      1,
      Math.floor((text.height - padding * 2) / (fontSize * lineHeight)),
    ),
    charactersPerLine: Math.max(
      8,
      Math.floor((text.width - padding * 2) / (fontSize * 0.55)),
    ),
  };
}

function lyricSlideHasOverflow(slide: Slide) {
  const capacity = lyricCapacity(slide);
  return (
    capacity.maxLines > 0 &&
    estimateLyricLines(slide.body, {
      charactersPerLine: capacity.charactersPerLine,
    }) > capacity.maxLines
  );
}

function previewSlide(slide: Slide) {
  const placeholders = new Set([
    "inhalt bearbeiten",
    "edit content",
    "type text here",
  ]);
  if (!placeholders.has(slide.body.trim().toLowerCase())) return slide;
  return {
    ...slide,
    body: "",
    elements: slide.elements.map((element) =>
      element.type === "text" &&
      placeholders.has(
        String(element.properties.text ?? "")
          .trim()
          .toLowerCase(),
      )
        ? { ...element, properties: { ...element.properties, text: "" } }
        : element,
    ),
  };
}

function TransitionControls({
  item,
  slide,
  canEdit,
  onPreview,
}: {
  item: ServiceItem;
  slide: Slide;
  canEdit: boolean;
  onPreview: () => void;
}) {
  const {tx}=useI18n();
  const state = usePresentation(),
    override = slide.transitionOverride ?? null,
    value = override ?? itemTransitionDefault(item, state.transitionDefault),
    change = (patch: Partial<SlideTransition>) =>
      state.updateSlide({ transitionOverride: { ...value, ...patch } }),
    itemChange = (patch: Partial<SlideTransition>) =>
      state.updateItem(item.id, {
        transitionDefault: {
          ...itemTransitionDefault(item, state.transitionDefault),
          ...patch,
        },
      });
  return (
    <section className="transition-controls">
      <header>
        <div>
          <Icon name="animation" />
          <b>{tx("ÜBERGANG")}</b>
        </div>
        <button type="button" onClick={onPreview}>
          <Icon name="play_arrow" /> {tx("VORSCHAU")}</button>
      </header>
      <label className="transition-scope">
        <input
          type="checkbox"
          disabled={!canEdit}
          checked={!!override}
          onChange={(event) =>
            state.updateSlide({
              transitionOverride: event.target.checked ? { ...value } : null,
            })
          }
        />
        <span>{tx("Für diese Folie überschreiben")}</span>
      </label>
      <div className="transition-grid">
        <label>{tx("Effekt")}<select
            disabled={!canEdit}
            value={value.type}
            onChange={(event) =>
              (override ? change : itemChange)({
                type: event.target.value as TransitionType,
              })
            }
          >
            {Object.entries(transitionLabels).map(([key, label]) => (
              <option key={key} value={key}>
                {tx(label)}
              </option>
            ))}
          </select>
        </label>
        <label>{tx("Dauer")}<input
            disabled={!canEdit || value.type === "cut"}
            type="number"
            min="0.1"
            max="5"
            step="0.1"
            value={(value.durationMs / 1000).toFixed(1)}
            onChange={(event) =>
              (override ? change : itemChange)({
                durationMs: Math.max(
                  100,
                  Math.min(5000, Number(event.target.value) * 1000),
                ),
              })
            }
          />
          <small>{tx("Sekunden")}</small>
        </label>
        {(["slide", "wipe", "push", "cube"] as TransitionType[]).includes(
          value.type,
        ) && (
          <label>{tx("Richtung")}<select
              disabled={!canEdit}
              value={value.direction}
              onChange={(event) =>
                (override ? change : itemChange)({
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
            disabled={!canEdit || value.type === "cut"}
            value={value.easing}
            onChange={(event) =>
              (override ? change : itemChange)({
                easing: event.target.value as TransitionEasing,
              })
            }
          >
            <option value="standard">{tx("Standard")}</option>
            <option value="linear">{tx("Linear")}</option>
            <option value="ease-in">{tx("Sanft starten")}</option>
            <option value="ease-out">{tx("Sanft enden")}</option>
            <option value="ease-in-out">{tx("Sanft starten & enden")}</option>
          </select>
        </label>
      </div>
      <label className="transition-scope">
        <input
          type="checkbox"
          disabled={!canEdit || value.type === "cut"}
          checked={value.reverseOnPrevious}
          onChange={(event) =>
            (override ? change : itemChange)({
              reverseOnPrevious: event.target.checked,
            })
          }
        />
        <span>{tx("Beim Zurückschalten Richtung umkehren")}</span>
      </label>
      <footer>
        <span>{tx("Gilt für:")} {override ? tx("nur diese Folie") : tx("dieses Ablauf-Element")}
        </span>
        {override && (
          <button
            type="button"
            onClick={() => state.updateSlide({ transitionOverride: null })}
          >{tx("AUF STANDARD ZURÜCKSETZEN")}</button>
        )}
      </footer>
    </section>
  );
}

/** Paste a complete song text; headings like [Strophe 1], Refrain: or V1: become sections, repeats become the order. */
function SongLyricImport({onApply}:{onApply:(text:string)=>boolean}){
  const {tx}=useI18n(),[open,setOpen]=useState(false),[text,setText]=useState(""),[error,setError]=useState("");
  const preview=useMemo(()=>text.trim()?parseLyricSheet(text):null,[text]);
  if(!open)return <button type="button" className="song-lyric-import-toggle" onClick={()=>setOpen(true)}>{tx("Liedtext einfügen")}</button>;
  return <section className="song-lyric-import" aria-label={tx("Liedtext einfügen")}>
    <p>{tx("Ganzen Liedtext einfügen. Überschriften wie [Strophe 1], Refrain: oder V1: werden zu Abschnitten; ein wiederholter Refrain wird nur einmal gespeichert.")}</p>
    <textarea value={text} rows={8} maxLength={20000} onChange={event=>{setText(event.target.value);setError("")}} aria-label={tx("Liedtext")}/>
    {preview&&<div className="song-lyric-import-preview">{preview.order.map((key,index)=>{const section=preview.sections.find(entry=>entry.key===key)!;return <span key={index} data-kind={songSectionKind(section.label)}>{shortSection(section.label)}</span>})}</div>}
    {error&&<p role="alert">{error}</p>}
    <footer><button type="button" onClick={()=>{setOpen(false);setText("");setError("")}}>{tx("Abbrechen")}</button><button type="button" className="primary" disabled={!preview?.sections.length} onClick={()=>{if(!window.confirm(tx("Den bisherigen Liedtext dieses Songs ersetzen?")))return;if(onApply(text)){setOpen(false);setText("")}else setError(tx("Im eingefügten Text wurde kein Liedtext gefunden."))}}>{tx("Abschnitte übernehmen")}</button></footer>
  </section>;
}
export function SongEditor({
  item,
  canEdit,
}: {
  item: ServiceItem;
  canEdit: boolean;
}) {
  const {tx}=useI18n();
  const songMotionLabels:Record<MotionBackgroundId,string>={aurora:tx("Polarlicht"),dawn:tx("Morgenrot"),waves:tx("Wellen"),light:tx("Lichtstrahlen"),bokeh:tx("Lichtpunkte"),stars:tx("Sternenhimmel"),meadow:tx("Grün und Ruhe"),mono:tx("Schlicht dunkel")};
  const state = usePresentation();
  const [tab, setTab] = useState<
    "content" | "order" | "design" | "chords" | "stage" | "stream" | "timings" | "metadata"
  >("content");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(item.title === "Neuer Song");
  const [savedSongs, setSavedSongs] = useState<ServiceItem[]>([]);
  useEffect(() => {
    let active = true;
    if (searching)
      void window.desktop?.presentation
        .list()
        .then(async (entries) => {
          const songs: ServiceItem[] = [];
          for (const entry of entries) {
            const document = (await window.desktop?.presentation.load(
              entry.id,
            )) as { items?: ServiceItem[] } | null;
            songs.push(
              ...(document?.items || []).filter((item) => item.type === "song"),
            );
          }
          if (active) setSavedSongs(songs);
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [searching]);
  const structure = useMemo(() => readSong(item), [item]);
  const generatedId = (sourceId: string) => {
    const section = structure.sections.find((entry) =>
      entry.slides.some((page) => page.id === sourceId),
    );
    if (!section) return state.selectedSlideId;
    const part = section.slides.findIndex((page) => page.id === sourceId);
    return (
      item.slides.find(
        (page) => page.id === `${item.id}:song:${section.id}:0:${part}`,
      )?.id ?? sourceId
    );
  };
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [lyricFocus, setLyricFocus] = useState<string|null>(null);
  const lyricFields = useRef(new Map<string,HTMLTextAreaElement>());
  useEffect(()=>{
    if(tab!=="content"||!lyricFocus)return;
    lyricFields.current.get(lyricFocus)?.focus();
    setLyricFocus(null);
  },[tab,lyricFocus]);
  const [translationBusy, setTranslationBusy] = useState("");
  const commitSong = (next: SongStructure) => {
    if (!canEdit) return;
    const patch = songPatch(item, next);
    state.updateItem(item.id, patch);
    if (!patch.slides?.some((slide) => slide.id === state.selectedSlideId))
      state.select(item.id, patch.slides?.[0]?.id);
  };
  const applyText = (properties: Record<string, string | number | boolean>) => {
    commitSong({
      ...structure,
      sections: structure.sections.map((section) => ({
        ...section,
        slides: section.slides.map((slide) => ({
          ...slide,
          elements: slide.elements.map((element, index) =>
            index === 0 && element.type === "text"
              ? {
                  ...element,
                  properties: { ...element.properties, ...properties },
                }
              : element,
          ),
        })),
      })),
    });
  };
  const arrangement = item.slides.map((slide, index) =>
    slideLabel(slide, index, tx),
  );
  let sectionOffset=0;
  const orderedSections=structure.order.map(id=>{
    const section=structure.sections.find(entry=>entry.id===id);
    const start=sectionOffset;
    sectionOffset+=section?.slides.length??0;
    return {section,start,end:sectionOffset};
  });
  const selectedSongPage=item.slides.findIndex(slide=>slide.id===state.selectedSlideId);
  const metadata = item.metadata;
  const changeMeta = (patch: Record<string, string | number | boolean>) =>
    state.updateItem(item.id, {
      metadata: {
        ...metadata,
        ...patch,
        songAdjusted: true,
        songOriginal:
          metadata.songOriginal ||
          JSON.stringify({ slides: item.slides, metadata: item.metadata }),
      },
    });
  const resetOverrides = () => {
    if (metadata.songOriginal) {
      try {
        state.updateItem(item.id, JSON.parse(String(metadata.songOriginal)));
      } catch {
        return;
      }
      const restored = usePresentation
        .getState()
        .items.find((entry) => entry.id === item.id);
      state.select(item.id, restored?.slides[0]?.id);
      return;
    }
    const next = { ...metadata };
    [
      "key",
      "verseOrder",
      "designOverride",
      "fontSize",
      "textEffect",
      "showChordsStage",
      "stageCurrentNext",
      "livestreamLowerThird",
      "livestreamLines",
      "arrangementSource",
    ].forEach((key) => delete next[key]);
    state.updateItem(item.id, { metadata: next });
  };
  const adapted = metadata.songAdjusted === true;
  return (
    <div className="song-context">
      <header>
        <div>
          <button type="button" onClick={() => setSearching((value) => !value)}>{tx("Song")} {searching ? tx("BEARBEITEN") : tx("SUCHEN / WECHSELN")}
          </button>
          <input
            aria-label={tx("Songtitel")}
            disabled={!canEdit}
            value={item.title}
            onChange={(event) =>
              state.updateItem(item.id, { title: event.target.value })
            }
          />
          <small>{String(metadata.originalTitle ?? "")}</small>
        </div>
        <label>{tx("Arrangement")}<select
            disabled={!canEdit}
            value={String(metadata.arrangement ?? "Kein Arrangement")}
            onChange={(event) =>
              changeMeta({
                arrangement: event.target.value,
                arrangementSource: "presentation-override",
              })
            }
          >
            {metadata.arrangement && (
              <option>{String(metadata.arrangement)}</option>
            )}
                <option value="Kein Arrangement">{tx("Kein Arrangement")}</option>
          </select>
        </label>
      </header>
      {searching && (
        <section className="song-search-panel">
          <input
            aria-label={tx("Song suchen")}
            placeholder={tx("Bitte Songtitel eingeben")}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <strong>{tx("MEINE SONGS · AUS PRÄSENTATIONEN")}</strong>
          <div>
            {[...state.items, ...savedSongs]
              .filter(
                (entry, index, all) =>
                  entry.type === "song" &&
                  entry.id !== item.id &&
                  entry.title
                    .toLocaleLowerCase()
                    .includes(query.toLocaleLowerCase()) &&
                  all.findIndex((other) => other.id === entry.id) === index,
              )
              .map((entry) => (
                <button
                  disabled={!canEdit}
                  key={entry.id}
                  onClick={() => {
                    const copy = structuredClone(entry);
                    const metadata = { ...copy.metadata };
                    delete metadata.songStructure;
                    delete metadata.songOriginal;
                    state.updateItem(item.id, {
                      title: copy.title,
                      metadata,
                      slides: copy.slides.map((slide) => ({
                        ...slide,
                        id: crypto.randomUUID(),
                        itemId: item.id,
                        elements: slide.elements.map((element) => ({
                          ...element,
                          id: crypto.randomUUID(),
                        })),
                      })),
                    });
                    state.select(
                      item.id,
                      usePresentation
                        .getState()
                        .items.find((entry) => entry.id === item.id)?.slides[0]
                        ?.id,
                    );
                    setSearching(false);
                  }}
                >
                  <b>{entry.title}</b>
                  <small>
                    {String(
                      entry.metadata.arrangement || "Präsentationsfassung",
                    )}{" "}
                    ·{" "}
                    {entry.slides
                      .map((slide) => shortSection(slide.title))
                      .join(" · ")}
                  </small>
                </button>
              ))}
          </div>
          <button onClick={() => setSearching(false)}>{tx("EIGENEN SONG BEARBEITEN")}</button>
        </section>
      )}
      <div className="song-status-row">
        <span className={adapted ? "song-adapted" : ""}>
          {adapted
            ? tx("● Für diese Präsentation angepasst")
            : tx("Präsentationsfassung")}
        </span>
        {adapted && (
          <button type="button" disabled={!canEdit} onClick={resetOverrides}>{tx("PRÄSENTATIONSÄNDERUNGEN ZURÜCKSETZEN")}</button>
        )}
      </div>
      <div className="arrangement-head">
        <button type="button" onClick={() => setTab("order")}>
          <Icon name="expand_more" /> {tx("ABLAUF BEARBEITEN")}</button>
        <div className="arrangement-actions">
          <button
            title={tx("Letzten Abschnitt wiederholen")}
            onClick={() =>
              commitSong({
                ...structure,
                order: [
                  ...structure.order,
                  structure.order[structure.order.length - 1],
                ],
              })
            }
            disabled={!canEdit}
          >
            <Icon name="content_copy" />
          </button>
          <button
            title={tx("Abschnitt hinzufügen")}
            onClick={() => {
              const slide = structuredClone(item.slides[0]);
              slide.id = crypto.randomUUID();
              slide.body = "";
              delete slide.translation;
              slide.elements = slide.elements.map((element, index) =>
                index === 0
                  ? {
                      ...element,
                      properties: { ...element.properties, text: "" },
                    }
                  : element,
              );
              const section = {
                id: crypto.randomUUID(),
                label: `Vers ${structure.sections.length + 1}`,
                slides: [slide],
              };
              commitSong({
                sections: [...structure.sections, section],
                order: [...structure.order, section.id],
              });
            }}
            disabled={!canEdit}
          >
            <Icon name="add" />
          </button>
          <button
            type="button"
            title={tx("Lange Lyrics automatisch auf Folien aufteilen")}
            disabled={!canEdit}
            onClick={() => {
              const selectedSection = structure.sections.find((section) =>
                section.slides.some(
                  (page) => generatedId(page.id) === state.selectedSlideId,
                ),
              );
              const template = selectedSection?.slides[0];
              if (!selectedSection || !template) return;
              if (
                selectedSection.slides.some((page) =>
                  page.translation?.text.trim(),
                )
              ) {
                window.alert(
                  tx("Dieser Abschnitt enthält Übersetzungen. Bitte die zweisprachigen Texte mit FOLIENUMBRUCH manuell aufteilen, damit die Zuordnung erhalten bleibt."),
                );
                return;
              }
              const capacity = lyricCapacity(template);
              const nextSection = autoSplitSongSection(
                selectedSection,
                capacity.maxLines,
              );
              if (nextSection.slides.length === selectedSection.slides.length)
                return;
              commitSong({
                ...structure,
                sections: structure.sections.map((section) =>
                  section.id === selectedSection.id ? nextSection : section,
                ),
              });
            }}
          >
            <Icon name="splitscreen" />
          </button>
        </div>
        <label>{tx("Tonart")}<select
            disabled={!canEdit}
            value={String(metadata.key ?? "–")}
            onChange={(event) =>
              changeMeta({
                key: event.target.value,
                chords: transposeChords(
                  String(metadata.chords || ""),
                  String(metadata.key || ""),
                  event.target.value,
                ),
                songAdjusted: true,
              })
            }
          >
            <option>–</option>
            {[
              "C",
              "C#/Db",
              "D",
              "D#/Eb",
              "E",
              "F",
              "F#/Gb",
              "G",
              "G#/Ab",
              "A",
              "A#/Bb",
              "B",
            ].map((key) => (
              <option key={key}>{key}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="arrangement-sequence" aria-label={tx("Arrangement")}>
        {orderedSections.map(({section,start,end},index) => (
          <button
            key={`${section?.id}-${index}`}
            className={selectedSongPage>=start&&selectedSongPage<end?"active":""}
            data-kind={songSectionKind(section?.label||"")}
            title={section?.label}
            onClick={()=>state.select(item.id,item.slides[start]?.id)}
          >
            {shortSection(section?.label||"")}
          </button>
        ))}
      </div>
      <nav className="song-tabs" aria-label={tx("Songbereiche")}>
        {(
          [
            ["content", tx("INHALT")],
            ["order", tx("ABLAUF")],
            ["design", tx("DESIGN")],
            ["chords", tx("AKKORDE")],
            ["timings", tx("ZEITEN")],
            ["stage", "STAGE"],
            ["stream", "LIVESTREAM"],
            ["metadata", tx("METADATEN")],
          ] as const
        ).map(([value, label]) => (
          <button
            type="button"
            key={value}
            className={tab === value ? "active" : ""}
            onClick={() => setTab(value)}
          >
            {label}
          </button>
        ))}
      </nav>
      {tab === "order" && (
        <section className="song-override-panel">
          <div className="song-order-chips">
            {structure.order.map((id, index) => {
              const section=structure.sections.find(entry=>entry.id===id);
              return (
              <div
                key={`${id}-${index}`}
                draggable={canEdit}
                onDragStart={() => setDragIndex(index)}
                onDragEnd={() => setDragIndex(null)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => {
                  if (dragIndex === null) return;
                  const order = [...structure.order];
                  const [moved] = order.splice(dragIndex, 1);
                  order.splice(index, 0, moved);
                  commitSong({ ...structure, order });
                  setDragIndex(null);
                }}
              >
                <button type="button" onClick={()=>{
                  state.select(item.id,item.slides[orderedSections[index].start]?.id);
                  setLyricFocus(id);
                  setTab("content");
                }}>
                  {index+1}. {section?.label}
                </button>
                <button
                  disabled={!canEdit || index === 0}
                  aria-label={tx("Nach links verschieben")}
                  onClick={() => {
                    const order = [...structure.order];
                    [order[index - 1], order[index]] = [
                      order[index],
                      order[index - 1],
                    ];
                    commitSong({ ...structure, order });
                  }}
                >
                  ←
                </button>
                <button type="button"
                  disabled={!canEdit||index===structure.order.length-1}
                  aria-label={tx("Nach rechts verschieben")}
                  onClick={()=>{
                    const order=[...structure.order];
                    [order[index],order[index+1]]=[order[index+1],order[index]];
                    commitSong({...structure,order});
                  }}>→</button>
                <button type="button" disabled={!canEdit} aria-label={tx("Wiederholen")}
                  onClick={()=>{
                    const order=[...structure.order];
                    order.splice(index+1,0,id);
                    commitSong({...structure,order});
                  }}><Icon name="content_copy"/></button>
                <button
                  disabled={!canEdit || structure.order.length === 1}
                  aria-label={tx("Aus Ablauf entfernen")}
                  onClick={() =>
                    commitSong({
                      ...structure,
                      order: structure.order.filter((_, i) => i !== index),
                    })
                  }
                >
                  ×
                </button>
              </div>
              );
            })}
          </div>
          <div className="song-order-chips">
            {structure.sections.map((section) => (
              <button
                disabled={!canEdit}
                key={section.id}
                onClick={() =>
                  commitSong({
                    ...structure,
                    order: [...structure.order, section.id],
                  })
                }
              >
                + {shortSection(section.label)}
              </button>
            ))}
          </div>
          <small>
            {item.slides.length} {tx("generierte Folien · Abschnitte ziehen oder mit den Pfeilen verschieben.")}</small>
          <small>{tx("Beispiel: V1 C V2 C B C C · Der Chorus wird einmal gespeichert und kann mehrfach erscheinen.")}</small>
          <SongShortcutOrder structure={structure} canEdit={canEdit} onApply={order=>commitSong({...structure,order})}/>
        </section>
      )}
      {tab === "design" && (
        <section className="song-override-panel">
          <label>{tx("Lyrics-Darstellung")}<select
              disabled={!canEdit}
              value={String(metadata.lyricScrollingMode || "inherit")}
              onChange={(event) =>
                changeMeta({ lyricScrollingMode: event.target.value })
              }
            >
              <option value="inherit">{tx("Präsentationsstandard")}</option>
              <option value="enabled">{tx("Lyric Scrolling")}</option>
              <option value="disabled">{tx("Normale Slides")}</option>
            </select>
          </label>
          <label>{tx("Design-Vorlage")}<button
              disabled={!canEdit}
              onClick={() =>
                applyText({
                  fontSize: 72,
                  align: "center",
                  fontWeight: 600,
                  textShadow: "0 2px 4px #000",
                  textOutline: "",
                  textGlow: "",
                })
              }
            >{tx("Zentriert mit Schatten anwenden")}</button>
          </label>
          <label>{tx("Schriftgröße")}<input
              type="number"
              min="24"
              max="160"
              disabled={!canEdit}
              value={Number(
                structure.sections[0]?.slides[0]?.elements[0]?.properties
                  .fontSize ?? 72,
              )}
              onChange={(event) =>
                applyText({
                  fontSize: Math.max(
                    24,
                    Math.min(160, Number(event.target.value) || 72),
                  ),
                })
              }
            />
          </label>
          <label>{tx("Texteffekt")}<select
              disabled={!canEdit}
              defaultValue=""
              onChange={(event) =>
                applyText({
                  textShadow:
                    event.target.value === "Schatten" ? "0 2px 4px #000" : "",
                  textOutline:
                    event.target.value === "Kontur" ? "2px #000" : "",
                  textGlow:
                    event.target.value === "Glow" ? "0 0 12px #fff" : "",
                })
              }
            >
              <option value="" disabled>{tx("Bitte Effekt wählen")}</option>
              <option value="Kein Effekt">{tx("Kein Effekt")}</option>
              <option value="Schatten">{tx("Schatten")}</option>
              <option value="Kontur">{tx("Kontur")}</option>
              <option value="Glow">{tx("Glow")}</option>
            </select>
          </label>
          <label>{tx("Schriftart")}<select
              disabled={!canEdit}
              value={String(
                structure.sections[0]?.slides[0]?.elements[0]?.properties
                  .fontFamily || "Inter",
              )}
              onChange={(event) =>
                applyText({ fontFamily: event.target.value })
              }
            >
              {editorFonts.map((font) => (
                <option key={font}>{font}</option>
              ))}
            </select>
          </label>
          <label>{tx("Textfarbe")}<input
              type="color"
              disabled={!canEdit}
              value={String(
                structure.sections[0]?.slides[0]?.elements[0]?.properties
                  .color || "#ffffff",
              )}
              onChange={(event) => applyText({ color: event.target.value })}
            />
          </label>
          <label>{tx("Ausrichtung")}<select
              disabled={!canEdit}
              onChange={(event) => applyText({ align: event.target.value })}
            >
              <option value="center">{tx("Zentriert")}</option>
              <option value="left">{tx("Links")}</option>
              <option value="right">{tx("Rechts")}</option>
            </select>
          </label>
          <label>{tx("Hintergrundfarbe")}<input
              type="color"
              disabled={!canEdit}
              value={structure.sections[0]?.slides[0]?.background || "#000000"}
              onChange={(event) =>
                commitSong({
                  ...structure,
                  sections: structure.sections.map((section) => ({
                    ...section,
                    slides: section.slides.map((slide) => ({
                      ...slide,
                      background: event.target.value,
                      backgroundImage: undefined,
                    })),
                  })),
                })
              }
            />
          </label>
          <label>{tx("Bewegter Hintergrund")}<select disabled={!canEdit} value={String(structure.sections[0]?.slides[0]?.motionBackground??"")} onChange={(event)=>commitSong({...structure,sections:structure.sections.map((section)=>({...section,slides:section.slides.map((slide)=>({...slide,motionBackground:event.target.value||undefined,...(event.target.value?{backgroundImage:undefined}:{})}))}))})}>
            <option value="">{tx("Keiner")}</option>
            {MOTION_BACKGROUNDS.map(entry=><option key={entry.id} value={entry.id}>{songMotionLabels[entry.id]}</option>)}
          </select></label>
          <small>{tx("Diese Designänderungen gelten nur für dieses Song-ServiceItem und verändern die Songbibliothek nicht.")}</small>
        </section>
      )}
      {tab === "chords" && (
        <section className="song-override-panel">
          <label>{tx("Akkorde in eckigen Klammern")}<textarea
              disabled={!canEdit}
              rows={12}
              placeholder={tx("[G] … [C] …")}
              value={String(metadata.chords || "")}
              onChange={(event) =>
                changeMeta({ chords: event.target.value, songAdjusted: true })
              }
            />
          </label>
          <p>{tx("Beim Tonartwechsel werden Akkorde und Basstöne in eckigen Klammern transponiert. MAIN enthält weiterhin nur die Lyrics.")}</p>
        </section>
      )}
      {tab === "stage" && (
        <section className="song-override-panel">
          <label>
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={metadata.showChordsStage === true}
              onChange={(event) =>
                changeMeta({ showChordsStage: event.target.checked })
              }
            />{" "}{tx("Akkorde auf STAGE anzeigen")}</label>
          <label>
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={metadata.stageCurrentNext !== false}
              onChange={(event) =>
                changeMeta({ stageCurrentNext: event.target.checked })
              }
            />{" "}{tx("Aktuelle und nächste Folie zeigen")}</label>
          <label>{tx("Akkorde für die Band transponieren")}<select disabled={!canEdit} value={Number(metadata.stageTranspose)||0} onChange={(event)=>changeMeta({stageTranspose:Number(event.target.value)})}>
            {Array.from({length:13},(_,index)=>index-6).map(value=><option key={value} value={value}>{value===0?tx("Wie notiert"):value>0?tx("+{value1} Halbtöne",{value1:value}):tx("−{value1} Halbtöne",{value1:Math.abs(value)})}</option>)}
          </select></label>
          <small>{tx("Nur STAGE: MAIN und die gespeicherte Tonart bleiben unverändert. Im Akkordfeld kannst du Blöcke mit dem Abschnittsnamen beginnen, zum Beispiel „Refrain:“; dann passen die Akkorde zu jeder Folie des Abschnitts.")}</small>
          <small>{tx("MAIN bleibt beim Songtext; STAGE kann zusätzlich Akkorde und Current/Next anzeigen.")}</small>
        </section>
      )}
      {tab === "timings" && <SongTimingPanel item={item} canEdit={canEdit}/>}
      {tab === "stream" && (
        <section className="song-override-panel">
          <label>
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={metadata.livestreamLowerThird === true}
              onChange={(event) =>
                changeMeta({ livestreamLowerThird: event.target.checked })
              }
            />{" "}{tx("Livestream-Lower-Third aktivieren")}</label>
          <label>{tx("Stream-Textzeilen")}<input
              type="number"
              min="1"
              max="4"
              disabled={!canEdit}
              value={Number(metadata.livestreamLines ?? 2)}
              onChange={(event) =>
                changeMeta({
                  livestreamLines: Math.max(
                    1,
                    Math.min(4, Number(event.target.value) || 2),
                  ),
                })
              }
            />
          </label>
          <small>{tx("Der Livestream erhält sein eigenes Layout und bleibt mit derselben Songposition synchron.")}</small>
        </section>
      )}
      {tab === "content" && canEdit && <SongLyricImport onApply={(text)=>{
        const parsed=parseLyricSheet(text);if(!parsed.sections.length)return false;
        const template=structuredClone(item.slides[0]);
        const sections=parsed.sections.map(entry=>{const slide=structuredClone(template);slide.id=crypto.randomUUID();slide.body=entry.body;delete slide.translation;slide.elements=slide.elements.map((element,index)=>index===0?{...element,properties:{...element.properties,text:entry.body}}:element);const section={id:crypto.randomUUID(),label:entry.label,slides:[slide]};return {key:entry.key,section:autoSplitSongSection(section,lyricCapacity(template).maxLines)}});
        commitSong({sections:sections.map(entry=>entry.section),order:parsed.order.map(key=>sections.find(entry=>entry.key===key)!.section.id)});
        return true;
      }}/>}
      {tab === "content" && (
        <div className="lyrics-editor">
          {structure.sections
            .flatMap((section) =>
              section.slides.map((slide, part) => ({ section, slide, part })),
            )
            .map(({ section, slide, part }, index) => (
              <section
                key={`${section.id}-${part}`}
                data-kind={songSectionKind(section.label)}
                className={`${generatedId(slide.id) === state.selectedSlideId ? "active" : ""}${lyricSlideHasOverflow(slide) ? " overflow" : ""}`}
                onClick={() => state.select(item.id, generatedId(slide.id))}
              >
                {lyricSlideHasOverflow(slide) && (
                  <button
                    type="button"
                    className="lyric-overflow-warning"
                    onClick={(event) => {
                      event.stopPropagation();
                      state.select(item.id, slide.id);
                    }}
                  >{tx("⚠ Text überschreitet die Folienfläche")}</button>
                )}
                <input
                  disabled={!canEdit}
                  value={section.label}
                  aria-label={tx("Abschnitt {value1}",{value1:String((index+1))})}
                  onChange={(event) => {
                    commitSong({
                      ...structure,
                      sections: structure.sections.map((entry) =>
                        entry.id === section.id
                          ? { ...entry, label: event.target.value }
                          : entry,
                      ),
                    });
                  }}
                />
                <textarea
                  ref={part===0?field=>{if(field)lyricFields.current.set(section.id,field);else lyricFields.current.delete(section.id)}:undefined}
                  aria-label={tx("Text")}
                  disabled={!canEdit}
                  value={slide.body}
                  rows={Math.max(3, slide.body.split("\n").length + 1)}
                  onChange={(event) => {
                    const body = event.target.value;
                    commitSong({
                      ...structure,
                      sections: structure.sections.map((entry) =>
                        entry.id === section.id
                          ? {
                              ...entry,
                              slides: entry.slides.map((page, i) =>
                                i === part
                                  ? {
                                      ...page,
                                      body,
                                      elements: page.elements.map(
                                        (element, j) =>
                                          j === 0 && element.type === "text"
                                            ? {
                                                ...element,
                                                properties: {
                                                  ...element.properties,
                                                  text: body,
                                                },
                                              }
                                            : element,
                                      ),
                                    }
                                  : page,
                              ),
                            }
                          : entry,
                      ),
                    });
                  }}
                />
                <div
                  className="song-translation-editor"
                  onClick={(event) => event.stopPropagation()}
                >
                  {!slide.translation ? (
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() =>
                        commitSong({
                          ...structure,
                          sections: structure.sections.map((entry) =>
                            entry.id === section.id
                              ? {
                                  ...entry,
                                  slides: entry.slides.map((page, i) =>
                                    i === part
                                      ? {
                                          ...page,
                                          translation: {
                                            language: "de",
                                            text: "",
                                          },
                                        }
                                      : page,
                                  ),
                                }
                              : entry,
                          ),
                        })
                      }
                    >{tx("ÜBERSETZUNG HINZUFÜGEN")}</button>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={!canEdit || Boolean(translationBusy)}
                        onClick={async () => {
                          try {
                            setTranslationBusy(tx("Lokale Übersetzung startet …"));
                            const target = slide.translation?.language || "de",
                              text = await localTranslate(
                                slide.body,
                                "en",
                                target,
                                setTranslationBusy,
                                tx,
                              );
                            commitSong({
                              ...structure,
                              sections: structure.sections.map((entry) =>
                                entry.id === section.id
                                  ? {
                                      ...entry,
                                      slides: entry.slides.map((page, i) =>
                                        i === part
                                          ? {
                                              ...page,
                                              translation: {
                                                language: target,
                                                text,
                                              },
                                            }
                                          : page,
                                      ),
                                    }
                                  : entry,
                              ),
                            });
                          } catch (error) {
                            window.alert(
                              tx("Lokale Übersetzung nicht verfügbar: {value1}",{value1:((error instanceof Error?error.message:String(error)))}),
                            );
                          } finally {
                            setTranslationBusy("");
                          }
                        }}
                      >
                        {slide.translation.text
                          ? tx("NEU ÜBERSETZEN")
                          : tx("AUTOMATISCH ÜBERSETZEN")}
                      </button>
                      {translationBusy && (
                        <small role="status">{translationBusy}</small>
                      )}
                      <label>{tx("Sprache der Übersetzung")}<LanguagePicker
                          disabled={!canEdit}
                          source="en"
                          value={slide.translation.language || "de"}
                          onChange={(language) =>
                            commitSong({
                              ...structure,
                              sections: structure.sections.map((entry) =>
                                entry.id === section.id
                                  ? {
                                      ...entry,
                                      slides: entry.slides.map((page, i) =>
                                        i === part
                                          ? {
                                              ...page,
                                              translation: {
                                                ...slide.translation!,
                                                language,
                                              },
                                            }
                                          : page,
                                      ),
                                    }
                                  : entry,
                              ),
                            })
                          }
                        />
                      </label>
                      <textarea
                        disabled={!canEdit}
                        aria-label={tx("Übersetzung · {value1}",{value1:String(section.label)})}
                        placeholder={tx("Hier die deutsche Übersetzung eingeben …")}
                        value={slide.translation.text}
                        rows={Math.max(
                          3,
                          slide.translation.text.split("\n").length,
                        )}
                        onChange={(event) =>
                          commitSong({
                            ...structure,
                            sections: structure.sections.map((entry) =>
                              entry.id === section.id
                                ? {
                                    ...entry,
                                    slides: entry.slides.map((page, i) =>
                                      i === part
                                        ? {
                                            ...page,
                                            translation: {
                                              ...slide.translation!,
                                              text: event.target.value,
                                            },
                                          }
                                        : page,
                                    ),
                                  }
                                : entry,
                            ),
                          })
                        }
                      />
                      <small>{tx("Darstellung: Einstellungen → Präsentation → Song. Wiederholungen dieses Abschnitts verwenden dieselbe Übersetzung.")}</small>
                      <button
                        type="button"
                        disabled={!canEdit}
                        onClick={() =>
                          commitSong({
                            ...structure,
                            sections: structure.sections.map((entry) =>
                              entry.id === section.id
                                ? {
                                    ...entry,
                                    slides: entry.slides.map((page, i) =>
                                      i === part
                                        ? { ...page, translation: undefined }
                                        : page,
                                    ),
                                  }
                                : entry,
                            ),
                          })
                        }
                      >{tx("ÜBERSETZUNG ENTFERNEN")}</button>
                    </>
                  )}
                </div>
                <button
                  disabled={!canEdit}
                  onClick={() => {
                    const page = structuredClone(slide);
                    page.id = crypto.randomUUID();
                    page.body = "";
                    delete page.translation;
                    page.elements = page.elements.map((element, j) =>
                      j === 0
                        ? {
                            ...element,
                            properties: { ...element.properties, text: "" },
                          }
                        : element,
                    );
                    commitSong({
                      ...structure,
                      sections: structure.sections.map((entry) =>
                        entry.id === section.id
                          ? {
                              ...entry,
                              slides: [
                                ...entry.slides.slice(0, part + 1),
                                page,
                                ...entry.slides.slice(part + 1),
                              ],
                            }
                          : entry,
                      ),
                    });
                  }}
                >
                  <Icon name="horizontal_rule" /> {tx("FOLIENUMBRUCH")}</button>
              </section>
            ))}
        </div>
      )}
      {tab === "metadata" && (
        <div className="song-meta">
          <label>{tx("Autoren")}<input
              disabled={!canEdit}
              value={String(metadata.author ?? "")}
              onChange={(event) => changeMeta({ author: event.target.value })}
            />
          </label>
          <label>{tx("Publisher / Copyright")}<input
              disabled={!canEdit}
              value={String(metadata.copyright ?? "")}
              onChange={(event) =>
                changeMeta({ copyright: event.target.value })
              }
            />
          </label>
          <label>{tx("CCLI Song Number")}<input
              disabled={!canEdit}
              value={String(metadata.ccli ?? "")}
              onChange={(event) => changeMeta({ ccli: event.target.value })}
            />
          </label>
        </div>
      )}
      {tab === "metadata" && (
        <div className="song-options">
          <label>
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={metadata.ccliLicensed !== false}
              onChange={(event) =>
                changeMeta({ ccliLicensed: event.target.checked })
              }
            />{" "}{tx("Unter CCLI-Lizenz")}</label>
          <label>
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={metadata.showTitle === true}
              onChange={(event) =>
                changeMeta({ showTitle: event.target.checked })
              }
            />{" "}{tx("Titel auf Titelfolie")}</label>
          <label>
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={metadata.showCredits !== false}
              onChange={(event) =>
                changeMeta({ showCredits: event.target.checked })
              }
            />{" "}{tx("Credits auf Titelfolie")}</label>
          <span>{tx("Übergang: Überblenden · 0,5 Sekunden")}</span>
        </div>
      )}
    </div>
  );
}

function ContentEditor({
  item,
  slide,
  canEdit,
}: {
  item: ServiceItem;
  slide: Slide;
  canEdit: boolean;
}) {
  const {tx}=useI18n();
  // Last text selection in an inline text editor, for turning a word into a fill-in blank.
  const clozeSelection=useRef<{id:string;start:number;end:number}|null>(null);
  const state = usePresentation();
  const primaryText = slide.elements.find((element) => element.type === "text"),
    fadeActive = primaryText?.properties.animation === "fade-in",
    extras = getUserOverlayElements(slide, item);
  const [qrOpen, setQrOpen] = useState(false),
    [qrDraft, setQrDraft] = useState("https://"),
    [qrPreview, setQrPreview] = useState(""),
    [qrTargetId, setQrTargetId] = useState("");
  const elementIcon = (type: string) =>
    type === "text"
      ? "text_fields"
      : type === "image"
        ? "image"
        : type === "video"
          ? "movie"
          : type === "qr"
            ? "qr_code_2"
            : type === "shape"
              ? "category"
              : "layers";
  const addText = () => {
    const value = prompt(tx("Text hinzufügen"), "Neuer Text");
    if (!value?.trim()) return;
    state.addElement("text");
    const current = usePresentation.getState(),
      element = current.items
        .flatMap((entry) => entry.slides)
        .find((entry) => entry.id === current.selectedSlideId)
        ?.elements.at(-1);
    if (element)
      current.updateElement(element.id, {
        name: "Zusätzlicher Text",
        properties: { ...element.properties, text: value.trim() },
      });
  };
  const importForeground = async () => {
    const imported = (await window.desktop?.media.import()) ?? [],
      image = imported.find((asset) => asset.kind === "image");
    if (!image) return;
    state.addElement("image");
    const current = usePresentation.getState(),
      element = current.items
        .flatMap((entry) => entry.slides)
        .find((entry) => entry.id === current.selectedSlideId)
        ?.elements.at(-1);
    if (element)
      current.updateElement(element.id, {
        name: "Vordergrundbild",
        x: 1180,
        y: 160,
        width: 600,
        height: 760,
        properties: { ...element.properties, src: image.url, fit: "contain" },
      });
  };
  const foregroundAction = (value: string) => {
    if (value === "browse")
      void (window.desktop as any)?.mediaWindow?.open("select", "foreground");
    if (value === "import") void importForeground();
  };
  const openQr = (elementId = "") => {
    const element = slide.elements.find((entry) => entry.id === elementId);
    setQrTargetId(elementId);
    setQrDraft(
      String(
        element?.properties.value ?? element?.properties.text ?? "https://",
      ),
    );
    setQrOpen(true);
  };
  useEffect(() => {
    let active = true;
    if (!qrOpen || !qrDraft.trim()) {
      setQrPreview("");
      return;
    }
    void QRCode.toDataURL(qrDraft.trim(), {
      width: 260,
      margin: 1,
      color: { dark: "#102029", light: "#ffffff" },
    }).then((value) => active && setQrPreview(value));
    return () => {
      active = false;
    };
  }, [qrOpen, qrDraft]);
  const saveQr = async () => {
    const value = qrDraft.trim();
    if (!value) return;
    const src = await QRCode.toDataURL(value, {
      width: 700,
      margin: 1,
      color: { dark: "#102029", light: "#ffffff" },
    });
    const current = usePresentation.getState();
    if (qrTargetId) {
      const existing = current.items
        .flatMap((entry) => entry.slides)
        .find((entry) => entry.id === current.selectedSlideId)
        ?.elements.find((entry) => entry.id === qrTargetId);
      if (existing)
        current.updateElement(existing.id, {
          properties: { ...existing.properties, value, text: value, src },
        });
    } else {
      current.addElement("qr");
      const next = usePresentation.getState(),
        element = next.items
          .flatMap((entry) => entry.slides)
          .find((entry) => entry.id === next.selectedSlideId)
          ?.elements.at(-1);
      if (element)
        next.updateElement(element.id, {
          name: "QR-Code",
          x: 1460,
          y: 700,
          width: 300,
          height: 300,
          properties: { ...element.properties, value, text: value, src },
        });
    }
    setQrOpen(false);
  };
  if(isAdvertising(item))return <AdvertisingDesigner item={item} canEdit={canEdit}/>;
  if (usesAutomaticLoopEditor(item.type)) {
    const durationSeconds = Math.max(
      1,
      Math.round(
        (item.plannedDuration ||
          item.timing.slideDurationSeconds * 1000 ||
          15000) / 1000,
      ),
    );
    const changeDuration = (seconds: number) =>
      state.updateItem(item.id, {
        plannedDuration: seconds * 1000,
        autoAdvance: true,
        timing: {
          ...item.timing,
          slideDurationSeconds: seconds,
          totalDurationSeconds: seconds,
          autoAdvance: true,
        },
      });
    return (
      <div className="content-context automatic-loop-content-editor">
        <header>
          <b>{item.title}</b>
          <span>{tx("Automatisch")}</span>
        </header>
        <section className="automatic-loop-settings web-editor-fields">
          <div className="automatic-loop-heading">
            <Icon
              name={item.type === "nowPlaying" ? "graphic_eq" : "autorenew"}
            />
            <div>
              <b>{tx("Automatische Anzeige")}</b>
              <small>{tx("Der Inhalt wird zur Laufzeit automatisch aktualisiert.")}</small>
            </div>
          </div>
          {item.type==='communionOverview'||item.type==='serviceOverview'?<><ChurchOverviewDesigner item={item} canEdit={canEdit}/><label>{tx('Anzeigedauer (Sekunden)')}<input type="number" min="1" step="1" disabled={!canEdit} value={durationSeconds} onChange={e=>changeDuration(Math.max(1,Number(e.target.value)||1))}/></label></>:item.type==='donation'?<><DonationDesigner item={item} canEdit={canEdit}/><label>{tx('Anzeigedauer (Sekunden)')}<input type="number" min="1" step="1" disabled={!canEdit} value={durationSeconds} onChange={e=>changeDuration(Math.max(1,Number(e.target.value)||1))}/></label></>:item.type==='socialNetworks'?<><SocialNetworksDesigner item={item} canEdit={canEdit}/><label>{tx('Anzeigedauer (Sekunden)')}<input type="number" min="1" step="1" disabled={!canEdit} value={durationSeconds} onChange={e=>changeDuration(Math.max(1,Number(e.target.value)||1))}/></label></>:item.type==='losung'?<LosungDesigner item={item} canEdit={canEdit}/>:item.type==='sermons'?<SermonDesigner item={item} canEdit={canEdit}/>:item.type==='screenQuiz'?<ScreenQuizDesigner item={item} canEdit={canEdit}/>:item.type==="siteMap" ? (
            <><SiteMapDesigner key={item.id} item={item} canEdit={canEdit}/><label>{tx("Anzeigedauer (Sekunden)")}<input type="number" min="1" step="1" disabled={!canEdit} value={durationSeconds} onChange={event=>changeDuration(Math.max(1,Number(event.target.value)||1))}/></label></>
          ) : item.type === "nowPlaying" ? (
            <NowPlayingDesigner item={item} canEdit={canEdit} />
          ) : item.type==='clock' ? (
            <><ClockLoopDesigner item={item} canEdit={canEdit}/><label>{tx("Anzeigedauer (Sekunden)")}<input type="number" min="1" step="1" disabled={!canEdit} value={durationSeconds} onChange={event=>changeDuration(Math.max(1,Number(event.target.value)||1))}/></label></>
          ) : (item.type==='news'||item.type==='football'||item.type==='weather'||item.type==='transit') ? (
            <ExternalLoopDesigner item={item} canEdit={canEdit}/>
          ) : (item.type === "event" || item.type === "nextEvents" || item.type === "today") ? (
            <>
              <EventSlideDesigner item={item} canEdit={canEdit} />
              <label>{tx("Anzeigedauer (Sekunden)")}<input type="number" min="1" step="1" disabled={!canEdit} value={durationSeconds} onChange={(event)=>changeDuration(Math.max(1,Number(event.target.value)||1))}/>
              </label>
            </>
          ) : (
            <>{item.type==='announcement'&&<AnnouncementSlideDesigner item={item} canEdit={canEdit}/>}<label>{tx("Anzeigedauer (Sekunden)")}<input
                type="number"
                min="1"
                step="1"
                disabled={!canEdit}
                value={durationSeconds}
                onChange={(event) =>
                  changeDuration(Math.max(1, Number(event.target.value) || 1))
                }
              />
            </label></>
          )}
          <p className="status-ready">{tx("● Wird vor der Ausgabe automatisch vorbereitet.")}</p>
        </section>
        <PersonalNotesPanel
          noteKey={{
            userId: state.historyUserId || "local",
            presentationId: state.presentationId || "local",
            slideId: slide.id,
          }}
          label={tx("Meine Notiz zu dieser Folie")}
        />
      </div>
    );
  }
  if (item.type === "web") {
    const web = slide.elements.find((element) => element.type === "web"),
      url = String(web?.properties.src ?? item.metadata.url ?? ""),
      change = (patch: Record<string, string | number | boolean>) => {
        state.updateWebProperties(item.id, slide.id, web?.id, patch);
      },
      zoom = Number(web?.properties.zoom ?? item.metadata.zoom ?? 100);
    return (
      <div className="content-context web-content-editor">
        <header>
          <b>{item.title}</b>
          <span>{tx("WEBSITE")}</span>
        </header>
        <div className="content-tools">
          <Icon name="language" />
          <b>{tx("WEB-INHALT")}</b>
        </div>
        <div className="web-editor-fields">
          <h4>{tx("ADRESSE & DARSTELLUNG")}</h4>
          <label>{tx("Webadresse")}<input
              disabled={!canEdit}
              type="url"
              placeholder={tx("https://www.beispiel.de")}
              value={url}
              onChange={(event) =>
                change({ url: event.target.value, src: event.target.value })
              }
            />
          </label>
          <div className="web-zoom-row">
            <label>{tx("Zoom")}<input
                disabled={!canEdit}
                type="range"
                min="50"
                max="200"
                value={zoom}
                onChange={(event) =>
                  change({ zoom: Number(event.target.value) })
                }
              />
              <output>{zoom} %</output>
            </label>
            <button
              disabled={!canEdit || zoom === 100}
              onClick={() => change({ zoom: 100 })}
            >
              <Icon name="center_focus_strong" /> {tx("AUF 100 %")}</button>
          </div>
          <h4>{tx("WIEDERGABE & BEDIENUNG")}</h4>
          <label>
            <input
              disabled={!canEdit}
              type="checkbox"
              checked={item.metadata.reloadOnLive !== false}
              onChange={(event) =>
                change({ reloadOnLive: event.target.checked })
              }
            />{" "}{tx("Beim Live-Schalten neu laden")}</label>
          <label>
            <input
              disabled={!canEdit}
              type="checkbox"
              checked={item.metadata.allowInteraction === true}
              onChange={(event) =>
                change({ allowInteraction: event.target.checked })
              }
            />{" "}{tx("Interaktion mit der Webseite erlauben")}</label>
          <label>
            <input
              disabled={!canEdit}
              type="checkbox"
              checked={item.metadata.webAudio === true}
              onChange={(event) => change({ webAudio: event.target.checked })}
            />{" "}{tx("Webseiten-Audio erlauben")}</label>
          <label>
            <input
              disabled={!canEdit}
              type="checkbox"
              checked={item.metadata.allowPopups === true}
              onChange={(event) =>
                change({ allowPopups: event.target.checked })
              }
            />{" "}{tx("Pop-up-Fenster erlauben")}</label>
          <h4>{tx("VERBINDUNG & SICHERHEIT")}</h4>
          <label>
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={
                (web?.properties.allowForms ?? item.metadata.allowForms) !==
                false
              }
              onChange={(event) => change({ allowForms: event.target.checked })}
            />{tx("Formulare erlauben")}</label>
          <label>{tx("Referrer-Information")}<select
              disabled={!canEdit}
              value={String(
                web?.properties.referrerPolicy ??
                  item.metadata.referrerPolicy ??
                  "no-referrer",
              )}
              onChange={(event) =>
                change({ referrerPolicy: event.target.value })
              }
            >
              <option value="no-referrer">{tx("Nicht übermitteln")}</option>
              <option value="strict-origin-when-cross-origin">{tx("Nur Herkunft bei fremden Websites")}</option>
            </select>
          </label>
          <label>
            <input
              disabled={!canEdit}
              type="checkbox"
              checked={item.metadata.proxyEnabled === true}
              onChange={(event) =>
                change({ proxyEnabled: event.target.checked })
              }
            />{" "}{tx("Proxy nur für dieses Element verwenden")}</label>
          {item.metadata.proxyEnabled === true && (
            <>
              <label>{tx("Proxy-Adresse")}<input
                  disabled={!canEdit}
                  value={String(item.metadata.proxyUrl ?? "")}
                  placeholder={tx("https://proxy.beispiel.de/?url={url}")}
                  onChange={(event) => change({ proxyUrl: event.target.value })}
                />
              </label>
              <small>{tx("Verwende bitte")} <b>{"{url}"}</b> {tx("als Platzhalter. Ohne Platzhalter wird die codierte Zieladresse automatisch angehängt.")}</small>
            </>
          )}
          <label>{tx("Automatisch aktualisieren")}<select
              disabled={!canEdit}
              value={Number(item.metadata.refreshSeconds ?? 0)}
              onChange={(event) =>
                change({ refreshSeconds: Number(event.target.value) })
              }
            >
              <option value="0">{tx("Nicht automatisch")}</option>
              <option value="30">{tx("Alle 30 Sekunden")}</option>
              <option value="60">{tx("Jede Minute")}</option>
              <option value="300">{tx("Alle 5 Minuten")}</option>
              <option value="900">{tx("Alle 15 Minuten")}</option>
            </select>
          </label>
          <small>
            {url
              ? tx("Die Webvorschau wird rechts sofort aktualisiert. Alle Einstellungen gelten ausschließlich für dieses Element.")
              : tx("Bitte gib eine vollständige Webadresse ein. Das Element wurde bereits erstellt und kann normal gespeichert, dupliziert oder rückgängig gemacht werden.")}
          </small>
        </div>
      </div>
    );
  }
  return (
    <>
      <div className="content-context">
        {item.type==='countdown'&&<label className="screenquiz-countdown-setting"><input type="checkbox" disabled={!canEdit} checked={item.metadata.screenQuiz===true} onChange={event=>state.updateItem(item.id,screenQuizCountdownPatch(item,event.target.checked))}/>{tx('Screenquiz beim Countdown anzeigen')}</label>}
        <header>
          <b>{item.title}</b>
          <span>{item.type.toUpperCase()}</span>
        </header>
        <div className="content-tools">
          <button disabled={!canEdit} onClick={() => state.addSlide()}>
            <Icon name="splitscreen" /> {tx("SLIDE BREAK")}</button>
          <button disabled={!canEdit} onClick={addText}>
            <Icon name="text_fields" /> {tx("Text")}</button>
          <select
            aria-label={tx("Vordergrundbild hinzufügen")}
            disabled={!canEdit}
            value=""
            onChange={(event) => foregroundAction(event.target.value)}
          >
            <option value="">{tx("＋ VORDERGRUNDBILD")}</option>
            <option value="browse">{tx("Medien durchsuchen …")}</option>
            <option value="import">{tx("Bild importieren …")}</option>
          </select>
          <button disabled={!canEdit} onClick={() => openQr()}>
            <Icon name="qr_code_2" /> {tx("QR-CODE")}</button>
          <ShapeGallery
            disabled={!canEdit}
            onSelect={(kind, name) => state.addShape(kind, name)}
            onInsertText={object=>state.addTextObject(object)}
          />
          <button
            className={fadeActive ? "active" : ""}
            disabled={!canEdit || !primaryText}
            onClick={() =>
              primaryText &&
              state.updateElement(primaryText.id, {
                properties: {
                  ...primaryText.properties,
                  animation: fadeActive ? "none" : "fade-in",
                },
              })
            }
          >
            <Icon name="animation" /> {tx("FADE IN TEXT")}</button>
          <button
            title={tx("Hilfe zu Folieninhalten")}
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent("open-help", { detail: "slides" }),
              )
            }
          >
            <Icon name="info" />
          </button>
        </div>
        <textarea
          aria-label={tx("Folieninhalt")}
          disabled={!canEdit}
          value={slide.body}
          onChange={(event) => state.updateSlide({ body: event.target.value })}
        />
        <PersonalNotesPanel
          noteKey={{
            userId: state.historyUserId || "local",
            presentationId: state.presentationId || "local",
            slideId: slide.id,
          }}
          label={tx("Meine Notiz zu dieser Folie")}
        />
        {extras.length > 0 && (
          <section className="additional-elements">
            <header>
              <b>{tx("ZUSÄTZLICHE EBENEN")}</b>
              <small>
                {extras.length} {extras.length === 1 ? tx("ELEMENT") : tx("Elemente")}
              </small>
            </header>
            <div>
              {extras.map((element) => (
                <article
                  className={
                    state.selectedElementIds.includes(element.id)
                      ? "active"
                      : ""
                  }
                  key={element.id}
                >
                  <button
                    className="element-select"
                    onClick={() => state.selectElements([element.id])}
                  >
                    <Icon name={elementIcon(element.type)} />
                    <span>
                      <b>{element.name}</b>
                      <small>
                        {(element.type === "shape"?tx("2D-Objekt · {value1}",{value1:String(String(element.properties.shapeKind ?? "Form"))}):(element.type === "image"?tx("Vordergrundbild"):(element.type === "qr"?tx("QR-CODE"):(element.type === "text"?tx("Zusätzlicher Text"):element.type))))}
                      </small>
                    </span>
                  </button>
                  <button
                    title={element.visible ? tx("Ausblenden") : tx("Einblenden")}
                    onClick={() => state.toggleElementVisible(element.id)}
                  >
                    <Icon
                      name={element.visible ? "visibility" : "visibility_off"}
                    />
                  </button>
                  <button
                    title={tx("BEARBEITEN")}
                    onClick={() =>
                      element.type === "qr"
                        ? openQr(element.id)
                        : state.selectElements([element.id])
                    }
                  >
                    <Icon name="edit" />
                  </button>
                  <button
                    className="danger"
                    title={tx("Entfernen")}
                    onClick={() => state.removeElement(element.id)}
                  >
                    <Icon name="close" />
                  </button>
                  {element.type === "text" &&
                    state.selectedElementIds.includes(element.id) && (
                      <label className="element-inline-editor">{tx("Text")}<textarea
                          autoFocus
                          value={String(element.properties.text ?? "")}
                          onChange={(event) =>
                            state.updateElement(element.id, {
                              properties: {
                                ...element.properties,
                                text: event.target.value,
                              },
                            })
                          }
                          onSelect={(event)=>{clozeSelection.current={id:element.id,start:event.currentTarget.selectionStart,end:event.currentTarget.selectionEnd}}}
                        />
                        <button type="button" className="cloze-button" title={tx("Markiertes Wort wird zur Lücke, die beim Weiterschalten aufgedeckt wird")} disabled={!canEdit} onClick={()=>{const selection=clozeSelection.current,text=String(element.properties.text??"");if(!selection||selection.id!==element.id||selection.end<=selection.start)return;const word=text.slice(selection.start,selection.end);if(!word.trim()||word.includes("[[")||word.includes("\n"))return;state.updateElement(element.id,{properties:{...element.properties,text:text.slice(0,selection.start)+"[["+word+"]]"+text.slice(selection.end)}})}}><Icon name="format_strikethrough" /> {tx("Lücke")}</button>
                      </label>
                    )}
                </article>
              ))}
            </div>
          </section>
        )}
        <AiReviseMenu item={item} slide={slide} canEdit={canEdit}/>
        <BibleReferenceChips item={item} canEdit={canEdit}/>
        <fieldset className="item-lower-third" disabled={!canEdit}>
          <legend>{tx("Bauchbinde im Livestream")}</legend>
          <label>{tx("Name oder Titel")}<input maxLength={120} value={String(item.metadata.lowerThirdTitle??"")} placeholder={tx("z. B. Pastorin Anna Beispiel")} onChange={(event)=>state.updateItem(item.id,{metadata:{...item.metadata,lowerThirdTitle:event.target.value}})}/></label>
          <label>{tx("Zusatz")}<input maxLength={120} value={String(item.metadata.lowerThirdSubtitle??"")} placeholder={tx("z. B. Predigt")} onChange={(event)=>state.updateItem(item.id,{metadata:{...item.metadata,lowerThirdSubtitle:event.target.value}})}/></label>
        </fieldset>
        <div className="item-playback">
          <label>
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={item.timing.autoAdvance}
              onChange={(event) =>
                state.updateItem(item.id, {
                  autoAdvance: event.target.checked,
                  timing: { ...item.timing, autoAdvance: event.target.checked },
                })
              }
            />{" "}{tx("Jede Folie für")}{" "}
            <button type="button">
              {item.timing.slideDurationSeconds} {tx("Sekunden")}</button>{" "}{tx("anzeigen")}</label>
          <label>
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={item.timing.shuffle}
              onChange={(event) =>
                state.updateItem(item.id, {
                  timing: { ...item.timing, shuffle: event.target.checked },
                })
              }
            />{" "}{tx("Zufällige Reihenfolge")}</label>
          <label>
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={item.timing.repeat}
              onChange={(event) =>
                state.updateItem(item.id, {
                  repeat: event.target.checked,
                  timing: { ...item.timing, repeat: event.target.checked },
                })
              }
            />{" "}{tx("Wiederholen")}</label>
          <span>{tx("Übergang: Kein Übergang")}</span>
        </div>
      </div>
      {qrOpen && (
        <div
          className="qr-editor-backdrop"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setQrOpen(false)
          }
        >
          <section
            className="qr-editor-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={tx("QR-Code hinzufügen")}
          >
            <header>
              <div>
                <Icon name="qr_code_2" />
                <span>
                  <b>
                    {qrTargetId ? tx("QR-CODE BEARBEITEN") : tx("QR-Code hinzufügen")}
                  </b>
                  <small>{tx("Adresse oder Text eingeben")}</small>
                </span>
              </div>
              <button onClick={() => setQrOpen(false)}>
                <Icon name="close" />
              </button>
            </header>
            <main>
              <label>{tx("URL oder Text")}<input
                  autoFocus
                  value={qrDraft}
                  placeholder={tx("https://www.beispiel.de")}
                  onChange={(event) => setQrDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && qrDraft.trim()) void saveQr();
                  }}
                />
              </label>
              <div className="qr-live-preview">
                {qrPreview ? (
                  <img src={qrPreview} alt={tx("QR-Code-Vorschau")} />
                ) : (
                  <span>{tx("Bitte eine URL oder einen Text eingeben.")}</span>
                )}
              </div>
            </main>
            <footer>
              <button onClick={() => setQrOpen(false)}>{tx("ABBRECHEN")}</button>
              <button
                className="primary"
                disabled={!qrDraft.trim()}
                onClick={() => void saveQr()}
              >
                {qrTargetId ? tx("ÄNDERUNG SPEICHERN") : tx("QR-Code hinzufügen")}
              </button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}

type QuizOption = { id: string; text: string };
type QuizQuestion = {
  id: string;
  type:
    "single" | "multiple" | "trueFalse" | "yesNo" | "text" | "scale" | "poll";
  question: string;
  options: QuizOption[];
  correctOptionIds: string[];
  durationSeconds: number;
  points: number;
  allowAnswerChange: boolean;
  holdTextAnswers: boolean;
  disabled: boolean;
};
type QuizDefinition = {
  id: string;
  title: string;
  description: string;
  quizType: "quiz" | "poll";
  participation: "anonymous" | "name";
  points: boolean;
  defaultDurationSeconds: number;
  resultVisibility: string;
  rewardEnabled: boolean;
  rewards: [string, string, string];
  questions: QuizQuestion[];
};
function quizDefinition(item: ServiceItem): QuizDefinition {
  try {
    const parsed = JSON.parse(String(item.metadata.quizDefinition ?? ""));
    if (parsed && Array.isArray(parsed.questions))
      return {
        ...parsed,
        rewardEnabled: parsed.rewardEnabled === true,
        rewards: Array.isArray(parsed.rewards)
          ? [
              String(parsed.rewards[0] ?? ""),
              String(parsed.rewards[1] ?? ""),
              String(parsed.rewards[2] ?? ""),
            ]
          : ["", "", ""],
        questions: parsed.questions.map((question: QuizQuestion) => ({
          ...question,
          holdTextAnswers: question.holdTextAnswers !== false,
        })),
      };
  } catch {}
  return {
    id: String(item.metadata.quizId ?? crypto.randomUUID()),
    title: item.title,
    description: "",
    quizType: item.metadata.quizType === "poll" ? "poll" : "quiz",
    participation:
      item.metadata.participation === "name" ? "name" : "anonymous",
    points: true,
    defaultDurationSeconds: 30,
    resultVisibility: "operator",
    rewardEnabled: false,
    rewards: ["", "", ""],
    questions: [],
  };
}
function QuizRewards({
  definition,
  answers,
  canEdit,
  locked,
  onChange,
}: {
  definition: QuizDefinition;
  answers: LiveQuizAnswer[];
  canEdit: boolean;
  locked: boolean;
  onChange: (patch: Partial<QuizDefinition>) => void;
}) {
  const {tx}=useI18n();
  const scores = new Map<string, { name: string; points: number }>();
  for (const answer of answers) {
    const question = definition.questions.find(
      (entry) => entry.id === answer.questionId,
    );
    if (
      !question ||
      question.type === "text" ||
      question.type === "poll" ||
      !question.correctOptionIds.length
    )
      continue;
    const submitted = (
        Array.isArray(answer.answer) ? answer.answer : [answer.answer]
      )
        .map(String)
        .sort(),
      correct = [...question.correctOptionIds].sort(),
      isCorrect =
        submitted.length === correct.length &&
        submitted.every((value, index) => value === correct[index]);
    const current = scores.get(answer.participantId) ?? {
      name:
        answer.displayName || `Teilnehmer ${answer.participantId.slice(-4)}`,
      points: 0,
    };
    if (isCorrect) current.points += question.points;
    scores.set(answer.participantId, current);
  }
  const ranking = [...scores.values()]
    .sort((a, b) => b.points - a.points)
    .slice(0, 3);
  const updateReward = (index: number, value: string) => {
    const rewards = [...definition.rewards] as [string, string, string];
    rewards[index] = value;
    onChange({ rewards });
  };
  if (definition.quizType === "poll") return null;
  return (
    <section className="quiz-rewards">
      <header>
        <span>
          <Icon name="emoji_events" />
          <b>{tx("BELOHNUNGEN & RANGLISTE")}</b>
        </span>
        <label>
          <input
            type="checkbox"
            disabled={!canEdit || locked}
            checked={definition.rewardEnabled}
            onChange={(event) =>
              onChange({ rewardEnabled: event.target.checked })
            }
          />{" "}{tx("Belohnungen verwenden")}</label>
      </header>
      {definition.rewardEnabled && (
        <div className="quiz-reward-grid">
          {definition.rewards.map((reward, index) => (
            <label key={index}>
              <b>{index + 1}{tx(". PLATZ")}</b>
              <input
                disabled={!canEdit || locked}
                value={reward}
                placeholder={
                  index === 0 ? tx("z. B. Hauptpreis") : tx("Preis oder Anerkennung")
                }
                onChange={(event) => updateReward(index, event.target.value)}
              />
              <span>
                {(ranking[index]?tx("{value1} · {value2} Punkte",{value1:String(ranking[index].name),value2:String(ranking[index].points)}):tx("Noch nicht vergeben"))}
              </span>
            </label>
          ))}
        </div>
      )}
      {!definition.rewardEnabled && (
        <p>{tx("Optional können für die drei besten Ergebnisse Preise oder Anerkennungen hinterlegt werden. Die Rangliste wird aus den richtigen Antworten und den Punkten je Frage berechnet.")}</p>
      )}
    </section>
  );
}
function QuizRewardsPanel({
  item,
  canEdit,
}: {
  item: ServiceItem;
  canEdit: boolean;
}) {
  const state = usePresentation(),
    definition = quizDefinition(item),
    sessionId = storedLiveQuizSessionId(definition.id),
    [answers, setAnswers] = useState<LiveQuizAnswer[]>([]);
  useEffect(() => {
    if (!sessionId) {
      setAnswers([]);
      return;
    }
    return watchLiveQuizAnswers(sessionId, setAnswers);
  }, [sessionId]);
  const change = (patch: Partial<QuizDefinition>) => {
    const next = { ...definition, ...patch };
    state.updateItem(item.id, {
      metadata: { ...item.metadata, quizDefinition: JSON.stringify(next) },
    });
  };
  return (
    <QuizRewards
      definition={definition}
      answers={answers}
      canEdit={canEdit}
      locked={!!sessionId}
      onChange={change}
    />
  );
}
function quizSlideText(question: QuizQuestion) {
  const answers = question.options
    .map(
      (option, index) => `${String.fromCharCode(65 + index)}  ${option.text}`,
    )
    .join("\n");
  return `${question.question}${answers ? `\n\n${answers}` : ""}`;
}
function makeQuizJoinSlide(item: ServiceItem, base: Slide): Slide {
  const text = (
    name: string,
    value: string,
    x: number,
    y: number,
    width: number,
    height: number,
    fontSize: number,
    zIndex: number,
  ) => ({
    id: crypto.randomUUID(),
    type: "text" as const,
    name,
    x,
    y,
    width,
    height,
    rotation: 0,
    opacity: 1,
    locked: false,
    visible: true,
    zIndex,
    properties: {
      text: value,
      fontFamily: "Inter",
      fontSize,
      fontWeight: 700,
      color: "#ffffff",
      align: "center",
      verticalAlign: "center",
      lineHeight: 1.15,
      letterSpacing: 0,
      padding: 18,
    },
  });
  return {
    ...structuredClone(base),
    id: crypto.randomUUID(),
    itemId: item.id,
    title: "Teilnahme",
    body: "Jetzt mitmachen",
    background: "#102029",
    backgroundImage: undefined,
    order: 0,
    elements: [
      text("Quizname", item.title, 90, 60, 1740, 130, 68, 1),
      text(
        "Quizbeschreibung",
        String(item.metadata.quizDescription ?? "Jetzt live mitmachen"),
        120,
        185,
        980,
        100,
        34,
        2,
      ),
      text(
        "Teilnahmehinweis",
        "QR-Code scannen oder pgbielefeld.neocities.org/quiz öffnen",
        110,
        300,
        1020,
        150,
        38,
        3,
      ),
      {
        id: crypto.randomUUID(),
        type: "qr",
        name: "Quiz-QR-Code",
        x: 1270,
        y: 215,
        width: 480,
        height: 480,
        rotation: 0,
        opacity: 1,
        locked: false,
        visible: true,
        zIndex: 4,
        properties: {
          text: "QR-CODE",
          color: "#102029",
          background: "#ffffff",
        },
      },
      text(
        "Teilnahmecode",
        "TEILNAHMECODE\n123 456",
        140,
        610,
        980,
        210,
        54,
        5,
      ),
    ],
  };
}
function quizAnswerText(definition: QuizDefinition) {
  return (
    definition.questions
      .map((question, index) => {
        const correct = question.options
          .filter((option) => question.correctOptionIds.includes(option.id))
          .map((option) => option.text)
          .join(", ");
        return `${index + 1}. ${question.question}\n${correct || "Ergebnis wird live ausgewertet"}`;
      })
      .join("\n\n") || "Antworten und Ergebnisse erscheinen hier."
  );
}
function liveQuizAnswerText(
  definition: QuizDefinition,
  session: LiveQuizSession,
  answers: LiveQuizAnswer[],
) {
  const question = definition.questions.find(
    (entry) => entry.id === session.activeQuestionId,
  );
  if (!question) return quizAnswerText(definition);
  if (question.type === "text") {
    if (question.holdTextAnswers !== false)
      return `${question.question}\n\n${answers.length} ${answers.length === 1 ? "Antwort wird" : "Antworten werden"} bis zur Freigabe zurückgehalten.`;
    const visible = answers
      .flatMap((answer) =>
        Array.isArray(answer.answer) ? answer.answer : [answer.answer],
      )
      .map((answer, index) => `${index + 1}. ${String(answer)}`)
      .filter((line) => line.trim().length > 3);
    return `${question.question}\n\n${visible.join("\n") || "Noch keine Antworten."}`;
  }
  const counts = new Map<string, number>();
  answers
    .flatMap((answer) =>
      Array.isArray(answer.answer) ? answer.answer : [answer.answer],
    )
    .forEach((value) =>
      counts.set(String(value), (counts.get(String(value)) ?? 0) + 1),
    );
  return `${question.question}\n\n${question.options.map((option) => `${option.text}: ${counts.get(option.id) ?? 0}`).join("\n")}`;
}
function makeQuizAnswerSlide(
  item: ServiceItem,
  base: Slide,
  definition: QuizDefinition,
): Slide {
  const title = {
    id: crypto.randomUUID(),
    type: "text" as const,
    name: "Antworttitel",
    x: 120,
    y: 70,
    width: 1680,
    height: 130,
    rotation: 0,
    opacity: 1,
    locked: false,
    visible: true,
    zIndex: 1,
    properties: {
      text: "Antworten",
      fontFamily: "Inter",
      fontSize: 68,
      fontWeight: 700,
      color: "#ffffff",
      align: "center",
      verticalAlign: "center",
      lineHeight: 1.1,
      padding: 18,
    },
  };
  const body = {
    ...title,
    id: crypto.randomUUID(),
    name: "Antwortinhalt",
    x: 190,
    y: 230,
    width: 1540,
    height: 700,
    zIndex: 2,
    properties: {
      ...title.properties,
      text: quizAnswerText(definition),
      fontSize: 38,
      fontWeight: 500,
      align: "left",
      verticalAlign: "top",
      lineHeight: 1.3,
    },
  };
  return {
    ...structuredClone(base),
    id: crypto.randomUUID(),
    itemId: item.id,
    title: "Antworten",
    body: quizAnswerText(definition),
    background: "#15343b",
    backgroundImage: undefined,
    order: definition.questions.length + 1,
    elements: [title, body],
  };
}
function QuizEditor({
  item,
  canEdit,
}: {
  item: ServiceItem;
  canEdit: boolean;
}) {
  const {tx}=useI18n();
  const state = usePresentation(),
    definition = quizDefinition(item),
    joinSlideId = String(item.metadata.quizJoinSlideId ?? ""),
    answerSlideId = String(item.metadata.quizAnswerSlideId ?? ""),
    joinSlide = item.slides.find((slide) => slide.id === joinSlideId),
    answerSlide = item.slides.find((slide) => slide.id === answerSlideId),
    questionSlides = item.slides.filter(
      (slide) => slide.id !== joinSlideId && slide.id !== answerSlideId,
    ),
    isJoinSelected = !!joinSlide && state.selectedSlideId === joinSlide.id,
    isAnswerSelected =
      !!answerSlide && state.selectedSlideId === answerSlide.id,
    selectedIndex = Math.max(
      0,
      questionSlides.findIndex((slide) => slide.id === state.selectedSlideId),
    ),
    question = definition.questions[selectedIndex] ?? definition.questions[0];
  const [sessionId, setSessionId] = useState(() =>
      storedLiveQuizSessionId(definition.id),
    ),
    [session, setSession] = useState<LiveQuizSession | null>(null),
    [answers, setAnswers] = useState<LiveQuizAnswer[]>([]),
    [qr, setQr] = useState(""),
    [sessionBusy, setSessionBusy] = useState(false),
    [sessionError, setSessionError] = useState("");
  useEffect(() => {
    if ((joinSlide && answerSlide) || !item.slides[0]) return;
    const createdJoin = joinSlide ?? makeQuizJoinSlide(item, item.slides[0]),
      createdAnswer =
        answerSlide ??
        makeQuizAnswerSlide(
          item,
          item.slides.at(-1) ?? item.slides[0],
          definition,
        ),
      questions = item.slides.filter(
        (slide) => slide.id !== createdJoin.id && slide.id !== createdAnswer.id,
      );
    state.updateItem(item.id, {
      metadata: {
        ...item.metadata,
        quizJoinSlideId: createdJoin.id,
        quizAnswerSlideId: createdAnswer.id,
        quizDescription: definition.description,
      },
      slides: [
        { ...createdJoin, order: 0 },
        ...questions.map((slide, index) => ({ ...slide, order: index + 1 })),
        { ...createdAnswer, order: questions.length + 1 },
      ],
    });
    if (!joinSlide)
      queueMicrotask(() =>
        usePresentation.getState().select(item.id, createdJoin.id),
      );
  }, [item.id, joinSlideId, answerSlideId]);
  useEffect(() => {
    if (!sessionId) {
      setSession(null);
      setAnswers([]);
      return;
    }
    const stopSession = watchLiveQuizSession(sessionId, setSession),
      stopAnswers = watchLiveQuizAnswers(sessionId, setAnswers);
    return () => {
      stopSession();
      stopAnswers();
    };
  }, [sessionId]);
  useEffect(() => {
    const rawCode = session?.code ?? "123456",
      url = quizJoinUrl(rawCode);
    void QRCode.toDataURL(url, {
      width: 600,
      margin: 1,
      color: { dark: "#102029", light: "#ffffff" },
    }).then((image) => {
      setQr(image);
      const current = usePresentation
          .getState()
          .items.find((entry) => entry.id === item.id),
        join = current?.slides.find(
          (slide) =>
            slide.id === String(current.metadata.quizJoinSlideId ?? ""),
        );
      if (!current || !join) return;
      const code = `${rawCode.slice(0, 3)} ${rawCode.slice(3)}`,
        updated = {
          ...join,
          elements: join.elements.map((element) =>
            element.name === "Quiz-QR-Code"
              ? {
                  ...element,
                  properties: { ...element.properties, src: image, text: url },
                }
              : element.name === "Quizname"
                ? {
                    ...element,
                    properties: {
                      ...element.properties,
                      text: definition.title,
                    },
                  }
                : element.name === "Quizbeschreibung"
                  ? {
                      ...element,
                      properties: {
                        ...element.properties,
                        text: definition.description || "Jetzt live mitmachen",
                      },
                    }
                  : element.name === "Teilnahmehinweis"
                    ? {
                        ...element,
                        properties: {
                          ...element.properties,
                          text: `QR-Code scannen oder ${url} öffnen`,
                        },
                      }
                    : element.name === "Teilnahmecode"
                      ? {
                          ...element,
                          properties: {
                            ...element.properties,
                            text: `TEILNAHMECODE\n${code}`,
                          },
                        }
                      : element,
          ),
        };
      usePresentation.getState().updateItem(current.id, {
        slides: current.slides.map((slide) =>
          slide.id === updated.id ? updated : slide,
        ),
      });
      if (session && usePresentation.getState().liveSlideId === updated.id)
        void window.desktop?.sendLiveSlide(updated);
    });
  }, [session?.code, joinSlideId]);
  const commit = (next: QuizDefinition, focusIndex = selectedIndex) => {
    const base = questionSlides[0] ?? joinSlide ?? item.slides[0],
      slides = next.questions.map((entry, index) => {
        const current = questionSlides[index] ?? {
          ...structuredClone(base),
          id: crypto.randomUUID(),
          itemId: item.id,
        };
        const body = quizSlideText(entry);
        return {
          ...current,
          title: `Frage ${index + 1}`,
          body,
          order: index + 1,
          elements: current.elements.map((element, elementIndex) =>
            elementIndex === 0 && element.type === "text"
              ? {
                  ...element,
                  properties: {
                    ...element.properties,
                    text: body,
                    fontSize: entry.options.length > 4 ? 50 : 60,
                  },
                }
              : element,
          ),
        };
      });
    const preservedJoin = joinSlide
        ? {
            ...joinSlide,
            order: 0,
            elements: joinSlide.elements.map((element) =>
              element.name === "Quizname"
                ? {
                    ...element,
                    properties: { ...element.properties, text: next.title },
                  }
                : element.name === "Quizbeschreibung"
                  ? {
                      ...element,
                      properties: {
                        ...element.properties,
                        text: next.description || "Jetzt live mitmachen",
                      },
                    }
                  : element,
            ),
          }
        : undefined,
      answerText = quizAnswerText(next),
      preservedAnswer = answerSlide
        ? {
            ...answerSlide,
            order: slides.length + 1,
            body: answerText,
            elements: answerSlide.elements.map((element) =>
              element.name === "Antwortinhalt"
                ? {
                    ...element,
                    properties: { ...element.properties, text: answerText },
                  }
                : element,
            ),
          }
        : undefined;
    state.updateItem(item.id, {
      title: next.title,
      metadata: {
        ...item.metadata,
        quizId: next.id,
        quizType: next.quizType,
        participation: next.participation,
        quizDescription: next.description,
        questionCount: next.questions.length,
        quizDefinition: JSON.stringify(next),
      },
      slides: [
        ...(preservedJoin ? [preservedJoin] : []),
        ...slides,
        ...(preservedAnswer ? [preservedAnswer] : []),
      ],
    });
    const focused = slides[Math.min(focusIndex, slides.length - 1)];
    if (focused && !isJoinSelected && !isAnswerSelected)
      queueMicrotask(() =>
        usePresentation.getState().select(item.id, focused.id),
      );
  };
  const changeGeneral = (patch: Partial<QuizDefinition>) =>
    commit({ ...definition, ...patch });
  const changeQuestion = (patch: Partial<QuizQuestion>) => {
    if (!question) return;
    const questions = definition.questions.map((entry) =>
      entry.id === question.id ? { ...entry, ...patch } : entry,
    );
    commit({ ...definition, questions });
  };
  const addQuestion = () => {
    const first = crypto.randomUUID(),
      second = crypto.randomUUID(),
      next: QuizQuestion = {
        id: crypto.randomUUID(),
        type: definition.quizType === "poll" ? "poll" : "single",
        question: "Neue Frage",
        options: [
          { id: first, text: "Antwort 1" },
          { id: second, text: "Antwort 2" },
        ],
        correctOptionIds: definition.quizType === "quiz" ? [first] : [],
        durationSeconds: definition.defaultDurationSeconds || 30,
        points: 100,
        allowAnswerChange: false,
        holdTextAnswers: true,
        disabled: false,
      };
    commit(
      { ...definition, questions: [...definition.questions, next] },
      definition.questions.length,
    );
  };
  const moveQuestion = (from: number, to: number) => {
    if (
      !canEdit ||
      session ||
      from === to ||
      from < 0 ||
      to < 0 ||
      from >= definition.questions.length ||
      to >= definition.questions.length
    )
      return;
    const questions = [...definition.questions],
      [movedQuestion] = questions.splice(from, 1);
    questions.splice(to, 0, movedQuestion);
    const slides = [...questionSlides],
      [movedSlide] = slides.splice(from, 1);
    slides.splice(to, 0, movedSlide);
    const next = { ...definition, questions },
      answerText = quizAnswerText(next),
      nextAnswer = answerSlide
        ? {
            ...answerSlide,
            order: slides.length + 1,
            body: answerText,
            elements: answerSlide.elements.map((element) =>
              element.name === "Antwortinhalt"
                ? {
                    ...element,
                    properties: { ...element.properties, text: answerText },
                  }
                : element,
            ),
          }
        : undefined;
    state.updateItem(item.id, {
      metadata: { ...item.metadata, quizDefinition: JSON.stringify(next) },
      slides: [
        ...(joinSlide ? [{ ...joinSlide, order: 0 }] : []),
        ...slides.map((slide, index) => ({
          ...slide,
          title: `Frage ${index + 1}`,
          order: index + 1,
        })),
        ...(nextAnswer ? [nextAnswer] : []),
      ],
    });
    queueMicrotask(() =>
      usePresentation.getState().select(item.id, movedSlide.id),
    );
  };
  const removeQuestion = () => {
    if (!question || definition.questions.length <= 1) return;
    const index = definition.questions.findIndex(
      (entry) => entry.id === question.id,
    );
    commit(
      {
        ...definition,
        questions: definition.questions.filter(
          (entry) => entry.id !== question.id,
        ),
      },
      Math.max(0, index - 1),
    );
  };
  const setCorrect = (optionId: string, checked: boolean) => {
    if (!question || definition.quizType === "poll") return;
    changeQuestion({
      correctOptionIds:
        question.type === "multiple"
          ? checked
            ? [...new Set([...question.correctOptionIds, optionId])]
            : question.correctOptionIds.filter((id) => id !== optionId)
          : [optionId],
    });
  };
  const startSession = async (takeLive = false) => {
    setSessionBusy(true);
    setSessionError("");
    try {
      const created = await createLiveQuizSession(definition);
      setSession(created);
      setSessionId(created.id);
      if (takeLive && joinSlide) state.goLive(item.id, joinSlide.id);
    } catch (error) {
      setSessionError(
        error instanceof Error
          ? error.message
          : tx("Die LiveQuiz-Sitzung konnte nicht gestartet werden."),
      );
    } finally {
      setSessionBusy(false);
    }
  };
  useEffect(() => {
    if (
      !state.onAir ||
      state.selectedItemId !== item.id ||
      sessionBusy ||
      !definition.questions.length ||
      !joinSlide
    )
      return;
    if (session) {
      if (state.liveSlideId !== joinSlide.id)
        state.goLive(item.id, joinSlide.id);
      return;
    }
    if (!sessionId) void startSession(true);
  }, [
    state.onAir,
    state.selectedItemId,
    item.id,
    joinSlide?.id,
    session?.id,
    sessionId,
    sessionBusy,
  ]);
  const takeQuestionLive = async () => {
    if (!session || !question) return;
    setSessionBusy(true);
    setSessionError("");
    try {
      await openLiveQuizQuestion(session.id, question.id);
      const questionSlide = questionSlides[selectedIndex];
      if (state.onAir && questionSlide) state.goLive(item.id, questionSlide.id);
      const saved = usePreferences.getState().audioRouting,
        routing = {
          ...defaultAudioRouting,
          ...saved,
          soundEffects: {
            ...defaultAudioRouting.soundEffects,
            ...saved?.soundEffects,
          },
        };
      void playOperatorTone(
        usePreferences.getState().operatorSoundsEnabled,
        routing,
        "soundEffects",
        undefined,
        659.25,
        0.18,
      ).catch(() => {});
    } catch {
      setSessionError(tx("Die Frage konnte nicht live geschaltet werden."));
    } finally {
      setSessionBusy(false);
    }
  };
  const finishSession = async () => {
    if (!session) return;
    setSessionBusy(true);
    try {
      await endLiveQuizSession(session);
      setSession(null);
      setSessionId("");
      setAnswers([]);
    } finally {
      setSessionBusy(false);
    }
  };
  const showJoin = (targets: string[]) => {
    if (!session || !qr) return;
    window.dispatchEvent(
      new CustomEvent("gottesdienstregie:show-quiz-join", {
        detail: {
          id: `quiz-join-${session.id}`,
          type: "quizJoin",
          name: "Quizteilnahme",
          enabled: true,
          targets,
          text: definition.title,
          background: "#102029",
          imageUrl: qr,
          joinUrl: quizJoinUrl(session.code),
          joinCode: `${session.code.slice(0, 3)} ${session.code.slice(3)}`,
          order: 0,
        },
      }),
    );
  };
  const copyJoin = async () => {
    if (session) await navigator.clipboard.writeText(quizJoinUrl(session.code));
  };
  const activeAnswers = session?.activeQuestionId
      ? answers.filter(
          (answer) => answer.questionId === session.activeQuestionId,
        )
      : [],
    participants = new Set(answers.map((answer) => answer.participantId)).size;
  useEffect(() => {
    if (!session?.activeQuestionId || !answerSlideId) return;
    const current = usePresentation
        .getState()
        .items.find((entry) => entry.id === item.id),
      answer = current?.slides.find(
        (slide) =>
          slide.id === String(current.metadata.quizAnswerSlideId ?? ""),
      );
    if (!current || !answer) return;
    const text = liveQuizAnswerText(definition, session, activeAnswers),
      updated = {
        ...answer,
        body: text,
        elements: answer.elements.map((element) =>
          element.name === "Antwortinhalt"
            ? { ...element, properties: { ...element.properties, text } }
            : element,
        ),
      };
    usePresentation.getState().updateItem(current.id, {
      slides: current.slides.map((slide) =>
        slide.id === updated.id ? updated : slide,
      ),
    });
    if (usePresentation.getState().liveSlideId === updated.id)
      void window.desktop?.sendLiveSlide(updated);
  }, [session?.activeQuestionId, answers, answerSlideId]);
  return (
    <div className="quiz-context">
      <header>
        <div>
          <Icon name="quiz" />
          <input
            aria-label={tx("Quiztitel")}
            disabled={!canEdit || !!session}
            value={definition.title}
            onChange={(event) => changeGeneral({ title: event.target.value })}
          />
        </div>
        <span>
          {definition.questions.length}{" "}
          {definition.questions.length === 1 ? tx("Frage") : tx("Fragen")}
        </span>
      </header>
      {session ? (
        <section className="quiz-live-session">
          <div className="quiz-session-code">
            <span>{tx("TEILNAHMECODE")}</span>
            <strong>
              {session.code.slice(0, 3)} {session.code.slice(3)}
            </strong>
            <small>{quizJoinUrl(session.code)}</small>
            <div>
              <b>{participants}</b> {tx("Teilnehmer ·")} <b>{activeAnswers.length}</b>{" "}{tx("Antworten")}{activeAnswers.some((answer) => answer.held) && (
                <>
                  {" "}
                  ·{" "}
                  <b>
                    {activeAnswers.filter((answer) => answer.held).length}
                  </b>{" "}{tx("zurückgehalten")}</>
              )}
            </div>
          </div>
          {qr && (
            <img src={qr} alt={tx("QR-Code für Teilnahmecode {value1}",{value1:String(session.code)})} />
          )}
          <div className="quiz-session-actions">
            <button
              disabled={!state.onAir || !qr}
              title={!state.onAir ? tx("Zuerst ON AIR starten") : ""}
              onClick={() => showJoin(["main"])}
            >
              <Icon name="present_to_all" /> {tx("AUF MAIN ANZEIGEN")}</button>
            <button
              disabled={!state.onAir || !qr}
              title={!state.onAir ? tx("Zuerst ON AIR starten") : ""}
              onClick={() => showJoin(["main", "stage", "livestream", "lobby"])}
            >
              <Icon name="connected_tv" /> {tx("AUF AUSGÄNGEN ANZEIGEN")}</button>
            <button disabled={!qr} onClick={() => void copyJoin()}>
              <Icon name="content_copy" /> {tx("LINK KOPIEREN")}</button>
            <button
              disabled={sessionBusy || !question}
              onClick={takeQuestionLive}
            >
              <Icon name="podcasts" /> {tx("AKTUELLE FRAGE STARTEN")}</button>
            <button
              disabled={sessionBusy || session.status === "lobby"}
              onClick={() => void returnLiveQuizToLobby(session.id)}
            >
              <Icon name="pause" /> {tx("ANTWORTEN SCHLIESSEN")}</button>
            <button
              className="danger"
              disabled={sessionBusy}
              onClick={finishSession}
            >
              <Icon name="stop_circle" /> {tx("QUIZ BEENDEN")}</button>
          </div>
        </section>
      ) : null}
      {sessionError && <p className="quiz-session-error">{tx(sessionError)}</p>}
      <div className="quiz-general">
        <label>{tx("Typ")}<select
            disabled={!canEdit || !!session}
            value={definition.quizType}
            onChange={(event) =>
              changeGeneral({
                quizType: event.target.value as QuizDefinition["quizType"],
              })
            }
          >
            <option value="quiz">{tx("Quiz")}</option>
            <option value="poll">{tx("Umfrage")}</option>
          </select>
        </label>
        <label>{tx("Teilnahme")}<select
            disabled={!canEdit || !!session}
            value={definition.participation}
            onChange={(event) =>
              changeGeneral({
                participation: event.target
                  .value as QuizDefinition["participation"],
              })
            }
          >
            <option value="anonymous">{tx("Anonym")}</option>
            <option value="name">{tx("Mit Name")}</option>
          </select>
        </label>
        <label>{tx("Beschreibung")}<input
            disabled={!canEdit || !!session}
            value={definition.description}
            onChange={(event) =>
              changeGeneral({ description: event.target.value })
            }
          />
        </label>
      </div>
      <div className="quiz-question-tabs">
        {joinSlide && (
          <button
            className={isJoinSelected ? "active" : ""}
            onClick={() => state.select(item.id, joinSlide.id)}
          >
            <Icon name="qr_code_2" /> {tx("Teilnahme")}</button>
        )}
        {definition.questions.map((entry, index) => (
          <button
            key={entry.id}
            draggable={canEdit && !session}
            className={`${!isJoinSelected && !isAnswerSelected && index === selectedIndex ? "active" : ""} quiz-drag-tab`}
            onDragStart={(event) => {
              event.dataTransfer.effectAllowed = "move";
              event.dataTransfer.setData(
                "text/quiz-question-index",
                String(index),
              );
            }}
            onDragOver={(event) => {
              if (canEdit && !session) event.preventDefault();
            }}
            onDrop={(event) => {
              event.preventDefault();
              moveQuestion(
                Number(event.dataTransfer.getData("text/quiz-question-index")),
                index,
              );
            }}
            onClick={() => state.select(item.id, questionSlides[index]?.id)}
          >
            <Icon name="drag_indicator" /> {tx("Frage")} {index + 1}
          </button>
        ))}
        <button
          title={tx("Frage hinzufügen")}
          disabled={!canEdit || !!session}
          onClick={addQuestion}
        >
          <Icon name="add" />
        </button>
        {answerSlide && (
          <button
            className={isAnswerSelected ? "active" : ""}
            onClick={() => state.select(item.id, answerSlide.id)}
          >
            <Icon name="fact_check" /> {tx("Antworten")}</button>
        )}
      </div>
      {isJoinSelected ? (
        <div className="quiz-join-editor">
          <Icon name="qr_code_2" />
          <b>{tx("Teilnahmefolie")}</b>
          <p>{tx("Diese echte erste Folie zeigt Quizname, Beschreibung, Link, Teilnahmecode und QR-Code. Klicke die Elemente auf der Folie an, um sie frei zu verschieben, zu skalieren und zu gestalten.")}</p>
          <small>{tx("Vor dem Start erscheint ein deutlich erkennbarer Vorschaucode. ON AIR ersetzt ihn automatisch durch den echten Code.")}</small>
        </div>
      ) : isAnswerSelected ? (
        <div className="quiz-join-editor">
          <Icon name="fact_check" />
          <b>{tx("Antwortenfolie")}</b>
          <p>{tx("Diese echte Abschlussfolie fasst richtige Antworten beziehungsweise Live-Ergebnisse zusammen. Alle Elemente lassen sich auf der Folie frei positionieren und gestalten.")}</p>
          <small>{tx("Änderungen an Fragen und richtigen Lösungen werden automatisch übernommen.")}</small>
        </div>
      ) : question ? (
        <div className="quiz-question-editor">
          <label>{tx("Fragetyp")}<select
              disabled={!canEdit || !!session}
              value={question.type}
              onChange={(event) =>
                changeQuestion({
                  type: event.target.value as QuizQuestion["type"],
                  correctOptionIds:
                    event.target.value === "poll" ||
                    event.target.value === "text"
                      ? []
                      : question.correctOptionIds,
                })
              }
            >
              <option value="single">{tx("Single Choice")}</option>
              <option value="multiple">{tx("Multiple Choice")}</option>
              <option value="trueFalse">{tx("Richtig / Falsch")}</option>
              <option value="yesNo">{tx("Ja / Nein")}</option>
              <option value="poll">{tx("Umfrage")}</option>
              <option value="text">{tx("Freitext")}</option>
              <option value="scale">{tx("Skala")}</option>
            </select>
          </label>
          <label>{tx("Frage")}<textarea
              disabled={!canEdit || !!session}
              value={question.question}
              onChange={(event) =>
                changeQuestion({ question: event.target.value })
              }
            />
          </label>
          <div className="quiz-options">
            <b>{tx("Antworten")}</b>
            {question.options.map((option, index) => (
              <div key={option.id}>
                <input
                  aria-label={tx("Antwort {value1} ist richtig",{value1:String((index+1))})}
                  disabled={
                    !canEdit ||
                    !!session ||
                    definition.quizType === "poll" ||
                    question.type === "poll" ||
                    question.type === "text"
                  }
                  type={question.type === "multiple" ? "checkbox" : "radio"}
                  name={`correct-${question.id}`}
                  checked={question.correctOptionIds.includes(option.id)}
                  onChange={(event) =>
                    setCorrect(option.id, event.target.checked)
                  }
                />
                <input
                  aria-label={tx("Antwort {value1}",{value1:String((index+1))})}
                  disabled={!canEdit || !!session}
                  value={option.text}
                  onChange={(event) =>
                    changeQuestion({
                      options: question.options.map((entry) =>
                        entry.id === option.id
                          ? { ...entry, text: event.target.value }
                          : entry,
                      ),
                    })
                  }
                />
                <button
                  title={tx("Antwort entfernen")}
                  disabled={
                    !canEdit || !!session || question.options.length <= 2
                  }
                  onClick={() =>
                    changeQuestion({
                      options: question.options.filter(
                        (entry) => entry.id !== option.id,
                      ),
                      correctOptionIds: question.correctOptionIds.filter(
                        (id) => id !== option.id,
                      ),
                    })
                  }
                >
                  <Icon name="close" />
                </button>
              </div>
            ))}
            <button
              disabled={
                !canEdit ||
                !!session ||
                question.options.length >= 8 ||
                question.type === "text"
              }
              onClick={() =>
                changeQuestion({
                  options: [
                    ...question.options,
                    {
                      id: crypto.randomUUID(),
                      text: `Antwort ${question.options.length + 1}`,
                    },
                  ],
                })
              }
            >
              <Icon name="add" /> {tx("ANTWORT HINZUFÜGEN")}</button>
          </div>
          <div className="quiz-question-settings">
            <label>{tx("Zeitlimit")}<input
                type="number"
                min="5"
                max="300"
                disabled={!canEdit || !!session}
                value={question.durationSeconds}
                onChange={(event) =>
                  changeQuestion({
                    durationSeconds: Number(event.target.value),
                  })
                }
              />
              <span>{tx("Sekunden")}</span>
            </label>
            <label>{tx("Punkte")}<input
                type="number"
                min="0"
                max="10000"
                disabled={
                  !canEdit || !!session || definition.quizType === "poll"
                }
                value={question.points}
                onChange={(event) =>
                  changeQuestion({ points: Number(event.target.value) })
                }
              />
            </label>
            <label>
              <input
                type="checkbox"
                disabled={!canEdit || !!session}
                checked={question.allowAnswerChange}
                onChange={(event) =>
                  changeQuestion({ allowAnswerChange: event.target.checked })
                }
              />{" "}{tx("Antwort darf geändert werden")}</label>
            {question.type === "text" && (
              <label>
                <input
                  type="checkbox"
                  disabled={!canEdit || !!session}
                  checked={question.holdTextAnswers !== false}
                  onChange={(event) =>
                    changeQuestion({ holdTextAnswers: event.target.checked })
                  }
                />{" "}{tx("Freitextantworten bis zur Freigabe zurückhalten")}</label>
            )}
            <button
              className="quiz-delete"
              disabled={
                !canEdit || !!session || definition.questions.length <= 1
              }
              onClick={removeQuestion}
            >
              <Icon name="delete" /> {tx("FRAGE LÖSCHEN")}</button>
          </div>
        </div>
      ) : (
        <div className="quiz-empty">
          <Icon name="quiz" />
          <p>{tx("Noch keine Frage vorhanden.")}</p>
          <button disabled={!canEdit || !!session} onClick={addQuestion}>{tx("ERSTE FRAGE HINZUFÜGEN")}</button>
        </div>
      )}
      <footer>
        <Icon name="info" />
        <span>
          {session
            ? tx("Die Quizdefinition ist während der laufenden Sitzung gesperrt, damit alle Teilnehmer dieselben Fragen sehen.")
            : tx("Beim Wechsel zu diesem Quiz während ON AIR wird die Sitzung gestartet und zuerst die Teilnahmefolie live angezeigt. Zurückgehaltene Freitextantworten erscheinen nicht auf MAIN.")}
        </span>
      </footer>
    </div>
  );
}

function PreviewStack({
  item,
  slide,
  previewToken,
  canEdit,
}: {
  item: ServiceItem;
  slide: Slide;
  previewToken: number;
  canEdit: boolean;
}) {
  const {tx}=useI18n();
  const [scrollPreview, setScrollPreview] = useState(false),
    [scrollStep, setScrollStep] = useState(0);
  const [draft, setDraft] = useState<{
    id: string;
    patch: Partial<Slide["elements"][number]>;
  } | null>(null);
  const pendingDraft = useRef<typeof draft>(null),
    drawFrame = useRef(0);
  const state = usePresentation(),
    preferences = usePreferences(),
    frame = useRef<HTMLDivElement>(null),
    drag = useRef<{
      id: string;
      slideId: string;
      itemId: string;
      pointerId: number;
      mode: "move" | "resize";
      pointerX: number;
      pointerY: number;
      x: number;
      y: number;
      width: number;
      height: number;
    } | null>(null),
    guideClass = `${state.smartGuides ? "guide-smart " : ""}${state.marginGuides ? "guide-margins " : ""}${state.ruleOfThirds ? "guide-thirds" : ""}`;
  useEffect(() => {
    const move = (event: PointerEvent) => {
        const active = drag.current,
          rect = frame.current?.getBoundingClientRect();
        if (!active || !rect || event.pointerId !== active.pointerId) return;
        const dx = ((event.clientX - active.pointerX) / rect.width) * 1920,
          dy = ((event.clientY - active.pointerY) / rect.height) * 1080;
        const raw =
          active.mode === "move"
            ? {
                x: Math.max(0, Math.min(1920 - active.width, active.x + dx)),
                y: Math.max(0, Math.min(1080 - active.height, active.y + dy)),
                width: active.width,
                height: active.height,
              }
            : {
                x: active.x,
                y: active.y,
                width: Math.max(
                  32,
                  Math.min(1920 - active.x, active.width + dx),
                ),
                height: Math.max(
                  24,
                  Math.min(1080 - active.y, active.height + dy),
                ),
              };
        const adjusted =
          active.mode === "move"
            ? snapPosition(raw, {
                grid: preferences.canvasGridSize,
                enabled: preferences.canvasSnapEnabled,
                guides: preferences.canvasSnapGuides,
                bounds: { width: 1920, height: 1080 },
              })
            : snapRect(raw, {
                grid: preferences.canvasGridSize,
                enabled: preferences.canvasSnapEnabled,
                bounds: { width: 1920, height: 1080 },
              });
        const patch: Partial<Slide["elements"][number]> =
          active.mode === "move"
            ? { x: adjusted.x, y: adjusted.y }
            : {
                x: adjusted.x,
                y: adjusted.y,
                width: Math.max(32, adjusted.width),
                height: Math.max(24, adjusted.height),
              };
        pendingDraft.current = { id: active.id, patch };
        if (!drawFrame.current)
          drawFrame.current = requestAnimationFrame(() => {
            drawFrame.current = 0;
            setDraft(pendingDraft.current);
          });
      },
      cancel = () => {
        cancelAnimationFrame(drawFrame.current);
        drawFrame.current = 0;
        pendingDraft.current = null;
        setDraft(null);
        drag.current = null;
      },
      end = (event: PointerEvent) => {
        const active = drag.current,
          final = pendingDraft.current,
          current = usePresentation.getState();
        if (!active || event.pointerId !== active.pointerId) return;
        if (
          final &&
          current.selectedItemId === active.itemId &&
          current.selectedSlideId === active.slideId
        )
          current.updateElement(final.id, final.patch);
        cancel();
      };
    addEventListener("pointermove", move);
    addEventListener("pointerup", end);
    addEventListener("pointercancel", cancel);
    addEventListener("blur", cancel);
    return () => {
      cancelAnimationFrame(drawFrame.current);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", end);
      removeEventListener("pointercancel", cancel);
      removeEventListener("blur", cancel);
    };
  }, [
    preferences.canvasGridSize,
    preferences.canvasSnapEnabled,
    preferences.canvasSnapGuides,
  ]);
  const begin = (
    event: React.PointerEvent,
    element: Slide["elements"][number],
    mode: "move" | "resize",
  ) => {
    if (!canEdit || element.locked || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    state.selectElements([element.id]);
    drag.current = {
      id: element.id,
      slideId: slide.id,
      itemId: item.id,
      pointerId: event.pointerId,
      mode,
      pointerX: event.clientX,
      pointerY: event.clientY,
      x: element.x,
      y: element.y,
      width: element.width,
      height: element.height,
    };
  };
  const scrollPacket = lyricPacket(
    item,
    {
      ...slide,
      transitionOverride: resolveTransition(
        slide,
        item,
        "operator",
        state.transitionDefault,
      ),
    },
    state.lyricScrolling,
  );
  const canvasSlide = draft
    ? {
        ...slide,
        elements: slide.elements.map((element) =>
          element.id === draft.id ? { ...element, ...draft.patch } : element,
        ),
      }
    : slide;
  useEffect(() => {
    setScrollStep(0);
  }, [slide.id, item.id]);
  useEffect(() => {
    setScrollPreview(false);
  }, [item.id]);
  const demoSlide =
    scrollPacket?.slides[
      Math.min(
        scrollPacket.slides.length - 1,
        scrollPacket.slides.findIndex((page) => page.id === slide.id) +
          scrollStep,
      )
    ];
  const demoPacket = demoSlide
    ? lyricPacket(
        item,
        {
          ...demoSlide,
          transitionOverride: resolveTransition(
            demoSlide,
            item,
            "operator",
            state.transitionDefault,
          ),
        },
        state.lyricScrolling,
      )
    : undefined;
  return (
    <div className="production-preview-scroll transition-preview-host">
      {scrollPacket && (
        <div>
          <button
            onClick={() => {
              setScrollPreview(!scrollPreview);
              setScrollStep(0);
            }}
          >{tx("↕ Lyric Scrolling ·")}{" "}
            {scrollPreview ? tx("VORSCHAU BEENDEN") : tx("VORSCHAU")}
          </button>
          {scrollPreview && (
            <>
              <button
                onClick={() => setScrollStep((value) => Math.max(0, value - 1))}
              >{tx("ZURÜCK")}</button>
              <button
                onClick={() =>
                  setScrollStep((value) =>
                    Math.min(item.slides.length - 1, value + 1),
                  )
                }
              >{tx("WEITER")}</button>
            </>
          )}
        </div>
      )}
      <div
        ref={frame}
        tabIndex={0}
        className={`production-slide ${guideClass} active ${slide.id === state.liveSlideId ? "live" : ""}`}
        onPointerDown={() => state.selectElements([])}
        onKeyDown={(event) => {
          if (
            !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(
              event.key,
            ) ||
            !state.selectedElementIds.length ||
            !canEdit
          )
            return;
          event.preventDefault();
          state.nudgeSelectedElements(event.key, event.shiftKey ? 10 : 1);
        }}
      >
        {scrollPreview && demoPacket ? (
          <LyricScrollRenderer packet={demoPacket} />
        ) : (
          <TransitionStage
            slide={canvasSlide}
            transition={resolveTransition(
              slide,
              item,
              "operator",
              state.transitionDefault,
            )}
            role="operator"
            previewToken={previewToken}
          />
        )}
        {(!(scrollPreview && demoPacket) ? canvasSlide.elements : [])
          .filter((element) => element.visible)
          .map((element) => {
            const active = state.selectedElementIds.includes(element.id);
            return (
              <div
                key={element.id}
                className={`production-element-hit ${active ? "selected" : ""} ${element.locked ? "locked" : ""}`}
                style={{
                  left: `${(element.x / 1920) * 100}%`,
                  top: `${(element.y / 1080) * 100}%`,
                  width: `${(element.width / 1920) * 100}%`,
                  height: `${(element.height / 1080) * 100}%`,
                  transform: `rotate(${element.rotation}deg)`,
                  zIndex: 120 + element.zIndex,
                }}
                onPointerDown={(event) => begin(event, element, "move")}
              >
                {active && canEdit && !element.locked && (
                  <i
                    className="production-resize-handle"
                    title={tx("Zum Ändern der Größe ziehen")}
                    onPointerDown={(event) => begin(event, element, "resize")}
                  />
                )}
              </div>
            );
          })}
        <span>{slide.title}</span>
        {slide.id === state.liveSlideId && <i />}
      </div>
    </div>
  );
}

const PreviewSlideCard = memo(function PreviewSlideCard({
  item,
  slide,
  index,
}: {
  item: ServiceItem;
  slide: Slide;
  index: number;
}) {
 const {tx}=useI18n();
  const selected=usePresentation(state=>slide.id===state.previewSlideId&&item.id===state.previewItemId);
  const live=usePresentation(state=>state.onAir&&slide.id===state.liveSlideId&&item.id===state.liveItemId);
  const transitionDefault=usePresentation(state=>state.transitionDefault);
  const selectPreview=usePresentation(state=>state.selectPreview);
  const transition=resolveTransition(slide,item,"operator",transitionDefault);
  const rendered=previewSlide(slide);
  return (
    <button
      data-preview-slide={slide.id}
      aria-label={tx("{value1}, Folie {value2}",{value1:String(item.title),value2:String((index+1))})}
      aria-pressed={selected}
      aria-current={live ? "true" : undefined}
      title={(""+String((slide.title||tx("Folie {value1}",{value1:String((index+1))})))+""+String((slide.transitionOverride?(" · "+String(tx(transitionLabels[transition.type]))+" · "+String((transition.durationMs / 1000).toFixed(1))+" s"):""))+"")}
      className={`preview-slide-card ${selected ? "active" : ""} ${live ? "live" : ""}`}
      onClick={() => selectPreview(item.id, slide.id)}
    >
      <div className="preview-slide-image">{item.metadata.importMode==='original'?<PowerPointStaticPreview sourceHash={String(item.metadata.powerPointSourceHash)} slideId={slide.sourceSlideId}/>:<SlideRenderer slide={rendered} mode="thumbnail" />}
      <span className="preview-slide-number">{index + 1}</span>
      {live&&<b className="slide-live-badge">LIVE</b>}
      {slide.transitionOverride && (
        <i className="preview-transition-icon">
          <Icon name="animation" />
        </i>
      )}
      </div><span className="preview-slide-caption">{(slide.title?.trim()||tx("Folie {value1}",{value1:String((index+1))}))}</span>
    </button>
  );
});

function PreviewCenter({
  activeQuick,
}: {
  activeQuick: QuickScreenConfig | null;
}) {
  const liveViewRevision=useLiveViewRevision();
  const {tx}=useI18n();
  const showTitles=usePreviewOptions(s=>s.showTitles);
  const output = useLiveOutputPreview(s=>s.slide);
  const banner=useAnnouncementBanner(s=>s.banner);
  const weatherWarnings=useWeatherWarnings(s=>s.state);
  const weatherWarningShown=useSyncExternalStore(subscribeWeatherWarningPresent,weatherWarningPresent);
  const serviceDelay=useServiceDelay(state=>state.state);
  const state = usePresentation(),
    root = useRef<HTMLDivElement>(null),
    deadline = useRef(0),
    previewItem =
      state.items.find((entry) => entry.id === state.previewItemId) ??
      state.items[0],
    liveItem = state.items.find((entry) => entry.id === state.liveItemId),
    item =
      state.previewLayout === "single" && state.onAir
        ? (liveItem ?? previewItem)
        : previewItem,
    activeSlideId =
      state.previewLayout === "single" && state.onAir
        ? state.liveSlideId
        : state.previewSlideId,
    slide =
      item?.slides.find((entry) => entry.id === activeSlideId) ??
      item?.slides[0],
    all = state.items
      .filter((entry) => entry.enabled && !entry.disabled)
      .flatMap((entry) =>
        entry.slides
          .filter((current) => current.enabled)
          .map((current) => ({ item: entry, slide: current })),
      ),
    currentIndex = all.findIndex(
      (entry) => entry.item.id === item?.id && entry.slide.id === slide?.id,
    ),
    timedSeconds =
      slide?.timing?.durationSeconds ??
      (item?.timing.autoAdvance ? item.timing.slideDurationSeconds : 0),
    [pausedSlideId, setPausedSlideId] = useState(""),
    [remaining, setRemaining] = useState(0),
    livePaused = state.liveTimerPausedSlideId === slide?.id;
  useEffect(() => {
    root.current
      ?.querySelector(
        `[data-preview-slide="${CSS.escape(state.previewSlideId)}"]`,
      )
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [state.previewSlideId]);
  const liveProgress = useLiveSlideProgress();
  const move = (delta: number) => {
    if (state.onAir && state.previewLayout === "single") {
      if (delta > 0) state.nextLive();
      else state.previousLive();
      return;
    }
    const index = all.findIndex(
        (entry) => entry.slide.id === state.previewSlideId,
      ),
      next = all[Math.max(0, Math.min(all.length - 1, index + delta))];
    if (next) state.selectPreview(next.item.id, next.slide.id);
  };
  useEffect(() => {
    if (state.previewLayout !== "single") return;
    const key = (event: KeyboardEvent) => {
      if (!shouldHandlePreviewArrow(event.key, event.target)) return;
      event.preventDefault();
      move(event.key === "ArrowRight" ? 1 : -1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [
    state.previewLayout,
    state.onAir,
    state.previewSlideId,
    state.liveSlideId,
    all.length,
  ]);
  useEffect(() => {
    setPausedSlideId("");
    setRemaining(timedSeconds);
    deadline.current = Date.now() + timedSeconds * 1000;
  }, [slide?.id, timedSeconds]);
  useEffect(() => {
    if (
      state.previewLayout !== "single" ||
      !slide ||
      timedSeconds <= 0 ||
      pausedSlideId === slide.id ||
      livePaused
    )
      return;
    const tick = () => {
      const next = Math.max(0, (deadline.current - Date.now()) / 1000);
      setRemaining(next);
      if (!state.onAir && next <= 0) {
        if (currentIndex >= 0 && currentIndex < all.length - 1) move(1);
        else setPausedSlideId(slide.id);
      }
    };
    tick();
    const timer = window.setInterval(tick, 200);
    return () => window.clearInterval(timer);
  }, [
    state.previewLayout,
    state.onAir,
    slide?.id,
    timedSeconds,
    pausedSlideId,
    livePaused,
    currentIndex,
    all.length,
  ]);
  if (!item || !slide)
    return (
      <div className="preview-empty">
        <Icon name="slideshow" />
        <b>{tx("NOCH KEINE ELEMENTE")}</b>
        <span>{tx("Füge den ersten Inhalt zum Ablauf hinzu.")}</span>
        <button
          onClick={() =>
            state.addItem("content", {
              title: "Neuer Inhalt",
              section: "",
              body: "",
            })
          }
        >
          <Icon name="add" /> {tx("Element hinzufügen")}</button>
      </div>
    );
  if (state.previewLayout === "single")
    return (
      <div
        className="production-single"
        key={liveViewRevision} ref={root}
        tabIndex={0}
        aria-label={tx("MAIN-Liveansicht. Mit linker und rechter Pfeiltaste live weiterschalten.")}
      >
        <button
          className="preview-nav previous"
          disabled={currentIndex <= 0}
          title={tx("Vorherige MAIN-Folie")}
          onClick={() => move(-1)}
        >
          <Icon name="chevron_left" />
        </button>
        <div className="main-preview-with-title">
        <h2 className="single-preview-title">{(state.onAir&&output?output.title:slide.title)?.trim()||slideLabel(slide,item.slides.indexOf(slide),tx)}</h2>
        <div className="main-preview-surface">
          <OutputComposition serviceDelay={state.onAir?serviceDelay:null} hideServiceDelay={Boolean(activeQuick&&activeQuick.type!=='countdown')} sectionInfo={state.onAir&&(!activeQuick||activeQuick.type==="countdown")?output?.sectionInfo:undefined} weatherWarnings={state.onAir&&(!activeQuick||activeQuick.type==='countdown')?weatherWarnings:null} hideCountdown={Boolean(activeQuick)} serviceCountdownAtMs={state.onAir?output?._serviceCountdownAtMs:undefined} banner={state.onAir?banner:null} testOverlay={<TestModeWatermark role="main"/>}>
          {!state.onAir&&item.metadata.importMode==='original'?<PowerPointStaticPreview sourceHash={String(item.metadata.powerPointSourceHash)} slideId={slide.sourceSlideId}/>:state.onAir&&output?.lyricScroll?<LyricScrollRenderer packet={output.lyricScroll} live mirror/>:<TransitionStage
            slide={previewSlide(state.onAir&&output?output:slide)}
            transition={state.onAir&&output?output.transitionOverride??resolveTransition(output,undefined,'main'):resolveTransition(
              slide,
              item,
              "operator",
              state.transitionDefault,
            )}
            role={state.onAir?'main':'operator'}
            renderMode={state.onAir?'mirror':undefined}
          />}
          <QuickOverlay quick={activeQuick} staticPreview={!state.onAir} />
          {state.onAir&&!quickOverridesRoomNotice(activeQuick)&&output?.postProgramRoomNotice&&<PostProgramRoomNoticeView snapshot={output.postProgramRoomNotice}/>}
          {state.onAir&&<ScreenSharingMirror hidden={Boolean(activeQuick)}/>}
          </OutputComposition>
        </div>
        </div>
        <div className="preview-navigation-rail">
          {(liveProgress || (!state.onAir && timedSeconds > 0)) && (
            <button
              className={`preview-timer-ring ${pausedSlideId === slide.id || livePaused ? "held" : ""}`}
              aria-pressed={pausedSlideId === slide.id || livePaused}
              title={
                pausedSlideId === slide.id || livePaused
                  ? tx("Zeitsteuerung fortsetzen")
                  : tx("Folie dauerhaft anzeigen")
              }
              onClick={() => {
                const wasHeld = pausedSlideId === slide.id || livePaused;
                if (wasHeld) {
                  setRemaining(timedSeconds);
                  deadline.current = Date.now() + timedSeconds * 1000;
                }
                if (state.onAir)
                  state.setLiveTimerPaused(livePaused ? undefined : state.liveSlideId);
                else
                  setPausedSlideId((value) => nextTimerHold(value, slide.id));
              }}
            >
              <svg viewBox="0 0 40 40">
                <circle className="track" cx="20" cy="20" r="16" />
                <circle
                  className="progress"
                  cx="20"
                  cy="20"
                  r="16"
                  pathLength="1"
                  style={{
                    // ON AIR the ring follows the real auto-advance schedule, so it always matches the slide duration.
                    strokeDashoffset:
                      1 - (liveProgress ? liveProgress.fraction : timerProgress(remaining, timedSeconds)),
                  }}
                />
              </svg>
            </button>
          )}
          <button
            className="preview-nav next"
            disabled={state.onAir ? !canAdvanceLive(state) : currentIndex < 0 || currentIndex >= all.length - 1}
            title={tx("Nächste MAIN-Folie")}
            onClick={() => move(1)}
          >
            <Icon name="chevron_right" />
          </button>
        </div>
      </div>
    );
  return (
    <div
      className="production-grid"
      data-show-titles={showTitles}
      key={liveViewRevision} ref={root}
      tabIndex={0}
      style={{ "--grid-size": `${state.gridSize}px` } as CSSProperties}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight" || event.key === "ArrowDown") {
          event.preventDefault();
          move(1);
        }
        if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
          event.preventDefault();
          move(-1);
        }
      }}
    >
      {[...state.sections].sort((a,b)=>a.order-b.order).map((section) => {
        // The automatic weather warning only appears in the overview while a DWD warning is really active.
        const entries = state.items.filter(entry=>entry.sectionId===section.id&&(weatherWarningShown||!isWeatherWarningSystemItem(entry))).sort((a,b)=>a.order-b.order),
          duration = entries.reduce(
            (sum, entry) => sum + itemDurationSeconds(entry),
            0,
          );
        return (
          <section key={section.id} className={entries.length ? "" : "empty"}>
            <h2>
              <span>{operatorSectionTitle(section)}</span>
              <small>{formatDuration(duration)}</small>
            </h2>
            {entries.length ? (
              <div className="preview-section-items">{entries.map((entry) => isSermonRecordingMarker(entry) ? (
                // Sermon recording cue: a slim divider across the grid, not an empty slide card.
                <div key={entry.id} className={`preview-sermon-marker ${entry.type==="sermonRecordingStart"?"start":"end"}`} role="separator" data-preview-item={entry.id} aria-label={entry.type==="sermonRecordingStart"?tx("Predigt-Aufnahme beginnt"):tx("Predigt-Aufnahme endet")}>
                  <span className="preview-sermon-marker-line" aria-hidden="true"/>
                  <span className="preview-sermon-marker-label"><SermonCueIcon kind={entry.type==="sermonRecordingStart"?"start":"end"}/>{entry.type==="sermonRecordingStart"?tx("Predigt-Aufnahme beginnt"):tx("Predigt-Aufnahme endet")}</span>
                  <span className="preview-sermon-marker-line" aria-hidden="true"/>
                </div>
              ) : (
                <div
                  className="preview-item-group"
                  data-preview-item={entry.id}
                  data-multi-slide={entry.slides.length>1}
                  key={entry.id}
                >
                  <h3>
                    <span>{entry.title}</span>
                    <small>
                      {entry.slides.length}{" "}
                      {entry.slides.length === 1 ? tx("Folie") : tx("Folien")} ·{" "}
                      {formatDuration(itemDurationSeconds(entry))}
                      {entry.timing.repeat && (
                        <>
                          {" "}
                          · <Icon name="repeat" />
                        </>
                      )}
                    </small>
                  </h3>
                  <div className="preview-item-slides">
                    {[...entry.slides].sort((a,b)=>a.order-b.order).map((current, index) => (
                      <PreviewSlideCard
                        key={current.id}
                        item={entry}
                        slide={current}
                        index={index}
                      />
                    ))}
                  </div>
                </div>
              ))}</div>
            ) : (
              <p>{tx("Keine Elemente")}</p>
            )}
          </section>
        );
      })}
    </div>
  );
}

function QuickScreenThumb({ quick }: { quick: QuickScreenConfig }) {
  const shortcut = quickScreenShortcut(quick.type);
  return (
    <div
      className="quick-screen-thumb"
    >
      {quick.type==='fireAlarm'||quick.type==='amokAlarm'?<AlarmQuickScreen quick={quick} staticPreview/>:quick.id==='technical-issue'&&quick.type==='custom'?<TechnicalIssueScreen quick={quick} staticPreview/>:quick.type==='screenTest'?<ScreenTestPattern pattern={quick.testPattern}/>:quick.type === "logo" ? (
        <img
          src={quick.imageUrl || logoWhite}
          alt="Philippus Gemeinde Bielefeld e. V."
        />
      ) : quick.imageUrl ? (
        <img src={quick.imageUrl} alt="" />
      ) : (
        <>
          {quick.type === "noText" ? (
            <Icon name="text_fields_off" />
          ) : quick.type === "countdown" ? (
            <strong>{String(Math.floor((quick.duration??300)/60)).padStart(2,"0")}:{String((quick.duration??300)%60).padStart(2,"0")}</strong>
          ) : quick.type === "empty" || quick.type === "black" ? null : (
            <strong>{quick.text || quick.name}</strong>
          )}
        </>
      )}
      {shortcut && <kbd className="quick-screen-shortcut">{shortcut}</kbd>}
    </div>
  );
}

function PreviewRightSidebar({
  quickScreens,
  activeQuick,
  onQuick,
  loopForecast,
}: {
  loopForecast?:{revision:number;target:LiveTarget|undefined};
  quickScreens: QuickScreenConfig[];
  activeQuick: QuickScreenConfig | null;
  onQuick: (quick: QuickScreenConfig | null) => void;
}) {
  const {tx}=useI18n();
  const options=usePreviewOptions();
  const output = useLiveOutputPreview(s=>s.slide);
  const state = usePresentation(),
    [collapsed, setCollapsed] = useState(
      () =>
        localStorage.getItem("gottesdienstregie.preview.rightCollapsed") ===
        "true",
    ),
    liveItem = state.items.find((item) => item.id === state.liveItemId),
    live = liveItem?.slides.find((slide) => slide.id === state.liveSlideId),
    previewItem = state.items.find((item) => item.id === state.previewItemId),
    currentPreviewSlide = previewItem?.slides.find(
      (slide) => slide.id === state.previewSlideId,
    ),
    noTextAvailable = canHideSlideContent(live ?? currentPreviewSlide);
  const targets=state.items.filter(item=>item.enabled&&!item.disabled).flatMap(item=>item.slides.filter(slide=>slide.enabled).map(slide=>({item,slide})));
  const index=targets.findIndex(entry=>entry.slide.id===state.previewSlideId);
  const liveNext=state.onAir?(loopForecast?.revision===state.liveTransitionRevision?loopForecast.target:nextLiveTarget(state)):undefined;
  const next=state.onAir?targets.find(entry=>entry.item.id===liveNext?.itemId&&entry.slide.id===liveNext?.slideId):index>=0?targets[index+1]:undefined;
  const toggle = () =>
    setCollapsed((value) => {
      localStorage.setItem(
        "gottesdienstregie.preview.rightCollapsed",
        String(!value),
      );
      return !value;
    });
  if (collapsed)
    return (
      <aside className="preview-right collapsed">
        <button title={tx("Vorschauleiste einblenden")} onClick={toggle}>
          <Icon name="chevron_left" />
        </button>
      </aside>
    );
  return (
    <aside className="preview-right">
      <header>
        <b>MAIN</b>
        <button title={tx("MAIN-Leiste ausblenden")} onClick={toggle}>
          <Icon name="chevron_right" />
        </button>
      </header>
      {live ? (
        <MainLivePreview
          hideServiceDelay={Boolean(activeQuick&&activeQuick.type!=='countdown')}
          hideCountdown={Boolean(activeQuick)}
          suppressSectionInfo={Boolean(activeQuick&&activeQuick.type!=="countdown")}
          suppressWeatherWarnings={Boolean(activeQuick&&activeQuick.type!=='countdown')}
          title={(""+String(liveItem?.title)+" · "+String((live.title||tx("Live-Folie")))+"")}
        >
          {state.onAir&&output?.lyricScroll?<LyricScrollRenderer packet={output.lyricScroll} live mirror/>:<TransitionStage slide={previewSlide(state.onAir&&output?output:live)} transition={state.onAir&&output?output.transitionOverride??resolveTransition(output,undefined,'main'):resolveTransition(live,liveItem,'main',state.transitionDefault)} role="main" renderMode="mirror" />}
          <QuickOverlay quick={activeQuick} staticPreview={!state.onAir}/>
          {state.onAir&&output?.postProgramRoomNotice&&<PostProgramRoomNoticeView snapshot={output.postProgramRoomNotice}/>}
        </MainLivePreview>
      ) : (
        <section className="live-slide-panel">
          <h2>{tx("LIVE AUF MAIN")}</h2>
          <p>{tx("MAIN ist derzeit OFF AIR.")}</p>
        </section>
      )}
      {options.showNext&&next&&<section className="preview-next-card"><h2>{tx("Nächste Folie")}</h2><div className="preview-next-image">{next.item.metadata.importMode==='original'?<PowerPointStaticPreview sourceHash={String(next.item.metadata.powerPointSourceHash)} slideId={next.slide.sourceSlideId}/>:<SlideRenderer slide={previewSlide(next.slide)} mode="thumbnail"/>}</div>{options.showTitles&&<p>{next.slide.title||next.item.title}</p>}</section>}
      <section className="quick-screens-panel">
        <h2>{tx("MAIN-SCHNELLANZEIGEN")}</h2>
        <div>
          <SpecialAnnouncementsAction/>
          <RegieMessageAction/>
          {quickScreens
            .filter((quick) => quick.enabled)
            .sort((a, b) => a.order - b.order)
            .map((quick) => (
              <button
                key={quick.id}
                aria-pressed={activeQuick?.id === quick.id}
                className={activeQuick?.id === quick.id ? "active" : ""}
                disabled={quick.type === "noText" && !noTextAvailable}
                title={
                  quick.type === "noText" && !noTextAvailable
                    ? tx("Aktuell befinden sich keine ausblendbaren Inhalte auf der Folie.")
                    : `${operatorQuickScreenName(quick,tx)} ${state.onAir ? tx("sofort auf MAIN anzeigen") : tx("für MAIN vorbereiten")}`
                }
                onClick={() =>
                  quick.type === "noText" && !noTextAvailable
                    ? undefined
                    : onQuick(activeQuick?.id === quick.id ? null : quick)
                }
              >
                <QuickScreenThumb quick={quick} />
                <span>{operatorQuickScreenName(quick,tx)}</span>
              </button>
            ))}
        </div>
        {activeQuick && (
          <>
            {activeQuick.type === "bible" &&
              (activeQuick.pages?.length ?? 0) > 1 && (
                <div className="bible-page-controls">
                  <button
                    disabled={(activeQuick.pageIndex ?? 0) <= 0}
                    onClick={() =>
                      onQuick({
                        ...activeQuick,
                        pageIndex: Math.max(
                          0,
                          (activeQuick.pageIndex ?? 0) - 1,
                        ),
                      })
                    }
                  >
                    <Icon name="chevron_left" /> {tx("ZURÜCK")}</button>
                  <span>
                    {(activeQuick.pageIndex ?? 0) + 1}/
                    {activeQuick.pages!.length}
                  </span>
                  <button
                    disabled={
                      (activeQuick.pageIndex ?? 0) >=
                      activeQuick.pages!.length - 1
                    }
                    onClick={() =>
                      onQuick({
                        ...activeQuick,
                        pageIndex: Math.min(
                          activeQuick.pages!.length - 1,
                          (activeQuick.pageIndex ?? 0) + 1,
                        ),
                      })
                    }
                  >{tx("WEITER")} <Icon name="chevron_right" />
                  </button>
                </div>
              )}
            <button className="restore-last" onClick={() => onQuick(null)}>
              <Icon name="restore" /> {tx("MAIN-FOLIE WIEDERHERSTELLEN")}</button>
          </>
        )}
      </section>
    </aside>
  );
}

export function ProductionWorkspace({
  canEdit,
  quickScreens = [],
  activeQuick = null,
  onQuick = () => {},
  loopForecast,
}: {
  loopForecast?:{revision:number;target:LiveTarget|undefined};
  canEdit: boolean;
  quickScreens?: QuickScreenConfig[];
  activeQuick?: QuickScreenConfig | null;
  onQuick?: (quick: QuickScreenConfig | null) => void;
}) {
  const {t,tx}=useI18n();
  const state = usePresentation(),
    { item, slide } = selected(state),
    [transitionPreview, setTransitionPreview] = useState(0);
  if (state.mode === "preview")
    return (
      <section className="production-workspace preview-mode">
        <div className="preview-mode-toolbar">
          <div className="preview-layout-switch" role="group" aria-label={tx("Ansichtseinstellungen")}>
          <button type="button"
            className={state.previewLayout === "single" ? "active" : ""}
            aria-pressed={state.previewLayout === "single"}
            onClick={() => state.setPreviewLayout("single")}
          >{t("operatorSource_9f105fb77ef1260a")}</button>
          <button type="button"
            className={state.previewLayout === "grid" ? "active" : ""}
            aria-pressed={state.previewLayout === "grid"}
            onClick={() => state.setPreviewLayout("grid")}
          >{tx("Folienübersicht")}</button>
          </div>
        </div>
        <div className="preview-work-area">
          <PreviewCenter activeQuick={activeQuick} />
          <PreviewRightSidebar
            quickScreens={quickScreens}
            activeQuick={activeQuick}
            onQuick={onQuick}
            loopForecast={loopForecast}
          />
        </div>
      </section>
    );
  if (!item || !slide)
    return (
      <section className="production-workspace production-empty">{tx("Wähle ein Element im Ablauf aus.")}</section>
    );
  if(isPostProgramSystemItem(item))return <PostProgramNoticeOverview/>;
  return (
    <section className="production-workspace">
      <div className="context-editor">
        {item.itemCategory==="loop"&&(item.sectionId==="pre"||item.sectionId==="post")&&<label className="loop-round-setting">{t("loopRoundInterval")}<input type="number" min={1} max={999} step={1} disabled={!canEdit} defaultValue={loopRoundInterval(item)} key={item.id+":"+loopRoundInterval(item)} onChange={event=>{
          // Saved at once (also with the stepper arrows), not only when the field loses focus.
          const interval=Number(event.target.value);
          if(Number.isInteger(interval)&&interval>=1&&interval<=999&&interval!==loopRoundInterval(item))state.updateItem(item.id,{metadata:{...item.metadata,loopRoundInterval:interval}});
        }} onBlur={event=>{
          const interval=Number(event.target.value);
          if(!Number.isInteger(interval)||interval<1||interval>999){event.target.value=String(loopRoundInterval(item));return}
          if(interval!==loopRoundInterval(item))state.updateItem(item.id,{metadata:{...item.metadata,loopRoundInterval:interval}});
        }}/></label>}
        {item.metadata.importMode&&<PowerPointPlaybackPanel item={item} canEdit={canEdit}/>}
        {item.metadata.importMode==='original'?null:<>
        {item.type === "song" ? (
          <SongEditor item={item} canEdit={canEdit} />
        ) : item.type === "liveQuiz" ? (
          <>
            <QuizEditor item={item} canEdit={canEdit} />
            <QuizRewardsPanel item={item} canEdit={canEdit} />
          </>
        ) : (
          <ContentEditor item={item} slide={slide} canEdit={canEdit} />
        )}
        <TransitionControls
          item={item}
          slide={slide}
          canEdit={canEdit}
          onPreview={() => setTransitionPreview((value) => value + 1)}
        />
        <MidiCueEditor item={item} canEdit={canEdit}/>
        </>}
      </div>
      <div className="large-output-preview">
        {item.metadata.importMode==='original'?<PowerPointStaticPreview sourceHash={String(item.metadata.powerPointSourceHash)} slideId={slide.sourceSlideId}/>:<PreviewStack
          item={item}
          slide={slide}
          previewToken={transitionPreview}
          canEdit={canEdit}
        />}
      </div>
    </section>
  );
}

type ToolbarMenu = "guides" | "arrange" | "background" | null;
const palette = [
  "#000000",
  "#ffffff",
  "#3b4652",
  "#736f7b",
  "#d9534f",
  "#e6b94c",
  "#cddd42",
  "#69a83f",
  "#25a9c2",
  "#b595d5",
  "#e58b35",
  "#442d2d",
  "#1d3557",
  "#285943",
  "#6c3b75",
  "#8b5e34",
];

function GuidesMenu({ close }: { close: () => void }) {
  const {tx}=useI18n();
  const state = usePresentation(),
    preferences = usePreferences();
  const row = (
    key: "smartGuides" | "marginGuides" | "ruleOfThirds",
    label: string,
  ) => (
    <button onClick={() => state.setGuide(key, !state[key])}>
      <Icon name={state[key] ? "check_box" : "check_box_outline_blank"} />
      {label}
    </button>
  );
  return (
    <div className="toolbar-popover guides-menu" role="menu">
      {row("smartGuides", tx("Intelligente Hilfslinien"))}
      {row("marginGuides", tx("Rand-Hilfslinien"))}
      {row("ruleOfThirds", tx("Drittelraster"))}
      <label className="guide-setting">{tx("Rastergröße")}<select
          value={preferences.canvasGridSize}
          onChange={(event) =>
            preferences.setCanvasGridSize(Number(event.target.value))
          }
        >
          {[8, 16, 24, 32, 64].map((value) => (
            <option key={value} value={value}>
              {value}{tx("px")}</option>
          ))}
        </select>
      </label>
      <button
        onClick={() =>
          preferences.setCanvasSnapEnabled(!preferences.canvasSnapEnabled)
        }
      >
        <Icon
          name={
            preferences.canvasSnapEnabled
              ? "check_box"
              : "check_box_outline_blank"
          }
        />{" "}{tx("Am Raster einrasten")}</button>
      <button
        onClick={() =>
          preferences.setCanvasSnapGuides(!preferences.canvasSnapGuides)
        }
      >
        <Icon
          name={
            preferences.canvasSnapGuides
              ? "check_box"
              : "check_box_outline_blank"
          }
        />{" "}{tx("An Mitte und Rändern einrasten")}</button>
      <button className="menu-close" onClick={close}>
        <Icon name="close" /> {tx("Schließen")}</button>
    </div>
  );
}

function ArrangeMenu({ close }: { close: () => void }) {
  const {tx}=useI18n();
  const state = usePresentation(),
    { slide } = selected(state),
    [dragLayer, setDragLayer] = useState<string | null>(null),
    element =
      slide?.elements.find((entry) =>
        state.selectedElementIds.includes(entry.id),
      ) ?? slide?.elements[0];
  const selectedElements =
    slide?.elements.filter((entry) =>
      state.selectedElementIds.includes(entry.id),
    ) ?? [];
  const change = (patch: Parameters<typeof state.updateElement>[1]) =>
      element && state.updateElement(element.id, patch),
    align = (x?: number, y?: number) =>
      element &&
      change({
        x: x === undefined ? element.x : x,
        y: y === undefined ? element.y : y,
      });
  const layer = (front: boolean) =>
    element &&
    slide &&
    change({
      zIndex:
        (front
          ? Math.max(...slide.elements.map((entry) => entry.zIndex))
          : Math.min(...slide.elements.map((entry) => entry.zIndex))) +
        (front ? 1 : -1),
    });
  return (
    <div className="toolbar-popover arrange-menu" role="menu">
      <h4>{tx("EBENEN")}</h4>
      <div className="menu-grid">
        <button disabled={!element} onClick={() => layer(true)}>
          <Icon name="flip_to_front" />{tx("Ganz nach vorn")}</button>
        <button disabled={!element} onClick={() => layer(false)}>
          <Icon name="flip_to_back" />{tx("Ganz nach hinten")}</button>
      </div>
      <h4>{tx("MEHRFACHAUSWAHL")}</h4>
      <div className="menu-grid">
        <button
          disabled={selectedElements.length < 2}
          onClick={() => state.alignSelectedElements("left")}
        >
          <Icon name="align_horizontal_left" /> {tx("Links ausrichten")}</button>
        <button
          disabled={selectedElements.length < 2}
          onClick={() => state.alignSelectedElements("centerX")}
        >
          <Icon name="align_horizontal_center" /> {tx("Horizontal zentrieren")}</button>
        <button
          disabled={selectedElements.length < 2}
          onClick={() => state.alignSelectedElements("top")}
        >
          <Icon name="align_vertical_top" /> {tx("Oben ausrichten")}</button>
        <button
          disabled={selectedElements.length < 2}
          onClick={() => state.alignSelectedElements("centerY")}
        >
          <Icon name="align_vertical_center" /> {tx("Vertikal zentrieren")}</button>
        <button
          disabled={selectedElements.length < 3}
          onClick={() => state.distributeSelectedElements("horizontal")}
        >
          <Icon name="space_bar" /> {tx("Horizontal verteilen")}</button>
        <button
          disabled={selectedElements.length < 3}
          onClick={() => state.distributeSelectedElements("vertical")}
        >
          <Icon name="height" /> {tx("Vertikal verteilen")}</button>
      </div>
      <h4>{tx("EBENEN-PANEL")}</h4>
      <div className="layer-list">
        {[...(slide?.elements ?? [])]
          .sort((a, b) => b.zIndex - a.zIndex)
          .map((entry) => (
            <div
              key={entry.id}
              className={
                state.selectedElementIds.includes(entry.id) ? "active" : ""
              }
              draggable={!entry.locked}
              onDragStart={() => setDragLayer(entry.id)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                if (!dragLayer || !slide || dragLayer === entry.id) return;
                const ordered = [...slide.elements].sort(
                    (a, b) => a.zIndex - b.zIndex,
                  ),
                  from = ordered.findIndex((value) => value.id === dragLayer),
                  to = ordered.findIndex((value) => value.id === entry.id),
                  direction = to > from ? 1 : -1;
                for (let index = from; index !== to; index += direction)
                  state.moveElementLayer(dragLayer, direction);
                setDragLayer(null);
              }}
            >
              <button
                className="layer-name"
                onClick={() => state.selectElements([entry.id])}
              >
                <Icon name="drag_indicator" />
                {entry.name}
              </button>
              <button
                title={entry.visible ? tx("Ausblenden") : tx("Einblenden")}
                onClick={() => state.toggleElementVisible(entry.id)}
              >
                <Icon name={entry.visible ? "visibility" : "visibility_off"} />
              </button>
              <button
                title={entry.locked ? tx("Entsperren") : tx("Sperren")}
                onClick={() => state.toggleElementLocked(entry.id)}
              >
                <Icon name={entry.locked ? "lock" : "lock_open"} />
              </button>
            </div>
          ))}
      </div>
      <h4>{tx("AUSRICHTEN")}</h4>
      <div className="icon-grid">
        <button disabled={!element} title={tx("Links")} onClick={() => align(0)}>
          <Icon name="align_horizontal_left" />
        </button>
        <button
          disabled={!element}
          title={tx("Horizontal zentrieren")}
          onClick={() => element && align((1920 - element.width) / 2)}
        >
          <Icon name="align_horizontal_center" />
        </button>
        <button
          disabled={!element}
          title={tx("Rechts")}
          onClick={() => element && align(1920 - element.width)}
        >
          <Icon name="align_horizontal_right" />
        </button>
        <button
          disabled={!element}
          title={tx("Oben")}
          onClick={() => align(undefined, 0)}
        >
          <Icon name="align_vertical_top" />
        </button>
        <button
          disabled={!element}
          title={tx("Vertikal zentrieren")}
          onClick={() =>
            element && align(undefined, (1080 - element.height) / 2)
          }
        >
          <Icon name="align_vertical_center" />
        </button>
        <button
          disabled={!element}
          title={tx("Unten")}
          onClick={() => element && align(undefined, 1080 - element.height)}
        >
          <Icon name="align_vertical_bottom" />
        </button>
      </div>
      <h4>{tx("TRANSFORMIEREN")}</h4>
      <div className="menu-grid">
        <button
          disabled={!element}
          onClick={() =>
            element && change({ rotation: (element.rotation + 90) % 360 })
          }
        >
          <Icon name="rotate_right" />{tx("Drehen")}</button>
        <button
          disabled={!element}
          onClick={() =>
            element &&
            change({
              properties: {
                ...element.properties,
                flipX: element.properties.flipX !== true,
              },
            })
          }
        >
          <Icon name="flip" />{tx("Spiegeln")}</button>
        <button
          disabled={!element}
          onClick={() => element && state.toggleElementLocked(element.id)}
        >
          <Icon name={element?.locked ? "lock_open" : "lock"} />
          {element?.locked ? tx("Entsperren") : tx("Sperren")}
        </button>
      </div>
      <button className="menu-close" onClick={close}>
        <Icon name="close" /> {tx("Schließen")}</button>
    </div>
  );
}

function SongShortcutOrder({structure,canEdit,onApply}:{structure:SongStructure;canEdit:boolean;onApply:(order:string[])=>void}){
  const {tx}=useI18n(),current=structure.order.map(id=>sectionShortcut(structure,id)).join(' '),[draft,setDraft]=useState(current),[problem,setProblem]=useState('');
  useEffect(()=>{setDraft(current);setProblem('')},[current]);
  const apply=()=>{const result=orderFromShortcuts(structure,draft);if(result.unknown.length){setProblem(tx("Unbekannt: {value1}",{value1:result.unknown.join(', ')}));return}if(!result.order.length)return;setProblem('');onApply(result.order)};
  return <div className="song-shortcut-order">
    <label>{tx("Ablauf als Kürzel")}<input disabled={!canEdit} value={draft} spellCheck={false} onChange={event=>setDraft(event.target.value)} onKeyDown={event=>{if(event.key==="Enter")apply()}} placeholder="V1 C V2 C B C"/></label>
    <button type="button" disabled={!canEdit||draft.trim()===current} onClick={apply}>{tx("Übernehmen")}</button>
    <small>{tx("Abschnitte: {value1}",{value1:structure.sections.map(section=>`${sectionShortcut(structure,section.id)} = ${section.label}`).join(' · ')})}</small>
    {problem&&<small className="song-shortcut-problem" role="alert">{problem}</small>}
  </div>;
}

function BackgroundImageEditor({slide,update}:{slide:Slide;update:(patch:Partial<Slide>)=>void}){
  const {tx}=useI18n(),[check,setCheck]=useState<{ratio:number;suggest:number;light:boolean}|null|'failed'>(null);
  const text=slide.elements.find(element=>element.type==="text"&&element.visible!==false);
  const darken=Number(slide.backgroundDarken)||0;
  useEffect(()=>{setCheck(null)},[slide.backgroundImage,text?.id]);
  const run=async()=>{
    const box=text?{x:text.x,y:text.y,width:text.width,height:text.height}:{x:160,y:240,width:1600,height:600};
    const luminance=await sampleImageLuminance(String(slide.backgroundImage),box);if(luminance===null){setCheck('failed');return}
    const [r,g,b]=parseColor(String(text?.properties.color??"#ffffff")),textLum=relativeLuminance(r,g,b),light=textLum>0.4;
    setCheck({ratio:contrastWithDarken(textLum,luminance,light?darken:0),suggest:light?suggestedDarken(textLum,luminance):0,light});
  };
  return <fieldset className="background-image-editor">
    <legend>{tx("Bild bearbeiten")}</legend>
    <label>{tx("Zuschneiden (Zoom)")}<input type="range" min={100} max={300} step={5} value={slide.backgroundZoom??100} onChange={event=>update({backgroundZoom:Number(event.target.value)})}/><output>{slide.backgroundZoom??100} %</output></label>
    <label>{tx("Ausschnitt waagerecht")}<input type="range" min={-50} max={50} value={slide.backgroundOffsetX??0} onChange={event=>update({backgroundOffsetX:Number(event.target.value)})}/></label>
    <label>{tx("Ausschnitt senkrecht")}<input type="range" min={-50} max={50} value={slide.backgroundOffsetY??0} onChange={event=>update({backgroundOffsetY:Number(event.target.value)})}/></label>
    <label>{tx("Abdunkeln")}<input type="range" min={0} max={85} step={5} value={Math.round(darken*100)} onChange={event=>update({backgroundDarken:Number(event.target.value)/100})}/><output>{Math.round(darken*100)} %</output></label>
    <button type="button" onClick={()=>void run()}>{tx("Lesbarkeit prüfen")}</button>
    {check==='failed'&&<small>{tx("Das Bild konnte nicht geprüft werden.")}</small>}
    {check&&check!=='failed'&&<small className="contrast-result" data-ok={check.ratio>=4.5}>{check.ratio>=4.5?tx("Gut lesbar (Kontrast {value1}:1).",{value1:check.ratio.toFixed(1)}):check.light?tx("Schwer lesbar (Kontrast {value1}:1). Empfohlen: {value2} % abdunkeln.",{value1:check.ratio.toFixed(1),value2:Math.round(check.suggest*100)}):tx("Schwer lesbar (Kontrast {value1}:1). Nimm hellen Text oder ein helleres Bild.",{value1:check.ratio.toFixed(1)})}
      {check.ratio<4.5&&check.light&&<button type="button" onClick={()=>{update({backgroundDarken:check.suggest});setCheck(null)}}>{tx("Automatisch abdunkeln")}</button>}</small>}
    <button type="button" onClick={()=>update({backgroundZoom:undefined,backgroundOffsetX:undefined,backgroundOffsetY:undefined,backgroundDarken:undefined,backgroundBlur:0})}>{tx("Bearbeitung zurücksetzen")}</button>
  </fieldset>;
}

function BackgroundMenu({
  close,
  browse,
}: {
  close: () => void;
  browse: () => void;
}) {
  const {tx}=useI18n();
  const motionLabels:Record<MotionBackgroundId,string>={aurora:tx("Polarlicht"),dawn:tx("Morgenrot"),waves:tx("Wellen"),light:tx("Lichtstrahlen"),bokeh:tx("Lichtpunkte"),stars:tx("Sternenhimmel"),meadow:tx("Grün und Ruhe"),mono:tx("Schlicht dunkel")};
  const state = usePresentation(),
    { slide } = selected(state),
    [assets, setAssets] = useState<MediaAsset[]>([]),
    [libraryOpen, setLibraryOpen] = useState(false);
  useEffect(() => {
    void window.desktop?.media
      .list()
      .then((items) =>
        setAssets(items.filter((item) => item.kind === "image").slice(0, 10)),
      );
  }, []);
  if (!slide) return null;
  const update = (patch: Partial<Slide>) => state.updateSlide(patch),
    choose = (url: string) => update({ backgroundImage: url });
  const importImage = async () => {
    const imported = (await window.desktop?.media.import()) ?? [],
      image = imported.find((item) => item.kind === "image");
    if (image) choose(image.url);
  };
  return (
    <div className="toolbar-popover background-menu" role="menu">
      <button onClick={browse}>
        <Icon name="photo_library" />{tx("Medien durchsuchen")}</button>
      <button onClick={() => setLibraryOpen(true)}>
        <Icon name="church" />{tx("Medienbibliothek nach Kirchenjahr")}</button>
      {libraryOpen && <MediaLibraryDialog close={() => setLibraryOpen(false)} />}
      <button onClick={() => void importImage()}>
        <Icon name="upload" />{tx("IMPORTIEREN …")}</button>
      <h4>{tx("Bewegter Hintergrund")}</h4>
      <div className="motion-background-choices">
        <button className={!slide.motionBackground?"active":""} onClick={()=>update({motionBackground:undefined})}>{tx("Keiner")}</button>
        {MOTION_BACKGROUNDS.map(entry=><button key={entry.id} className={slide.motionBackground===entry.id?"active":""} onClick={()=>update({motionBackground:entry.id,backgroundImage:undefined})}>{motionLabels[entry.id]}</button>)}
      </div>
      {slide.motionBackground&&<button onClick={()=>{const item=state.items.find(entry=>entry.id===slide.itemId);if(item)state.updateItem(item.id,{slides:item.slides.map(entry=>({...entry,motionBackground:slide.motionBackground,backgroundImage:undefined}))})}}><Icon name="select_all" />{tx("Für alle Folien des Elements übernehmen")}</button>}
      <h4>{tx("Bild")}</h4>
      <div className="background-recents">
        {assets.length ? (
          assets.map((asset) => (
            <button
              key={asset.id}
              title={asset.name}
              onClick={() => choose(asset.url)}
            >
              <img src={asset.url} alt="" />
            </button>
          ))
        ) : (
          <small>{tx("Noch keine Bilder verwendet.")}</small>
        )}
      </div>
      <h4>{tx("FÜLLFARBE")}</h4>
      <div className="color-swatches">
        {palette.map((color) => (
          <button
            key={color}
            title={color}
            style={{ background: color }}
            className={slide.background === color ? "active" : ""}
            onClick={() => update({ background: color })}
          />
        ))}
      </div>
      <label className="blur-control">
        <span>{tx("Bild weichzeichnen")}</span>
        <input
          type="range"
          min="0"
          max="24"
          value={slide.backgroundBlur ?? 0}
          disabled={!slide.backgroundImage}
          onChange={(event) =>
            update({ backgroundBlur: Number(event.target.value) })
          }
        />
        <output>{slide.backgroundBlur ?? 0}{tx("px")}</output>
      </label>
      {slide.backgroundImage && <BackgroundImageEditor slide={slide} update={update} />}
      <h4>{tx("BILDPOSITION")}</h4>
      <button
        onClick={() =>
          update({
            backgroundRotation: ((slide.backgroundRotation ?? 0) + 90) % 360,
          })
        }
      >
        <Icon name="rotate_right" />{tx("Drehen")}</button>
      <strong>{tx("An Höhe anpassen")}</strong>
      <div className="position-grid">
        {(["left", "center", "right"] as const).map((value) => (
          <button
            key={value}
            className={
              slide.backgroundFit === "auto 100%" &&
              slide.backgroundPositionX === value
                ? "active"
                : ""
            }
            onClick={() =>
              update({ backgroundFit: "auto 100%", backgroundPositionX: value })
            }
          >
            {value === "left"
              ? tx("Links")
              : value === "right"
                ? tx("Rechts")
                : tx("Mitte")}
          </button>
        ))}
      </div>
      <strong>{tx("An Breite anpassen")}</strong>
      <div className="position-grid">
        {(["top", "center", "bottom"] as const).map((value) => (
          <button
            key={value}
            className={
              slide.backgroundFit === "100% auto" &&
              slide.backgroundPositionY === value
                ? "active"
                : ""
            }
            onClick={() =>
              update({ backgroundFit: "100% auto", backgroundPositionY: value })
            }
          >
            {value === "top" ? tx("Oben") : value === "bottom" ? tx("Unten") : tx("Mitte")}
          </button>
        ))}
      </div>
      <div className="fit-grid">
        <button
          className={slide.backgroundFit === "cover" ? "active" : ""}
          onClick={() => update({ backgroundFit: "cover" })}
        >{tx("Ausfüllen")}</button>
        <button
          className={slide.backgroundFit === "contain" ? "active" : ""}
          onClick={() => update({ backgroundFit: "contain" })}
        >{tx("Anpassen")}</button>
        <button
          className={slide.backgroundFit === "auto" ? "active" : ""}
          onClick={() => update({ backgroundFit: "auto" })}
        >{tx("Originalgröße")}</button>
      </div>
      <small className="scope-note">{tx("Gilt für: Nur diese Folie")}</small>
      <button className="menu-close" onClick={close}>
        <Icon name="close" /> {tx("Schließen")}</button>
    </div>
  );
}

export function FormatToolbar({
  openBackgroundMedia,
}: {
  openBackgroundMedia: () => void;
}) {
  const {tx,t}=useI18n();
  const state = usePresentation(),
    { slide } = selected(state),
    element =
      slide?.elements.find((entry) =>
        state.selectedElementIds.includes(entry.id),
      ) ?? slide?.elements.find((entry) => entry.type === "text"),
    [menu, setMenu] = useState<ToolbarMenu>(null),
    root = useRef<HTMLDivElement>(null);
  const update = (patch: Record<string, string | number | boolean>) =>
    element &&
    state.updateElement(element.id, {
      properties: { ...element.properties, ...patch },
    });
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
        if (event.key === "Escape" && menu) {
          event.stopImmediatePropagation();
          setMenu(null);
        }
      },
      outside = (event: PointerEvent) => {
        if (menu && !root.current?.contains(event.target as Node))
          setMenu(null);
      };
    addEventListener("keydown", key);
    addEventListener("pointerdown", outside);
    return () => {
      removeEventListener("keydown", key);
      removeEventListener("pointerdown", outside);
    };
  }, [menu]);
  const toggle = (value: Exclude<ToolbarMenu, null>) =>
    setMenu((current) => (current === value ? null : value));
  if (element?.type === "shape")
    return (
      <div className="format-toolbar shape-format-toolbar" ref={root}>
        <label>{t('shapeGalleryTitle')}<select
            aria-label={tx("Form")}
            value={String(element.properties.shapeKind ?? "rectangle")}
            onChange={(event) => update({ shapeKind: event.target.value })}
          >
            {[...new Set(shapeCatalog.map(shape=>shape.category))].map(category=><optgroup key={category} label={shapeCategoryLabel(category,t)}>
              {shapeCatalog.filter(shape=>shape.category===category).map(shape=><option key={shape.kind} value={shape.kind}>{shapeLabel(shape.kind,t)}</option>)}
            </optgroup>)}
          </select>
        </label>
        <label><input type="checkbox" checked={element.properties.fillEnabled===false} onChange={event=>update({fillEnabled:!event.target.checked,...(event.target.checked&&!Number(element.properties.strokeWidth)?{strokeWidth:2}:{})})}/>{t('shapeNoFill')}</label>
        {shapeByKind(String(element.properties.shapeKind)).category==='Rahmen'&&<label>{t('shapeFrameThickness')}<input type="number" aria-label={t('shapeFrameThickness')} min="1" max="24" step="1" value={frameThickness(String(element.properties.shapeKind),element.properties.frameThickness)} onChange={event=>update({frameThickness:frameThickness(String(element.properties.shapeKind),event.target.valueAsNumber)})}/></label>}
        {shapeByKind(String(element.properties.shapeKind)).dimension==='3d'&&<><label>{t('shapeDepth')}<input type="range" aria-label={t('shapeDepth')} min="0" max="30" value={Number(element.properties.shapeDepth??14)} onChange={event=>update({shapeDepth:Number(event.target.value)})}/></label><label>{t('shapeProjection')}<input type="range" aria-label={t('shapeProjection')} min="-180" max="180" value={Number(element.properties.shapeProjection??-35)} onChange={event=>update({shapeProjection:Number(event.target.value)})}/></label></>}
        <label>{tx("Füllung")}<ColorSelection key={element.id+'-fill'} label={tx('Füllung')} inputLabel={tx('FÜLLFARBE')} value={String(element.properties.fill??'#ffffff')} opacity={alpha(element.properties.fillOpacity)} mode={readPaint(element.properties).mode} end={readPaint(element.properties).end} angle={readPaint(element.properties).angle} allowGradient onChange={value=>update({fill:value.color,fillOpacity:value.opacity,fillMode:value.mode,fillGradientEnd:value.end,fillGradientAngle:value.angle})}/>
        </label>
        <label>{tx("Kontur")}<ColorSelection key={element.id+'-stroke'} label={tx('Kontur')} inputLabel={tx('Konturfarbe')} value={String(element.properties.stroke??'#000000')} opacity={alpha(element.properties.strokeOpacity)} onChange={value=>update({stroke:value.color,strokeOpacity:value.opacity})}/>
        </label>
        <label>{tx("Stärke")}<input
            aria-label={tx("Konturstärke")}
            type="number"
            min="0"
            max="40"
            value={Number(element.properties.strokeWidth ?? 0)}
            onChange={(event) =>
              update({ strokeWidth: Math.min(40,Math.max(0,event.target.valueAsNumber||0)) })
            }
          />
        </label>
        <label>{tx("X")}<input
            aria-label={tx("X-Position")}
            type="number"
            min="-1920"
            max="3840"
            value={Math.round(element.x)}
            onChange={(event) =>
              state.updateElement(element.id, { x: Number(event.target.value) })
            }
          />
        </label>
        <label>{tx("Y")}<input
            aria-label={tx("Y-Position")}
            type="number"
            min="-1080"
            max="2160"
            value={Math.round(element.y)}
            onChange={(event) =>
              state.updateElement(element.id, { y: Number(event.target.value) })
            }
          />
        </label>
        <label>{tx("Breite")}<input
            aria-label={tx("Breite")}
            type="number"
            min="1"
            max="3840"
            value={Math.round(element.width)}
            onChange={(event) =>
              state.updateElement(element.id, {
                width: Math.max(1, Number(event.target.value)),
              })
            }
          />
        </label>
        <label>{tx("Höhe")}<input
            aria-label={tx("Höhe")}
            type="number"
            min="1"
            max="2160"
            value={Math.round(element.height)}
            onChange={(event) =>
              state.updateElement(element.id, {
                height: Math.max(1, Number(event.target.value)),
              })
            }
          />
        </label>
        <label>{tx("Drehung")}<input
            aria-label={tx("Drehung")}
            type="number"
            min="-360"
            max="360"
            value={Math.round(element.rotation)}
            onChange={(event) =>
              state.updateElement(element.id, {
                rotation: Number(event.target.value),
              })
            }
          />
        </label>
        <label>{tx("Deckkraft")}<input
            aria-label={tx("Deckkraft")}
            type="range"
            min="0"
            max="100"
            value={Math.round(element.opacity * 100)}
            onChange={(event) =>
              state.updateElement(element.id, {
                opacity: Number(event.target.value) / 100,
              })
            }
          />
        </label>
        <button
          className={!element.visible ? "active" : ""}
          title={tx("Sichtbarkeit umschalten")}
          onClick={() => state.toggleElementVisible(element.id)}
        >
          <Icon name={element.visible ? "visibility" : "visibility_off"} />
        </button>
        <i />
        <span className="toolbar-menu-host">
          <button
            className={menu === "arrange" ? "active" : ""}
            onClick={() => toggle("arrange")}
          >{tx("Anordnen")} <Icon name="arrow_drop_down" />
          </button>
          {menu === "arrange" && <ArrangeMenu close={() => setMenu(null)} />}
        </span>
      </div>
    );
  if (element && element.type !== "text")
    return (
      <div className="format-toolbar element-format-toolbar" ref={root}>
        <strong className="element-kind-label">
          {element.type === "image"
            ? tx("Bild")
            : element.type === "qr"
              ? tx("QR-CODE")
              : element.type.toUpperCase()}
        </strong>
        {[
          ["X", "x", element.x, -1920, 3840],
          ["Y", "y", element.y, -1080, 2160],
          [tx("Breite"), "width", element.width, 1, 3840],
          [tx("Höhe"), "height", element.height, 1, 2160],
          [tx("Drehung"), "rotation", element.rotation, -360, 360],
        ].map(([label, key, value, min, max]) => (
          <label key={String(key)}>
            {label}
            <input
              type="number"
              min={Number(min)}
              max={Number(max)}
              value={Math.round(Number(value))}
              onChange={(event) =>
                state.updateElement(element.id, {
                  [String(key)]: Number(event.target.value),
                })
              }
            />
          </label>
        ))}
        <label>{tx("Deckkraft")}<input
            aria-label={tx("Deckkraft")}
            type="range"
            min="0"
            max="100"
            value={Math.round(element.opacity * 100)}
            onChange={(event) =>
              state.updateElement(element.id, {
                opacity: Number(event.target.value) / 100,
              })
            }
          />
        </label>
        <button
          className={!element.visible ? "active" : ""}
          title={tx("Sichtbarkeit umschalten")}
          onClick={() => state.toggleElementVisible(element.id)}
        >
          <Icon name={element.visible ? "visibility" : "visibility_off"} />
        </button>
        <i />
        <span className="toolbar-menu-host">
          <button
            className={menu === "arrange" ? "active" : ""}
            onClick={() => toggle("arrange")}
          >{tx("Anordnen")} <Icon name="arrow_drop_down" />
          </button>
          {menu === "arrange" && <ArrangeMenu close={() => setMenu(null)} />}
        </span>
      </div>
    );
  return (
    <div className="format-toolbar" ref={root}>
      <select
        aria-label={tx("Schriftart")}
        value={String(element?.properties.fontFamily ?? "Inter")}
        onChange={(event) => update({ fontFamily: event.target.value })}
      >
        {editorFonts.map((font) => (
          <option
            key={font}
            value={font}
            style={{ fontFamily: fontStack(font) }}
          >
            {font}
          </option>
        ))}
      </select>
      <select
        aria-label={tx("Textvorlage")}
        value={String(element?.properties.textPreset ?? "normal")}
        onChange={(event) => {
          const preset = event.target.value;
          update(
            preset === "hero"
              ? {
                  textPreset: preset,
                  fontSize: 132,
                  fontWeight: 900,
                  letterSpacing: -2,
                }
              : preset === "title"
                ? {
                    textPreset: preset,
                    fontSize: 96,
                    fontWeight: 700,
                    letterSpacing: -1,
                  }
                : preset === "subtitle"
                  ? {
                      textPreset: preset,
                      fontSize: 48,
                      fontWeight: 400,
                      letterSpacing: 1,
                    }
                  : preset === "caption"
                    ? {
                        textPreset: preset,
                        fontSize: 28,
                        fontWeight: 500,
                        letterSpacing: 0.5,
                      }
                    : {
                        textPreset: preset,
                        fontSize: 72,
                        fontWeight: 500,
                        letterSpacing: 0,
                      },
          );
        }}
      >
        <option value="normal">{tx("Normal")}</option>
        <option value="hero">{tx("Große Überschrift")}</option>
        <option value="title">{tx("Titel")}</option>
        <option value="subtitle">{tx("Untertitel")}</option>
        <option value="caption">{tx("Bildunterschrift")}</option>
      </select>
      <select
        aria-label={tx("Schriftgewicht")}
        value={String(element?.properties.fontWeight ?? 500)}
        onChange={(event) => update({ fontWeight: Number(event.target.value) })}
      >
        <option value="100">{tx("Dünn")}</option>
        <option value="200">{tx("Extra leicht")}</option>
        <option value="300">{tx("Leicht")}</option>
        <option value="400">{tx("Normal")}</option>
        <option value="500">{tx("Medium")}</option>
        <option value="600">{tx("Halbfett")}</option>
        <option value="700">{tx("Fett")}</option>
        <option value="800">{tx("Extra fett")}</option>
        <option value="900">{tx("Schwarz")}</option>
      </select>
      <input
        aria-label={tx("Textgröße")}
        type="number"
        min="12"
        max="240"
        value={Number(element?.properties.fontSize ?? 72)}
        onChange={(event) => update({ fontSize: Number(event.target.value) })}
      />
      <input
        aria-label={tx("Zeilenhöhe")}
        type="number"
        min="0.7"
        max="2"
        step="0.05"
        value={Number(element?.properties.lineHeight ?? 1.15)}
        onChange={(event) => update({ lineHeight: Number(event.target.value) })}
      />
      <button
        title={tx("Fett")}
        onClick={() =>
          update({
            fontWeight:
              Number(element?.properties.fontWeight ?? 600) >= 700 ? 500 : 700,
          })
        }
      >
        <b>{tx("B")}</b>
      </button>
      <button
        title={tx("Kursiv")}
        onClick={() =>
          update({
            fontStyle:
              element?.properties.fontStyle === "italic" ? "normal" : "italic",
          })
        }
      >
        <i>{tx("I")}</i>
      </button>
      <button
        title={tx("Ausrichtung")}
        onClick={() =>
          update({
            align:
              element?.properties.align === "left"
                ? "center"
                : element?.properties.align === "center"
                  ? "right"
                  : "left",
          })
        }
      >
        <Icon
          name={`format_align_${String(element?.properties.align ?? "center")}`}
        />
      </button>
      <i />
      <button
        className={element?.properties.textShadow ? "active" : ""}
        title={tx("Textschatten ein-/ausschalten")}
        onClick={() =>
          update({
            textShadow: element?.properties.textShadow
              ? ""
              : "0 0.08em 0.28em rgba(0,0,0,.72)",
          })
        }
      >{tx("Schatten")}</button>
      <button
        className={element?.properties.textOutline ? "active" : ""}
        title={tx("Textkontur ein-/ausschalten")}
        onClick={() =>
          update({
            textOutline: element?.properties.textOutline ? "" : ".035em #000",
          })
        }
      >{tx("Kontur")}</button>
      <button
        className={element?.properties.textGlow ? "active" : ""}
        title={tx("Leuchteffekt ein-/ausschalten")}
        onClick={() =>
          update({
            textGlow: element?.properties.textGlow
              ? ""
              : "0 0 .24em rgba(255,255,255,.9)",
          })
        }
      >{tx("Leuchten")}</button>
      <label>{tx("Deckkraft")}<input
          aria-label={tx("Textdeckkraft")}
          type="range"
          min="0"
          max="100"
          value={Math.round((element?.opacity ?? 1) * 100)}
          onChange={(event) =>
            element &&
            state.updateElement(element.id, {
              opacity: Number(event.target.value) / 100,
            })
          }
        />
      </label>
      <label className="toolbar-color">{tx("Textfarbe")}<input
          aria-label={tx("Textfarbe")}
          type="color"
          value={String(element?.properties.color ?? "#ffffff")}
          onChange={(event) => update({ color: event.target.value })}
        />
      </label>
      <span className="toolbar-menu-host">
        <button
          className={menu === "guides" ? "active" : ""}
          onClick={() => toggle("guides")}
        >{tx("Hilfslinien")} <Icon name="arrow_drop_down" />
        </button>
        {menu === "guides" && <GuidesMenu close={() => setMenu(null)} />}
      </span>
      <span className="toolbar-menu-host">
        <button
          className={menu === "arrange" ? "active" : ""}
          onClick={() => toggle("arrange")}
        >{tx("Anordnen")} <Icon name="arrow_drop_down" />
        </button>
        {menu === "arrange" && <ArrangeMenu close={() => setMenu(null)} />}
      </span>
      <span className="toolbar-menu-host">
        <button
          className={menu === "background" ? "active" : ""}
          onClick={() => toggle("background")}
        >{tx("Hintergrund")} <Icon name="arrow_drop_down" />
        </button>
        {menu === "background" && (
          <BackgroundMenu
            close={() => setMenu(null)}
            browse={() => {
              setMenu(null);
              openBackgroundMedia();
            }}
          />
        )}
      </span>
    </div>
  );
}

export function OutputTabs() {
  const {tx}=useI18n();
  const state = usePresentation(),
    item = state.items.find((entry) => entry.id === state.selectedItemId);
  return (
    <div className="output-tabs main-only" role="tablist">
      <button
        role="tab"
        aria-selected="true"
        className="active"
        onClick={() => state.setActiveVirtualScreen("main")}
      >{tx("MAIN (")}{item?.type === "song" ? tx("Lyrics") : tx("Inhalt")})
      </button>
    </div>
  );
}

export function ProductionTimeline() {
  const {tx}=useI18n();
  const state = usePresentation(),
    showThumbnails = usePreferences((value) => value.timelineThumbnails),
    [expanded, setExpanded] = useState(
      () =>
        localStorage.getItem("gottesdienstregie.timeline.expanded") === "true",
    ),
    [height, setHeight] = useState(() =>
      Number(localStorage.getItem("gottesdienstregie.timeline.height") || 190),
    );
  const blocks = useMemo(() => {
    let cursor = 0;
    return state.items
      .filter((item) => item.enabled && !item.disabled)
      .map((item) => {
        const duration = Math.max(7, itemDurationSeconds(item));
        const result = { item, start: cursor, duration };
        cursor += duration;
        return result;
      });
  }, [state.items]);
  const total = Math.max(
    1,
    blocks.reduce((sum, entry) => sum + entry.duration, 0),
  );
  const toggle = () =>
    setExpanded((value) => {
      localStorage.setItem(
        "gottesdienstregie.timeline.expanded",
        String(!value),
      );
      return !value;
    });
  return (
    <div
      className={`production-timeline ${expanded ? "expanded" : ""} ${showThumbnails ? "with-thumbnails" : ""}`}
      style={expanded ? { height } : undefined}
    >
      <button className="timeline-toggle" onClick={toggle}>
        <b>{tx("TIMELINE")}</b>
        <span>
          {(state.serviceTime&&tx("SERVICE {value1}",{value1:String(formatServiceTime(state.serviceTime))}))}
        </span>
        <Icon name={expanded ? "expand_more" : "expand_less"} />
      </button>
      {expanded && (
        <>
          <input
            className="timeline-resize"
            aria-label={tx("Timeline-Höhe")}
            type="range"
            min="120"
            max="360"
            value={height}
            onChange={(event) => {
              const next = Number(event.target.value);
              setHeight(next);
              localStorage.setItem(
                "gottesdienstregie.timeline.height",
                String(next),
              );
            }}
          />
          <div className="timeline-track">
            {blocks.map(({ item, start, duration }) => (
              <button
                key={item.id}
                className={item.id === state.liveItemId ? "live" : ""}
                style={{
                  left: `${(start / total) * 100}%`,
                  width: `${Math.max(2, (duration / total) * 100)}%`,
                }}
                onClick={() => state.select(item.id)}
              >
                {showThumbnails && item.slides[0] && (
                  <span className="timeline-thumb">
                    <SlideRenderer
                      slide={previewSlide(item.slides[0])}
                      mode="thumbnail"
                    />
                  </span>
                )}
                <b>{item.title}</b>
                <small>{formatDuration(duration)}</small>
              </button>
            ))}
            {state.onAir && <i className="timeline-live-marker" />}
          </div>
        </>
      )}
    </div>
  );
}

function formatServiceTime(value: string) {
  const hour = Number(value.split(":")[0]);
  return `${value} (${hour < 12 ? "VORM." : "NACHM."})`;
}
