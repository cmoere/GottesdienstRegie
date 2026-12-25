import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {AppClock} from '../community/AppClock';
import {createSaalscreenEngine,type SaalscreenData,type SaalscreenEngine} from './engine';
import {currentSaalscreenData,readSaalscreenData,setSaalscreenPages,subscribeSaalscreenData} from './data';
import screenCss from './screen.css?raw';
import fontAwesomeCss from './fontawesome.css?raw';
import interFont from '../assets/fonts/inter/Inter-Variable.ttf?url';
import materialSymbols from './fonts/material-symbols-saal.woff2?url';
import faSolid from './fonts/fa-solid-900.woff2?url';
import communityLogo from '../assets/logo-community.png';

const WIDTH=1920,HEIGHT=1080;
/** The „Veranstaltungen“ slide lays out on a slightly smaller canvas, so its content shows about 6 % larger. */
const SAAL_WIDTH=1812,SAAL_HEIGHT=1019;
const BOTTOM_LAYERS='.service-delay-layer,.output-banner-layer,.section-info-layer';
/**
 * Room notice after the service („Ihre nächsten Veranstaltungen“): the Saalscreen rows and logic in the
 * notice's own look – black background, white text, coloured header bar. The table is shown inverted
 * (with hues kept), so every Saalscreen colour (red changes, green "in 10 Min.", markings) stays readable.
 */
const NOTICE_CSS=`
body.room-notice{background:#000}
.notice-header{flex:none;height:162px;box-sizing:border-box;padding:23px 38px;color:#000;font-size:78.7px;line-height:1.15;font-weight:500;display:flex;align-items:center;justify-content:space-between;white-space:nowrap;font-family:Inter,sans-serif}
.notice-header time{font-size:inherit;font-weight:500}
body.room-notice .main,body.room-notice .footer{filter:invert(1) hue-rotate(180deg)}
body.room-notice .main img.flag{filter:invert(1) hue-rotate(180deg)}
body.room-notice .main{padding:0 24px}
body.room-notice .events-table thead th{font-size:22px!important;font-weight:400!important;color:#47392f!important;border-bottom:1px solid #bababa!important;letter-spacing:.04em}
body.room-notice .events-table tbody td{font-size:46px!important;font-weight:400!important}
body.room-notice .events-table tbody tr{border-bottom:1px solid #bababa!important}
body.room-notice .events-table col.col-date{width:21%!important}body.room-notice .events-table col.col-time{width:18%!important}body.room-notice .events-table col.col-title{width:38%!important}body.room-notice .events-table col.col-room{width:23%!important}
body.room-notice .footer{display:none!important}
`;
const absolute=(url:string)=>new URL(url,document.baseURI).href;
/** The Saalscreen page without message banner, announcement icon, ticker, spinner and ads. */
export type SaalscreenVariant={kind:'saal'}|{kind:'room-notice';headerColor:string};
function skeleton(variant:SaalscreenVariant){
 const notice=variant.kind==='room-notice';
 return `<!DOCTYPE html><html lang="de" data-screen="saal"><head><meta charset="UTF-8"><style>
@font-face{font-family:"Inter";src:url("${absolute(interFont)}") format("truetype");font-weight:100 900;font-style:normal;font-display:block}
@font-face{font-family:"Material Symbols Outlined";font-style:normal;font-weight:400;font-display:block;src:url("${absolute(materialSymbols)}") format("woff2")}
.material-symbols-outlined{font-family:"Material Symbols Outlined";font-weight:normal;font-style:normal;font-size:24px;line-height:1;letter-spacing:normal;text-transform:none;display:inline-block;white-space:nowrap;word-wrap:normal;direction:ltr;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;font-feature-settings:"liga"}
${fontAwesomeCss.replace('__FA_SOLID__',absolute(faSolid))}
${screenCss}
/* The page follows the iframe, which is the design size minus the part covered on the output: the table is
   paginated for the visible height, so no row runs under the page line. */
html,body{width:100%;height:100%;overflow:hidden}
html.saal-no-header .header{display:none}
img[data-flag-broken]{display:none!important}
${notice?NOTICE_CSS:''}
</style></head><body data-screen="saal"${notice?' class="room-notice"':''}>
${notice?`<header class="notice-header" style="background:${variant.headerColor}"><span>Ihre nächsten Veranstaltungen</span><time id="notice-clock"></time></header>`:`<header class="header"><div class="header__top"><img src="${absolute(communityLogo)}" alt="Philippus Gemeinde Logo" class="header__logo"><div id="date-time" class="header__datetime" aria-live="polite"></div></div></header>`}
<main class="main"><table class="events-table" aria-label="Saalscreen Veranstaltungsübersicht"><colgroup><col class="col-date"><col class="col-time"><col class="col-title"><col class="col-room"></colgroup>
<thead><tr><th scope="col">Datum</th><th scope="col">Uhrzeit</th><th scope="col">Veranstaltung</th><th scope="col">${notice?'Raum':'Ort/Raum'}</th></tr></thead><tbody id="events-body"></tbody></table></main>
<footer class="footer"><div class="footer-row" id="footer-row"><div id="page-indicator" class="page-indicator"></div><div id="next-page" class="next-page"></div></div>${notice?'':'<div id="meldung-banner-extra" class="meldung-banner-footer meldung-banner-footer--extra" hidden><div class="meldung-banner-footer__inner"><span class="meldung-banner-footer__icon" aria-hidden="true"><i class="fa-solid fa-circle-exclamation"></i></span><span id="meldung-banner-extra-text" class="meldung-banner-footer__text" aria-live="polite"></span></div></div><div id="meldung-banner-footer" class="meldung-banner-footer" hidden><div class="meldung-banner-footer__inner"><span class="meldung-banner-footer__icon" aria-hidden="true"><i class="fa-solid fa-circle-exclamation"></i></span><span id="meldung-banner-footer-text" class="meldung-banner-footer__text" aria-live="polite"></span></div></div>'}</footer>
</body></html>`;
}

