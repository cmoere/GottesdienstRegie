import {useI18n} from "../i18n";
import {useState} from 'react';
import {usePreferences} from '../preferences';

export function WeatherWarningSettings(){
 const {tx}=useI18n();
 const enabled=usePreferences(state=>state.weatherWarningsEnabled!==false);
 const english=usePreferences(state=>state.weatherWarningsEnglish===true);
 const [confirm,setConfirm]=useState(false);
 return <section className="settings-group">
  <h3>{tx("Wetterwarnungen")}</h3>
  <label><input type="checkbox" checked={enabled} onChange={()=>enabled?setConfirm(true):usePreferences.getState().setWeatherWarningsEnabled(true)}/> {" "}{tx("Amtliche DWD-Wetterwarnungen anzeigen")}</label>
  <p>{tx("Bei ON AIR erscheint eine eigene Warnfolie für den Standort dieses PCs: als erste Folie im Vorprogramm und als zweite Folie im Nachprogramm. Ohne gültige Warnung wird die Folie übersprungen.")}</p>
  <label><input type="checkbox" checked={english} disabled={!enabled} onChange={event=>usePreferences.getState().setWeatherWarningsEnglish(event.target.checked)}/> {" "}{tx("Wetterwarnungen zusätzlich auf Englisch anzeigen")}</label>
  <p>{tx("Die englische Fassung wird lokal maschinell übersetzt und unter dem amtlichen deutschen Text angezeigt. Beim ersten Mal wird das Übersetzungsmodell einmalig geladen.")}</p>
  {confirm&&<div className="modal-backdrop" onClick={()=>setConfirm(false)}><section className="modal weather-warning-confirm" role="dialog" aria-modal="true" aria-labelledby="weather-warning-confirm-title" onClick={event=>event.stopPropagation()} onKeyDown={event=>{if(event.key==='Escape')setConfirm(false)}}>
   <h3 id="weather-warning-confirm-title">{tx("Wetterwarnungen deaktivieren?")}</h3>
   <p>{tx("Besucher sehen dann keine amtlichen Wetterwarnungen mehr auf den Ausgaben. Bitte stelle sicher, dass wichtige Warnungen auf anderem Weg bekannt gegeben werden.")}</p>
   <div className="actions"><button autoFocus onClick={()=>setConfirm(false)}>{tx("Abbrechen")}</button><button onClick={()=>{usePreferences.getState().setWeatherWarningsEnabled(false);setConfirm(false)}}>{tx("Wetterwarnungen deaktivieren")}</button></div>
  </section></div>}
 </section>;
}
