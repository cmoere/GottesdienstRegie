import {renderClozeText} from './cloze';
import {MotionBackground} from './motionBackgrounds';
import {ShazamQr} from './ShazamQr';
import {SocialNetworksView} from './socialNetworks/SocialNetworksView';
import {WeatherWarningSlide} from './weatherWarnings/WeatherWarningSlide';
import {DonationView} from './donation/DonationView';
import {ChurchOverviewView} from './churchOverview/ChurchOverviewView';
import {slideOutputLayout,outputLength} from './slideOutputLayout';
import {shapeByKind,shapeGeometry} from './shapeCatalog';
import {ShapeVector} from './ShapeVector';
import {cssPaint,colorWithAlpha} from './colorModel';
import {UiIcon} from './icons/UiIcon';
import {EventOverviewHeader,EventOverviewFooter} from './EventOverviewChrome';
import {ExternalLoopElement} from './externalLoop/Element';
import {readPowerPointSurface} from './powerPointLiveModel';
import {ActiveClockLoopView} from './clockLoop/ClockLoopView';
import {normalizeClockSettings} from './clockLoop/model';
import {paginateReducedMotionEvents} from './eventPagination';
import {EventScrollViewport,useEventPresentationClock} from './EventScrollViewport';
import {prepareEventOverview,EVENT_TABLE_ROWS_PER_PAGE,EVENT_TABLE_PAGE_MS} from './eventOverviewPresentation';
import {EventOverviewTable} from './EventOverviewTable';
import {SaalscreenSlide} from './saalscreen/SaalscreenSlide';
import {prepareAnnouncementPages} from './announcementDesign';
import {buildAnnouncementSlide} from './announcementLive';
import {announcementSettings} from './announcementSettings';
import {AnnouncementRichText} from './AnnouncementRichTextRenderer';
import {AnnouncementScrollingText} from './AnnouncementScrollingText';
import { memo, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {SermonElement} from './sermons/SermonElement';
import {ScreenQuizFrame} from './screenQuiz/ScreenQuizFrame';
import {CountdownView} from './CountdownView';
import {remainingCountdownMs} from './countdownClock';
import {AppClock} from './community/AppClock';
import type { Slide, SlideElement } from "./store";
import { fontStack } from "./fonts";
import {readTextRuns,TextRunsContent} from './textRuns';
import {useVectorImage} from './vectorImage';
import {
  applyAudioRoute,
  defaultAudioRouting,
  type AudioRoute,
} from "./audioRouting";
import { usePreferences } from "./preferences";

import { translatedSlide, translationBlocks } from "./songTranslation";
import {
  getNowPlayingState,
  normalizeNowPlayingSettings,
  nowPlayingDisplay,
} from "./nowPlayingModel";
import type { BackgroundAudioState } from "./BackgroundAudioEngine";
import {EventTitle} from './EventTitle';
import {
  eventSlideItems,
  getLatestPublicEvents,
  normalizeEventSlideSettings,
  type LatestPublicEvent,
} from "./dynamicEventSlide";

export type SlideRendererMode = "editor" | "preview" | "thumbnail" | "live" | "mirror";

/** Song cover; a cover that cannot be loaded falls back to the symbol instead of a broken image. */
function NowPlayingCover({url,icon}:{url:string;icon:string}){const [failed,setFailed]=useState(false);return url&&!failed?<img src={url} alt="" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:<UiIcon name={icon}/>}
export function elementStyle(element: SlideElement): CSSProperties {
  const value = element.properties;
  const systemHeader=element.id.endsWith("-announcement-info-mark")||element.id.endsWith("-announcement-info-label");
  const shadows =
    [String(value.textShadow ?? ""), String(value.textGlow ?? "")]
      .filter(Boolean)
      .join(", ") || "none";
  return {
    left: systemHeader?outputLength(element.x/19.2):`${element.x / 19.2}%`,
    top: `${element.y / 10.8}%`,
    width: systemHeader?outputLength(element.width/19.2):`${element.width / 19.2}%`,
    height: `${element.height / 10.8}%`,
    opacity: element.opacity,
    transform: `rotate(${element.rotation}deg) scaleX(${value.flipX === true ? -1 : 1}) scaleY(${value.flipY === true ? -1 : 1})`,
    zIndex: element.zIndex,
    color: String(value.color ?? "#fff"),
    fontFamily: fontStack(String(value.fontFamily ?? "Inter")),
    fontWeight: Number(value.fontWeight ?? 400),
    fontStyle: String(
      value.fontStyle ?? "normal",
    ) as CSSProperties["fontStyle"],
    fontSize: outputLength(Number(value.fontSize ?? 48) / 19.2),
    lineHeight: Number(value.lineHeight ?? 1.15),
    letterSpacing: outputLength(Number(value.letterSpacing ?? 0) / 19.2),
    textAlign: (value.align ?? "center") as CSSProperties["textAlign"],
    textShadow: shadows,
    textDecoration: value.textDecoration==="underline"?"underline":undefined,
    ...(typeof value.shadow==="string"&&value.shadow?{filter:cssDropShadow(value.shadow)}:{}),
    WebkitTextStroke: String(value.textOutline ?? "") || undefined,
    padding: outputLength(Number(value.padding ?? 0) / 19.2),
    // Notice objects ("NEU!", "Jetzt anmelden" …): coloured, rounded text background. Absent on all other text.
    ...(typeof value.textBackground==="string"&&value.textBackground?{background:value.textBackground,borderRadius:outputLength(Number(value.cornerRadius??0)/19.2),justifyContent:"center"}:{}),
    alignItems:
      value.verticalAlign === "top"
        ? "flex-start"
        : value.verticalAlign === "bottom"
          ? "flex-end"
          : "center",
  };
}

function routingWithDefaults(
  value: ReturnType<typeof usePreferences.getState>["audioRouting"],
) {
  return {
    ...defaultAudioRouting,
    ...value,
    video: { ...defaultAudioRouting.video, ...value?.video },
    preview: { ...defaultAudioRouting.preview, ...value?.preview },
  };
}

function RoutedMedia({
  kind,
  element,
  mode,
  style,
  src,
}: {
  kind: "video" | "audio";
  element: SlideElement;
  mode: SlideRendererMode;
  style: CSSProperties;
  src: string;
}) {
  const ref = useRef<HTMLMediaElement>(null),
    routingValue = usePreferences((state) => state.audioRouting),
    properties = element.properties,
    route: AudioRoute = mode === "live" ? "video" : "preview";
  useEffect(() => {
    const media = ref.current;
    if (!media || mode === "thumbnail") return;
    if(mode==='mirror'){media.muted=true;media.volume=0;return}
    const routing = routingWithDefaults(routingValue),
      config = routing[route];
    void applyAudioRoute(media, routing, route).then(() => {
      media.volume = Math.max(
        0,
        Math.min(
          1,
          ((config.volume / 100) * Number(properties.volume ?? 100)) / 100,
        ),
      );
      media.muted = config.muted || properties.muted === true;
    });
  }, [routingValue, route, mode, properties.volume, properties.muted]);
  const common = {
    // Live slide media that announcements wait for or pause (never camera feeds or mirrors).
    ...(mode === "live" ? {"data-announcement-media": ""} : {}),
    className: "slide-renderer-element media",
    style,
    src,
    autoPlay: (mode === "live" || mode==='mirror') && properties.autoplay !== false,
    loop: properties.loop === true,
    muted:
      properties.muted === true ||
      mode === "mirror" ||
      mode === "thumbnail" ||
      routingWithDefaults(routingValue)[route].muted,
    controls: mode === "editor" || mode === "preview",
    preload: mode === "thumbnail" ? "none" : "metadata",
    onEnded: () => {
      if (mode === "live")
        (window.desktop as any)?.notifyMediaEnded(
          String(properties.endBehavior ?? "nextSlide"),
        );
    },
  } as const;
  return kind === "video" ? (
    <video
      ref={ref as React.RefObject<HTMLVideoElement>}
      {...common}
      playsInline
    />
  ) : (
    <audio
      ref={ref as React.RefObject<HTMLAudioElement>}
      {...common}
      className="slide-renderer-element audio-player"
      preload="metadata"
    />
  );
}

function LiveVideoInput({
  element,
  mode,
  style,
}: {
  element: SlideElement;
  mode: SlideRendererMode;
  style: CSSProperties;
}) {
  const ref = useRef<HTMLVideoElement>(null),
    [error, setError] = useState(false),
    properties = element.properties,
    routingValue = usePreferences((state) => state.audioRouting);
  useEffect(() => {
    if (mode === "thumbnail" || !properties.deviceId) return;
    let active = true,
      stream: MediaStream | undefined;
    void navigator.mediaDevices
      .getUserMedia({
        video: {
          deviceId: { exact: String(properties.deviceId) },
          width: { ideal: Number(properties.width ?? 1920) },
          height: { ideal: Number(properties.height ?? 1080) },
          frameRate: { ideal: Number(properties.frameRate ?? 30) },
        },
        audio: mode!=='mirror'&&properties.audioEnabled === true,
      })
      .then((value) => {
        if (!active) {
          value.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = value;
        if (ref.current) {
          ref.current.srcObject = value;
          const routing = routingWithDefaults(routingValue),
            route: AudioRoute = mode === "live" ? "video" : "preview";
          void applyAudioRoute(ref.current, routing, route);
          ref.current.volume = Math.max(
            0,
            Math.min(
              1,
              ((routing[route].volume / 100) *
                Number(properties.volume ?? 100)) /
                100,
            ),
          );
          ref.current.muted =
            mode !== "live" ||
            properties.audioEnabled !== true ||
            routing[route].muted;
          void ref.current.play();
        }
        setError(false);
      })
      .catch(() => setError(true));
    return () => {
      active = false;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [
    mode,
    properties.deviceId,
    properties.width,
    properties.height,
    properties.frameRate,
    properties.audioEnabled,
    properties.volume,
    routingValue,
  ]);
  if (mode === "thumbnail")
    return (
      <div className="slide-renderer-element web-placeholder" style={style}>
        LIVE
      </div>
    );
  return (
    <div
      className="slide-renderer-element video-input-frame"
      style={{
        ...style,
        overflow: "hidden",
        display: "grid",
        placeItems: "center",
        background: "#000",
      }}
    >
      {error ? (
        <strong>KEIN SIGNAL</strong>
      ) : (
        <video
          ref={ref}
          autoPlay
          playsInline
          muted={mode !== "live" || properties.audioEnabled !== true}
          style={{
            width: "100%",
            height: "100%",
            objectFit: String(
              properties.fit ?? "contain",
            ) as CSSProperties["objectFit"],
            clipPath: `inset(${Number(properties.cropTop ?? 0)}% ${Number(properties.cropRight ?? 0)}% ${Number(properties.cropBottom ?? 0)}% ${Number(properties.cropLeft ?? 0)}%)`,
            filter: `brightness(${Number(properties.brightness ?? 100)}%) contrast(${Number(properties.contrast ?? 100)}%) saturate(${Number(properties.saturation ?? 100)}%) hue-rotate(${Number(properties.hue ?? 0)}deg)`,
          }}
        />
      )}
    </div>
  );
}

function TimedText({
  element,
  mode,
  style,
  startedAtMs,
}: {
  element: SlideElement;
  mode: SlideRendererMode;
  style: CSSProperties;
  startedAtMs:number;
}) {
  const duration = Math.max(
      0,
      Number(element.properties.timerDurationSeconds ?? 0),
    ),
    [now, setNow] = useState(()=>AppClock.now().getTime());
  useEffect(() => {
    setNow(AppClock.now().getTime());
    if ((mode !== "live"&&mode!=='mirror') || duration <= 0) return;
    const timer = setInterval(()=>setNow(AppClock.now().getTime()),250);
    return () => clearInterval(timer);
  }, [duration, mode, element.id,startedAtMs]);
  const live=mode==='live'||mode==='mirror',left=Math.ceil(remainingCountdownMs(duration*1000,startedAtMs,live?now:startedAtMs)/1000);
  if(element.properties.countdownPresetId||element.properties.screenQuiz===true)return <div className="slide-renderer-element" style={style}><CountdownView presetId={String(element.properties.countdownPresetId)} durationMs={duration*1000} startedAtMs={startedAtMs} nowMs={live?now:startedAtMs} screenQuiz={element.properties.screenQuiz===true} quizProperties={element.properties} staticPreview={!live}/></div>;
  const value =
    left === 0 && element.properties.timerEndText
      ? String(element.properties.timerEndText)
      : `${Math.floor(left / 60)
          .toString()
          .padStart(2, "0")}:${(left % 60).toString().padStart(2, "0")}`;
  return (
    <div className="slide-renderer-element text timer-text" style={style}>
      {value}
    </div>
  );
}

function RenderElement({
  element,
  mode,
  startedAtMs,
}: {
  element: SlideElement;
  mode: SlideRendererMode;
  startedAtMs:number;
}) {
  if (!element.visible) return null;
  const style = withEntrance(elementStyle(element),element,mode),
    properties = element.properties,
    src = String(properties.src ?? properties.url ?? "");
  if (element.type === "loop") {
    const loopType = String(properties.loopType ?? "announcement");
    if(loopType==='losung'||loopType==='news'||loopType==='football'||loopType==='weather'||loopType==='transit')return <ExternalLoopElement properties={properties} style={style} mode={mode}/>;
    if(loopType==='socialNetworks')return <div className="slide-renderer-element" style={style}><SocialNetworksView properties={properties}/></div>;
    if(loopType==='weatherWarning')return <div className="slide-renderer-element" style={style}><WeatherWarningSlide preview={mode==='thumbnail'||mode==='editor'}/></div>;
    if(loopType==='donation')return <div className="slide-renderer-element" style={style}><DonationView properties={properties}/></div>;
    if(loopType==='communionOverview'||loopType==='serviceOverview')return <div className="slide-renderer-element" style={style}><ChurchOverviewView kind={loopType==='communionOverview'?'communion':'services'} properties={properties}/></div>;
    if(loopType==='sermons')return <div className="slide-renderer-element" style={style}><SermonElement properties={properties} startedAtMs={startedAtMs} staticPreview={mode==='thumbnail'||mode==='editor'}/></div>;
    if(loopType==='screenQuiz')return <div className="slide-renderer-element" style={style}><ScreenQuizFrame properties={properties} startedAtMs={startedAtMs} staticPreview={mode!=='live'&&mode!=='mirror'}/></div>;
    if (loopType === "clock") return <div className="slide-renderer-element" style={style}><ActiveClockLoopView settings={normalizeClockSettings(properties)} staticPreview={mode==='thumbnail'||mode==='editor'}/></div>;
    if(loopType==='announcement')return mode==='live'||mode==='mirror'?<div className="slide-renderer-element" style={style}/>:<AnnouncementLoopPreview style={style} properties={properties}/>;
    if (loopType === "nowPlaying")
      return <NowPlayingLoopElement style={style} properties={properties} />;
    if (loopType === "event" || loopType === "nextEvents" || loopType === "today")
      return <EventLoopElement style={style} properties={properties} live={mode==='live'||mode==='mirror'} staticPreview={mode==='thumbnail'||mode==='editor'} />;
    return (
      <div
        className="slide-renderer-element loop-surface"
        style={{
          ...style,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "4%",
          background: String(properties.background ?? "#ffffff"),
          color: String(properties.color ?? "#000000"),
        }}
      >
        <strong>{String(properties.title ?? "Aktuelle Infos")}</strong>
        <span>{String(properties.text ?? "")}</span>
      </div>
    );
  }
  if (element.type === "image" && src)
    return <ImageElement style={style} properties={properties} src={src} mode={mode}/>;
  if (element.type === "video" && src)
    return (
      <RoutedMedia
        kind="video"
        element={element}
        mode={mode}
        style={style}
        src={src}
      />
    );
  if (element.type === "audio" && src)
    return mode === "thumbnail" ? (
      <div className="slide-renderer-element web-placeholder" style={style}>
        AUDIO
      </div>
    ) : (
      <RoutedMedia
        kind="audio"
        element={element}
        mode={mode}
        style={style}
        src={src}
      />
    );
  if (element.type === "videoInput")
    return <LiveVideoInput element={element} mode={mode} style={style} />;
  if (element.type === "web" && src) {
    const proxy = String(properties.proxyUrl ?? ""),
      resolved =
        properties.proxyEnabled && proxy
          ? proxy.includes("{url}")
            ? proxy.replace("{url}", encodeURIComponent(src))
            : `${proxy}${encodeURIComponent(src)}`
          : src,
      sandbox = [
        "allow-scripts",
        "allow-same-origin",
        "allow-presentation",
        properties.allowForms !== false ? "allow-forms" : "",
        properties.allowPopups === true ? "allow-popups" : "",
      ]
        .filter(Boolean)
        .join(" ");
    return mode === "thumbnail" ? (
      <div className="slide-renderer-element web-placeholder" style={style}>
        WEB
      </div>
    ) : (
      <iframe
        className="slide-renderer-element web"
        style={{
          ...style,
          zoom: `${Number(properties.zoom ?? 100)}%`,
          pointerEvents: properties.allowInteraction === true ? "auto" : "none",
        }}
        src={resolved}
        title="Web content"
        referrerPolicy={
          properties.referrerPolicy === "strict-origin-when-cross-origin"
            ? "strict-origin-when-cross-origin"
            : "no-referrer"
        }
        allow={properties.webAudio === true ? "autoplay" : ""}
        sandbox={sandbox}
      />
    );
  }
  if(element.type==='shape'&&shapeByKind(String(properties.shapeKind)).vector){
    const shape=shapeGeometry(String(properties.shapeKind),properties.frameThickness,{depth:properties.shapeDepth,angle:properties.shapeProjection});
    return <ShapeVector className={'slide-renderer-element shape shape-'+shape.kind} shape={shape} style={style} properties={properties}/>;
  }
  if (element.type === "shape") {
    const kind = String(properties.shapeKind ?? "rectangle"),
      paths: Record<string, string> = {
        triangle: "polygon(50% 0,100% 100%,0 100%)",
        diamond: "polygon(50% 0,100% 50%,50% 100%,0 50%)",
        pentagon: "polygon(50% 0,100% 38%,82% 100%,18% 100%,0 38%)",
        hexagon: "polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)",
        octagon:
          "polygon(30% 0,70% 0,100% 30%,100% 70%,70% 100%,30% 100%,0 70%,0 30%)",
        star: "polygon(50% 0,61% 34%,98% 35%,68% 56%,79% 91%,50% 70%,21% 91%,32% 56%,2% 35%,39% 34%)",
        burst:
          "polygon(50% 0,60% 25%,79% 7%,78% 34%,100% 30%,84% 50%,100% 70%,76% 66%,79% 93%,60% 75%,50% 100%,40% 75%,21% 93%,24% 66%,0 70%,16% 50%,0 30%,24% 34%,21% 7%,40% 25%)",
        arrow: "polygon(0 32%,62% 32%,62% 8%,100% 50%,62% 92%,62% 68%,0 68%)",
        chevron: "polygon(0 0,58% 0,100% 50%,58% 100%,0 100%,42% 50%)",
        speech: "polygon(0 0,100% 0,100% 78%,30% 78%,15% 100%,18% 78%,0 78%)",
        cross:
          "polygon(38% 0,62% 0,62% 38%,100% 38%,100% 62%,62% 62%,62% 100%,38% 100%,38% 62%,0 62%,0 38%,38% 38%)",
        parallelogram: "polygon(22% 0,100% 0,78% 100%,0 100%)",
        trapezoid: "polygon(20% 0,80% 0,100% 100%,0 100%)",
        heart:
          "polygon(50% 92%,8% 50%,4% 28%,12% 10%,30% 3%,50% 20%,70% 3%,88% 10%,96% 28%,92% 50%)",
        lightning: "polygon(55% 0,20% 54%,46% 54%,34% 100%,82% 39%,55% 39%)",
        shield: "polygon(50% 0,92% 15%,86% 66%,50% 100%,14% 66%,8% 15%)",
        cloud:
          "polygon(16% 78%,4% 65%,5% 45%,18% 34%,28% 35%,36% 14%,58% 7%,77% 21%,82% 38%,95% 47%,98% 67%,86% 82%,16% 82%)",
        home: "polygon(50% 0,100% 42%,88% 42%,88% 100%,60% 100%,60% 66%,40% 66%,40% 100%,12% 100%,12% 42%,0 42%)",
        moon: "polygon(78% 3%,56% 12%,39% 30%,34% 52%,41% 72%,58% 88%,80% 96%,61% 100%,37% 94%,17% 78%,5% 57%,7% 34%,22% 14%,45% 2%)",
      },
      clipPath = Object.hasOwn(paths,kind)?paths[kind]:undefined;
    if(clipPath&&(Number(properties.strokeWidth)>0||properties.fillEnabled===false)){
      // CSS borders are rectangular even when the fill is polygon-clipped.
      // Draw the outline on the same polygon, in slide units, instead.
      const width=Math.max(1,element.width),height=Math.max(1,element.height);
      const points=clipPath.slice(8,-1).split(',').map(pair=>pair.split(' ').map(value=>parseFloat(value))).map(([x,y])=>`${x*width/100},${y*height/100}`).join(' ');
      return <ShapeVector className={`slide-renderer-element shape shape-${kind}`} style={style} shape={{kind,name:kind,category:'Grundformen',viewBox:`0 0 ${width} ${height}`,path:'M'+points.replaceAll(' ','L')+'Z'}} properties={properties}/>;
    }
    return (
      <div
        className={`slide-renderer-element shape shape-${kind}`}
        style={{
          ...style,
          background: cssPaint(properties),
          border: `${outputLength(Math.max(0, Number(properties.strokeWidth ?? 0)) / 19.2)} solid ${properties.strokeOpacity===undefined?String(properties.stroke??'transparent'):colorWithAlpha(String(properties.stroke??'#000000'),properties.strokeOpacity)}`,
          borderRadius:
            kind === "ellipse"
              ? "50%"
              : kind === "rounded"
                ? outputLength(Number(properties.radius ?? 42) / 19.2)
                : 0,
          clipPath,
          boxSizing: "border-box",
        }}
      />
    );
  }
  if (element.type === "line")
    return (
      <div
        className="slide-renderer-element line"
        style={{
          ...style,
          background: String(properties.color ?? "#fff"),
          height: outputLength(Math.max(1, Number(properties.strokeWidth ?? 4)) / 19.2),
        }}
      />
    );
  if (element.type === "qr")
    return src ? (
      <img
        className="slide-renderer-element qr"
        data-announcement-qr={element.id.endsWith("-public-announcement-qr")||undefined}
        style={{ ...style, objectFit: "contain", background: "#fff" }}
        src={src}
        alt="QR-Code"
      />
    ) : (
      <div
        className="slide-renderer-element qr"
        style={{
          ...style,
          display: "grid",
          placeItems: "center",
          background: "#fff",
          color: "#102029",
        }}
      >
        {String(properties.text ?? properties.value ?? "QR-CODE")}
      </div>
    );
  if (
    element.type === "text" &&
    Number(properties.timerDurationSeconds ?? 0) > 0
  )
    return <TimedText element={element} mode={mode} style={style} startedAtMs={startedAtMs} />;
  return (
    <div
      className={`slide-renderer-element text ${properties.animation === "fade-in" && (mode === "live"||mode==='mirror') ? "element-animation-fade-in" : ""}`}
      style={properties.preparedAnnouncementText===true?{...style,display:'block',whiteSpace:'pre',overflow:'hidden'}:style}
    >
      {Number(properties.announcementScrollHeight)>0?<AnnouncementScrollingText properties={properties} startedAtMs={startedAtMs} live={mode==='live'||mode==='mirror'}/>:properties.preparedAnnouncementText===true?<AnnouncementRichText value={properties.announcementRichLines} text={String(properties.text??'')}/>:<ImportedTextContent properties={properties}/>}
    </div>
  );
}

/** „Veranstaltungen“ and „Nächste Termine“ in the table design = the Saalscreen 1:1; other designs and loops keep their own layouts. */
function EventLoopElement({style,properties,live=false,staticPreview=false}:{style:CSSProperties;properties:Record<string,string|number|boolean>;live?:boolean;staticPreview?:boolean}){
  const [reducedMotion,setReducedMotion]=useState(()=>window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??false);
  useEffect(()=>{const query=window.matchMedia?.("(prefers-reduced-motion: reduce)");const update=()=>setReducedMotion(query?.matches??false);query?.addEventListener("change",update);return()=>query?.removeEventListener("change",update)},[]);
  if((properties.loopType==='event'||properties.loopType==='nextEvents')&&normalizeEventSlideSettings(properties).design==='table')return <div className="slide-renderer-element loop-surface event-loop-surface event-design-saalscreen" style={{...style,background:'#ffffff',color:'#000000',overflow:'hidden'}}><SaalscreenSlide properties={properties} live={live} staticPreview={staticPreview} reduced={reducedMotion} /></div>;
  return <EventListLoopElement style={style} properties={properties} live={live}/>;
}

function EventListLoopElement({
  style,
  properties,
  live=false,
}: {
  style: CSSProperties;
  properties: Record<string, string | number | boolean>;
  live?:boolean;
}) {
  const [startedAt]=useState(()=>Date.now());
  // The table design turns pages instead of scrolling, so it needs a steady one-second clock.
  const {elapsed}=useEventPresentationClock(Number(properties.eventStartedAtMs)||startedAt,false,normalizeEventSlideSettings(properties).design==='table');
  const [events, setEvents] = useState<LatestPublicEvent[]>(() =>
    getLatestPublicEvents(),
  );
  useEffect(() => {
    if(live)return;
    const update = (message: Event) =>
      setEvents((message as CustomEvent<LatestPublicEvent[]>).detail);
    window.addEventListener("gottesdienstregie:community-events", update);
    return () =>
      window.removeEventListener("gottesdienstregie:community-events", update);
  }, [live]);
  const [reducedMotion,setReducedMotion]=useState(()=>window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??false);
  useEffect(()=>{const query=window.matchMedia?.("(prefers-reduced-motion: reduce)");const update=()=>setReducedMotion(query?.matches??false);query?.addEventListener("change",update);return()=>query?.removeEventListener("change",update)},[]);
  const settings = normalizeEventSlideSettings(properties),
    source = !live&&events.length
      ? { ...properties, eventItemsJson: JSON.stringify(events) }
      : properties,
    allItems = eventSlideItems(source),
    prepared=prepareEventOverview(source),
    pageDurationMs=prepared.pageDurationMs??EVENT_TABLE_PAGE_MS,
    eventPage=Math.floor(elapsed/pageDurationMs),
    pages=settings.design==='table'?Array.from({length:Math.max(1,Math.ceil(allItems.length/EVENT_TABLE_ROWS_PER_PAGE))},(_,index)=>allItems.slice(index*EVENT_TABLE_ROWS_PER_PAGE,(index+1)*EVENT_TABLE_ROWS_PER_PAGE)):reducedMotion?paginateReducedMotionEvents(allItems,prepared.titleWidth):[],
    items=settings.design==='table'||reducedMotion?(pages[Math.min(eventPage,pages.length-1)]??[]):allItems;
  return (
    <div
      data-reduced-motion={reducedMotion}
      className={`slide-renderer-element loop-surface event-loop-surface event-design-${settings.design}`}
      style={{
        ...style,
        background: settings.design==='table'?'#ffffff':String(properties.background ?? "#13333d"),
        color: settings.design==='table'?'#000000':String(properties.color ?? "#ffffff"),
      }}
    >
      {settings.design==="table"?(properties.eventHeaderVisible!==false&&<EventOverviewHeader/>):<small>NÄCHSTE VERANSTALTUNGEN</small>}
      {settings.design==='table'?<EventOverviewTable key={Math.min(eventPage,Math.max(0,pages.length-1))} items={items} elapsed={eventPage>=pages.length?pageDurationMs-1:elapsed%pageDurationMs} reduced={reducedMotion}/>:<EventScrollViewport plan={prepared.plan} elapsed={elapsed} reduced={reducedMotion}><div className="event-loop-list">
        {items.map((event, index) => (
          <article key={`${event.title}:${event.details}:${index}`}>
            <b>{String("eventNumber" in event?event.eventNumber:index + 1).padStart(2, "0")}</b>
            <div>
              <EventTitle title={event.title} elapsed={elapsed} startsAfterMs={prepared.titleStartsAfterMs?.[index]} designWidth={prepared.titleWidth}/>
              {event.details && <span>{event.details}</span>}
            </div>
          </article>
        ))}
      </div></EventScrollViewport>}
      {!items.length && <strong>Keine kommenden Veranstaltungen</strong>}
      {settings.design==="table"&&<EventOverviewFooter page={pages.length?Math.min(eventPage,pages.length-1)+1:1} total={pages.length} seconds={Math.ceil((pageDurationMs-elapsed%pageDurationMs)/1000)}/>}
    </div>
  );
}

function AnnouncementLoopPreview({style,properties}:{style:CSSProperties;properties:Record<string,string|number|boolean>}){
 const {qrEnabled:qrCode,qrSize}=announcementSettings(properties);
 const page=prepareAnnouncementPages({title:'Beispielmeldung',body:'Aktuelle Meldungen werden für diese Anzeige vorbereitet. Lange Texte scrollen langsam und bleiben vollständig lesbar. Der QR-Code bleibt an seiner Position.',qrCode,qrSize,design:properties.announcementDesign})[0];
 const slide=buildAnnouncementSlide({id:'announcement-preview',itemId:'preview',order:0,enabled:true,title:'',body:'',background:page.background,transition:'none',transitionDuration:0,notes:'',elements:[]},{title:'Beispielmeldung',text:page.bodyText,durationMs:15000,qrCode,qrReference:'https://example.org'},page,0,1);
 return <div className="slide-renderer-element announcement-loop-preview" style={style}><SlideRenderer slide={slide} mode="preview"/></div>;
}

function NowPlayingLoopElement({
  style,
  properties,
}: {
  style: CSSProperties;
  properties: Record<string, string | number | boolean>;
}) {
  const [state, setState] = useState<Partial<BackgroundAudioState>>(() =>
      getNowPlayingState(),
    ),
    [levels, setLevels] = useState([0.35, 0.8, 0.55, 0.7]);
  useEffect(() => {
    const update = (event: Event) =>
        setState((event as CustomEvent<BackgroundAudioState>).detail),
      level = (event: Event) =>
        setLevels((event as CustomEvent<{ levels: number[] }>).detail.levels);
    window.addEventListener("gottesdienstregie:background-audio", update);
    window.addEventListener("gottesdienstregie:audio-level", level);
    return () => {
      window.removeEventListener("gottesdienstregie:background-audio", update);
      window.removeEventListener("gottesdienstregie:audio-level", level);
    };
  }, []);
  const local = nowPlayingDisplay(state),
    live = local.active
      ? local
      : {
          active: properties.nowPlayingActive === true,
          title: String(properties.nowPlayingTitle ?? ""),
          artist: String(properties.nowPlayingArtist ?? ""),
          album: String(properties.nowPlayingAlbum ?? ""),
          artworkUrl: String(properties.nowPlayingArtwork ?? ""),
          source: String(properties.nowPlayingSource ?? ""),
        },
    settings = normalizeNowPlayingSettings(properties),
    caseText = (value: string) =>
      settings.textCase === "uppercase"
        ? value.toLocaleUpperCase("de-DE")
        : settings.textCase === "lowercase"
          ? value.toLocaleLowerCase("de-DE")
          : value;
  return (
    <div
      className={`slide-renderer-element now-playing-slide design-${settings.design} animation-${settings.animation} visualizer-${settings.visualizerStyle} position-${settings.visualizerPosition} ${settings.roundArtwork ? "round-artwork" : ""} ${live.active ? "is-playing" : "is-idle"}`}
      style={
        {
          ...style,
          background: settings.backgroundColor,
          color: settings.textColor,
          "--now-accent": settings.accentColor,
        } as CSSProperties
      }
    >
      {settings.showArtwork && (
        <div className="now-playing-art">
          <NowPlayingCover key={`${live.title}:${live.artworkUrl}`} url={live.artworkUrl} icon={settings.design === "radio" ? "radio" : "album"} />
        </div>
      )}
      <div className="now-playing-copy">
        <small>{live.active ? "LÄUFT GERADE" : "BEREIT FÜR MUSIK"}</small>
        {settings.showTitle && (
          <strong>{caseText(live.title || "Noch keine Wiedergabe")}</strong>
        )}
        {settings.showArtist && live.artist && (
          <span>{caseText(live.artist)}</span>
        )}
        {settings.showAlbum && live.album && <em>{caseText(live.album)}</em>}
      </div>
      {settings.showShazam && live.active && live.title && <ShazamQr title={live.title} artist={live.artist}/>}
      <i className="now-playing-bars">
        {levels.slice(0, 4).map((level, index) => (
          <b key={index} style={{ height: `${Math.max(12, level * 100)}%` }} />
        ))}
      </i>
    </div>
  );
}

export const SlideRenderer=memo(function SlideRenderer({
  slide,
  mode = "preview",
}: {
  slide: Slide;
  mode?: SlideRendererMode;
}) {
  const fallbackStart=useMemo(()=>AppClock.now().getTime(),[slide.id]);
  const runtime=slide as Slide&{_countdownStartedAtMs?:number;_presentAtMs?:number};
  const suppliedStart=runtime._countdownStartedAtMs??runtime._presentAtMs;
  const startedAtMs=typeof suppliedStart==='number'&&Number.isFinite(suppliedStart)?suppliedStart:fallbackStart;
  const translationMode = usePreferences((state) => state.songTranslationMode);
  const fallbackText = translationBlocks(
    slide.body,
    slide.translation,
    slide.songTranslationMode ?? translationMode,
  ).join("\n\n");
  slide = translatedSlide(slide, translationMode);
  const original=readPowerPointSurface((slide as Slide&{_powerPoint?:unknown})._powerPoint);
  if(original)return <div className={`slide-renderer ${mode} powerpoint-original-surface`} data-output-layout={slideOutputLayout(slide)} data-slide-id={slide.id} data-powerpoint-session={original.sessionId} data-powerpoint-generation={original.generation} style={{background:'#000',overflow:'hidden'}}/>;
  // Overlay elements (e.g. the CCLI credit line) never replace the slide's own text.
  const hasVisibleElements = slide.elements?.some((element) => element.visible&&element.properties.overlay!==true);
  const backgroundStyle: CSSProperties = {
    backgroundColor: slide.background,
    backgroundImage: slide.backgroundImage
      ? `url("${slide.backgroundImage}")`
      : undefined,
    backgroundSize: slide.backgroundFit ?? "cover",
    backgroundPosition: `${slide.backgroundPositionX ?? "center"} ${slide.backgroundPositionY ?? "center"}`,
  };
  return (
    <div
      className={`slide-renderer ${mode}`}
      style={{ backgroundColor: slide.background }}
      data-output-layout={slideOutputLayout(slide)}
      data-slide-id={slide.id}
    >
      <div
        className="slide-background-layer"
        style={{
          ...backgroundStyle,
          filter: slide.backgroundBlur
            ? `blur(${slide.backgroundBlur}px)`
            : undefined,
          transform: `rotate(${slide.backgroundRotation ?? 0}deg) scale(${(slide.backgroundBlur ? 1.06 : 1)*Math.max(1,Math.min(3,(slide.backgroundZoom??100)/100))})${slide.backgroundOffsetX||slide.backgroundOffsetY?` translate(${Math.max(-50,Math.min(50,slide.backgroundOffsetX??0))}%,${Math.max(-50,Math.min(50,slide.backgroundOffsetY??0))}%)`:''}`,
        }}
      />
      {slide.backgroundImage&&Number(slide.backgroundDarken)>0&&<div className="slide-background-darken" aria-hidden="true" style={{position:"absolute",inset:0,zIndex:0,background:"#000",opacity:Math.max(0,Math.min(.85,Number(slide.backgroundDarken))),pointerEvents:"none"}}/>}
      {slide.motionBackground&&!slide.backgroundImage&&<MotionBackground id={slide.motionBackground} still={mode==='thumbnail'||mode==='editor'}/>}
      {hasVisibleElements ? (
        slide.elements
          .slice()
          .sort((a, b) => a.zIndex - b.zIndex)
          .map((element) => (
            <RenderElement key={element.id} element={element} mode={mode} startedAtMs={startedAtMs}/>
          ))
      ) : (
        <>
        <div className="slide-renderer-fallback">
          <strong>{slide.title}</strong>
          <p>{renderClozeText(fallbackText,slide.clozeRevealed)}</p>
        </div>
        {slide.elements?.filter(element=>element.visible&&element.properties.overlay===true).map(element=><RenderElement key={element.id} element={element} mode={mode} startedAtMs={startedAtMs}/>)}
        </>
      )}
    </div>
  );
});

/** Plain element text, or the formatted parts of an imported PowerPoint text while the text is unchanged. */
function ImportedTextContent({properties}:{properties:SlideElement["properties"]}){
  const text=String(properties.text ?? ""),runs=useMemo(()=>readTextRuns(properties.textRuns,text),[properties.textRuns,text]);
  return runs?<TextRunsContent runs={runs}/>:<>{renderClozeText(text,typeof properties.clozeRevealed==='number'?properties.clozeRevealed:undefined)}</>;
}

const ENTRANCE_EFFECTS=new Set(['fade','fly-left','fly-right','fly-top','fly-bottom','float-up','zoom','wipe-left','wipe-right','wipe-top','wipe-bottom','split']);
/** Entrance animation of imported PowerPoint elements, played only on the live outputs when the element appears. */
export function withEntrance(style:CSSProperties,element:SlideElement,mode:SlideRendererMode):CSSProperties{
  const effect=String(element.properties.entranceEffect??'');
  if((mode!=='live'&&mode!=='mirror')||!ENTRANCE_EFFECTS.has(effect))return style;
  const duration=Math.max(0,Math.min(10000,Number(element.properties.entranceDurationMs)||500)),delay=Math.max(0,Math.min(60000,Number(element.properties.entranceDelayMs)||0));
  return{...style,animation:`gdr-entrance-${effect} ${duration}ms cubic-bezier(.2,.7,.2,1) ${delay}ms backwards`};
}

/** Imported shadows are stored in slide units ("x y blur colour"); they scale with the output like everything else. */
export function cssDropShadow(value:string){
  const match=/^(-?[\d.]+)px (-?[\d.]+)px ([\d.]+)px (rgba\(\d{1,3},\d{1,3},\d{1,3},[\d.]+\))$/.exec(value);
  return match?`drop-shadow(${outputLength(Number(match[1])/19.2)} ${outputLength(Number(match[2])/19.2)} ${outputLength(Number(match[3])/19.2)} ${match[4]})`:undefined;
}
/** Picture with optional crop (percent of the source per side), ellipse or rounded corners and an outline. */
function ImageElement({style,properties,src,mode}:{style:CSSProperties;properties:SlideElement["properties"];src:string;mode:SlideRendererMode}){
  const crop={left:Number(properties.cropLeft)||0,top:Number(properties.cropTop)||0,right:Number(properties.cropRight)||0,bottom:Number(properties.cropBottom)||0};
  const cropped=crop.left+crop.right>0||crop.top+crop.bottom>0;
  const frame:CSSProperties={...style,...(properties.imageShape==='ellipse'?{borderRadius:'50%'}:Number(properties.radius)>0?{borderRadius:outputLength(Number(properties.radius)/19.2)}:{}),...(Number(properties.strokeWidth)>0&&typeof properties.stroke==='string'?{border:`${outputLength(Number(properties.strokeWidth)/19.2)} solid ${properties.stroke}`,boxSizing:'border-box'}:{})};
  const resolved=useVectorImage(src);
  if(!cropped)return <img className="slide-renderer-element media" style={{...frame,objectFit:properties.fit==='contain'?'contain':properties.fit==='fill'?'fill':'cover'}} src={resolved} alt="" loading={mode === "thumbnail" ? "lazy" : "eager"}/>;
  const visibleW=Math.max(1,100-crop.left-crop.right),visibleH=Math.max(1,100-crop.top-crop.bottom);
  return <div className="slide-renderer-element media" style={{...frame,overflow:'hidden'}}><img style={{position:'absolute',width:`${10000/visibleW}%`,height:`${10000/visibleH}%`,left:`${-crop.left*100/visibleW}%`,top:`${-crop.top*100/visibleH}%`,objectFit:'fill',maxWidth:'none'}} src={resolved} alt="" loading={mode === "thumbnail" ? "lazy" : "eager"}/></div>;
}
