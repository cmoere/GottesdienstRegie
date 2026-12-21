import {useI18n} from "../i18n";
import {useContext,useSyncExternalStore} from 'react';
import {usePresentation,type ServiceItem} from '../store';
import {ExternalLoopContext} from './context';
import {externalSettingsForItem,requestForExternalItem,externalLoopMinimumDuration} from './model';
import './styles.css';
import {TransitDesigner} from './TransitDesigner';
import {WeatherDesigner} from './WeatherDesigner';
import {LosungDesigner} from '../losung/LosungDesigner';

export function ExternalLoopDesigner({item,canEdit=true}:{item:ServiceItem;canEdit?:boolean}){
 const {tx}=useI18n();
 const controller=useContext(ExternalLoopContext);
 useSyncExternalStore(controller?.subscribe??(()=>()=>{}),controller?.getVersion??(()=>0));
 const settings=externalSettingsForItem(item),request=requestForExternalItem(item)!;
 const reply=controller?.peek(request),snapshot=reply?.snapshot;
 const minimum=snapshot?externalLoopMinimumDuration(snapshot,settings):settings.durationSeconds*1000;
 const change=(patch:Record<string,string|number|boolean>)=>{
  const metadata={...item.metadata,...patch,externalKind:item.type},next=externalSettingsForItem({...item,metadata});
  const duration=Math.ceil((snapshot?externalLoopMinimumDuration(snapshot,next):next.durationSeconds*1000)/1000);
  usePresentation.getState().updateItem(item.id,{metadata,plannedDuration:duration*1000,autoAdvance:true,timing:{...item.timing,slideDurationSeconds:duration,totalDurationSeconds:duration,autoAdvance:true},slides:item.slides.map(slide=>({...slide,elements:slide.elements.map(element=>element.type==='loop'?{...element,properties:{...element.properties,...metadata}}:element)}))});
 };
 if(settings.kind==='losung')return <LosungDesigner item={item} canEdit={canEdit}/>;
 const teams=snapshot?.payload.kind==='football'?snapshot.payload.teams:[];
 return <section className="external-loop-designer">
  {settings.kind==='transit'?<TransitDesigner settings={settings} canEdit={canEdit} onChange={change}/>:settings.kind==='weather'?<WeatherDesigner settings={settings} canEdit={canEdit} onChange={change} manualMode={item.metadata.weatherLocationMode==='manual'}/>:settings.kind==='news'?<fieldset disabled={!canEdit}><legend>{tx("Nachrichtenquellen")}</legend>
   <label><input type="checkbox" checked={settings.sources.includes('westfalen-blatt')} onChange={()=>change({newsSources:settings.sources.length?'':'westfalen-blatt'})}/>Westfalen-Blatt · Bielefeld</label>
   <label>{tx("Nachrichtenwechsel")}<select value={settings.newsRotation??'per-take'} onChange={event=>change({newsRotation:event.target.value})}><option value="per-take">{tx("Bei jedem Folienaufruf eine neue Nachricht")}</option><option value="interval">{tx("Nach Zeitintervall wechseln")}</option></select></label>
   {settings.newsRotation==='interval'&&<label>{tx("Wechselintervall (Sekunden)")}<input type="number" min="1" max="86400" value={settings.newsIntervalSeconds??20} onChange={event=>change({newsIntervalSeconds:Math.max(1,Math.min(86400,Number(event.target.value)||1))})}/></label>}
   <label>{tx("Anzahl Nachrichten")}<input type="number" min="1" max="10" value={settings.limit} onChange={event=>change({newsLimit:Math.max(1,Math.min(10,Number(event.target.value)||1))})}/></label>
  </fieldset>:<fieldset disabled={!canEdit}><legend>{tx("Fußball")}</legend>
   <label>{tx("Liga")}<select value={settings.league} onChange={event=>change({footballLeague:event.target.value,footballTeamId:0})}><option value="bl1">1. Bundesliga</option><option value="bl2">2. Bundesliga</option><option value="bl3">3. Liga</option></select></label>
   <div className="external-mode-cards">{(['matchday','upcoming','table'] as const).map(mode=><button type="button" aria-pressed={settings.mode===mode} key={mode} onClick={()=>change({footballMode:mode})}><span aria-hidden="true">{mode==='table'?'▤':mode==='upcoming'?'◷':'0 : 0'}</span>{mode==='table'?tx("Tabelle"):mode==='upcoming'?tx("Kommende Spiele"):tx("Spieltag / Ergebnisse")}</button>)}</div>
   <label>{tx("Verein")}<select value={settings.teamId??0} onChange={event=>change({footballTeamId:Number(event.target.value)})}><option value="0">{tx("Alle Vereine")}</option>{teams.map(team=><option key={team.id} value={team.id}>{team.name}</option>)}</select></label>
   {settings.teamId!==null&&!teams.some(team=>team.id===settings.teamId)&&<p>{tx("Der gewählte Verein ist im aktuellen Datenstand nicht verfügbar.")}</p>}
  </fieldset>}
  <label>{tx("Anzeigedauer in Sekunden")}<input type="number" min="1" max="86400" disabled={!canEdit} value={settings.durationSeconds} onChange={event=>change({durationSeconds:Math.max(1,Math.min(86400,Number(event.target.value)||1))})}/></label>
  <p>{tx("Lesbare Mindestdauer:")}{" "}{Math.ceil(minimum/1000)} {" "}{tx("Sekunden.")}{" "}{settings.kind==='news'?settings.newsRotation==='interval'?tx("Das eingestellte Wechselintervall gilt genau je Nachricht."):tx("Bei jedem neuen Live-Aufruf erscheint die nächste Nachricht. Vorschau und Aktualisierungen schalten nicht weiter."):tx("Bei Platzmangel wird automatisch gescrollt; die Ausgabe dauert mindestens so lange.")}</p>
  {snapshot?<>{reply?.status==='stale'&&<p role="status">{tx("· Offline / letzter gültiger Stand").replace(/^[·\s]+/,'')}</p>}</>:<p>{tx("Keine gültigen Daten verfügbar. Das Element wird bei der Ausgabe übersprungen.")}</p>}
 </section>;
}
