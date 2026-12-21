import {remoteInterFontCss} from './remoteInterFont';
import {uiIcons} from '../shared/uiIcons';
import {dominantFrameColors} from '../shared/dominantFrameColors';
import {serviceTimingBadge} from '../shared/serviceTiming';
import {nativeBaseTemplates,type NativeRegionalTextKey} from '../shared/regional/nativeBase';
import {annotationColors} from '../shared/liveAnnotations';
const escapeHtml=(value:string)=>value.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
function icon(name: string) {
 const nodes = Object.hasOwn(uiIcons, name) ? uiIcons[name] : uiIcons.help;
 const children = nodes.map(([tag, attributes]) => {
   const serialized = Object.entries(attributes)
     .filter(([key, value]) => key !== 'key' && value !== undefined)
     .map(([key, value]) => key + '="' + escapeHtml(String(value)) + '"')
     .join(' ');
   return '<' + tag + ' ' + serialized + '/>';
 }).join('');
 return '<svg class="ui-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+children+'</svg>';
}
export function remotePage(kind:'monitor'|'remote',name:string,language:'de'|'en',token:string,copy:(key:NativeRegionalTextKey)=>string=key=>nativeBaseTemplates[key]){
 const labels=language==='de'?{current:copy('remoteCurrent'),next:copy('remoteNext'),waiting:copy('remoteWaiting'),lost:copy('remoteLost'),previous:copy('remotePrevious'),advance:copy('remoteAdvance'),draw:copy('remoteDraw'),clear:copy('remoteClear'),notes:copy('remoteNotes'),order:copy('remoteOrder'),start:copy('remoteStart')}:{"current":"Current","next":"Up next","waiting":"Waiting for presentation …","lost":"Connection lost","previous":"Previous","advance":"Next","draw":"Annotate","clear":"Clear annotations","notes":"Notes","order":"Order of service","start":"Starts in"};
 Object.assign(labels,language==='de'?{pen:copy('remoteToolPen'),line:copy('remoteToolLine'),arrow:copy('remoteToolArrow'),rectangle:copy('remoteToolRectangle'),ellipse:copy('remoteToolEllipse'),thickness:copy('remoteToolThickness'),fullscreen:copy('remoteFullscreen'),shareStart:copy('remoteShareStart'),shareStop:copy('remoteShareStop'),shareWaiting:copy('remoteShareWaiting'),shareUnsupported:copy('remoteShareUnsupported'),shareSecure:copy('remoteShareSecure'),shareError:copy('remoteShareError'),nextWaiting:copy('remoteNextWaiting')}:{pen:'Pen',line:'Line',arrow:'Arrow',rectangle:'Rectangle',ellipse:'Ellipse',thickness:'Line thickness',fullscreen:'Fullscreen',shareStart:'Share screen',shareStop:'Stop sharing',shareWaiting:'Waiting for the operator.',shareUnsupported:'This browser does not support screen sharing. Use a supported desktop browser.',shareSecure:'Screen sharing requires the encrypted HTTPS connection.',shareError:'Screen sharing could not connect.',nextWaiting:'No next slide prepared yet.'});
 Object.assign(labels,language==='de'
   ? {connecting:copy('remoteConnecting'),connected:copy('remoteConnected'),pending:copy('remotePending'),unconfirmed:copy('remoteUnconfirmed'),commandError:copy('remoteCommandError')}
   : {connecting:'Connecting …',connected:'Connected',pending:'Changing slide …',unconfirmed:'Slide change not confirmed.',commandError:'Could not send command.'});
 const colorNames=language==='de'
   ? [copy('remoteRed'),copy('remoteGreen'),copy('remoteWhite'),copy('remoteBlack'),copy('remoteYellow'),copy('remoteBlue'),copy('remotePurple'),copy('remoteOrange'),copy('remotePink'),copy('remoteCyan')]
   : ['Red','Green','White','Black','Yellow','Blue','Purple','Orange','Pink','Cyan'];
 const exitFullscreen=language==='de'?copy('remoteExitFullscreen'):'Exit fullscreen';
 const viewLabels=language==='de'
  ? {title:copy('remoteViewTitle'),lighting:copy('remoteViewLighting'),column:copy('remoteViewColumn'),grid:copy('remoteViewGrid'),mirror:copy('remoteViewMirror'),pair:copy('remoteViewPair'),theme:copy('remoteViewTheme'),system:copy('remoteViewDevice'),light:copy('remoteViewLight'),dark:copy('remoteViewDark'),captions:copy('remoteViewCaptions'),close:copy('remoteViewClose'),offAir:copy('remoteLightingOffAir'),color:copy('remoteLightingColor'),analyzing:copy('remoteLightingAnalyzing'),single:copy('remoteLightingSingle'),copy:copy('remoteLightingCopy'),copied:copy('remoteLightingCopied'),copyFailed:copy('remoteLightingCopyFailed'),lightPrefix:copy('remoteLightingLightPrefix'),darkPrefix:copy('remoteLightingDarkPrefix'),nextColors:copy('remoteViewNextColors'),reset:copy('remoteResetLiveView'),resetHelp:copy('remoteResetLiveHelp'),resetDone:copy('remoteResetLiveDone'),showOrder:copy('remoteShowOrder'),noColor:copy('remoteLightingNoColor')}
  : {title:'View',lighting:'Lighting Operator',column:'Current slide · four previews on the right',grid:'Current slide · preview grid',mirror:'Large current slide',pair:'Current and next slide',theme:'Appearance',system:'Device mode',light:'Light',dark:'Dark',captions:'Show slide titles',close:'Close',offAir:'The display starts when the operator goes ON AIR.',color:'Main color',analyzing:'Waiting for output image',single:'No second main color',copy:'Copy HEX value',copied:'Color copied',copyFailed:'Could not copy. Please copy the HEX value manually.',lightPrefix:'Light ',darkPrefix:'Dark ',nextColors:'Show next slide colors',reset:'Reset live view',resetHelp:'Reconnect this view only. The running presentation stays unchanged.',resetDone:'Reconnecting the live view.',showOrder:'Show order of service',noColor:'No chromatic lighting recommendation'};
 const lightingColorNames=language==='de'
  ? {red:copy('remoteRed'),orange:copy('remoteOrange'),yellow:copy('remoteYellow'),green:copy('remoteGreen'),cyan:copy('remoteLightingCyan'),blue:copy('remoteBlue'),purple:copy('remotePurple'),pink:copy('remotePink'),white:copy('remoteWhite'),gray:copy('remoteLightingGray'),black:copy('remoteBlack')}
  : {red:'Red',orange:'Orange',yellow:'Yellow',green:'Green',cyan:'Cyan',blue:'Blue',purple:'Purple',pink:'Pink',white:'White',gray:'Gray',black:'Black'};
 const lightingTiles=(prefix='lighting-color-')=>Array.from({length:2},(_,index)=>`<div class="lighting-color" id="${prefix}${index}"${index?' hidden':''}><small>${escapeHtml(viewLabels.color)} ${index+1}</small><strong class="color-name"></strong><div class="color-value"><output>—</output><button class="copy-color" type="button" disabled aria-label="${escapeHtml(viewLabels.copy)}" title="${escapeHtml(viewLabels.copy)}">${icon('content_copy')}</button></div></div>`).join('');
 const extraPreviews=Array.from({length:3},(_,index)=>{
  const slot=index+1;
  return `<div class="upcoming-preview" id="upcoming-${slot}" hidden><p class="slide-caption" id="next-caption-${slot}"></p><div class="next-frame"><img id="next-mirror-${slot}" alt="${escapeHtml(labels.next)} ${slot+1}" hidden></div><p class="next-text" id="next-text-${slot}"></p></div>`;
 }).join('');
 const swatches=annotationColors.map((color,index)=>`<button type="button" class="swatch" data-color="${color}" style="--swatch:${color}" aria-pressed="${index===0}" aria-label="${escapeHtml(colorNames[index])}" title="${escapeHtml(colorNames[index])}"><span aria-hidden="true"></span></button>`).join('');
 Object.assign(labels,language==='de'
   ? {messageTitle:copy('remoteMessageTitle'),messageAck:copy('remoteMessageAck'),slides:copy('remoteSlidesToggle'),slidesHint:copy('remoteSlidesHint'),slidesViewOnly:copy('remoteSlidesViewOnly'),reading:copy('remoteReadingToggle'),readingSmaller:copy('remoteReadingSmaller'),readingLarger:copy('remoteReadingLarger'),readingMirror:copy('remoteReadingMirror'),readingClose:copy('remoteReadingClose')}
   : {messageTitle:'Message from the control desk',messageAck:'Got it',slides:'Slides',slidesHint:'Tap a slide to show it',slidesViewOnly:'View only',reading:'Reading mode',readingSmaller:'Smaller text',readingLarger:'Larger text',readingMirror:'Mirror',readingClose:'Exit reading mode'});
 const safeLabels=Object.fromEntries(Object.entries(labels).map(([id,text])=>[id,escapeHtml(text)]));
 return `<!doctype html><html lang="${language}" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="referrer" content="no-referrer"><title>${escapeHtml(name)} · GottesdienstRegie</title>
 <style>${remoteInterFontCss}
 :root{color-scheme:light dark;--page:#11161b;--card:#1d252d;--control:#293640;--text:#f4f7f8;--muted:#bfccd2;--border:#52636d;--accent:#aacbd5;--selected:#c5e3a7;--selected-text:#1a3110;--error:#ffb5ae}
 @media(prefers-color-scheme:light){:root{--page:#eef2f4;--card:#fff;--control:#edf3f5;--text:#18252d;--muted:#405865;--border:#889ca5;--accent:#315967;--selected:#dcebd0;--selected-text:#253c18;--error:#8e271e}}
 :root[data-theme=light]{color-scheme:light;--page:#eef2f4;--card:#fff;--control:#edf3f5;--text:#18252d;--muted:#405865;--border:#889ca5;--accent:#315967;--selected:#dcebd0;--selected-text:#253c18;--error:#8e271e}
 :root[data-theme=dark]{color-scheme:dark;--page:#11161b;--card:#1d252d;--control:#293640;--text:#f4f7f8;--muted:#bfccd2;--border:#52636d;--accent:#aacbd5;--selected:#c5e3a7;--selected-text:#1a3110;--error:#ffb5ae}
 *{box-sizing:border-box}
 body{max-width:92rem;margin:0 auto;background:var(--page);color:var(--text);font:16px Inter,system-ui,sans-serif;padding:max(12px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left))}
 .header-icon-button{display:inline-grid;place-items:center;width:44px;height:44px;padding:0;border-radius:12px}
 .header-icon-button [hidden]{display:none}
 .card{border-radius:16px;box-shadow:0 1px 2px rgba(0,0,0,.08),0 6px 18px rgba(0,0,0,.06)}
 body[data-fullscreen=true] header{padding:4px 0 10px}body[data-fullscreen=true] footer{opacity:.85}
 header,.header-actions,.status-row,.tool-row{display:flex;align-items:center;flex-wrap:wrap;gap:10px}
 header{justify-content:space-between;padding:8px 0 18px}header>div:first-child{flex:1 1 280px;min-width:0;max-width:100%}
 h1{font-size:clamp(20px,4vw,28px);margin:0 0 8px;overflow-wrap:anywhere}
 #clock{display:flex;align-items:baseline;gap:.35em;white-space:nowrap;font-size:clamp(20px,4vw,28px);font-weight:650;font-variant-numeric:tabular-nums}
 #date{font-size:inherit;font-weight:400;color:var(--muted)}
 #countdown{color:var(--muted);font-variant-numeric:tabular-nums}  #timing{padding:4px 10px;border-radius:8px;font-size:clamp(18px,3.4vw,24px);font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap;line-height:1.2}  #timing[data-tone=late]{background:#d70015;color:#ffffff}  #timing[data-tone=early]{background:#d6006f;color:#ffffff}  #timing[data-tone=on-time]{background:#699f3e;color:#0b1a05}  #sermon-timer{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:8px;font-size:clamp(18px,3.4vw,24px);font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap;line-height:1.2;background:#1f3a5f;color:#ffffff}  #sermon-timer svg{width:1em;height:1em}  #sermon-timer[data-overrun=true]{background:#d70015}
 #status,#live-status{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:var(--control);font-size:14px}
 #status::before{content:'';width:8px;height:8px;border-radius:50%;background:currentColor}
 #status[data-state=connected],#live-status[data-live=true]{background:var(--selected);color:var(--selected-text)}
 #status[data-state=lost],#command-status[data-error=true]{color:var(--error)}
 #status[data-state=loading]::before{background:none;border:2px solid currentColor;border-right-color:transparent;animation:spin .8s linear infinite}
 @keyframes spin{to{transform:rotate(360deg)}}
 @media(prefers-reduced-motion:reduce){#status[data-state=loading]::before{animation:none}}
 main{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:12px;align-items:start}
 main:has(>section[hidden]),body[data-layout=mirror] main{grid-template-columns:minmax(0,1fr)}
 body[data-layout=mirror] #next-card{display:none}
 body[data-profile=lighting]{max-width:none}
 body[data-layout=lighting] main{grid-template-columns:minmax(0,3fr) minmax(240px,1fr)}
 body[data-layout=lighting-grid] main{grid-template-columns:minmax(0,3fr) minmax(0,2fr)}
 .next-preview-list{display:grid;gap:12px}
 body[data-layout=lighting] .next-preview-list{height:calc(100dvh - 220px);min-height:420px;grid-template-rows:repeat(4,minmax(0,1fr))}
 body[data-layout=lighting] .upcoming-preview{display:flex;flex-direction:column;min-height:0}
 body[data-layout=lighting] .upcoming-preview .next-frame{aspect-ratio:auto;flex:1;min-height:0}
 body[data-layout=lighting] .next-text{overflow:auto;min-height:0}
 body[data-layout=lighting] #frame,body[data-layout=lighting-grid] #frame{max-height:calc(100dvh - 430px)}
 .lighting-palette{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:12px}
 .lighting-palette[data-count="1"]{grid-template-columns:minmax(0,1fr)}
 .lighting-color{display:grid;gap:5px;padding:12px 16px;min-height:78px;border-radius:9px;border:1px solid var(--border);background:var(--control)}
 .lighting-color small{font-size:13px}
 #next-palette{margin:0 0 12px;gap:8px}
 #next-palette .lighting-color{padding:8px;min-height:0;gap:3px}
 #next-palette small{font-size:11px}
 #next-palette .color-name,#next-palette output{font-size:14px}
 #next-palette .color-value{gap:6px}
 #next-palette .copy-color{width:30px;min-height:30px;padding:5px}
 #next-palette-status{grid-column:1/-1;margin:0;font-size:13px;color:var(--muted)}
 #next-palette-status:empty{display:none}
 body[data-layout=lighting][data-next-colors=true] .next-preview-list{height:calc(100dvh - 340px);min-height:340px}
 .color-name{font-size:clamp(17px,2vw,24px);font-weight:650}
 .color-value{display:flex;align-items:center;gap:12px}
 .lighting-color .copy-color{width:40px;min-height:40px;padding:8px;color:inherit;background:transparent;border-color:currentColor}
 #palette-status{grid-column:1/-1;margin:0;font-size:14px;color:var(--muted)}
 #palette-status:empty{display:none}
 .lighting-color output{font-size:clamp(17px,2vw,26px);font-weight:650;font-variant-numeric:tabular-nums}
 body[data-layout=lighting-grid] .next-preview-list{grid-template-columns:repeat(2,minmax(0,1fr))}
 .upcoming-preview{min-width:0}
 .slide-caption{margin:8px 0;color:var(--muted);font-size:14px;line-height:1.35;overflow-wrap:anywhere}
 .next-text{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.4}
 body[data-captions=false] .slide-caption{display:none}
 #monitor-role{color:var(--muted);margin:0 0 6px}
 #view-dialog{width:min(460px,calc(100vw - 24px));padding:24px;color:var(--text);background:var(--card);border:1px solid var(--border);border-radius:14px}
 #view-dialog::backdrop{background:#0008}
 #view-dialog h2{margin-top:0}
 #view-dialog label{display:grid;gap:8px;margin:16px 0}
 #view-dialog .checkbox-label{display:flex;align-items:center}
 #view-dialog select{width:100%}
 .card{padding:clamp(12px,2vw,20px);background:var(--card);border:1px solid var(--border);border-radius:14px;min-width:0}
 .card h2{font-size:16px;color:var(--muted);margin:0 0 10px}
 body[data-profile=lighting] #frame{margin-inline:auto}
 #frame,.next-frame{position:relative;aspect-ratio:16/9;background:#000;border-radius:8px;overflow:hidden}
 #mirror,.next-frame img{display:block;width:100%;height:100%;object-fit:contain}
 .header-toggle{display:inline-flex;align-items:center;gap:6px}.header-toggle[aria-pressed=true]{background:#699f3e;color:#fff;border-color:#699f3e}
.regie-message{position:sticky;top:8px;z-index:40;margin:0 0 14px;padding:16px 18px;border-radius:16px;background:#608f9a;color:#fff;box-shadow:0 12px 40px rgba(0,0,0,.35);animation:regie-message-in .35s ease-out}.regie-message[hidden]{display:none}.regie-message-head{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600;opacity:.92}.regie-message-head p{margin:0;flex:1}.regie-message-text{margin:8px 0 12px;font-size:clamp(26px,5vw,52px);font-weight:700;line-height:1.15;overflow-wrap:anywhere}.regie-message button{background:#fff;color:#1d252c;border:0;font-weight:700;min-height:44px;padding:8px 18px;border-radius:12px}@keyframes regie-message-in{from{transform:translateY(-12px);opacity:0}to{transform:none;opacity:1}}
.slide-grid-card,.reading-card{margin-bottom:14px}.slide-grid-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap}.slide-grid-head h2{margin:0}.slide-grid-head p{margin:0;opacity:.7;font-size:14px}.slide-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px;margin-top:12px}.slide-tile{display:grid;align-content:start;gap:4px;min-height:96px;padding:10px 12px;border-radius:12px;text-align:start;font:inherit;white-space:normal}.slide-tile:disabled{opacity:1;cursor:default}.slide-tile[aria-current=true]{outline:3px solid #699f3e;outline-offset:-1px;background:color-mix(in srgb,#699f3e 18%,transparent)}.slide-tile-number{font-size:12px;font-weight:700;opacity:.65;font-variant-numeric:tabular-nums}.slide-tile strong{font-size:14px}.slide-tile-text{font-size:13px;line-height:1.35;opacity:.85;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden;white-space:pre-line}
body.reading-mode main,body.reading-mode .extras{display:none}.reading-card{--reading-scale:1}.reading-tools{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}.reading-body{font-size:calc(clamp(22px,3.2vw,40px)*var(--reading-scale));line-height:1.4}.reading-card.mirrored .reading-body{transform:scaleX(-1)}.reading-body h2{font-size:.8em;margin:0 0 .4em;opacity:.75}.reading-body p{margin:0 0 .6em;white-space:pre-line;overflow-wrap:anywhere}.reading-body h3{font-size:.6em;margin:1em 0 .3em;text-transform:uppercase;letter-spacing:.06em;opacity:.7}.reading-next{font-size:.6em;opacity:.65;border-top:1px solid rgba(127,127,127,.35);padding-top:.6em}
.announcement-ticker{position:relative;overflow:hidden;box-sizing:border-box;width:100%;max-width:100%;contain:inline-size;white-space:nowrap;margin:6px 0 0;padding:6px 0;border-radius:8px;background:#17242d;color:#fff;font-weight:700;font-size:clamp(16px,2.4vw,28px)}.announcement-ticker>span{display:inline-block;padding:0 12px;will-change:transform}.media-info{margin:4px 0 0;display:inline-block;padding:3px 10px;border-radius:999px;background:#608f9a;color:#fff;font-weight:700;font-variant-numeric:tabular-nums}.media-info[data-kind=announcement]{background:#17242d}
  #drawing{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;touch-action:none}
 #drawing.enabled{pointer-events:auto}
 .next-frame:has(img[hidden]){display:none}
 #order{margin:0;padding-left:1.4em;overflow-wrap:anywhere}
 #current,#next,#notes{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.5}
 #current,#next{font-size:clamp(17px,2.2vw,28px)}
 .extras{display:grid;gap:12px;margin:12px 0}
 .extras:not(:has(>section:not([hidden]))){display:none}
 .tool-row label{display:grid;gap:4px;font-size:14px;color:var(--muted)}
 .palette{display:flex;flex-wrap:wrap;gap:4px;width:100%}
 .palette .swatch{padding:0;width:46px;min-height:46px;display:grid;place-items:center}
 .palette .swatch span{display:block;width:23px;height:23px;border:1px solid #888;border-radius:50%;background:var(--swatch)}
 .palette .swatch[aria-pressed=true]{box-shadow:inset 0 0 0 2px var(--selected-text)}
 #fullscreen{width:46px;padding:0;display:grid;place-items:center}
 .ui-icon{display:inline-block;width:20px;height:20px;flex:none;vertical-align:middle}
 button:has(.ui-icon){display:inline-flex;align-items:center;justify-content:center;gap:8px}
 #fullscreen .exit-fullscreen{display:none}
 #fullscreen[aria-pressed=true] .enter-fullscreen{display:none}
 #fullscreen[aria-pressed=true] .exit-fullscreen{display:inline-flex}
 #thickness{min-height:28px;accent-color:var(--accent);max-width:100%}
 button,select{padding:10px 14px;min-height:46px;max-width:100%;background:var(--control);color:var(--text);border:1px solid var(--border);border-radius:9px;font:inherit}
 button:not(:disabled),select:not(:disabled){cursor:pointer}
 button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
 button:disabled{opacity:.6}
 button[aria-pressed=true],footer [data-action=next]{background:var(--selected);color:var(--selected-text)}
 footer{position:sticky;bottom:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:10px 0 max(10px,env(safe-area-inset-bottom));background:var(--page)}
 footer:has(>button[hidden]){grid-template-columns:minmax(0,1fr)}
 #command-status{grid-column:1/-1;margin:0;color:var(--muted);font-size:14px}
 #command-status:empty,#share-status:empty,#countdown:empty,[hidden]{display:none!important}
 @media(max-width:680px){main,body[data-layout=lighting] main,body[data-layout=lighting-grid] main{grid-template-columns:minmax(0,1fr)}body[data-layout=lighting] .next-preview-list,body[data-layout=lighting][data-next-colors=true] .next-preview-list{height:auto;min-height:0;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:none}body[data-layout=lighting] .upcoming-preview .next-frame{aspect-ratio:16/9;flex:none}body[data-profile=lighting] #frame{max-height:none}}
</style></head>
 <body><header><div><p id="monitor-role" hidden>${escapeHtml(viewLabels.lighting)}</p><h1 id="title">${escapeHtml(name)}</h1><p id="media-info" class="media-info" role="timer" hidden></p><div id="announcement-ticker" class="announcement-ticker" role="marquee" aria-live="polite" hidden><span></span></div><div class="status-row"><span id="status" role="status" data-state="loading">${safeLabels.connecting}</span><span id="live-status" hidden></span></div></div><div class="header-actions"><div id="clock"><span id="date"></span> <span id="time"></span></div><div id="countdown"></div><div id="timing" role="timer" hidden></div><div id="sermon-timer" role="timer" hidden>${icon('timer')}<span></span></div><button id="slides-toggle" class="header-toggle" type="button" hidden aria-pressed="false" aria-controls="slide-grid-card" title="${safeLabels.slides}">${icon('slideshow')}<span>${safeLabels.slides}</span></button><button id="reading-toggle" class="header-toggle" type="button" aria-pressed="false" aria-controls="reading-card" title="${safeLabels.reading}">${icon('menu_book')}<span>${safeLabels.reading}</span></button><button id="theme-toggle" class="header-icon-button" type="button" aria-label="${escapeHtml(viewLabels.theme)}" title="${escapeHtml(viewLabels.theme)}"><span data-theme-icon="system">${icon('contrast')}</span><span data-theme-icon="light">${icon('light_mode')}</span><span data-theme-icon="dark">${icon('dark_mode')}</span></button><button id="monitor-settings" type="button" hidden aria-label="${escapeHtml(viewLabels.title)}" title="${escapeHtml(viewLabels.title)}">${icon('settings')}</button><button id="fullscreen" type="button" aria-label="${safeLabels.fullscreen}" title="${safeLabels.fullscreen}" aria-pressed="false"><span class="enter-fullscreen">${icon('maximize')}</span><span class="exit-fullscreen">${icon('minimize')}</span></button></div></header>
 <dialog id="view-dialog" aria-labelledby="view-title"><h2 id="view-title">${escapeHtml(viewLabels.title)}</h2><label>${escapeHtml(viewLabels.title)}<select id="monitor-layout"><option value="lighting">${escapeHtml(viewLabels.column)}</option><option value="lighting-grid">${escapeHtml(viewLabels.grid)}</option><option value="mirror">${escapeHtml(viewLabels.mirror)}</option><option value="current-next">${escapeHtml(viewLabels.pair)}</option></select></label><label hidden>${escapeHtml(viewLabels.theme)}<select id="monitor-theme"><option value="system">${escapeHtml(viewLabels.system)}</option><option value="light">${escapeHtml(viewLabels.light)}</option><option value="dark">${escapeHtml(viewLabels.dark)}</option></select></label><label class="checkbox-label"><input id="monitor-captions" type="checkbox" checked>${escapeHtml(viewLabels.captions)}</label><label class="checkbox-label"><input id="monitor-next-colors" type="checkbox" checked>${escapeHtml(viewLabels.nextColors)}</label><label class="checkbox-label"><input id="monitor-order" type="checkbox" checked>${escapeHtml(viewLabels.showOrder)}</label><p>${escapeHtml(viewLabels.resetHelp)}</p><button id="reset-live-view" type="button">${icon('refresh')} ${escapeHtml(viewLabels.reset)}</button><p id="view-feedback" role="status"></p><button id="view-close" type="button">${escapeHtml(viewLabels.close)}</button></dialog>
 <div id="regie-message" class="regie-message" role="alertdialog" aria-labelledby="regie-message-title" aria-describedby="regie-message-text" hidden><div class="regie-message-head">${icon('campaign')}<p id="regie-message-title">${safeLabels.messageTitle}</p><time class="regie-message-time"></time></div><p id="regie-message-text" class="regie-message-text"></p><button id="message-ack" type="button">${icon('check_circle')} ${safeLabels.messageAck}</button></div>
 <section id="reading-card" class="card reading-card" hidden aria-label="${safeLabels.reading}"><div class="reading-tools"><button id="reading-smaller" type="button" aria-label="${safeLabels.readingSmaller}" title="${safeLabels.readingSmaller}">${icon('zoom_out')}</button><button id="reading-larger" type="button" aria-label="${safeLabels.readingLarger}" title="${safeLabels.readingLarger}">${icon('zoom_in')}</button><button id="reading-mirror" type="button" aria-pressed="false">${icon('flip')} ${safeLabels.readingMirror}</button><button id="reading-close" type="button">${icon('close')} ${safeLabels.readingClose}</button></div><div class="reading-body"><h2 id="reading-title"></h2><p id="reading-text"></p><div id="reading-notes-box" hidden><h3>${safeLabels.notes}</h3><p id="reading-notes"></p></div><p id="reading-next" class="reading-next"></p></div></section>
 <section id="slide-grid-card" class="card slide-grid-card" hidden><div class="slide-grid-head"><h2 id="slide-grid-title"></h2><p id="slide-grid-hint"></p></div><div id="slide-grid" class="slide-grid"></div></section>
 <main><section class="card" id="current-card"><h2>${safeLabels.current}</h2><div id="frame" hidden><img id="mirror" alt="${safeLabels.current}"><canvas id="drawing"></canvas></div><div id="lighting-palette" class="lighting-palette" hidden aria-label="${escapeHtml(viewLabels.color)}">${lightingTiles()}<p id="palette-status" role="status" aria-live="polite"></p></div><p id="current-caption" class="slide-caption"></p><div id="current">${safeLabels.waiting}</div></section><section class="card" id="next-card"><h2>${safeLabels.next}</h2><div id="next-palette" class="lighting-palette" hidden aria-label="${escapeHtml(viewLabels.nextColors)}">${lightingTiles('next-color-')}<p id="next-palette-status" role="status" aria-live="polite"></p></div><div class="next-preview-list"><div class="upcoming-preview" id="upcoming-0"><p id="next-caption-0" class="slide-caption"></p><div class="next-frame"><img id="next-mirror" alt="${safeLabels.next}" hidden></div><div id="next">${safeLabels.nextWaiting}</div></div>${extraPreviews}</div></section></main>
 <div class="extras"><section class="card" id="tools" hidden><h2>${safeLabels.draw}</h2><div class="tool-row"><button id="draw" aria-pressed="false">${icon('pen')} ${safeLabels.draw}</button><select id="tool" aria-label="${safeLabels.draw}"><option value="pen">${safeLabels.pen}</option><option value="line">${safeLabels.line}</option><option value="arrow">${safeLabels.arrow}</option><option value="rectangle">${safeLabels.rectangle}</option><option value="ellipse">${safeLabels.ellipse}</option><option value="highlighter">${language==='de'?'Textmarker':'Highlighter'}</option><option value="underline">${language==='de'?'Unterstreichen':'Underline'}</option><option value="check">${language==='de'?'Haken':'Check mark'}</option><option value="cross">${language==='de'?'Kreuz':'Cross'}</option><option value="star">${language==='de'?'Stern':'Star'}</option></select><label>${safeLabels.thickness}<input id="thickness" type="range" min="2" max="16" step="1" value="8"></label><div class="palette" role="group" aria-label="${language==='de'?escapeHtml(copy('remoteColor')):'Color'}">${swatches}</div><button id="clear">${icon('eraser')} ${safeLabels.clear}</button></div></section>
 <section id="notes-card" class="card" hidden><h2>${safeLabels.notes}</h2><div id="notes"></div></section><section id="order-card" class="card" hidden><h2>${safeLabels.order}</h2><ol id="order"></ol></section>
 <section id="sharing" class="card" hidden><button id="share-start">${icon('monitor_up')} ${safeLabels.shareStart}</button><button id="share-stop" hidden>${icon('screen_share_off')} ${safeLabels.shareStop}</button><p id="share-status"></p></section>
 </div><footer ${kind==='monitor'?'hidden':''}><p id="command-status" role="status"></p><button data-action="previous" disabled>${icon('arrow_back')} ${safeLabels.previous}</button><button data-action="next" disabled>${safeLabels.advance} ${icon('arrow_forward')}</button></footer>
 <script>
 const token=${JSON.stringify(token).replaceAll('<','\\u003c')},labels=${JSON.stringify(labels).replaceAll('<','\\u003c')},q=s=>document.querySelector(s),canvas=q('#drawing'),ctx=canvas.getContext('2d');const navigationButtons=[...document.querySelectorAll('[data-action]')];
 let connected=false, pendingNavigation=null;
 let chosenColor=${JSON.stringify(annotationColors[0])};
 for(const swatch of document.querySelectorAll('.swatch'))swatch.onclick=()=>{
   chosenColor=swatch.dataset.color;
   for(const option of document.querySelectorAll('.swatch'))option.setAttribute('aria-pressed',String(option===swatch));
 };
 let currentTool='pen',currentWidth=.004,currentColor=chosenColor,state={},serverOffsetMs=0,draw=false,points=[],take='',alive=true,lastFrame='';
 const viewStorageKey='gottesdienstregie.monitor-view:'+location.pathname;
 const viewLayouts=['lighting','lighting-grid','mirror','current-next'];
 let viewSettings={layout:null,theme:'dark',captions:true,nextColors:true,order:true};
 try{
   const saved=JSON.parse(localStorage.getItem(viewStorageKey)||'null');
   if(saved&&typeof saved==='object')viewSettings={
     layout:viewLayouts.includes(saved.layout)?saved.layout:null,
     theme:['system','light','dark'].includes(saved.theme)?saved.theme:'dark',
     captions:saved.captions!==false,nextColors:saved.nextColors!==false,order:saved.order!==false
   };
 }catch{}
 const upcomingViews=Array.from({length:4},(_,index)=>({
   root:q('#upcoming-'+index),image:q(index?'#next-mirror-'+index:'#next-mirror'),
   text:q(index?'#next-text-'+index:'#next'),caption:q('#next-caption-'+index)
 }));
 const upcomingPackets=()=>Array.isArray(state.upcoming)?state.upcoming.slice(0,4):(state.next?[{slide:state.next}]:[]);
 function applyView(){
   const config=state.monitor||{},lighting=config.profile==='lighting';
   document.body.dataset.profile=lighting?'lighting':'personal';
   document.body.dataset.layout=lighting?(viewSettings.layout||config.layout||'lighting'):(config.layout||'current-next');
   document.body.dataset.captions=String(!lighting||viewSettings.captions);
   document.documentElement.dataset.theme=viewSettings.theme;

   q('#order-card').hidden=!viewSettings.order||!state.order?.length||(lighting&&!state.onAir);
   q('#monitor-settings').hidden=false;q('#monitor-role').hidden=!lighting;for(const id of ['#monitor-layout','#monitor-captions','#monitor-next-colors'])q(id).closest('label').hidden=!lighting;
   const packets=upcomingPackets(),four=lighting&&['lighting','lighting-grid'].includes(document.body.dataset.layout);
   for(const [index,view] of upcomingViews.entries()){
     const packet=packets[index],slide=packet?.slide;
     view.root.hidden=index>0&&(!four||!slide);
     view.text.textContent=slide?text(slide):labels.nextWaiting;
     const title=[packet?.itemTitle,slide?.title].filter((value,index,values)=>typeof value==='string'&&value.trim()&&values.indexOf(value)===index).join(' · ');
     view.caption.textContent=slide?String(index+1)+'. '+title:'';
     if(!slide||shownUpcoming[index]!==nextRevision()){view.image.hidden=true;view.text.hidden=false;}
   }
   q('#current-caption').textContent=state.current?.title||'';
   q('#lighting-palette').hidden=!lighting||!state.onAir||state.lightingColorsAllowed===false;
   if(q('#lighting-palette').hidden)clearPalette();
   q('#next-palette').hidden=!lighting||!state.onAir||state.lightingColorsAllowed===false||packets[0]?.lightingColorsAllowed===false||!viewSettings.nextColors||!packets[0]?.slide;
   document.body.dataset.nextColors=String(!q('#next-palette').hidden);
   if(nextPaletteRevision!==nextRevision()||q('#next-palette').hidden)clearPalette('next');
   if(!q('#next-palette').hidden)refreshNextColors();
   if(lighting&&!state.onAir){
     q('#next-card').hidden=true;q('#frame').hidden=true;q('#current').hidden=false;
     q('#current').textContent=${JSON.stringify(viewLabels.offAir).replaceAll('<','\\u003c')};
   }
   if(paletteTake!==state.annotationTakeId||!state.onAir)clearPalette();
 }
 function saveView(){
   viewSettings={layout:q('#monitor-layout').value,theme:q('#monitor-theme').value,captions:q('#monitor-captions').checked,nextColors:q('#monitor-next-colors').checked,order:q('#monitor-order').checked};
   try{localStorage.setItem(viewStorageKey,JSON.stringify(viewSettings))}catch{}
   applyView();if(typeof showThemeButton==='function')showThemeButton();
 }
 q('#monitor-settings').onclick=()=>{
   q('#monitor-layout').value=viewSettings.layout||state.monitor?.layout||'lighting';
   q('#monitor-theme').value=viewSettings.theme;q('#monitor-captions').checked=viewSettings.captions;q('#monitor-next-colors').checked=viewSettings.nextColors;q('#monitor-order').checked=viewSettings.order;
   q('#view-dialog').showModal();
 };
 for(const id of ['#monitor-layout','#monitor-theme','#monitor-captions','#monitor-next-colors','#monitor-order'])q(id).onchange=saveView;
 q('#view-close').onclick=()=>q('#view-dialog').close();
 q('#reset-live-view').onclick=()=>{
   viewEpoch++;stopLiveStream();streamFailedAt=-Infinity;visibleTake=undefined;
   if(lastFrame){URL.revokeObjectURL(lastFrame);lastFrame=''}q('#mirror').removeAttribute('src');q('#frame').hidden=true;q('#current').hidden=false;
   for(const [index,view]of upcomingViews.entries()){if(nextFrameUrls[index])URL.revokeObjectURL(nextFrameUrls[index]);nextFrameUrls[index]='';view.image.removeAttribute('src');view.image.hidden=true;view.text.hidden=false}
   shownUpcoming.fill(undefined);clearPalette();clearPalette('next');clearLocal();setDraw(false);
   q('#view-feedback').textContent=${JSON.stringify(viewLabels.resetDone).replaceAll('<','\\u003c')};
 };
 const lightingNames=${JSON.stringify(lightingColorNames).replaceAll('<','\\u003c')};
 const paletteLabels=${JSON.stringify({copy:viewLabels.copy,copied:viewLabels.copied,failed:viewLabels.copyFailed,light:viewLabels.lightPrefix,dark:viewLabels.darkPrefix}).replaceAll('<','\\u003c')};
 const copyIcon=${JSON.stringify(icon('content_copy'))},copiedIcon=${JSON.stringify(icon('check_circle'))};
 const copyButtons=[...document.querySelectorAll('.copy-color')],copyResetTimers=[],pendingCopies=new Set();
 for(const [index,button]of copyButtons.entries())button.onclick=async()=>{
   const color=button.dataset.color;if(!color||!connected||!state.onAir||pendingCopies.has(index))return;pendingCopies.add(index);
   const feedback=button.closest('.lighting-palette').querySelector('[role=status]');
   button.disabled=true;clearTimeout(copyResetTimers[index]);
   try{
     if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(color);
     else {
       const field=document.createElement('textarea');field.value=color;field.readOnly=true;field.style.cssText='position:fixed;opacity:0;pointer-events:none';document.body.append(field);
       try{field.select();if(!document.execCommand('copy'))throw new Error('clipboard unavailable')}finally{field.remove();button.focus()}
     }
     if(button.dataset.color!==color||!state.onAir||!connected)return;
     button.innerHTML=copiedIcon;button.title=paletteLabels.copied;button.setAttribute('aria-label',paletteLabels.copied);
     feedback.textContent=paletteLabels.copied+': '+color;
     copyResetTimers[index]=setTimeout(()=>{button.innerHTML=copyIcon;button.title=paletteLabels.copy;button.setAttribute('aria-label',paletteLabels.copy);feedback.textContent=''},1600);
   }catch{
     if(button.dataset.color===color&&state.onAir&&connected)feedback.textContent=paletteLabels.failed;
   }finally{pendingCopies.delete(index);button.disabled=!button.dataset.color||!state.onAir||!connected}
 };
 const analyzeFrameColors=(${dominantFrameColors.toString()});
 const timingBadge=(${serviceTimingBadge.toString()});
 const sampleCanvas=document.createElement('canvas');sampleCanvas.width=96;sampleCanvas.height=54;
 const sampleContext=sampleCanvas.getContext('2d',{willReadFrequently:true});
 let paletteTake='',paletteAt=-Infinity,nextPaletteRevision=null;
 const paletteRoot=target=>q(target==='next'?'#next-palette':'#lighting-palette');
 function clearPalette(target='current'){
   if(target==='current'){paletteTake='';paletteAt=-Infinity}else nextPaletteRevision=null;
   const root=paletteRoot(target);root.dataset.count='1';root.querySelector('[role=status]').textContent='';
   for(const [index,tile]of [...root.querySelectorAll('.lighting-color')].entries()){
     tile.style.background='';tile.style.color='';tile.hidden=index>0;tile.querySelector('.color-name').textContent='';
     const button=tile.querySelector('.copy-color'),buttonIndex=copyButtons.indexOf(button);
     clearTimeout(copyResetTimers[buttonIndex]);button.disabled=true;delete button.dataset.color;button.innerHTML=copyIcon;button.title=paletteLabels.copy;button.setAttribute('aria-label',paletteLabels.copy);
     tile.querySelector('output').textContent='—';tile.title=${JSON.stringify(viewLabels.analyzing).replaceAll('<','\\u003c')};
   }
 }
 function paintPalette(colors,target='current'){
   const root=paletteRoot(target);root.dataset.count=String(colors.length||1);
   if(!colors.length){
     const message=${JSON.stringify(viewLabels.noColor).replaceAll('<','\\u003c')};
     if(root.querySelector('[role=status]').textContent!==message){clearPalette(target);for(const tile of root.querySelectorAll('.lighting-color'))tile.hidden=true;root.querySelector('[role=status]').textContent=message}
     return;
   }
   for(const [index,tile]of [...root.querySelectorAll('.lighting-color')].entries()){
     const recommendation=colors[index],color=recommendation?.hex;tile.hidden=index>0&&!color;
     const button=tile.querySelector('.copy-color'),buttonIndex=copyButtons.indexOf(button);
     if(button.dataset.color!==color){clearTimeout(copyResetTimers[buttonIndex]);button.innerHTML=copyIcon;button.title=paletteLabels.copy;button.setAttribute('aria-label',paletteLabels.copy);root.querySelector('[role=status]').textContent=''}
     button.disabled=!color||pendingCopies.has(buttonIndex);button.dataset.color=color||'';
     const name=recommendation?lightingNames[recommendation.family]:'';
     tile.querySelector('.color-name').textContent=!name?'':recommendation.shade==='normal'?name:(recommendation.shade==='light'?paletteLabels.light:paletteLabels.dark)+name.toLocaleLowerCase();
     tile.style.background=color||'';tile.querySelector('output').textContent=color||'—';
     tile.title=color||${JSON.stringify(viewLabels.single).replaceAll('<','\\u003c')};
     if(color){
       const linear=[1,3,5].map(offset=>{const value=parseInt(color.slice(offset,offset+2),16)/255;return value<=.04045?value/12.92:((value+.055)/1.055)**2.4});
       const luminance=.2126*linear[0]+.7152*linear[1]+.0722*linear[2];tile.style.color=luminance>.179?'#101820':'#ffffff';
     }else tile.style.color='';
   }
 }
 function imageColors(image){sampleContext.drawImage(image,0,0,96,54);return analyzeFrameColors(sampleContext.getImageData(0,0,96,54).data,96)}
 function sampleCurrentColors(){
   const image=q('#mirror');
   if(state.monitor?.profile!=='lighting'||state.lightingColorsAllowed===false||!state.onAir||!connected||!sampleContext||document.hidden||performance.now()-paletteAt<1000)return;
   if(image.dataset.take!==state.annotationTakeId)return;
   try{paintPalette(imageColors(image));paletteTake=state.annotationTakeId;paletteAt=performance.now()}catch{clearPalette()}
 }
 q('#mirror').addEventListener('load',sampleCurrentColors);const paletteTimer=setInterval(sampleCurrentColors,1000);window.addEventListener('pagehide',()=>clearInterval(paletteTimer));
 function refreshNextColors(){
   const image=q('#next-mirror'),revision=nextRevision();
   if(state.monitor?.profile!=='lighting'||state.lightingColorsAllowed===false||!viewSettings.nextColors||!state.onAir||!connected||!sampleContext||document.hidden||q('#next-palette').hidden||shownUpcoming[0]!==revision||nextPaletteRevision===revision||image.hidden||!image.complete||!image.naturalWidth)return;
   try{paintPalette(imageColors(image),'next');nextPaletteRevision=revision}catch{clearPalette('next')}
 }
 q('#next-mirror').addEventListener('load',refreshNextColors);
 const text=x=>typeof x==='string'?x:x&&typeof x==='object'?(typeof x.body==='string'&&x.body.trim()?x.body:typeof x.title==='string'?x.title:'—'):'—';
 async function command(action,extra={}){try{const r=await fetch('/api/command',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token,commandId:crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),action,timestamp:Date.now(),...extra}),signal:AbortSignal.timeout?.(4000)});return r.ok}catch{return false}}
 function setConnection(status){
   connected=status==='connected';
   q('#status').dataset.state=status;
   const caption=labels[status];
   if(q('#status').textContent!==caption)q('#status').textContent=caption;
   q('#live-status').hidden=!connected;
   for(const button of navigationButtons)button.disabled=!connected||Boolean(pendingNavigation);
 }
 function navigationMessage(message,error=false){
   const status=q('#command-status');
   status.dataset.error=String(error);
   status.textContent=message;
 }
 function finishNavigation(message='',error=false){
   clearTimeout(pendingNavigation?.timer);
   pendingNavigation=null;
   navigationMessage(message,error);
   for(const button of navigationButtons)button.disabled=!connected;
 }
 async function navigate(action){
   if(!connected||pendingNavigation)return;
   const request={take:state.annotationTakeId,slide:state.current?.id,accepted:false,timer:0};
   pendingNavigation=request;
   for(const button of navigationButtons)button.disabled=true;
   navigationMessage(labels.pending);
   const accepted=await command(action);
   if(!alive||pendingNavigation!==request)return;
   if(!accepted){finishNavigation(labels.commandError,true);return}
   request.accepted=true;
   request.timer=setTimeout(()=>finishNavigation(labels.unconfirmed,true),2500);
 }
 function clearLocal(){points=[];ctx.clearRect(0,0,canvas.width,canvas.height)}
 function setDraw(next){draw=next;canvas.classList.toggle('enabled',draw);q('#draw').setAttribute('aria-pressed',String(draw));if(!draw)clearLocal()}
 let ackedMessage='';try{ackedMessage=sessionStorage.getItem('gdr-regie-message')||''}catch{}
 function showMessage(){const box=q('#regie-message'),message=state.message;if(!message||message.acknowledged||message.id===ackedMessage){box.hidden=true;return}if(box.dataset.id!==message.id){box.dataset.id=message.id;q('#regie-message-text').textContent=message.text;box.querySelector('time').textContent=new Date(message.sentAt).toLocaleTimeString(${JSON.stringify(language==='de'?'de-DE':'en-GB')},{hour:'2-digit',minute:'2-digit'});try{navigator.vibrate?.([120,80,120])}catch{}}box.hidden=false}
 q('#message-ack').addEventListener('click',()=>{const id=q('#regie-message').dataset.id||'';ackedMessage=id;try{sessionStorage.setItem('gdr-regie-message',id)}catch{}q('#regie-message').hidden=true;void fetch('/api/message-ack',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token,id})}).catch(()=>{})});
 let gridOpen=false;
 function showGrid(){const data=state.itemSlides,button=q('#slides-toggle'),card=q('#slide-grid-card');button.hidden=!data||!data.slides||!data.slides.length;if(button.hidden)gridOpen=false;button.setAttribute('aria-pressed',String(gridOpen));card.hidden=!gridOpen;if(!gridOpen)return;
  const key=[data.itemId,data.currentSlideId,state.canJump,data.slides.map(slide=>slide.id+slide.title+slide.body).join('|')].join('#');if(card.dataset.key===key)return;card.dataset.key=key;
  q('#slide-grid-title').textContent=data.itemTitle||labels.slides;q('#slide-grid-hint').textContent=state.canJump?labels.slidesHint:labels.slidesViewOnly;
  q('#slide-grid').replaceChildren(...data.slides.map((slide,index)=>{const tile=document.createElement('button');tile.type='button';tile.className='slide-tile';tile.disabled=!state.canJump;if(slide.id===data.currentSlideId)tile.setAttribute('aria-current','true');const number=document.createElement('span');number.className='slide-tile-number';number.textContent=String(index+1);const title=document.createElement('strong');title.textContent=slide.title||'';const body=document.createElement('span');body.className='slide-tile-text';body.textContent=slide.body||'';tile.append(number,...(slide.title?[title]:[]),body);tile.addEventListener('click',()=>void jumpTo(data.itemId,slide.id));return tile}));
  q('#slide-grid [aria-current=true]')?.scrollIntoView({block:'nearest'})}
 async function jumpTo(itemId,slideId){if(!connected||pendingNavigation||!state.canJump)return;navigationMessage(labels.pending);const ok=await command('goto',{itemId,slideId});navigationMessage(ok?'':labels.commandError,!ok)}
 q('#slides-toggle').addEventListener('click',()=>{gridOpen=!gridOpen;q('#slide-grid-card').dataset.key='';showGrid();if(gridOpen)q('#slide-grid-card').scrollIntoView({block:'start',behavior:'smooth'})});
 const reading={on:false,size:1,mirror:false};try{Object.assign(reading,JSON.parse(localStorage.getItem('gdr-reading-mode')||'{}'))}catch{}
 function saveReading(){try{localStorage.setItem('gdr-reading-mode',JSON.stringify(reading))}catch{}showReading()}
 function showReading(){document.body.classList.toggle('reading-mode',reading.on);q('#reading-toggle').setAttribute('aria-pressed',String(reading.on));const card=q('#reading-card');card.hidden=!reading.on;if(!reading.on)return;card.style.setProperty('--reading-scale',String(reading.size));card.classList.toggle('mirrored',reading.mirror);q('#reading-mirror').setAttribute('aria-pressed',String(reading.mirror));
  const current=state.current&&typeof state.current==='object'?state.current:null;q('#reading-title').textContent=current?.title||'';q('#reading-text').textContent=state.current?text(state.current):labels.waiting;q('#reading-notes').textContent=state.notes||'';q('#reading-notes-box').hidden=!state.notes;q('#reading-next').textContent=state.next?labels.next+': '+text(state.next):''}
 q('#reading-toggle').addEventListener('click',()=>{reading.on=!reading.on;saveReading()});q('#reading-close').addEventListener('click',()=>{reading.on=false;saveReading()});
 q('#reading-smaller').addEventListener('click',()=>{reading.size=Math.max(.6,Math.round((reading.size-.15)*100)/100);saveReading()});q('#reading-larger').addEventListener('click',()=>{reading.size=Math.min(2.6,Math.round((reading.size+.15)*100)/100);saveReading()});
 q('#reading-mirror').addEventListener('click',()=>{reading.mirror=!reading.mirror;saveReading()});
 async function poll(){if(!alive)return;try{const r=await fetch('/api/state?token='+encodeURIComponent(token)+(streamId?'&view='+encodeURIComponent(streamId):''),{cache:'no-store',signal:AbortSignal.timeout?.(3500)});if(!r.ok)throw 0;state=await r.json();if(typeof state.serverNowMs==='number'&&isFinite(state.serverNowMs))serverOffsetMs=state.serverNowMs-Date.now();showTiming();mediaState=state.media||null;showMedia();q('#title').textContent=state.title||${JSON.stringify(name).replaceAll('<','\\u003c')};q('#current').textContent=text(state.current);q('#next').textContent=state.next?text(state.next):labels.nextWaiting;setConnection('connected');
 if(streamUrl&&performance.now()-streamStartedAt>2500&&(typeof state.liveFrameAgeMs!=='number'||state.liveFrameAgeMs>2500)){stopLiveStream();streamFailedAt=-Infinity}
 const live=q('#live-status');
 live.dataset.live=String(Boolean(state.onAir));
 live.textContent=state.onAir?'ON AIR':'OFF AIR';
 if(!state.onAir){q('#frame').hidden=true;q('#current').hidden=false;}
 if(pendingNavigation?.accepted&&(pendingNavigation.take!==state.annotationTakeId||pendingNavigation.slide!==state.current?.id))finishNavigation();
 const config=state.monitor||{};applyView();for(const [id,key]of [['#current-card','showCurrent'],['#next-card','showNext'],['#clock','showClock'],['#countdown','showCountdown']])q(id).hidden=config[key]===false||(id==='#next-card'&&config.profile==='lighting'&&!state.onAir);
 q('#notes-card').hidden=!state.notes;q('#notes').textContent=state.notes||'';showMessage();showGrid();showReading();q('#order').replaceChildren(...(state.order||[]).map(value=>{const li=document.createElement('li');li.textContent=value;return li}));
 q('#sharing').hidden=!(state.permissions||[]).includes('remote.share');q('#tools').hidden=!state.canAnnotate;for(const button of document.querySelectorAll('[data-action]'))button.hidden=!(state.permissions||[]).includes('remote.'+button.dataset.action);
 if(take!==state.annotationTakeId){take=state.annotationTakeId||'';clearLocal();q('#frame').hidden=true;q('#current').hidden=false}if(!state.canAnnotate||!state.onAir)setDraw(false);
 }catch{setConnection('lost');q('#frame').hidden=true;q('#current').hidden=false;
 for(const view of upcomingViews){view.image.hidden=true;view.text.hidden=false;}shownUpcoming.fill(undefined);clearPalette();clearPalette('next');q('#lighting-palette').hidden=true;q('#next-palette').hidden=true;setDraw(false)}finally{if(alive)setTimeout(poll,500)}}
 async function previewImage(path,parameters={}){
   const query=new URLSearchParams({token,...parameters});
   const response=await fetch(path+'?'+query.toString(),{cache:'no-store',signal:AbortSignal.timeout?.(5000)});
   if(!response.ok)throw Error('UNAVAILABLE');
   const url=URL.createObjectURL(await response.blob());
   const image=new Image();
   image.src=url;
   try{await image.decode();return url}
   catch(error){URL.revokeObjectURL(url);throw error}
 }
 let visibleTake,lastLiveFrameAt=0,streamUrl='',streamId='',streamFailedAt=-Infinity,streamReady=false,streamStartedAt=0,viewEpoch=0;
 function stopLiveStream(){if(streamUrl){streamUrl='';streamId='';streamReady=false;q('#mirror').removeAttribute('src')}}
 q('#mirror').addEventListener('error',()=>{if(streamUrl){streamFailedAt=performance.now();stopLiveStream();clearPalette()}});
 window.addEventListener('pagehide',stopLiveStream);
 async function frame(){
   if(!alive)return;
   const started=performance.now();
   const requestedTake=state.annotationTakeId,epoch=viewEpoch;
   try{
     if(!connected||!state.onAir||q('#current-card').hidden||document.hidden){stopLiveStream();return}
     const image=q('#mirror');
     if(!streamUrl&&performance.now()-streamFailedAt>10000){
       if(lastFrame){URL.revokeObjectURL(lastFrame);lastFrame=''}
       image.removeAttribute('src');streamId=crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);streamUrl='/api/live?'+new URLSearchParams({token,view:streamId});streamStartedAt=performance.now();streamReady=false;image.dataset.take=requestedTake||'';image.src=streamUrl;return;
     }
     if(streamUrl){
       if(image.naturalWidth){streamReady=true;image.dataset.take=requestedTake||'';q('#frame').hidden=false;q('#current').hidden=true;visibleTake=requestedTake;lastLiveFrameAt=performance.now()}
       return;
     }
     const url=await previewImage('/api/frame');
     if(!alive||!connected||!state.onAir||epoch!==viewEpoch||requestedTake!==state.annotationTakeId){URL.revokeObjectURL(url);return}
     q('#mirror').dataset.take=requestedTake||'';
     q('#mirror').src=url;
     q('#frame').hidden=false;
     q('#current').hidden=true;
     if(lastFrame)URL.revokeObjectURL(lastFrame);
     lastFrame=url;
     visibleTake=requestedTake;
     lastLiveFrameAt=performance.now();
   }catch{
     if(visibleTake!==state.annotationTakeId||performance.now()-lastLiveFrameAt>1500){
       q('#frame').hidden=true;
       q('#current').hidden=false;
       clearPalette();
       setDraw(false);
     }
   }finally{if(alive)setTimeout(frame,Math.max(20,80-(performance.now()-started)))}
 }
 let mediaState=null;const mediaLabels=${JSON.stringify(language==='de'?{video:'Video',audio:'Audio',announcement:'Durchsage',total:'Dauer',left:'noch',running:'läuft seit'}:{video:'Video',audio:'Audio',announcement:'Announcement',total:'Duration',left:'remaining',running:'running for'})};
  const mmss=value=>{const total=Math.max(0,Math.round(value));const h=Math.floor(total/3600),m=Math.floor(total%3600/60),sec=String(total%60).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+sec:m+':'+sec};
  let tickerKey='';
  // Running text of the announcement in every spoken language; scrolls when it does not fit, never wraps.
  // The ticker keeps moving where it is: new languages arriving during an announcement only extend the line,
  // and a short gap between two spoken parts does not hide or restart it.
  // When the announcement ends the text is never cut off: it keeps scrolling until its end has been visible once,
  // then stays for a moment and disappears.
  let tickerSegments=[],tickerX=null,tickerLast=0,tickerHold=0,tickerRunning=false,tickerHideTimer=0,tickerDone=false,tickerEnding=false,tickerShownAt=0;
  function hideTickerSoon(delay){const box=q('#announcement-ticker');if(!box||tickerHideTimer)return;tickerHideTimer=setTimeout(()=>{tickerHideTimer=0;if(!tickerEnding)return;box.hidden=true;tickerKey='';tickerSegments=[];tickerX=null;tickerDone=false;tickerEnding=false},delay)}
  function stepTicker(time){const box=q('#announcement-ticker'),line=box&&box.firstElementChild;if(!box||!line||box.hidden){tickerRunning=false;tickerX=null;return}
   const dt=tickerLast?Math.min(.1,(time-tickerLast)/1000):0;tickerLast=time;const overflow=line.scrollWidth-box.clientWidth;
   if(overflow<=0){tickerX=null;line.style.transform='none';if(Date.now()-tickerShownAt>=3000)tickerDone=true}
   else{if(tickerX===null){tickerX=0;tickerHold=1.5}
    if(tickerHold>0)tickerHold-=dt;
    else if(tickerEnding&&tickerDone)tickerX=Math.max(tickerX,-overflow);
    else{tickerX-=90*dt;if(tickerX<=-overflow)tickerDone=true;if(!tickerEnding&&tickerX<-line.scrollWidth){tickerX=box.clientWidth}}
    line.style.transform='translateX('+tickerX.toFixed(1)+'px)'}
   if(tickerEnding&&tickerDone)hideTickerSoon(2500);
   requestAnimationFrame(stepTicker)}
  function showTicker(){const box=q('#announcement-ticker');if(!box)return;const texts=mediaState&&mediaState.kind==='announcement'&&Array.isArray(mediaState.texts)?mediaState.texts:[];
   if(!texts.length){if(!box.hidden)tickerEnding=true;return}
   tickerEnding=false;clearTimeout(tickerHideTimer);tickerHideTimer=0;if(box.hidden)tickerSegments=[];const id=String(texts[0]?.text||''),text=texts.map(item=>item.language.toUpperCase()+': '+item.text).join('   ·   '),existing=tickerSegments.find(segment=>segment.id===id);if(existing)existing.text=text;else tickerSegments.push({id,text});tickerSegments=tickerSegments.slice(-4);const key=tickerSegments.map(segment=>segment.text).join('      ◆      ');if(key!==tickerKey){tickerKey=key;tickerDone=false;box.firstElementChild.textContent=key}
   if(box.hidden)tickerShownAt=Date.now();
   box.hidden=false;if(!tickerRunning){tickerRunning=true;tickerLast=0;requestAnimationFrame(stepTicker)}}
  function showMedia(){showTicker();const node=q('#media-info');if(!node)return;if(!mediaState){node.hidden=true;return}const elapsed=(Date.now()+serverOffsetMs-mediaState.startedAtMs)/1000;const parts=[mediaLabels[mediaState.kind]];if(mediaState.durationSeconds){parts.push(mediaLabels.total+' '+mmss(mediaState.durationSeconds));parts.push(mediaLabels.left+' '+mmss(mediaState.durationSeconds-elapsed))}else parts.push(mediaLabels.running+' '+mmss(elapsed));node.textContent=parts.join(' · ');node.dataset.kind=mediaState.kind;node.hidden=false}
  setInterval(showMedia,1000);
  function clock(){const now=new Date();q('#date').textContent=now.toLocaleDateString(${JSON.stringify(language==='de'?'de-DE':'en-GB')},{weekday:'short',day:'2-digit',month:'2-digit',year:'numeric'});q('#time').textContent=now.toLocaleTimeString(${JSON.stringify(language==='de'?'de-DE':'en-GB')},{hour:'2-digit',minute:'2-digit',second:'2-digit'})+${JSON.stringify(language==='de'?' '+copy('remoteClockSuffix'):'')};const seconds=Math.ceil((Number(state.serviceCountdownAtMs)-Date.now())/1000);q('#countdown').textContent=seconds>0?labels.start+' '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):'';showTiming()}
 function showSermonTimer(){const element=q('#sermon-timer'),ends=state.sermonEndsAtMs,remaining=typeof ends==='number'&&isFinite(ends)&&state.onAir?ends-(Date.now()+serverOffsetMs):null;element.hidden=remaining===null;if(remaining===null)return;const seconds=Math.floor(Math.abs(remaining)/1000);element.querySelector('span').textContent=(remaining<0?'-':'')+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');element.dataset.overrun=String(remaining<0)}
 function showTiming(){showSermonTimer();const now=Date.now()+serverOffsetMs,timing=state.serviceTiming,limit=state.serviceTimingVisibleAfterStartMs,expired=typeof limit==='number'&&typeof timing?.startedAtMs==='number'&&now>timing.startedAtMs+limit,badge=state.onAir&&!expired?timingBadge(timing,now):null,element=q('#timing');element.hidden=!badge;if(badge){element.textContent=badge.text;element.dataset.tone=badge.tone}else{element.textContent='';delete element.dataset.tone}}
 clock();setInterval(clock,1000);
 function point(e){const r=canvas.getBoundingClientRect();return{x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))}}
 function paint(){canvas.width=1920;canvas.height=1080;if(points.length<2)return;ctx.strokeStyle=currentColor;ctx.lineWidth=currentWidth*1920;ctx.lineCap='round';ctx.lineJoin='round';const a=points[0],b=points.at(-1),x=a.x*1920,y=a.y*1080,x2=b.x*1920,y2=b.y*1080;ctx.beginPath();const left=Math.min(x,x2),top=Math.min(y,y2),w=Math.abs(x2-x),h=Math.abs(y2-y);if(currentTool==='highlighter'){ctx.globalAlpha=.38;ctx.lineWidth=Math.min(.02,currentWidth*3)*1920;ctx.lineCap='butt';points.forEach((p,i)=>i?ctx.lineTo(p.x*1920,p.y*1080):ctx.moveTo(p.x*1920,p.y*1080));ctx.stroke();ctx.globalAlpha=1;return}if(currentTool==='underline'){ctx.moveTo(x,y2);ctx.lineTo(x2,y2);ctx.stroke();return}if(currentTool==='check'){ctx.moveTo(left,top+h*.55);ctx.lineTo(left+w*.38,top+h);ctx.lineTo(left+w,top);ctx.stroke();return}if(currentTool==='cross'){ctx.moveTo(left,top);ctx.lineTo(left+w,top+h);ctx.moveTo(left+w,top);ctx.lineTo(left,top+h);ctx.stroke();return}if(currentTool==='star'){for(let k=0;k<10;k++){const r=k%2?.4:1,ang=-Math.PI/2+k*Math.PI/5,px=left+w/2+Math.cos(ang)*w/2*r,py=top+h/2+Math.sin(ang)*h/2*r;k?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.closePath();ctx.stroke();return}if(currentTool==='rectangle')ctx.strokeRect(Math.min(x,x2),Math.min(y,y2),Math.abs(x2-x),Math.abs(y2-y));else if(currentTool==='ellipse'){ctx.ellipse((x+x2)/2,(y+y2)/2,Math.abs(x2-x)/2,Math.abs(y2-y)/2,0,0,Math.PI*2);ctx.stroke()}else{if(currentTool==='pen')points.forEach((p,i)=>i?ctx.lineTo(p.x*1920,p.y*1080):ctx.moveTo(p.x*1920,p.y*1080));else{ctx.moveTo(x,y);ctx.lineTo(x2,y2)}ctx.stroke();if(currentTool==='arrow'){const angle=Math.atan2(y2-y,x2-x),head=Math.max(14,currentWidth*1920*3);ctx.beginPath();ctx.moveTo(x2-head*Math.cos(angle-Math.PI/6),y2-head*Math.sin(angle-Math.PI/6));ctx.lineTo(x2,y2);ctx.lineTo(x2-head*Math.cos(angle+Math.PI/6),y2-head*Math.sin(angle+Math.PI/6));ctx.stroke()}}}
 canvas.onpointerdown=e=>{if(!draw||!take||!state.onAir)return;canvas.setPointerCapture(e.pointerId);currentTool=q('#tool').value;currentWidth=Number(q('#thickness').value)/1920;currentColor=chosenColor;points=[point(e)];paint()};canvas.onpointermove=e=>{if(!draw||!canvas.hasPointerCapture(e.pointerId))return;if(currentTool==='pen'||currentTool==='highlighter'){points.push(point(e));if(points.length>512)points=points.filter((_,i)=>i%2===0)}else points=[points[0],point(e)];paint()};canvas.onpointerup=async e=>{if(!canvas.hasPointerCapture(e.pointerId))return;canvas.releasePointerCapture(e.pointerId);const p=point(e);if(currentTool==='pen'||currentTool==='highlighter')points.push(p);else points=[points[0],p];const stroke={id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),tool:currentTool,color:currentColor,width:currentWidth,points:points.filter((_,i)=>i%Math.max(1,Math.ceil(points.length/256))===0)};await command('annotate',{takeId:take,stroke});clearLocal()};canvas.onpointercancel=clearLocal;
 let sharePc=null,shareStream=null,shareId='',shareGeneration=0,shareTimer=0;
 async function shareRequest(value){const response=await fetch('/api/share',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token,...value})});if(!response.ok)throw Error('SHARE_FAILED');return response.json()}
 async function stopShare(notify=true){shareGeneration++;clearTimeout(shareTimer);const oldId=shareId;shareId='';sharePc?.close();sharePc=null;shareStream?.getTracks().forEach(track=>track.stop());shareStream=null;q('#share-stop').hidden=true;q('#share-start').disabled=false;if(notify&&oldId)await shareRequest({action:'stop',id:oldId}).catch(()=>{});}
 async function iceReady(pc){if(pc.iceGatheringState==='complete')return;await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>{pc.removeEventListener('icegatheringstatechange',check);reject(Error('ICE_TIMEOUT'))},10000);function check(){if(pc.iceGatheringState==='complete'){clearTimeout(timeout);pc.removeEventListener('icegatheringstatechange',check);resolve()}}pc.addEventListener('icegatheringstatechange',check);check()})}
 async function pollShare(generation){if(!alive||generation!==shareGeneration||!shareId)return;try{const response=await fetch('/api/share?token='+encodeURIComponent(token)+'&id='+encodeURIComponent(shareId),{cache:'no-store'});if(!response.ok)throw Error('ENDED');const result=await response.json();if(generation!==shareGeneration)return;if(result.answer&&!sharePc.currentRemoteDescription)await sharePc.setRemoteDescription(result.answer);q('#share-status').textContent=labels.shareWaiting;shareTimer=setTimeout(()=>pollShare(generation),1000)}catch{if(generation===shareGeneration){await stopShare(false);q('#share-status').textContent=labels.shareError}}}
 q('#share-start').onclick=async()=>{if(location.protocol!=='https:'||!isSecureContext){q('#share-status').textContent=labels.shareSecure;return}if(!navigator.mediaDevices?.getDisplayMedia){q('#share-status').textContent=labels.shareUnsupported;return}const generation=++shareGeneration;q('#share-start').disabled=true;try{const stream=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:{ideal:15,max:30},width:{max:1920},height:{max:1080}},audio:false});if(generation!==shareGeneration||!alive){stream.getTracks().forEach(track=>track.stop());return}shareStream=stream;const pc=new RTCPeerConnection({iceServers:[]});sharePc=pc;stream.getVideoTracks().forEach(track=>{pc.addTrack(track,stream);track.onended=()=>void stopShare()});q('#share-stop').hidden=false;pc.onconnectionstatechange=()=>{if(generation===shareGeneration&&pc.connectionState==='failed'){q('#share-status').textContent=labels.shareError;void stopShare()}};await pc.setLocalDescription(await pc.createOffer());await iceReady(pc);if(generation!==shareGeneration)return;const result=await shareRequest({action:'offer',description:pc.localDescription.toJSON()});if(generation!==shareGeneration){await shareRequest({action:'stop',id:result.id});return}shareId=result.id;void pollShare(generation)}catch{if(generation===shareGeneration){await stopShare();q('#share-status').textContent=labels.shareError}}};q('#share-stop').onclick=()=>void stopShare();window.addEventListener('pagehide',()=>{const id=shareId;void stopShare(false);if(id)navigator.sendBeacon('/api/share',new Blob([JSON.stringify({token,action:'stop',id})],{type:'application/json'}))});
 const nextFrameUrls=Array(4).fill(''),shownUpcoming=Array(4);
 const nextRevision=()=>state.nextPreviewRevision??state.next?.id??state.next;
 async function nextFrame(){
   if(!alive)return;
   const revision=nextRevision(),epoch=viewEpoch;
   let retry=250;
   try{
     if(!connected||q('#next-card').hidden||document.body.dataset.layout==='mirror'||document.hidden||(state.monitor?.profile==='lighting'&&!state.onAir))return;
     const packets=upcomingPackets();
     for(const [index,view] of upcomingViews.entries()){
       if(!packets[index]?.slide||view.root.hidden||shownUpcoming[index]===revision)continue;
       const parameters={index:String(index)};
       if(typeof state.nextPreviewRevision==='number')parameters.revision=String(revision);
       const url=await previewImage('/api/next-frame',parameters);
       if(!alive||!connected||epoch!==viewEpoch||revision!==nextRevision()||(state.monitor?.profile==='lighting'&&!state.onAir)){URL.revokeObjectURL(url);return}
       view.image.src=url;view.image.hidden=false;view.text.hidden=true;
       if(nextFrameUrls[index])URL.revokeObjectURL(nextFrameUrls[index]);
       nextFrameUrls[index]=url;shownUpcoming[index]=revision;
     }
   }catch{retry=600}
   finally{if(alive)setTimeout(nextFrame,retry)}
 }
 window.addEventListener('pagehide',()=>{for(const url of nextFrameUrls)if(url)URL.revokeObjectURL(url)});
 void nextFrame();
 const fullscreen=q('#fullscreen');
 fullscreen.hidden=!document.fullscreenEnabled;
 document.addEventListener('fullscreenchange',()=>{
   const active=Boolean(document.fullscreenElement);
   const label=active?${JSON.stringify(exitFullscreen).replaceAll('<','\\u003c')}:labels.fullscreen;
   fullscreen.setAttribute('aria-pressed',String(active));
   fullscreen.setAttribute('aria-label',label);
   fullscreen.title=label;
 });
 fullscreen.onclick=()=>{
   const action=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
   void action.catch(()=>{});
 };
 q('#draw').onclick=()=>setDraw(!draw);q('#clear').onclick=()=>{clearLocal();void command('annotation-clear')};for(const button of navigationButtons)button.onclick=()=>void navigate(button.dataset.action);document.addEventListener('keydown',event=>{if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.target.closest?.('input,textarea,select,[contenteditable=true]'))return;if((event.key==='F11'||event.key==='f'||event.key==='F')&&document.fullscreenEnabled){event.preventDefault();fullscreen.onclick();return}const action=event.key==='ArrowRight'||event.key==='PageDown'?'next':event.key==='ArrowLeft'||event.key==='PageUp'?'previous':'';if(!action)return;const button=navigationButtons.find(item=>item.dataset.action===action);if(!button||button.hidden||button.disabled)return;event.preventDefault();void navigate(action)});const themeOrder=['system','light','dark'],themeNames=${JSON.stringify(language==='de'?{system:'Wie Gerät',light:'Hell',dark:'Dunkel'}:{system:'Device',light:'Light',dark:'Dark'}).replaceAll('<','\\u003c')};
 function showThemeButton(){const button=q('#theme-toggle');if(!button)return;for(const node of button.querySelectorAll('[data-theme-icon]'))node.hidden=node.dataset.themeIcon!==viewSettings.theme;const label=themeNames[viewSettings.theme]||viewSettings.theme;button.title=label;button.setAttribute('aria-label',label)}
 q('#theme-toggle').onclick=()=>{const next=themeOrder[(themeOrder.indexOf(viewSettings.theme)+1)%themeOrder.length];viewSettings={...viewSettings,theme:next};q('#monitor-theme').value=next;try{localStorage.setItem(viewStorageKey,JSON.stringify(viewSettings))}catch{}applyView();showThemeButton()};showThemeButton();
 // F11 of the browser itself (no Fullscreen API): the page still switches to its fullscreen look.
 const nativeFullscreen=()=>{const active=Boolean(document.fullscreenElement)||(Math.abs(window.innerHeight-screen.height)<3&&Math.abs(window.innerWidth-screen.width)<3);document.body.dataset.fullscreen=String(active);fullscreen.setAttribute('aria-pressed',String(active))};window.addEventListener('resize',nativeFullscreen);document.addEventListener('fullscreenchange',nativeFullscreen);nativeFullscreen();
 window.addEventListener('pagehide',()=>{alive=false;clearTimeout(pendingNavigation?.timer);if(lastFrame)URL.revokeObjectURL(lastFrame)});poll();frame();
 </script></body></html>`;
}
