import {UiIcon} from './icons/UiIcon';
import {useI18n} from "./i18n";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePreferences } from "./preferences";
import { applyAudioRoute, defaultAudioRouting } from "./audioRouting";
import {deleteMethodFor,isAiGenerated,sortRecentlyUsed,validateMediaName} from "./mediaLibraryModel";
import {AiGenerationStatus} from './AiGenerationStatus';
import {minimumGenerationDelay} from './release53Model';
import {nextGenerationSeed} from './release54Model';
import {SpotifyBrowser} from './spotify/SpotifyBrowser';
import {MusicServiceLinks} from './spotify/MusicServiceLinks';
import {CountdownPresetBrowser} from './CountdownPresetBrowser';
import {NoticeSlideBrowser} from './NoticeSlideBrowser';
import {AdvertisingBrowser} from './advertising/AdvertisingBrowser';
import {generatorDimensions,videoMotionTransform,type GeneratorAspectRatio,type GeneratorMotion,type GeneratorQuality} from './generatorSettingsModel';
const Icon = ({ name }: { name: string }) => (
  <UiIcon name={name} aria-hidden="true" />
);
type Context = "manage" | "select";
type Purpose = "item" | "background" | "foreground" | "audio";
type TargetType = "section" | "serviceItem";
const bytes = (value: number) =>
  value < 1048576
    ? `${Math.max(1, Math.round(value / 1024))} KB`
    : `${(value / 1048576).toLocaleString("de-DE", { maximumFractionDigits: 1 })} MB`;
const typeName = (kind: CloudMediaAsset["kind"]) =>
  ({ image: "Bild", video: "Video", audio: "Audio", pdf: "PDF" })[kind];
const generatorStyles = [
  ["soft", "Ruhig und weich"],
  ["bold", "Kräftig und kontrastreich"],
  ["dark", "Dunkel für helle Schrift"],
  ["light", "Hell und freundlich"],
  ["glass", "Modernes Glasdesign"],
  ["aurora", "Leuchtende Aurora"],
  ["paper", "Papier und organische Flächen"],
  ["geometric", "Geometrisch und klar"],
  ["sunset", "Warmer Sonnenuntergang"],
  ["ocean", "Tiefe Meeresfarben"],
  ["minimal", "Minimalistisch"],
  ["festive", "Festlich und lebendig"],
  ["cinematic", "Filmisch und atmosphärisch"],
  ["documentary", "Natürlich und dokumentarisch"],
  ["watercolor", "Aquarell und malerisch"],
  ["noir", "Dunkles Kino"],
  ["pastel", "Sanfte Pastelltöne"],
  ["vintage", "Warmer Vintage-Look"],
  ["highkey", "Helles High-Key-Licht"],
  ["lowkey", "Kontrastreiches Low-Key-Licht"],
  ["editorial", "Modernes Editorial-Design"],
  ["calm", "Meditativ und reduziert"],
] as const;
const generatorScenes = [
  ["abstract", "Abstrakt"],
  ["nature", "Natur und Landschaft"],
  ["forest", "Wald und Lichtung"],
  ["mountains", "Berge und Täler"],
  ["city", "Stadt und Architektur"],
  ["ocean", "Meer und Küste"],
  ["sky", "Himmel und Licht"],
  ["church", "Kirchenraum und Gemeinde"],
  ["lake", "See und Ufer"],
  ["meadow", "Wiese und Felder"],
  ["desert", "Wüste und Weite"],
  ["winter", "Winterlandschaft"],
  ["garden", "Garten und Pflanzen"],
  ["nightcity", "Stadt bei Nacht"],
  ["sunrise", "Sonnenaufgang"],
  ["rain", "Regen und ruhige Stimmung"],
] as const;
const generatorIdeas = [
  "Eine realistische weite Naturlandschaft im 16:9-Format kurz nach Sonnenaufgang: echtes warmes Licht fällt über eine grüne Wiese, im Hintergrund stehen natürliche Baumgruppen und sanfte Hügel, leichte Bodennebel erzeugen Tiefe. Die Bildmitte bleibt ruhig und kontrastarm für gut lesbare Liedtexte. Keine geometrischen Formen, keine Illustration, keine Schrift, keine Logos und keine erkennbaren Personen.",
  "Eine glaubwürdige europäische Stadtansicht in der blauen Stunde, aufgenommen aus leicht erhöhter Perspektive. Warme Fensterlichter, dezente Straßenreflexionen und natürliche architektonische Details rahmen eine ruhigere Fläche in der Mitte ein. Hochwertiger filmischer Fotolook, 16:9, ohne Schrift, Logos, Plakate oder erkennbare Personen.",
  "Ein echter dichter Wald mit hohen Bäumen und einer offenen Lichtung, durch die weiches Morgenlicht fällt. Natürliche Farben, sichtbare Blätter, Rinde, Moos und feiner Dunst, fotografisch und räumlich glaubwürdig. Der zentrale Bereich bleibt ruhig genug für weißen Präsentationstext; keine abstrakten Formen, keine Illustration und keine Personen.",
  "Eine realistische Berglandschaft mit weitem Tal, natürlichen Felsstrukturen und Wolken, die von spätem goldenem Sonnenlicht beleuchtet werden. Ruhige, würdige Atmosphäre, hochwertige Landschaftsfotografie im 16:9-Format und freie dunklere Textfläche im unteren Drittel, ohne Schrift oder künstliche Formen.",
  "Eine ruhige Meeresküste mit echten Wellen, dunklen Felsen und einem weiten Himmel nach Sonnenuntergang. Natürliches Licht, feine Wasserbewegung, dezente Farbtöne und eine klare freie Fläche für Bibeltexte. Fotorealistisch, 16:9, ohne Schrift, Logos oder Personen.",
  "Ein heller moderner Kirchenraum mit natürlichem Tageslicht, Holz, dezenten warmen Materialien und großer räumlicher Tiefe. Symmetrische, ruhige Komposition mit freier Bildmitte für Ankündigungstext, fotografischer Look, keine Personen, keine sichtbaren Marken und keine eingebettete Schrift.",
  "Ein weiter See in Mitteleuropa an einem stillen Morgen mit natürlichen Spiegelungen, Schilf am Bildrand, echten Wolken und leichtem Nebel über dem Wasser. Realistische Fotografie mit ruhiger Mitte und ausgewogener Belichtung für helle Überschriften, ohne künstliche Formen oder Schrift.",
  "Eine lebendige, aber ruhige Gartenlandschaft mit natürlichen Gräsern, Blüten, weichem Gegenlicht und geringer Tiefenschärfe. Fotorealistisch, hochwertig, 16:9, großzügige unscharfe Fläche für Text, keine Menschen, Logos oder grafischen Elemente.",
];
const generatorPhotoSources: Record<string, string> = {
  nature: new URL("./assets/login-backgrounds/german-lake.png", import.meta.url)
    .href,
  forest: new URL("./assets/login-backgrounds/scene-07.png", import.meta.url)
    .href,
  mountains: new URL(
    "./assets/login-backgrounds/german-lake.png",
    import.meta.url,
  ).href,
  city: new URL("./assets/login-backgrounds/bielefeld.png", import.meta.url)
    .href,
  ocean: new URL("./assets/login-backgrounds/german-lake.png", import.meta.url)
    .href,
  sky: new URL("./assets/login-backgrounds/scene-06.png", import.meta.url).href,
  church: new URL("./assets/login-backgrounds/scene-05.png", import.meta.url)
    .href,
  lake: new URL("./assets/login-backgrounds/german-lake.png", import.meta.url)
    .href,
  meadow: new URL("./assets/login-backgrounds/german-lake.png", import.meta.url)
    .href,
  desert: new URL("./assets/login-backgrounds/german-lake.png", import.meta.url)
    .href,
  winter: new URL("./assets/login-backgrounds/german-lake.png", import.meta.url)
    .href,
  garden: new URL("./assets/login-backgrounds/german-lake.png", import.meta.url)
    .href,
  nightcity: new URL(
    "./assets/login-backgrounds/german-city-night.png",
    import.meta.url,
  ).href,
  sunrise: new URL(
    "./assets/login-backgrounds/german-lake.png",
    import.meta.url,
  ).href,
  rain: new URL("./assets/login-backgrounds/scene-08.png", import.meta.url)
    .href,
};
const loadGeneratorPhoto = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const photo = new Image();
    photo.onload = () => resolve(photo);
    photo.onerror = reject;
    photo.src = src;
  });