/**
 * The "Veranstaltungen" slide as the Saalscreen: the original page runs in a same-origin iframe
 * at 1920×1080 and is scaled to the slide, so all measurements match the real screen.
 */
export function SaalscreenSlide({properties,live,staticPreview,reduced,variant={kind:'saal'},fixedData,banner=false}:{properties:Record<string,unknown>;live:boolean;staticPreview:boolean;reduced:boolean;variant?:SaalscreenVariant;fixedData?:SaalscreenData;/** Message lines at the bottom: only the „Veranstaltungen“ slide. */banner?:boolean}){
 const host=useRef<HTMLDivElement>(null),frame=useRef<HTMLIFrameElement>(null),engine=useRef<SaalscreenEngine|null>(null);
 const [scale,setScale]=useState(0);
 const [startedAt]=useState(()=>AppClock.now().getTime());
 const startedAtMs=Number(properties.eventStartedAtMs)||startedAt,headerHidden=properties.eventHeaderVisible===false;
 const [ownData,setData]=useState<SaalscreenData|null>(()=>fixedData?null:live?readSaalscreenData(properties.saalscreenJson):currentSaalscreenData());
 useEffect(()=>{if(fixedData)return;if(live){setData(readSaalscreenData(properties.saalscreenJson));return}return subscribeSaalscreenData(()=>setData(currentSaalscreenData()))},[live,properties.saalscreenJson,fixedData]);
 const data=fixedData??ownData,variantKey=JSON.stringify(variant);
 const [bottomInset,setBottomInset]=useState(0);
 useLayoutEffect(()=>{
  const element=host.current;if(!element)return;
  const width=variant.kind==='saal'?SAAL_WIDTH:WIDTH;
  const measure=()=>{
   const factor=element.clientWidth/width;setScale(factor);
   // Overlays on the output (delay notice, message band, section info) cover the bottom of the slide.
   // The table only gets the height that stays visible, so the last row on a page is always complete.
   // Everything below the visible part is taken away from the table, so the last row on a page is always complete:
   // the slide box itself or a parent may be shorter than 16:9 (delay notice, message band and section info make
   // room on the output), and overlays may lie on top of the slide's lower edge.
   const composition=element.closest('.output-composition'),box=element.getBoundingClientRect();
   const designBottom=box.top+(variant.kind==='saal'?SAAL_HEIGHT:HEIGHT)*factor;
   let visibleBottom=Math.min(box.bottom>box.top?box.bottom:designBottom,designBottom);
   for(let parent=element.parentElement;parent&&parent!==document.body;parent=parent.parentElement){
    const style=getComputedStyle(parent);
    if(style.overflow==='visible'&&style.overflowY==='visible')continue;
    const rect=parent.getBoundingClientRect();if(rect.height>0)visibleBottom=Math.min(visibleBottom,rect.bottom);
    if(parent===composition)break;
   }
   if(composition&&factor>0)for(const layer of composition.querySelectorAll<HTMLElement>(BOTTOM_LAYERS)){
    if(layer.contains(element))continue;
    const rect=layer.getBoundingClientRect();
    if(rect.height<1||rect.width<1||rect.bottom<box.top+(designBottom-box.top)/2||rect.top>=visibleBottom)continue;
    visibleBottom=Math.min(visibleBottom,rect.top);
   }
   const covered=Math.max(0,designBottom-visibleBottom);
   const inset=factor>0?Math.min(Math.round(covered/factor),Math.round(HEIGHT*.6)):0;
   setBottomInset(previous=>Math.abs(previous-inset)>2?inset:previous);
  };
  measure();
  const observer=typeof ResizeObserver==='undefined'?undefined:new ResizeObserver(measure);observer?.observe(element);
  const composition=element.closest('.output-composition');
  const mutations=composition&&typeof MutationObserver!=='undefined'?new MutationObserver(()=>requestAnimationFrame(measure)):undefined;
  mutations?.observe(composition!,{attributes:true,childList:true});
  const timer=composition?window.setInterval(measure,2000):undefined;
  return()=>{observer?.disconnect();mutations?.disconnect();if(timer)window.clearInterval(timer)};
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[variant.kind]);
 useLayoutEffect(()=>{
  const iframe=frame.current,win=iframe?.contentWindow,doc=iframe?.contentDocument;if(!iframe||!win||!doc)return;
  doc.open();doc.write(skeleton(variant));doc.close();
  // The notice clock („22:05 Uhr“) as on the room notice.
  const clock=doc.getElementById('notice-clock'),tickClock=()=>{if(clock)clock.textContent=new Intl.DateTimeFormat('de-DE',{hour:'2-digit',minute:'2-digit'}).format(AppClock.now())+' Uhr'};tickClock();const clockTimer=clock&&!staticPreview?window.setInterval(tickClock,1000):undefined;
  doc.documentElement.classList.toggle('saal-no-header',headerHidden);
  // Rank-and-file badges come from rrcenter.de like on the Saalscreen; offline they stay hidden.
  doc.addEventListener('error',event=>{const target=event.target as HTMLElement;if(target?.tagName==='IMG'&&!target.classList.contains('header__logo'))target.setAttribute('data-flag-broken','')},true);
  const instance=createSaalscreenEngine(win,{now:()=>AppClock.now().getTime(),startedAtMs,static:staticPreview,reduced,singlePage:variant.kind==='room-notice',banner:banner&&variant.kind==='saal',onPages:pages=>{if(!live&&!staticPreview&&variant.kind==='saal')setSaalscreenPages(pages)}});
  engine.current=instance;
  if(import.meta.env.DEV)(iframe as HTMLIFrameElement&{saalscreen?:SaalscreenEngine}).saalscreen=instance;
  return()=>{instance.destroy();engine.current=null;if(clockTimer)window.clearInterval(clockTimer)};
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[startedAtMs,staticPreview,reduced,headerHidden,live,variantKey,banner]);
 useEffect(()=>{if(data)engine.current?.update(data)},[data,startedAtMs,staticPreview,reduced,headerHidden,live,variantKey,bottomInset]);
 return <div ref={host} className="saalscreen-slide" style={{position:'absolute',inset:0,overflow:'hidden',background:variant.kind==='saal'?'#fff':'#000'}}>
  <iframe ref={frame} sandbox="allow-same-origin" title="Saalscreen" tabIndex={-1} aria-hidden="true" scrolling="no" style={{position:'absolute',left:0,top:0,width:variant.kind==='saal'?SAAL_WIDTH:WIDTH,height:(variant.kind==='saal'?SAAL_HEIGHT:HEIGHT)-bottomInset,border:0,transformOrigin:'0 0',transform:`scale(${scale})`,pointerEvents:'none',visibility:scale?'visible':'hidden'}}/>
 </div>;
}
