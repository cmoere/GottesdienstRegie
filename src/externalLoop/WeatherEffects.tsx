import {useId,type CSSProperties} from 'react';
import {weatherAppearance} from './weatherCondition';
/** Ambient graphics share the prepared slide epoch; no independent random animation clock. */
export function WeatherEffects({code,wind,elapsed=0,reduced=false,isDay=true}:{code:number;wind:number;elapsed?:number;reduced?:boolean;isDay?:boolean}){
 const id=useId(),{kind,windy}=weatherAppearance(code,wind),wet=['rain','drizzle','freezing-rain','thunder','hail'].includes(kind),snow=kind==='snow',cloudy=['fog','cloud','partly-cloudy','thunder'].includes(kind),clear=kind==='sun'||kind==='partly-cloudy',speed=Math.max(0,Math.min(90,wind));
 return <svg className="weather-effect-layer" viewBox="0 0 1920 1080" preserveAspectRatio="none" aria-hidden="true" data-weather-effect={kind} data-is-day={isDay} data-reduced-motion={reduced} style={{'--weather-phase':Math.max(0,elapsed)+'ms','--weather-wind':speed/90} as CSSProperties}>
  <defs>
   <radialGradient id={id+'-light'}><stop stopColor={isDay?'#ffd183':'#cddfe9'} stopOpacity=".9"/><stop offset=".55" stopColor={isDay?'#f4bc62':'#91b4d0'} stopOpacity=".25"/><stop offset="1" stopColor={isDay?'#ffd183':'#cddfe9'} stopOpacity="0"/></radialGradient>
   <radialGradient id={id+'-mist'}><stop stopColor="#b6bec3" stopOpacity=".75"/><stop offset=".5" stopColor="#b6bec3" stopOpacity=".3"/><stop offset="1" stopColor="#b6bec3" stopOpacity="0"/></radialGradient>
  </defs>
  {isDay&&clear&&<g className="weather-effect-sun"><ellipse cx="1560" cy="105" rx="670" ry="500" fill={'url(#'+id+'-light)'}/></g>}
  {!isDay&&clear&&<g className="weather-effect-night"><ellipse cx="1630" cy="115" rx="550" ry="430" fill={'url(#'+id+'-light)'}/><path d="M1612 42a58 58 0 1 0 72 80a56 56 0 0 1-72-80" fill="#dce8ef" opacity=".6"/>{Array.from({length:16},(_,i)=><circle key={i} cx={70+i*113%1800} cy={30+i*71%500} r={1.4+i%3} fill="#dce8ef" opacity={.3+(i%4)*.1}/>)}</g>}
  {(cloudy||windy||wet)&&<g className="weather-effect-clouds">
   {[0,1,2].map(i=><g key={i} className="weather-effect-cloud-bank" style={{'--particle-offset':i*7400+'ms'} as CSSProperties}><ellipse cx={i===0?220:i===1?1600:920} cy={i===0?150:i===1?820:470} rx={kind==='fog'?920:670+i*80} ry={kind==='fog'?260:150+i*25} fill={'url(#'+id+'-mist)'}/></g>)}
  </g>}
  {(wet||snow)&&Array.from({length:snow?30:38},(_,i)=><g key={i} className={snow?'weather-effect-snow':'weather-effect-rain'} style={{'--particle-offset':i*397+'ms','--particle-speed':(snow?9+i%6:2.5+(i%5)*.35)+'s'} as CSSProperties}>
   {snow?<circle cx={30+i*173%1860} cy={i*113%1080} r={2.5+i%5} fill="currentColor" opacity={.35+(i%4)*.12}/>:<path d={`M${30+i*173%1860} ${i*113%1080}l${windy?-5:-2} ${kind==='drizzle'?6:12+i%8}`} fill="none" stroke="currentColor" strokeWidth={1.2+i%3*.4} strokeLinecap="round"/>}
  </g>)}
 </svg>;
}