const drawCover = (
  context: CanvasRenderingContext2D,
  photo: HTMLImageElement,
  width: number,
  height: number,
) => {
  const scale = Math.max(
      width / photo.naturalWidth,
      height / photo.naturalHeight,
    ),
    sourceWidth = width / scale,
    sourceHeight = height / scale;
  context.drawImage(
    photo,
    (photo.naturalWidth - sourceWidth) / 2,
    (photo.naturalHeight - sourceHeight) / 2,
    sourceWidth,
    sourceHeight,
    0,
    0,
    width,
    height,
  );
};
export function MediaBrowser() {
  const {tx}=useI18n();
  const [countdownsOpen,setCountdownsOpen]=useState(false),[advertisingOpen,setAdvertisingOpen]=useState(false),[noticesOpen,setNoticesOpen]=useState(false);
  const prefs = usePreferences();
  const initial = useMemo(() => {
    const q = new URLSearchParams(location.hash.split("?")[1] ?? ""),
      rawPurpose = q.get("purpose"),
      purpose = (
        rawPurpose === "audio"
          ? "audio"
          : rawPurpose === "background"
            ? "background"
            : rawPurpose === "foreground"
              ? "foreground"
              : "item"
      ) as Purpose;
    return {
      context: (q.get("context") === "select" ? "select" : "manage") as Context,
      purpose,
      targetType: (q.get("targetType") === "serviceItem"
        ? "serviceItem"
        : "section") as TargetType,
      targetId: q.get("targetId") ?? "",
      mediaKind: q.get("mediaKind") ?? "",
    };
  }, []);
  const [context, setContext] = useState(initial.context),
    [purpose, setPurpose] = useState(initial.purpose),
    [targetType, setTargetType] = useState<TargetType>(initial.targetType),
    [targetId, setTargetId] = useState(initial.targetId),
    [items, setItems] = useState<CloudMediaAsset[]>([]),
    [cloudItems, setCloudItems] = useState<CloudMediaAsset[]>([]),
    [selected, setSelected] = useState<CloudMediaAsset | null>(null),
    [audioSelection, setAudioSelection] = useState<CloudMediaAsset[]>([]),
    [query, setQuery] = useState(""),
    [kind, setKind] = useState<"all"|CloudMediaAsset["kind"]>(initial.purpose === "audio" ? "audio" : (["image","video","audio","pdf"].includes(initial.mediaKind)?initial.mediaKind as CloudMediaAsset["kind"]:"all")),
    [sort, setSort] = useState("newest"),
    [tab, setTab] = useState<"cloud" | "community" | "unsplash">("cloud"),
    [libraryFilter, setLibraryFilter] = useState<
      "all" | "recent" | "favorites"
    >("all"),
    [visibleCount, setVisibleCount] = useState(30),
    [loading, setLoading] = useState(true),
    [offline, setOffline] = useState(false),
    [cloudStatus, setCloudStatus] = useState<MediaStorageStatus | null>(null),
    [busy, setBusy] = useState(""),
    [uploadProgress, setUploadProgress] = useState(0),
    [staged, setStaged] = useState<MediaAsset[]>([]),
    [uploadName, setUploadName] = useState(""),
    [uploadTags, setUploadTags] = useState(""),
    [renameDraft,setRenameDraft]=useState(""),
    [renaming,setRenaming]=useState(false),
    [zoomOpen,setZoomOpen]=useState(false),
    [zoom,setZoom]=useState(1);
  const [deleteTarget, setDeleteTarget] = useState<CloudMediaAsset | null>(
      null,
    ),
    [gridSize, setGridSize] = useState(() =>
      Number(localStorage.getItem("gottesdienstregie.media-grid-size") || 190),
    ),
    [generatorOpen, setGeneratorOpen] = useState(false),
    [generatorPrompt, setGeneratorPrompt] = useState(
      () => generatorIdeas[Math.floor(Math.random() * generatorIdeas.length)],
    ),
    [generatorStyle, setGeneratorStyle] = useState<string>(
      () =>
        generatorStyles[Math.floor(Math.random() * generatorStyles.length)][0],
    ),
    [generatorScene, setGeneratorScene] = useState<string>(
      () =>
        generatorScenes[Math.floor(Math.random() * generatorScenes.length)][0],
    ),
    [generatorOutput, setGeneratorOutput] = useState<"image" | "video">(
      "image",
    ),
    [generatorDuration, setGeneratorDuration] = useState(30),
    [generatorNegativePrompt,setGeneratorNegativePrompt]=useState("Schrift, Logos, Wasserzeichen, erkennbare Personen, unscharfe Details"),
    [generatorAspectRatio,setGeneratorAspectRatio]=useState<GeneratorAspectRatio>("16:9"),
    [generatorQuality,setGeneratorQuality]=useState<GeneratorQuality>("high"),
    [generatorMotion,setGeneratorMotion]=useState<GeneratorMotion>("zoom"),
    [generating, setGenerating] = useState(false),
    [generatedDraft,setGeneratedDraft]=useState<CloudMediaAsset|null>(null),
    [generatorError, setGeneratorError] = useState(""),
    [unsplashPage, setUnsplashPage] = useState(1),
    [unsplashHasMore, setUnsplashHasMore] = useState(true),
    [unsplashQuery, setUnsplashQuery] = useState(""),
    [unsplashLoadingMore, setUnsplashLoadingMore] = useState(false);
  const requestRef=useRef(0);
  // One shared player for listening into audio files right in the list.
  const previewAudio=useRef<HTMLAudioElement|null>(null),[previewId,setPreviewId]=useState("");
  const stopPreview=()=>{previewAudio.current?.pause();previewAudio.current=null;setPreviewId("")};
  const togglePreview=(item:CloudMediaAsset)=>{if(previewId===item.id){stopPreview();return}previewAudio.current?.pause();const audio=new Audio(item.downloadUrl);audio.addEventListener("ended",()=>{if(previewAudio.current===audio)stopPreview()});previewAudio.current=audio;setPreviewId(item.id);const routing={...defaultAudioRouting,...usePreferences.getState().audioRouting,preview:{...defaultAudioRouting.preview,...usePreferences.getState().audioRouting?.preview}};void applyAudioRoute(audio,routing,"preview").catch(()=>{}).then(()=>audio.play()).catch(()=>{if(previewAudio.current===audio)stopPreview()})};
  useEffect(()=>()=>{previewAudio.current?.pause()},[]);
  const searchRef = useRef<HTMLInputElement>(null),
    api = (window.desktop as any)?.media,
    mediaWindow = (window.desktop as any)?.mediaWindow,
    isAudio = purpose === "audio";
  const audioRouting = usePreferences((state) => state.audioRouting);
  async function refresh(target = tab) {
    const request=++requestRef.current;
    setLoading(true);
    void Promise.resolve().then(()=>api?.onlineStatus?.()).then(status=>{
      if(request===requestRef.current)setCloudStatus(status??null);
    }).catch(()=>{if(request===requestRef.current)setCloudStatus(null)});
    try {
      const cloud:CloudMediaAsset[] = await (api?.cloudList() ?? Promise.resolve([]));
      if(request!==requestRef.current)return;
      setCloudItems(cloud);
      setItems(
        target === "community"
          ? cloud.filter(
              (entry: CloudMediaAsset) => entry.visibility === "community",
            )
          : cloud,
      );
      setOffline(false);
      setSelected((current) =>
        current
          ? (cloud.find(
              (entry: CloudMediaAsset) =>
                entry.id === current.id ||
                entry.path === current.path ||
                entry.checksum === current.checksum,
            ) ?? null)
          : null,
      );
    } catch {
      if(request!==requestRef.current)return;
      setCloudStatus(null);
      setOffline(true);
      setItems([]);
    } finally {
      if(request===requestRef.current)setLoading(false);
    }
  }
  async function searchUnsplash(search = query, page = 1, append = false) {
    const request=append?requestRef.current:++requestRef.current;
    const normalizedSearch = search.trim();
    if (append) setUnsplashLoadingMore(true);
    else {
      setUnsplashLoadingMore(false);
      setLoading(true);
      setVisibleCount(30);
      setUnsplashQuery(normalizedSearch);
    }
    setOffline(false);
    try {
      const key = usePreferences.getState().unsplashAccessKey,
        results: CloudMediaAsset[] =
          (await api?.unsplashSearch(normalizedSearch, key, page)) ?? [];
      if(request!==requestRef.current)return;
      setItems((current) =>
        append
          ? [
              ...current,
              ...results.filter(
                (result) => !current.some((item) => item.id === result.id),
              ),
            ]
          : results,
      );
      setUnsplashPage(page);
      setUnsplashHasMore(results.length === 30);
      if (!append) setSelected(null);
    } catch (error) {
      if(request!==requestRef.current)return;
      setOffline(true);
      alert(
        tx("Unsplash konnte nicht geladen werden. Bitte prüfe die Internetverbindung und versuche es erneut.\n\n{value1}",{value1:(String(error).replace(/^Error invoking remote method '[^']+':\s*/, ""))}),
      );
    } finally {
      if(request!==requestRef.current)return;
      if (append) setUnsplashLoadingMore(false);
      else setLoading(false);
    }
  }
  useEffect(() => {
    void refresh();
    const dispose = mediaWindow?.onContext(
      (next: {
        context: Context;
        purpose: Purpose;
        targetType?: TargetType;
        targetId?: string;mediaKind?:string;
      }) => {
        setContext(next.context);
        setPurpose(next.purpose);
        setKind(next.purpose === "audio" ? "audio" : (["image","video","audio","pdf"].includes(next.mediaKind??'')?next.mediaKind as CloudMediaAsset["kind"]:"all"));
        setTargetType(next.targetType ?? "section");
        setTargetId(next.targetId ?? "");
        setAudioSelection([]);setCountdownsOpen(false);setAdvertisingOpen(false);setNoticesOpen(false);
      },
    );
    return () => {requestRef.current++;dispose?.()};
  }, []);
  useEffect(() => {
    if (selected?.kind !== "audio") return;
    const frame = requestAnimationFrame(() => {
      const audio = document.querySelector<HTMLAudioElement>(
        ".detail-preview audio",
      );
      if (!audio) return;
      const routing = {
        ...defaultAudioRouting,
        ...audioRouting,
        preview: { ...defaultAudioRouting.preview, ...audioRouting?.preview },
      };
      void applyAudioRoute(audio, routing, "preview");
    });
    return () => cancelAnimationFrame(frame);
  }, [selected?.id, audioRouting]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "f") {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (
        event.key === "Delete" &&
        selected &&
        tab !== "unsplash" &&
        context === "manage"
      ) {
        event.preventDefault();
        setDeleteTarget(selected);
      }
      if (event.key === "Escape") {
        if (deleteTarget) setDeleteTarget(null);
        else if (context === "select") void mediaWindow?.close();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [context, selected, tab, deleteTarget]);
  const shown = useMemo(
    () =>
      (libraryFilter === "recent" ? sortRecentlyUsed(items) : items)
        .filter(
          (item) =>
            (kind === "all" || item.kind === kind) &&
            (purpose !== "background" ||
              item.kind === "image" ||
              item.kind === "video") &&
            (purpose !== "foreground" || item.kind === "image") &&
            (!isAudio || item.kind === "audio") &&
            (libraryFilter !== "favorites" || item.favorite) &&
            (tab === "unsplash" ||
              `${item.name} ${(item.tags ?? []).join(" ")}`
                .toLowerCase()
                .includes(query.toLowerCase())),
        )
        .sort((a, b) =>
          tab === "unsplash"
            ? 0
            : sort === "name"
              ? a.name.localeCompare(b.name)
              : sort === "size"
                ? b.size - a.size
                : String(b.updatedAt ?? "").localeCompare(
                    String(a.updatedAt ?? ""),
                  ),
        )
        .slice(
          0,
          libraryFilter === "recent"
            ? Math.min(20, visibleCount)
            : visibleCount,
        ),
    [
      items,
      kind,
      purpose,
      isAudio,
      query,
      sort,
      libraryFilter,
      visibleCount,
      tab,
    ],
  );
  const totalMatches = useMemo(
    () =>
      items.filter(
        (item) =>
          (kind === "all" || item.kind === kind) &&
          (purpose !== "background" ||
            item.kind === "image" ||
            item.kind === "video") &&
          (purpose !== "foreground" || item.kind === "image") &&
          (!isAudio || item.kind === "audio") &&
          (libraryFilter !== "favorites" || item.favorite) &&
            (libraryFilter !== "recent" || Boolean(item.lastUsedAt)) &&
          (tab === "unsplash" ||
            `${item.name} ${(item.tags ?? []).join(" ")}`
              .toLowerCase()
              .includes(query.toLowerCase())),
      ).length + (tab === "unsplash" && unsplashHasMore ? 1 : 0),
    [items, kind, purpose, isAudio, query, libraryFilter, tab, unsplashHasMore],
  );
  useEffect(() => {
    if (
      tab !== "unsplash" ||
      loading ||
      !unsplashHasMore ||
      visibleCount <= items.length
    )
      return;
    void searchUnsplash(unsplashQuery, unsplashPage + 1, true);
  }, [tab, visibleCount, items.length, unsplashHasMore]);
  function switchTab(next: "cloud" | "community" | "unsplash") {
    requestRef.current++;
    setUnsplashLoadingMore(false);
    setGeneratorOpen(false);
    setTab(next);
    setSelected(null);
    setQuery("");
    setKind(isAudio ? "audio" : "all");
    setLibraryFilter("all");
    setVisibleCount(30);
    setOffline(false);
    if (next === "cloud") {
      setItems(cloudItems);
      void refresh("cloud");
    } else if (next === "community") {
      setLoading(false);
      setItems(cloudItems.filter((entry) => entry.visibility === "community"));
      void refresh("community");
    } else {
      setItems([]);
      setUnsplashPage(1);
      setUnsplashQuery("");
      void searchUnsplash("", 1);
    }
  }
  function resetFilters() {
    setQuery("");
    setKind(isAudio ? "audio" : "all");
    setLibraryFilter("all");
    setVisibleCount(30);
  }
  async function beginUpload() {
    setBusy("import");
    let picked: MediaAsset[] = [];
    try {
      picked = (await api?.import(isAudio ? "audio" : undefined)) ?? [];
    } finally {
      setBusy("");
    }
    if (!picked.length) return;
    setStaged(picked);
    setUploadName(picked[0].name);
    setUploadTags("");
  }
  const uploadError = (error: unknown) => {
    const value = String(error);
    if (value.includes("MEDIA_STORAGE_NOT_PRIVATE"))
      return tx("Die Medien-Cloud ist noch nicht als privater Team-Speicher eingerichtet.");
    if (
      value.includes("GITHUB_LOGIN_REQUIRED") ||
      value.includes("UPLOAD_PERMISSION_REQUIRED") ||
      value.includes("HTTP_401") ||
      value.includes("HTTP_403")
    )
      return tx("Die Anmeldung für die Medien-Cloud fehlt oder besitzt keine Upload-Berechtigung.");
    if (value.includes("TOO_LARGE"))
      return tx("Diese Datei ist für den Cloudspeicher zu groß.");
    if (
      value.includes("OFFLINE") ||
      value.includes("fetch") ||
      value.includes("timeout")
    )
      return tx("Die Medien-Cloud ist momentan nicht erreichbar. Die Quelldatei bleibt erhalten.");
    return tx("Der Upload konnte nicht abgeschlossen werden: {value1}",{value1:String(value.replace(/^Error invoking remote method '[^']+':\s*/, "").slice(0, 220))});
  };
  async function upload() {
    setBusy("upload");
    setUploadProgress(0);
    try {
      for (const [index, asset] of staged.entries()) {
        await api.update(asset.id, {
          name: index === 0 ? uploadName.trim() || asset.name : asset.name,
          tags: uploadTags
            .split(",")
            .map((tag: string) => tag.trim())
            .filter(Boolean),
        });
        await api.sync(asset.id);
        setUploadProgress(Math.round(((index + 1) / staged.length) * 100));
      }
      setStaged([]);
      await refresh();
    } catch (error) {
      alert(uploadError(error));
    } finally {
      setBusy("");
      setUploadProgress(0);
    }
  }
  async function remove() {
    if (!deleteTarget) {
      if (selected) setDeleteTarget(selected);
      return;
    }
    const target = deleteTarget;
    setBusy(target.id);
    try {
      if(deleteMethodFor(target)==='local')await api.remove(target.id);else await api.cloudRemove(target.id);
      setSelected(null);
      setDeleteTarget(null);
      setAudioSelection((list) =>
        list.filter((entry) => entry.id !== target.id),
      );
      await refresh();
    } catch (error) {
      const detail = String(error);
      setDeleteTarget(null);
      alert(
        (detail.includes("MEDIA_IN_PRESENTATIONS")?tx("Dieses Medium wird noch in einer Präsentation verwendet und kann deshalb nicht gelöscht werden."):(detail.includes("MEDIA_IN_LIVE_USE")?tx("Während ON AIR können Medien nicht gelöscht werden."):tx("Das Medium konnte nicht gelöscht werden. Bitte prüfe Cloud-Verbindung und Berechtigung."))),
      );
    } finally {
      setBusy("");
    }
  }
  function choose(item: CloudMediaAsset) {
    setSelected(item);
    setRenameDraft(item.name);
    setRenaming(false);
    if (isAudio && context === "select")
      setAudioSelection((list) =>
        list.some((entry) => entry.id === item.id)
          ? list.filter((entry) => entry.id !== item.id)
          : [...list, item],
      );
  }
  function reorder(from: number, to: number) {
    setAudioSelection((list) => {
      const next = [...list],
        [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  }
  async function useSelected() {
    const used=isAudio?audioSelection:selected?[selected]:[];
    await Promise.all(used.map(item=>api?.markUsed?.(item.id))).catch(()=>{});
    if (isAudio)
      return void mediaWindow?.selectAudio(
        audioSelection,
        targetType,
        targetId,
      );
    if (selected) void mediaWindow?.select(selected, purpose);
  }
  async function renameSelected(){if(!selected)return;const valid=validateMediaName(renameDraft);if(!valid.ok)return;setBusy(selected.id);try{const updated=await api.update(selected.id,{name:valid.value});setItems(current=>current.map(item=>item.id===selected.id?{...item,name:updated.name}:item));setSelected(current=>current?{...current,name:updated.name}:current);setRenaming(false)}finally{setBusy("")}}
  async function generateLocal() {
    const generationStarted=performance.now();
    let draft:CloudMediaAsset|null=null;
    const nonce = Date.now() + Math.floor(Math.random() * 100000),
      seed = nextGenerationSeed(`${generatorPrompt}\u0000${generatorNegativePrompt}`,generatorScene,generatorStyle,nonce),
      hue = seed % 360,
      offset =
        generatorStyle === "bold"
          ? 95
          : generatorStyle === "sunset"
            ? 35
            : generatorStyle === "ocean"
              ? 185
              : 55,
      hue2 = (hue + offset) % 360,
      id = `generated-${nonce}`,
      safe = generatorPrompt.replace(/[<>&"']/g, "").slice(0, 500),
      dark = ["dark", "ocean", "aurora"].includes(generatorStyle),
      light = ["light", "paper"].includes(generatorStyle),
      dimensions=generatorDimensions(generatorAspectRatio,generatorOutput),
      geometry =
        generatorStyle === "geometric"
          ? `<g opacity=".26"><path d="M0 0L700 0L180 1080H0Z" fill="#fff"/><path d="M1920 0H1420L1740 1080H1920Z" fill="#000"/></g>`
          : "";
    const scenes: Record<string, string> = {
      nature:
        '<path d="M0 830Q420 520 850 790Q1260 470 1920 750V1080H0Z" fill="#173f31" opacity=".55"/>',
      forest:
        '<g fill="#102f27" opacity=".62"><path d="M80 900L260 400L440 900Z"/><path d="M1180 900L1400 330L1620 900Z"/><path d="M1450 900L1700 470L1900 900Z"/></g>',
      mountains:
        '<path d="M0 900L430 350L720 720L1050 250L1500 800L1740 470L1920 700V1080H0Z" fill="#172936" opacity=".62"/>',
      city: '<g fill="#101923" opacity=".68"><path d="M0 880V520H210V880M250 880V390H520V880M1370 880V470H1570V880M1610 880V300H1880V880"/><path d="M840 880V610H1110V880"/></g>',
      ocean:
        '<g fill="none" stroke="#fff" stroke-width="18" opacity=".2"><path d="M0 690Q240 610 480 690T960 690T1440 690T1920 690"/><path d="M0 790Q240 710 480 790T960 790T1440 790T1920 790"/></g>',
      sky: '<g fill="#fff" opacity=".18"><circle cx="1500" cy="250" r="130"/><path d="M1500 20V120M1500 380V480M1270 250H1170M1730 250H1830" stroke="#fff" stroke-width="25"/></g>',
      church:
        '<g fill="#111c27" opacity=".58"><path d="M1160 900V390L1460 180L1760 390V900Z"/><path d="M420 900V510H920V900Z"/></g><path d="M1390 900V610Q1460 500 1530 610V900Z" fill="#fff" opacity=".16"/>',
    };
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${dimensions.width}" height="${dimensions.height}" viewBox="0 0 1920 1080"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="hsl(${hue} ${light ? 28 : 55}% ${dark ? 11 : light ? 88 : 30}%)"/><stop offset="1" stop-color="hsl(${hue2} ${light ? 38 : 68}% ${dark ? 24 : light ? 72 : 54}%)"/></linearGradient><filter id="b"><feGaussianBlur stdDeviation="${generatorStyle === "minimal" ? 120 : 75}"/></filter></defs><rect width="1920" height="1080" fill="url(#g)"/>${geometry}<g opacity="${generatorStyle === "minimal" ? ".22" : ".52"}" filter="url(#b)"><circle cx="${240 + (seed % 620)}" cy="${160 + (seed % 260)}" r="${260 + (seed % 180)}" fill="hsl(${(hue + 130) % 360} 72% 64%)"/><circle cx="${1250 + (seed % 400)}" cy="${480 + (seed % 310)}" r="${340 + (seed % 170)}" fill="hsl(${(hue2 + 90) % 360} 72% 56%)"/></g>${scenes[generatorScene] ?? ""}<path d="M0 850 Q480 ${500 + (seed % 210)} 960 820 T1920 ${620 + (seed % 150)} V1080 H0Z" fill="${light ? "#fff" : "#000"}" opacity=".12"/><metadata>${safe}; vermeiden: ${generatorNegativePrompt.replace(/[<>&"']/g,"").slice(0,300)}</metadata></svg>`;
    setGenerating(true);
    setGeneratedDraft(null);
    setGeneratorError("");
    try {
      if (generatorOutput === "video") {
        const canvas = document.createElement("canvas");
        canvas.width = dimensions.width;
        canvas.height = dimensions.height;
        const context = canvas.getContext("2d")!,
          photoSource = generatorPhotoSources[generatorScene],
          photo = photoSource ? await loadGeneratorPhoto(photoSource) : null,
          stream = canvas.captureStream(30),
          mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
            ? "video/webm;codecs=vp9"
            : MediaRecorder.isTypeSupported("video/webm;codecs=vp8")
              ? "video/webm;codecs=vp8"
              : "video/webm",
          recorder = new MediaRecorder(stream, { mimeType }),
          chunks: BlobPart[] = [];
        recorder.ondataavailable = (event) =>
          event.data.size && chunks.push(event.data);
        const finished = new Promise<Blob>(
          (resolve) =>
            (recorder.onstop = () =>
              resolve(new Blob(chunks, { type: mimeType }))),
        );
        recorder.start();
        const started = performance.now();
        await new Promise<void>((resolve) => {
          const draw = (now: number) => {
            const progress = (now - started) / (generatorDuration * 1000),
              gradient = context.createLinearGradient(0, 0, canvas.width, canvas.height);
            if (photo) {
              context.save();
              const motion=videoMotionTransform(generatorMotion,progress,seed);
              context.translate(canvas.width/2+motion.x,canvas.height/2+motion.y);
              context.scale(motion.scale, motion.scale);
              context.translate(-canvas.width/2,-canvas.height/2);
              context.filter=`hue-rotate(${seed%31-15}deg) saturate(${.92+(seed%21)/100})`;
              drawCover(context, photo, canvas.width, canvas.height);
              context.filter='none';
              context.restore();
              context.fillStyle = dark
                ? "#07141b66"
                : light
                  ? "#fff2d52b"
                  : "#0b263038";
              context.fillRect(0, 0, canvas.width, canvas.height);
            } else {
              gradient.addColorStop(
                0,
                `hsl(${(hue + progress * 18) % 360} 58% ${dark ? 14 : 34}%)`,
              );
              gradient.addColorStop(
                1,
                `hsl(${(hue2 + progress * 24) % 360} 70% ${dark ? 25 : 55}%)`,
              );
              context.fillStyle = gradient;
              context.fillRect(0, 0, canvas.width, canvas.height);
              for (let index = 0; index < 7; index++) {
                context.beginPath();
                context.fillStyle = `hsla(${(hue + index * 42) % 360} 75% 65% / .16)`;
                context.arc(
                  canvas.width*.14 + index * canvas.width*.145 + Math.sin(progress * 6.28 + index) * canvas.width*.043,
                  canvas.height*.31 + Math.cos(progress * 6.28 + index) * canvas.height*.125,
                  120 + index * 12,
                  0,
                  Math.PI * 2,
                );
                context.fill();
              }
            }
            if (progress < 1) requestAnimationFrame(draw);
            else resolve();
          };
          requestAnimationFrame(draw);
        });
        recorder.stop();
        const blob = await finished,
          url = URL.createObjectURL(blob),
          asset: CloudMediaAsset = {
            id,
            name: `KI-Video · ${generatorPrompt.slice(0, 38)}`,
            path: "lokal-generiert",
            kind: "video",
            size: blob.size,
            checksum: id,
            downloadUrl: url,
            updatedAt: new Date().toISOString(),
            tags: [
              "KI-generiert",
              `${generatorDuration} Sekunden`,
              generatorAspectRatio,
              generatorMotion,
              "Videohintergrund",
              generatorScenes.find(
                (entry) => entry[0] === generatorScene,
              )?.[1] ?? generatorScene,
            ],
            aiGenerated: true,
            extension: "WEBM",
            visibility: "private",
          };
        draft=asset;
      } else {
        let url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
          extension = "SVG",
          size = new Blob([svg]).size;
        const photoSource = generatorPhotoSources[generatorScene];
        if (photoSource) {
          const photo = await loadGeneratorPhoto(photoSource),
            canvas = document.createElement("canvas");
          canvas.width = dimensions.width;
          canvas.height = dimensions.height;
          const context = canvas.getContext("2d")!;
          context.filter=`hue-rotate(${seed%31-15}deg) saturate(${.92+(seed%21)/100})`;
          const mirror=seed%2===0?-1:1,zoom=1.04+(seed%17)/100,shiftX=(seed%241)-120,shiftY=((seed>>>8)%161)-80;
          context.translate(canvas.width/2+shiftX,canvas.height/2+shiftY);
          context.scale(mirror*zoom,zoom);
          context.rotate((((seed>>>16)%9)-4)*Math.PI/360);
          context.translate(-canvas.width/2,-canvas.height/2);
          drawCover(context, photo, canvas.width, canvas.height);
          context.setTransform(1,0,0,1,0,0);
          context.filter='none';
          context.fillStyle = dark
            ? "#07141b70"
            : light
              ? "#fff2d52b"
              : "#0b26302b";
          context.fillRect(0, 0, canvas.width, canvas.height);
          url = canvas.toDataURL("image/jpeg", generatorQuality==='high'?0.94:0.82);
          extension = "JPEG";
          size = Math.round(url.length * 0.75);
        }
        const asset: CloudMediaAsset = {
          id,
          name: `KI-Motiv · ${generatorPrompt.slice(0, 42)}`,
          path: "lokal-generiert",
          kind: "image",
          size,
          checksum: id,
          downloadUrl: url,
          updatedAt: new Date().toISOString(),
          tags: [
            "KI-generiert",
            generatorScenes.find((entry) => entry[0] === generatorScene)?.[1] ??
              generatorScene,
            generatorStyles.find((entry) => entry[0] === generatorStyle)?.[1] ??
              generatorStyle,
            generatorAspectRatio,
            generatorQuality==='high'?'Hohe Qualität':'Standardqualität',
          ],
          aiGenerated: true,
          extension,
          visibility: "private",
        };
        draft=asset;
      }
      const remaining=minimumGenerationDelay(generationStarted,performance.now());
      if(remaining)await new Promise(resolve=>setTimeout(resolve,remaining));
      setGeneratedDraft(draft);
    } catch (error) {
      setGeneratorError(
        generatorOutput === "video" ? tx("Das Video konnte nicht erstellt werden. Bitte versuche es erneut. ({value1})",{value1:error instanceof Error?error.message:String(error)}) : tx("Das Motiv konnte nicht erstellt werden. Bitte versuche es erneut. ({value1})",{value1:error instanceof Error?error.message:String(error)}),
      );
    } finally {
      setGenerating(false);
    }
  }
  async function saveGenerated(){if(!generatedDraft)return;setBusy('save-generated');try{const response=await fetch(generatedDraft.downloadUrl),data=new Uint8Array(await response.arrayBuffer()),saved=await api?.saveGenerated?.({name:generatedDraft.name,kind:generatedDraft.kind,extension:generatedDraft.extension||(generatedDraft.kind==='video'?'webm':'svg'),data,tags:generatedDraft.tags});if(!saved)throw new Error('MEDIA_SAVE_UNAVAILABLE');setTab('cloud');setQuery('');setLibraryFilter('all');setGeneratorOpen(false);setGeneratedDraft(null);await refresh('cloud');}catch(error){setGeneratorError(tx("Das Motiv konnte nicht in der Medienbibliothek gespeichert werden. ({value1})",{value1:error instanceof Error?error.message:String(error)}))}finally{setBusy('')}}
  async function toggleFavorite(item: CloudMediaAsset) {
    const favorite = !item.favorite;
    setBusy(item.id);
    try {
      if (tab === "unsplash") await api?.setRemoteFavorite?.(item, favorite);
      else await api?.update?.(item.id, { favorite });
      setItems((current) =>
        current.map((entry) =>
          entry.id === item.id ? { ...entry, favorite } : entry,
        ),
      );
      setSelected((current) =>
        current?.id === item.id ? { ...current, favorite } : current,
      );
    } catch {
      alert(
        tx("Der Favorit konnte nicht gespeichert werden. Bitte versuche es erneut."),
      );
    } finally {
      setBusy("");
    }
  }
  if(advertisingOpen&&!isAudio)return <AdvertisingBrowser purpose={purpose} onClose={()=>setAdvertisingOpen(false)}/>;
  if(noticesOpen&&!isAudio&&purpose==='item')return <main className="cloud-media-browser countdown-mode notice-mode"><header className="media-window-header"><div><h1>{tx("Hinweisfolien")}</h1><p>{tx("Handy lautlos, Rauchen und Cannabis verboten, Alkohol und Drogen verboten – je 15 Designs")}</p></div><button onClick={()=>setNoticesOpen(false)}>{tx("Zurück zu Medien")}</button></header><NoticeSlideBrowser onSelect={(topic,design)=>(window.desktop as any)?.mediaWindow?.selectNotice(topic,design)??false}/></main>;
  if(countdownsOpen&&!isAudio)return <main className="cloud-media-browser countdown-mode"><header className="media-window-header"><h1>{tx("Countdown-Bibliothek")}</h1><button onClick={()=>setCountdownsOpen(false)}>{tx("Zurück zu Medien")}</button></header><CountdownPresetBrowser purpose={purpose} onSelect={id=>(window.desktop as any)?.mediaWindow?.selectCountdown(id)??false}/></main>;
  return (
    <main
      className={`cloud-media-browser ${isAudio ? "audio-browser" : ""} ${generatorOpen ? "generator-active" : ""}`}
      style={{ "--media-card-size": `${gridSize}px` } as any}
    >
      <header className="media-window-header">
        <div>
          <h1>{isAudio ? tx("Audiobrowser") : tx("Medienbibliothek")}</h1>
          <p>
            {isAudio
              ? tx("Musik aus dem Team-Cloudspeicher auswählen und als Playlist hinzufügen.")
              : tx("Medien zentral suchen, verwalten und für Präsentationen verwenden.")}
          </p>
        </div>
        <div
          className={`media-cloud-status ${cloudStatus?.online ? "online" : "offline"}`}
          title={(cloudStatus?.message?tx(cloudStatus.message):tx("Cloudstatus wird geprüft"))}
        >
          <Icon name={cloudStatus?.online ? "cloud_done" : "cloud_off"} />
          <span>{cloudStatus===null?tx("Cloudstatus wird geprüft"):cloudStatus.online?tx("Cloud verbunden"):tx("Cloud nicht erreichbar")}</span>
        </div>
      </header>
      {isAudio&&<SpotifyBrowser/>}
      {isAudio&&<MusicServiceLinks/>}
      {!isAudio && (
        <nav className="media-tabs"><button onClick={()=>setAdvertisingOpen(true)}>{tx("Externe Werbung")}</button>
          <button onClick={()=>{setGeneratorOpen(false);setCountdownsOpen(true)}}>{tx("Countdowns")}</button>
          {purpose==="item"&&<button onClick={()=>{setGeneratorOpen(false);setNoticesOpen(true)}}>{tx("Hinweisfolien")}</button>}
          <button
            className={!generatorOpen && tab === "cloud" ? "active" : ""}
            onClick={() => switchTab("cloud")}
          >{tx("Cloud-Medien")}</button>
          <button
            className={!generatorOpen && tab === "community" ? "active" : ""}
            onClick={() => switchTab("community")}
          >{tx("Community")}</button>
          <button
            className={!generatorOpen && tab === "unsplash" ? "active" : ""}
            onClick={() => switchTab("unsplash")}
          >
            <span className="unsplash-mini-mark" aria-hidden="true">
              <i />
              <i />
            </span>{" "}{tx("Unsplash")}</button>
          {prefs.aiEnabled && (
            <button
              className={generatorOpen ? "active" : ""}
              onClick={() => setGeneratorOpen(true)}
            >
              <Icon name="auto_awesome" /> {tx("KI-Motive")}</button>
          )}
        </nav>
      )}
      <div className="media-commandbar">
        <label className="media-search">
          <Icon name="search" />
          <input
            ref={searchRef}
            placeholder={
              tab === "unsplash"
                ? tx("Unsplash durchsuchen")
                : isAudio
                  ? tx("AUDIO DURCHSUCHEN")
                  : tx("Medien durchsuchen")
            }
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && tab === "unsplash")
                void searchUnsplash();
            }}
          />
        </label>
        {tab === "unsplash" && (
          <button onClick={() => void searchUnsplash(query, 1, false)}>
            <Icon name="search" /> {tx("Suchen")}</button>
        )}
        {!isAudio && (
          <select
            value={kind}
            onChange={(event) => setKind(event.target.value as "all"|CloudMediaAsset["kind"])}
          >
            <option value="all">{tx("Alle Medien")}</option>
            <option value="image">{tx("Bilder")}</option>
            <option value="video">{tx("Videos")}</option>
            <option value="audio">{tx("Audio")}</option>
            <option value="pdf">{tx("PDF")}</option>
          </select>
        )}
        <select value={sort} onChange={(event) => setSort(event.target.value)}>
          <option value="newest">{tx("Neueste zuerst")}</option>
          <option value="name">{tx("Name")}</option>
          <option value="size">{tx("Dateigröße")}</option>
        </select>
        <button className="primary" onClick={() => void beginUpload()}>
          <Icon name="cloud_upload" />{" "}
          {isAudio ? tx("AUDIO HOCHLADEN") : tx("MEDIEN HOCHLADEN")}
        </button>
      </div>
      <div className="media-viewbar">
        <span>
          <b>{totalMatches}</b> {totalMatches === 1 ? tx("Medium") : tx("Medien")}{" "}{tx("gefunden")}</span>
        <label title={tx("Größe der Medienkacheln")}>
          <Icon name="photo_size_select_small" />
          <input
            type="range"
            min="140"
            max="280"
            step="20"
            value={gridSize}
            onChange={(event) => {
              const value = Number(event.target.value);
              setGridSize(value);
              localStorage.setItem(
                "gottesdienstregie.media-grid-size",
                String(value),
              );
            }}
          />
          <Icon name="photo_size_select_large" />
        </label>
      </div>
      <div className="media-browser-body">
        <aside className="media-navigation">
          <b>{tx("Bibliothek")}</b>
          <button
            className={libraryFilter === "all" ? "active" : ""}
            onClick={() => {
              setLibraryFilter("all");
              setVisibleCount(30);
            }}
          >
            <Icon name={isAudio ? "library_music" : "perm_media"} />{" "}
            {isAudio ? tx("Alle Audiodateien") : tx("Alle Medien")}
          </button>
          <button
            className={libraryFilter === "recent" ? "active" : ""}
            onClick={() => {
              setLibraryFilter("recent");
              setVisibleCount(30);
            }}
          >
            <Icon name="schedule" /> {tx("Zuletzt verwendet")}</button>
          <button
            className={libraryFilter === "favorites" ? "active" : ""}
            onClick={() => {
              setLibraryFilter("favorites");
              setVisibleCount(30);
            }}
          >
            <Icon name="star" /> {tx("Favoriten")}</button>
          {isAudio && (
            <>
              <b>{tx("Playlist")}</b>
              <p>{audioSelection.length} {tx("Titel ausgewählt")}</p>
            </>
          )}
        </aside>
        <section className="media-content">
          {tab === "unsplash" && <p className="unsplash-terms-notice">{tx("Mit der Nutzung von Unsplash stimmst du automatisch den")} <a href="https://unsplash.com/de/nutzungsbedingungen" target="_blank" rel="noopener noreferrer" onClick={event=>{if(window.desktop){event.preventDefault();void window.desktop.openExternal(event.currentTarget.href)}}}>{tx("Nutzungsbedingungen")}</a> {tx("und")} <a href="https://unsplash.com/de/datenschutzregelungen" target="_blank" rel="noopener noreferrer" onClick={event=>{if(window.desktop){event.preventDefault();void window.desktop.openExternal(event.currentTarget.href)}}}>{tx("Datenschutzbedingungen")}</a> {tx("von Unsplash zu.")} <a href="https://unsplash.com/de/plus/lizenz" target="_blank" rel="noopener noreferrer" onClick={event=>{if(window.desktop){event.preventDefault();void window.desktop.openExternal(event.currentTarget.href)}}}>{tx("Unsplash+-Lizenz")}</a></p>}
          {tab === "unsplash" && !loading && (
            <div className="unsplash-category-brand">
              <span className="unsplash-mini-mark" aria-hidden="true">
                <i />
                <i />
              </span>
              <b>{tx("Unsplash")}</b>
              <small>{tx("Kostenlose Fotos durchsuchen")}</small>
            </div>
          )}
          {loading ? (
            <div className="media-state">
              <span className="media-loading" />
              <h2>{tx("Medien werden geladen …")}</h2>
            </div>
          ) : offline ? (
            <div className="media-state">
              <Icon name="cloud_off" />
              <h2>
                {tab === "unsplash"
                  ? tx("Unsplash nicht erreichbar")
                  : tx("Cloud nicht erreichbar")}
              </h2>
              <button
                onClick={() =>
                  tab === "unsplash" ? void searchUnsplash() : void refresh()
                }
              >{tx("Erneut versuchen")}</button>
            </div>
          ) : shown.length ? (
            <>
              {isAudio ? (
                <div className="audio-media-list">
                  {shown.map((item) => {
                    const checked = audioSelection.some(
                      (entry) => entry.id === item.id,
                    );
                    return (
                      <div key={item.id} className={`audio-media-row ${selected?.id === item.id ? "selected" : ""}`}>
                      <button
                        type="button"
                        className="audio-preview-toggle"
                        aria-pressed={previewId === item.id}
                        aria-label={(previewId === item.id ? tx("Vorhören beenden") : tx("Vorhören"))+": "+item.name}
                        title={previewId === item.id ? tx("Vorhören beenden") : tx("Vorhören")}
                        disabled={!item.downloadUrl}
                        onClick={() => togglePreview(item)}
                      ><Icon name={previewId === item.id ? "stop" : "play_arrow"} /></button>
                      <button
                        type="button"
                        className={`${selected?.id === item.id ? "selected" : ""} ${checked ? "checked" : ""}`}
                        aria-pressed={checked}
                        onClick={() => choose(item)}
                      >
                        <Icon
                          name={
                            checked ? "check_box" : "check_box_outline_blank"
                          }
                        />
                        <Icon name="audio_file" />
                        <span>
                          <b>{item.name}</b>
                          <small>
                            {(item.tags?.join(" · ")||tx("Team-Audio"))}
                          </small>
                        </span>
                        <small>
                          {(
                            item.extension ||
                            item.path.split(".").at(-1) ||
                            "Audio"
                          ).toUpperCase()}
                        </small>
                        <small>{bytes(item.size)}</small>
                      </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="cloud-media-grid">
                  {shown.map((item) => (
                    <button
                      key={item.id}
                      className={selected?.id === item.id ? "selected" : ""}
                      onClick={() => choose(item)}
                      onDoubleClick={() =>
                        context === "select" &&
                        void mediaWindow?.select(item, purpose)
                      }
                    >
                      {item.kind === "image" ? (
                        <img loading="lazy" src={item.downloadUrl} alt="" />
                      ) : (
                        <span className="media-kind">
                          <Icon
                            name={
                              item.kind === "video"
                                ? "movie"
                                : item.kind === "audio"
                                  ? "audio_file"
                                  : "picture_as_pdf"
                            }
                          />
                        </span>
                      )}
                      <span className="media-card-badges" aria-hidden="true">
                        {item.kind !== "image" && <span><Icon name={item.kind === "video" ? "movie" : item.kind === "audio" ? "music_note" : "picture_as_pdf"} />{tx(typeName(item.kind))}</span>}
                        {item.favorite && <span className="favorite-badge"><Icon name="star" /></span>}
                      </span>
                      <strong>{item.name}</strong>
                      <small>
                        {tx(typeName(item.kind))} · {bytes(item.size)}{item.favorite ? " · " + tx("Favorit") : ""}
                      </small>
                    </button>
                  ))}
                </div>
              )}
              <div className="media-load-controls">
                {totalMatches > visibleCount && (
                  <button
                    disabled={unsplashLoadingMore}
                    onClick={() => setVisibleCount((value) => value + 30)}
                  >
                    {unsplashLoadingMore ? tx("WIRD GELADEN …") : tx("Mehr laden")}
                  </button>
                )}
                {visibleCount > 30 && (
                  <button onClick={() => setVisibleCount(30)}>{tx("Weniger anzeigen")}</button>
                )}
              </div>
            </>
          ) : items.length > 0 ||
            query ||
            kind !== "all" ||
            libraryFilter !== "all" ? (
            <div className="media-state">
              <Icon name="filter_alt_off" />
              <h2>{tx("Keine passenden Medien gefunden")}</h2>
              <p>{tx("Bitte ändere den Suchbegriff oder setze die Filter zurück.")}</p>
              <button onClick={resetFilters}>{tx("Filter zurücksetzen")}</button>
            </div>
          ) : (
            <div className="media-state">
              <Icon name={tab === "community" ? "groups" : "cloud_upload"} />
              <h2>
                {tab === "community"
                  ? tx("Noch keine Community-Medien")
                  : isAudio
                    ? tx("Noch keine Audiodateien")
                    : tx("Noch keine Medien")}
              </h2>
              <p>
                {tab === "community"
                  ? tx("Noch keine freigegebenen Medien vorhanden.")
                  : tx("Lade bitte Dateien hoch. Erst nach erfolgreichem Cloud-Upload können sie verwendet werden.")}
              </p>
              {tab === "cloud" && (
                <button className="primary" onClick={() => void beginUpload()}>{tx("Hochladen")}</button>
              )}
            </div>
          )}
        </section>
        <aside className="media-details">
          {selected ? (
            <>
              <button className="detail-preview" onClick={()=>selected.kind==='image'&&setZoomOpen(true)} aria-label={tx("Vorschau vergrößern")}>
                {selected.kind === "image" ? (
                  <img src={selected.downloadUrl} alt="" />
                ) : selected.kind === "video" ? (
                  <video
                    controls
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    src={selected.downloadUrl}
                  />
                ) : selected.kind === "audio" ? (
                  <>
                    <Icon name="graphic_eq" />
                    <audio
                      controls
                      preload="metadata"
                      src={selected.downloadUrl}
                    />
                  </>
                ) : (
                  <Icon name="picture_as_pdf" />
                )}
              </button>
              {renaming?<div className="media-rename"><label htmlFor="media-rename-input">{tx("Name")}</label><input id="media-rename-input" autoFocus maxLength={300} value={renameDraft} onChange={event=>setRenameDraft(event.target.value)}/><small>{renameDraft.length}/300</small><span><button onClick={()=>{setRenameDraft(selected.name);setRenaming(false)}}>{tx("ABBRECHEN")}</button><button disabled={!validateMediaName(renameDraft).ok||busy===selected.id} onClick={()=>void renameSelected()}>{tx("Speichern")}</button></span></div>:<button className="media-name-display" onClick={()=>setRenaming(true)} title={tx("Name bearbeiten")}><strong>{selected.name}</strong><Icon name="edit"/></button>}
              <dl>
                <dt>{tx("Typ")}</dt>
                <dd>{tx(typeName(selected.kind))}</dd>
                <dt>{tx("Dateigröße")}</dt>
                <dd>{bytes(selected.size)}</dd>
                <dt>{tx("Format")}</dt>
                <dd>
                  {selected.extension ||
                    selected.path.split(".").at(-1)?.toUpperCase()}
                </dd>
                <dt className="ai-metadata"><Icon name="smart_toy"/> {tx("KI-generiert")}</dt>
                <dd>{isAiGenerated(selected)?tx("Ja"):tx("Nein")}</dd>
                <dt>{tx("Quelle")}</dt>
                <dd>{tab === "unsplash" ? tx("Unsplash") : tx("Team-Cloud")}</dd>
              </dl>
              <div className="detail-actions">
                <button
                  disabled={busy === selected.id}
                  className={selected.favorite ? "favorite active" : "favorite"}
                  onClick={() => void toggleFavorite(selected)}
                >
                  {selected.favorite?<span className="favorite-star-icon"><Icon name="star"/></span>:<Icon name="star_outline"/>}
                  {selected.favorite ? tx("Favorit entfernen") : tx("Als Favorit")}
                </button>
                {context === "select" && !isAudio && (
                  <button className="primary" onClick={useSelected}>{tx("Verwenden")}</button>
                )}
                {tab !== "unsplash" && (
                  <button
                    className="danger"
                    disabled={busy === selected.id}
                    onClick={() => void remove()}
                  >
                    <Icon name="delete" /> {tx("Löschen")}</button>
                )}
              </div>
            </>
          ) : (
            <div className="detail-empty">
              <Icon name="info" />
              <span>{tx("Wähle bitte ein Medium aus.")}</span>
            </div>
          )}
        </aside>
      </div>
      {isAudio && context === "select" && (
        <footer className="audio-selection-tray">
          <div>
            <b>{audioSelection.length} {tx("Titel ausgewählt")}</b>
            <span>{tx("Reihenfolge durch Ziehen ändern")}</span>
          </div>
          <div className="audio-selection-chips">
            {audioSelection.map((item, index) => (
              <span
                key={item.id}
                draggable
                onDragStart={(event) =>
                  event.dataTransfer.setData("text/plain", String(index))
                }
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) =>
                  reorder(
                    Number(event.dataTransfer.getData("text/plain")),
                    index,
                  )
                }
              >
                <Icon name="drag_indicator" />
                {item.name}
                <button
                  onClick={() =>
                    setAudioSelection((list) =>
                      list.filter((entry) => entry.id !== item.id),
                    )
                  }
                >
                  <Icon name="close" />
                </button>
              </span>
            ))}
          </div>
          <button onClick={() => setAudioSelection([])}>{tx("Leeren")}</button>
          <button onClick={() => void mediaWindow?.close()}>{tx("Abbrechen")}</button>
          <button
            className="primary"
            disabled={!audioSelection.length || !targetId}
            onClick={useSelected}
          >{tx("Hinzufügen")}</button>
        </footer>
      )}
      {zoomOpen&&selected?.kind==='image'&&<div className="media-zoom-backdrop" role="dialog" aria-modal="true" onMouseDown={event=>event.target===event.currentTarget&&setZoomOpen(false)}><section><header><b>{selected.name}</b><button onClick={()=>setZoomOpen(false)}><Icon name="close"/></button></header><div className="media-zoom-canvas"><img src={selected.downloadUrl} alt={selected.name} style={{transform:`scale(${zoom})`}}/></div><footer><button onClick={()=>setZoom(.25)}>{tx("Anpassen")}</button><button onClick={()=>setZoom(1)}>100 %</button><button onClick={()=>setZoom(value=>Math.max(.25,value-.25))}><Icon name="remove"/></button><span>{Math.round(zoom*100)} %</span><button onClick={()=>setZoom(value=>Math.min(4,value+.25))}><Icon name="add"/></button></footer></section></div>}
      {staged.length > 0 && (
        <div className="media-upload-backdrop">
          <section className="media-upload-dialog">
            <header>
              <div>
                <h2>{isAudio ? tx("AUDIO HOCHLADEN") : tx("MEDIEN HOCHLADEN")}</h2>
                <p>{tx("Nach erfolgreichem Upload steht die Datei im Team-Cloudspeicher bereit.")}</p>
              </div>
              <button onClick={() => setStaged([])}>
                <Icon name="close" />
              </button>
            </header>
            <div className="upload-preview">
              <Icon name={isAudio ? "audio_file" : "cloud_upload"} />
              <span>{staged.map((item) => item.fileName).join(", ")}</span>
            </div>
            <label>{tx("Name")}<input
                value={uploadName}
                onChange={(event) => setUploadName(event.target.value)}
              />
            </label>
            <label>{tx("Interpret / Schlagwörter")}<input
                placeholder={tx("z. B. Instrumental, Worship")}
                value={uploadTags}
                onChange={(event) => setUploadTags(event.target.value)}
              />
            </label>
            {busy === "upload" && (
              <div className="media-upload-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={uploadProgress}>
                <i style={{ width: `${uploadProgress}%` }} />
                <span>{uploadProgress}%</span>
              </div>
            )}
            <footer>
              <button disabled={busy === "upload"} onClick={() => setStaged([])}>{tx("ABBRECHEN")}</button>
              <button
                className="primary"
                disabled={busy === "upload"}
                onClick={() => void upload()}
              >
                {busy === "upload" ? tx("WIRD HOCHGELADEN …") : tx("JETZT HOCHLADEN")}
              </button>
            </footer>
          </section>
        </div>
      )}
      {deleteTarget && (
        <div
          className="media-upload-backdrop"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setDeleteTarget(null)
          }
        >
          <section
            className="media-delete-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="media-delete-title"
          >
            <Icon name="delete_forever" />
            <h2 id="media-delete-title">{tx("Medium löschen?")}</h2>
            <p>
              <b>{deleteTarget.name}</b> {tx("wird dauerhaft aus der Team-Medienbibliothek entfernt. Cloud-Dateien, die noch in einer Präsentation verwendet werden, bleiben geschützt.")}</p>
            <footer>
              <button onClick={() => setDeleteTarget(null)}>{tx("ABBRECHEN")}</button>
              <button
                className="danger"
                disabled={busy === deleteTarget.id}
                onClick={() => void remove()}
              >
                {busy === deleteTarget.id
                  ? tx("WIRD GELÖSCHT …")
                  : tx("DAUERHAFT LÖSCHEN")}
              </button>
            </footer>
          </section>
        </div>
      )}
      {generatorOpen && (
        <section className="media-generator-workspace" aria-label={tx("KI-Motive")}>
          <header>
            <div>
              <Icon name="auto_awesome" />
              <span>
                <h2>{tx("KI-Motive")}</h2>
                <small>{tx("Bild oder Videohintergrund gestalten")}</small>
              </span>
            </div>
          </header>
          <div className="generator-output-tabs">
            <button
              className={generatorOutput === "image" ? "active" : ""}
              onClick={() => setGeneratorOutput("image")}
            >
              <Icon name="image" /> {tx("Bild")}</button>
            <button
              className={generatorOutput === "video" ? "active" : ""}
              onClick={() => setGeneratorOutput("video")}
            >
              <Icon name="movie" /> {tx("Videohintergrund")}</button>
          </div>
          <label>{tx("Motivbeschreibung")}<textarea
              rows={8}
              maxLength={1600}
              value={generatorPrompt}
              onChange={(event) => setGeneratorPrompt(event.target.value)}
              placeholder={tx("Beschreibe bitte Landschaft oder Stadt, Tageszeit, Licht, Kameraperspektive, freie Textflächen, Farben und Atmosphäre möglichst genau.")}
            />
          </label>
          <div className="generator-prompt-actions">
            <small>{generatorPrompt.length} {tx("/ 1600 Zeichen")}</small>
            <button
              onClick={() =>
                setGeneratorPrompt(
                  generatorIdeas[
                    Math.floor(Math.random() * generatorIdeas.length)
                  ],
                )
              }
            >
              <Icon name="refresh" /> {tx("Andere Beschreibung")}</button>
          </div>
          <div className="generator-select-grid">
            <label>{tx("Szenenkategorie")}<select
                value={generatorScene}
                onChange={(event) => setGeneratorScene(event.target.value)}
              >
                {generatorScenes.map(([value, label]) => (
                  <option key={value} value={value}>
                    {tx(label)}
                  </option>
                ))}
              </select>
            </label>
            <label>{tx("Gestaltungsstil")}<select
                value={generatorStyle}
                onChange={(event) => setGeneratorStyle(event.target.value)}
              >
                {generatorStyles.map(([value, label]) => (
                  <option key={value} value={value}>
                    {tx(label)}
                  </option>
                ))}
              </select>
            </label>
            {generatorOutput === "video" && (
              <label className="generator-duration">{tx("Videolänge:")} <b>{generatorDuration} {tx("Sekunden")}</b>
                <input
                  type="range"
                  min="30"
                  max="60"
                  step="5"
                  value={generatorDuration}
                  onChange={(event) =>
                    setGeneratorDuration(Number(event.target.value))
                  }
                />
                <span>{tx("30 s")}</span>
                <span>{tx("60 s")}</span>
              </label>
            )}
          </div>
          <div className="generator-advanced-grid">
            <label>{tx("Seitenverhältnis")}<select value={generatorAspectRatio} onChange={event=>setGeneratorAspectRatio(event.target.value as GeneratorAspectRatio)}><option>16:9</option><option>4:3</option><option>1:1</option><option>9:16</option></select></label>
            <label>{tx("Qualität")}<select value={generatorQuality} onChange={event=>setGeneratorQuality(event.target.value as GeneratorQuality)}><option value="standard">{tx("Standard")}</option><option value="high">{tx("Hoch")}</option></select></label>
            <label className="generator-motion">{tx("Nicht anzeigen")}<textarea rows={2} maxLength={300} value={generatorNegativePrompt} onChange={event=>setGeneratorNegativePrompt(event.target.value)} placeholder={tx("Unerwünschte Inhalte, Stilmittel oder Objekte")}/><small>{generatorNegativePrompt.length} {tx("/ 300 Zeichen")}</small></label>
            {generatorOutput==='video'&&<label>{tx("Bewegung")}<select value={generatorMotion} onChange={event=>setGeneratorMotion(event.target.value as GeneratorMotion)}><option value="zoom">{tx("Sanfter Zoom")}</option><option value="pan">{tx("Kamerafahrt")}</option><option value="parallax">{tx("Parallax")}</option></select></label>}
          </div>
          <aside className={`generator-live-preview ratio-${generatorAspectRatio.replace(':','-')}`} aria-label={tx("Motivvorschau")}>
            <small className="generator-preview-label">{tx("Vorschau")}</small><div className={`generator-preview-art style-${generatorStyle}${generatedDraft?' has-result':''}`}>
              {generatedDraft?.kind==='image'?<img src={generatedDraft.downloadUrl} alt={tx("Erstelltes KI-Motiv")}/>:generatedDraft?.kind==='video'?<video src={generatedDraft.downloadUrl} autoPlay muted loop playsInline/>:<><Icon name={generatorOutput==='video'?'movie':'image'}/><strong>{tx("VORSCHAU")}</strong><span>{tx(generatorScenes.find(([value])=>value===generatorScene)?.[1]??'')}</span><small>{tx(generatorStyles.find(([value])=>value===generatorStyle)?.[1]??'')}</small></>}
              {generating&&<span className="generator-mini-spinner" role="status" aria-label={tx("Motiv wird erstellt")}/>}
            </div>
            {generatedDraft&&<p>{tx("Das Motiv ist fertig. Speichere es in der Medienbibliothek oder erstelle eine neue Variante.")}</p>}
          </aside>
          <footer>
            <AiGenerationStatus active={generating} error={generatorError} onRetry={()=>void generateLocal()} reducedMotion={prefs.reduceMotion}/>
            {generatedDraft?<div className="generator-result-actions"><button disabled={generating||busy==='save-generated'} onClick={()=>void generateLocal()}>{tx("Neu generieren")}</button><button className="primary" disabled={busy==='save-generated'} onClick={()=>void saveGenerated()}>{busy==='save-generated'?tx("Wird gespeichert …"):tx("IN MEDIENBIBLIOTHEK SPEICHERN")}</button></div>:<button className="primary" disabled={!generatorPrompt.trim()||generating} onClick={()=>void generateLocal()}>{(generating?tx("WIRD ERSTELLT · {value1} S …",{value1:String(generatorDuration)}):(generatorOutput==='video'?tx("VIDEO ERSTELLEN"):tx("MOTIV ERSTELLEN")))}</button>}
          </footer>
        </section>
      )}
    </main>
  );
}
