import {useI18n} from "../i18n";
import {useEffect,useState,useSyncExternalStore} from 'react';
import {subscribeYoutubeDurations,youtubeDuration} from './youtubeDurations';
import {usePresentation,type ServiceItem} from '../store';
import {adSelectionForItem,advertisingBlocked,advertisingBlockKeywords,advertisingRuntime,advertisingSlide,creativeScreenSeconds,youtubeVideoId} from './model';
import {AD_MAX_VIDEO_SECONDS,type AdLogEntry} from '../../shared/advertising';
let tick=0;subscribeYoutubeDurations(()=>{tick++});
function useAdvertisingLog(){
 const [entries,setEntries]=useState<AdLogEntry[]>([]);
 useEffect(()=>{let active=true;const api=(window.desktop as unknown as {advertising?:{readLog?:()=>Promise<AdLogEntry[]>}}|undefined)?.advertising;const load=()=>void api?.readLog?.().then(list=>{if(active)setEntries(list.slice(-15).reverse())}).catch(()=>undefined);load();const timer=setInterval(load,30000);return()=>{active=false;clearInterval(timer)}},[]);
 return entries;
}
export function AdvertisingDesigner({item,canEdit}:{item:ServiceItem;canEdit:boolean}){
 const {tx}=useI18n(),log=useAdvertisingLog();useSyncExternalStore(subscribeYoutubeDurations,()=>tick);
 const settings=adSelectionForItem(item),vast=settings?.source?.kind==='vast';
 const update=(patch:Record<string,string|number|boolean>)=>usePresentation.getState().updateItem(item.id,{metadata:{...item.metadata,...patch}});
 return <div className="content-context automatic-loop-content-editor"><header><b>{item.title}</b><span>{tx("Automatisch")}</span></header><section className="automatic-loop-settings web-editor-fields">
  <h3>{tx("Externe Werbung")}</h3><p>{tx("Vorbereitete Werbemedien werden nur im Vor- oder Nachprogramm angezeigt. Laufende Inhalte wechseln erst beim nächsten Take.")}</p>
  <p>{tx("Werbung läuft immer ohne Ton. Videos werden höchstens 35 Sekunden gezeigt, längere Spots einer Anbieter-Kampagne werden nicht angenommen.")}</p>
  <label>{tx("Mindestabstand in Minuten")}<input type="number" min="1" max="120" disabled={!canEdit} value={settings?.intervalMinutes??5} onChange={event=>update({advertisingIntervalMinutes:Math.max(1,Math.min(120,Number(event.target.value)||1))})}/></label>
  <p>{vast?tx("Anbieter-Kampagne (VAST)"):settings?.source?.kind==='brands'?tx("Marken-Werbung von YouTube (kostenlos)"):settings?.source?tx("Direkte Medienadresse"):tx("Importierte Dateien")} · {settings?.creatives.length??0} {" "}{tx("Werbemedium/medien")}</p>
  {vast&&<p className="status-ready">{tx("Während ON AIR holt GottesdienstRegie vor jeder Werbepause einen neuen Spot beim Vermarkter, zeigt ihn genau einmal und meldet die Ausstrahlung zurück. Im Testbetrieb wird nichts gemeldet.")}</p>}
  <label>{tx("Optional ausblenden (Begriffe in Marke oder Titel, durch Komma getrennt)")}<input type="text" disabled={!canEdit} value={advertisingBlockKeywords(item)} placeholder={tx("leer = alles zeigen")} onChange={event=>update({advertisingBlockKeywords:event.target.value.slice(0,500)})}/></label>
  {settings?.source?.kind==='brands'&&<small>{tx("Die neuesten Videos der gewählten Marken werden stündlich geladen. Die Länge jedes Videos prüft GottesdienstRegie im Hintergrund; nur Videos bis 35 Sekunden laufen, die Titelbilder immer.")}</small>}
  {settings?.creatives.map((creative,index)=>{const blocked=advertisingBlocked(item,creative),used=advertisingRuntime.isConsumed(creative),length=creative.kind==='youtube'?youtubeDuration(youtubeVideoId(creative)):undefined,youtubeState=creative.kind!=='youtube'?'':length===undefined?tx('Länge wird geprüft'):length<0?tx('nicht abspielbar'):length>AD_MAX_VIDEO_SECONDS?tx('länger als 35 Sekunden'):'';return <label key={creative.id+(creative.lease??'')}>{creative.kind==='youtube'?'▶ ':''}{creative.title}{creative.advertiser?` · ${creative.advertiser}`:''}{blocked?` · ${tx('gesperrt')}`:used?` · ${tx('bereits gezeigt')}`:youtubeState?` · ${youtubeState}`:''} {" "}{tx("· Sekunden")}<input type="number" min="1" max={creative.kind==='video'?AD_MAX_VIDEO_SECONDS:600} disabled={!canEdit||vast||creative.kind==='youtube'||settings.source?.kind==='brands'} value={creativeScreenSeconds(creative)} onChange={event=>{const limit=creative.kind==='video'?AD_MAX_VIDEO_SECONDS:600;const creatives=settings.creatives.map((entry,i)=>i===index?{...entry,durationSeconds:Math.max(1,Math.min(limit,Number(event.target.value)||1))}:entry);usePresentation.getState().updateItem(item.id,{metadata:{...item.metadata,advertisingCreativesJson:JSON.stringify(creatives)},slides:item.slides.map((slide,i)=>i===0?advertisingSlide(slide,creatives[0]):slide)})}}/></label>})}
  <h4>{tx("Zuletzt gezeigt")}</h4>
  {log.length?<ul className="advertising-log">{log.map(entry=><li key={entry.at+entry.title}>{new Date(entry.at).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'})} · {entry.title}{entry.advertiser?` (${entry.advertiser})`:''} · {entry.durationSeconds} s{entry.tracked?` · ${tx('an Vermarkter gemeldet')}`:''}</li>)}</ul>:<p>{tx("Noch keine Werbung im Live-Betrieb gezeigt.")}</p>}
 </section></div>;
}
