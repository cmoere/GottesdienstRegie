import {createContext,useContext} from 'react';
import type {WeatherWarningState} from '../../shared/weatherWarnings';
import {useCurrentWeatherWarning} from './WeatherWarningBanner';
import {DwdWarningIcon,dwdWarningColor} from './DwdWarningIcon';
import './weatherWarningSlide.css';

/** Current warning state of the output this slide is rendered in (set by OutputComposition). */
export const WeatherWarningContext=createContext<WeatherWarningState|null|undefined>(undefined);
const severityLabel:Record<string,string>={Minor:'Wetterwarnung',Moderate:'Markante Wetterwarnung',Severe:'Unwetterwarnung',Extreme:'Extreme Unwetterwarnung'};
const time=(value:string)=>new Date(value).toLocaleString('de-DE',{timeZone:'Europe/Berlin',weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});

/** Full-screen slide for official DWD warnings: first slide of the pre-programme loop, second of the post-programme loop. */
export function WeatherWarningSlide({preview=false}:{preview?:boolean}){
 const state=useContext(WeatherWarningContext),current=useCurrentWeatherWarning(state);
 if(!current)return <section className="weather-warning-slide" data-empty="true" aria-label="Amtliche Wetterwarnung">
  <header><span className="weather-warning-slide-mark" aria-hidden="true">!</span><div><small>Amtliche Wetterwarnung · DWD</small><h2>{preview?'Wetterwarnung (automatisch)':'Derzeit keine Warnung'}</h2></div></header>
  <p className="weather-warning-slide-text">{preview?'Diese Folie erscheint nur bei ON AIR, wenn der Deutsche Wetterdienst für den Standort dieses PCs eine gültige Warnung meldet.':'Für diesen Standort liegt aktuell keine gültige Warnung vor.'}</p>
 </section>;
 const {item}=current;
 return <section className="weather-warning-slide" data-severity={item.severity} style={{borderTopColor:dwdWarningColor(item)}} aria-label="Amtliche Wetterwarnung">
  <header><DwdWarningIcon className="weather-warning-slide-icon" warning={item}/><div><small>{severityLabel[item.severity]??'Wetterwarnung'} · {item.areaName}{current.total>1?` · ${current.index+1}/${current.total}`:''}</small><h2>{item.headline}</h2></div></header>
  <p className="weather-warning-slide-when">Gültig von {time(item.validFrom)} bis {time(item.validUntil)} Uhr</p>
  <p className="weather-warning-slide-text">{item.description}</p>
  {item.instruction&&<p className="weather-warning-slide-instruction">{item.instruction}</p>}
  {item.english&&<div className="weather-warning-slide-english" lang="en"><strong>{item.english.headline}</strong><p>{item.english.description}</p>{item.english.instruction&&<p>{item.english.instruction}</p>}</div>}
  <footer>Quelle: Deutscher Wetterdienst</footer>
 </section>;
}
