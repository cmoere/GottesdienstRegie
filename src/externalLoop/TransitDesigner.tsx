import {DesignSection} from '../DesignSection';
import {useI18n} from '../i18n';
import {useRef,useState} from 'react';
import {TRANSIT_DESIGNS,TRANSIT_LINES,TRANSIT_STOP_NAME,type TransitSettings,type TransitStop} from '../../shared/transit';
import './transit.css';

export const TRANSIT_DESIGN_LABELS={classic:'Klassisch',board:'Dunkle Abfahrtstafel',clear:'Klar',split:'Zweigeteilt',tiles:'Kacheln',focus:'Großanzeige',matrix:'LED-Punktmatrix'} as const;
export function TransitDesigner({settings,canEdit,onChange}:{settings:TransitSettings;canEdit:boolean;onChange:(patch:Record<string,string|number|boolean>)=>void}){
 const {tx}=useI18n();
 const [query,setQuery]=useState(''),[results,setResults]=useState<TransitStop[]>([]),[status,setStatus]=useState(''),sequence=useRef(0);
 const search=async()=>{
  if(!canEdit||query.trim().length<2)return;const id=++sequence.current;setStatus('Haltestellen werden gesucht …');setResults([]);
  try{const found=await window.desktop?.externalLoop?.searchTransitStops?.(query.trim())??[];if(sequence.current===id){setResults(found);setStatus(found.length?'Haltestelle auswählen:':'Keine passende Haltestelle gefunden.')}}catch{if(sequence.current===id)setStatus('Haltestellensuche derzeit nicht verfügbar.')}
 };
 const custom=Boolean(settings.stopId);
 return <fieldset className="transit-designer" disabled={!canEdit}>
  <legend>{tx('ÖPNV · Abfahrten')}</legend>
  <p className="transit-restriction">{tx('Haltestelle:')} <strong>{settings.stopName}</strong></p>
  <label>{tx('Haltestelle suchen')}<input value={query} maxLength={100} placeholder={tx('z. B. Bielefeld Hbf oder Jahnplatz')} onChange={event=>{sequence.current++;setQuery(event.target.value);setResults([]);setStatus('')}} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();void search()}}}/></label>
  <div className="transit-stop-actions"><button type="button" disabled={query.trim().length<2} onClick={()=>void search()}>{tx('Haltestelle suchen')}</button>{custom&&<button type="button" onClick={()=>{sequence.current++;setResults([]);setStatus('');onChange({transitStopId:'',transitStopName:'',transitLines:TRANSIT_LINES.join(',')})}}>{tx('{value1} verwenden',{value1:TRANSIT_STOP_NAME})}</button>}</div>
  {status&&<p role="status">{tx(status)}</p>}
  {results.length>0&&<div className="transit-stop-results">{results.map(stop=><button type="button" key={stop.id} onClick={()=>{onChange({transitStopId:stop.id,transitStopName:stop.name,transitLines:''});setResults([]);setStatus('Haltestelle übernommen.');setQuery('')}}>{stop.name}</button>)}</div>}
  {custom&&<>
   <label>{tx('Gehzeit zur Haltestelle (Minuten)')}<input type="number" min="0" max="60" value={settings.walkMinutes} onChange={event=>onChange({transitWalkMinutes:Math.max(0,Math.min(60,Math.round(Number(event.target.value)||0)))})}/></label>
   <label>{tx('Nur diese Linien anzeigen (durch Komma getrennt, leer = alle)')}<input maxLength={300} defaultValue={settings.lines.join(', ')} key={settings.stopId} onBlur={event=>onChange({transitLines:event.target.value.split(',').map(line=>line.trim()).filter(Boolean).join(',')})}/></label>
   <p>{tx('Abfahrten aller Verkehrsmittel in Deutschland kommen aus dem öffentlichen Fahrplan der Deutschen Bahn. Verkehrsmeldungen gibt es nur für Beckhausstraße.')}</p>
  </>}
  <DesignSection id="transit" current={tx(TRANSIT_DESIGN_LABELS[settings.design])}>  <div className="transit-design-grid" role="group" aria-label={tx('Design auswählen')}>
   {TRANSIT_DESIGNS.map(design=><button type="button" aria-pressed={settings.design===design} key={design} onClick={()=>onChange({transitDesign:design})}>
    <span className="transit-design-swatch" data-design={design} aria-hidden="true"><i/><i/><i/><i/></span>{tx(TRANSIT_DESIGN_LABELS[design])}
   </button>)}
  </div></DesignSection>
  <label>{tx('Anzahl Abfahrten')}<input type="number" min="4" max="24" value={settings.limit} onChange={event=>onChange({transitLimit:Math.max(4,Math.min(24,Number(event.target.value)||4))})}/></label>
  {settings.design!=='focus'&&<label>{tx('Abfahrten pro Seite')}<select value={settings.rows} onChange={event=>onChange({transitRows:Number(event.target.value)})}>{[4,5,6].map(n=><option key={n} value={n}>{n}</option>)}</select></label>}
  {settings.design==='focus'&&<p>{tx('Die Großanzeige zeigt zwei Abfahrten pro Seite.')}</p>}
  {!custom&&<div className="transit-line-options" role="group" aria-label={tx('Linien auswählen')}>{TRANSIT_LINES.map(line=><label key={line}><input type="checkbox" checked={settings.lines.includes(line)} onChange={event=>onChange({transitLines:TRANSIT_LINES.filter(candidate=>candidate===line?event.target.checked:settings.lines.includes(candidate)).join(',')})}/>{line}</label>)}</div>}
  {!custom&&!settings.lines.length&&<p role="status">{tx('Mindestens eine Linie auswählen. Ohne Linie wird die Folie übersprungen.')}</p>}
  {([
   ['transitShowPlatform','Gleis / Steig anzeigen',settings.showPlatform],
   ['transitShowRealtime','Prognose und Verspätung anzeigen',settings.showRealtime],
   ['transitShowVia','Fahrweg anzeigen',settings.showVia],
   ['transitShowMessages','Verkehrsmeldungen anzeigen',settings.showMessages],
  ] as const).map(([key,label,checked])=><label key={key}><input type="checkbox" checked={checked} onChange={event=>onChange({[key]:event.target.checked})}/>{tx(label)}</label>)}
  <p>{tx('Weitere Abfahrten und Verkehrsmeldungen wechseln automatisch. Die Mindestdauer berücksichtigt alle Seiten und Meldungen. Ausfälle bleiben deutlich gekennzeichnet.')}</p>
 </fieldset>;
}
