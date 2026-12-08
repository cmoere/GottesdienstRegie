import {useId,useRef,type CSSProperties} from 'react';
import {weatherAppearance} from './weatherCondition';

/** Deterministic pseudo-random positions: the same frame looks identical on every output. */
const seeded=(index:number,salt:number)=>{const value=Math.sin(index*127.1+salt*311.7)*43758.5453;return value-Math.floor(value)};
const style=(values:Record<string,string|number>)=>values as CSSProperties;
/** A soft cloud built from overlapping circles; looks like a cloud rather than a blurred band. */
function Cloud({x,y,scale,fill}:{x:number;y:number;scale:number;fill:string}){
 return <g transform={`translate(${x} ${y}) scale(${scale})`}><circle cx="0" cy="0" r="70" fill={fill}/><circle cx="80" cy="-35" r="95" fill={fill}/><circle cx="185" cy="-10" r="80" fill={fill}/><circle cx="255" cy="20" r="55" fill={fill}/><rect x="-40" y="0" width="330" height="75" rx="38" fill={fill}/></g>;
}

/**
 * Ambient graphics share the prepared slide epoch; no independent random animation clock.
 * Every moving group starts at a negative delay from --weather-phase (taken once on mount) and then runs.
 */
export function WeatherEffects({code,wind,elapsed=0,reduced=false,isDay=true}:{code:number;wind:number;elapsed?:number;reduced?:boolean;isDay?:boolean}){
 const id=useId().replace(/:/g,''),{kind,windy}=weatherAppearance(code,wind);
 // The shared slide phase only sets the starting point; afterwards the animations run freely. Changing the
 // delay on every frame would restart them, which made the ambience look frozen.
 const startPhase=useRef<number|null>(null);if(startPhase.current===null)startPhase.current=Math.max(0,elapsed);
 const rain=['rain','freezing-rain','thunder'].includes(kind),drizzle=kind==='drizzle',hail=kind==='hail',snow=kind==='snow',fog=kind==='fog';
 const cloudy=['cloud','partly-cloudy','thunder','rain','drizzle','freezing-rain','hail','snow'].includes(kind)||windy,clear=kind==='sun'||kind==='partly-cloudy',storm=kind==='thunder'||kind==='hail';
 const speed=Math.max(0,Math.min(90,wind)),slant=Math.round(speed/90*260),cloudColor=storm?'#56606b':isDay?'#e6edf1':'#7e93a6';
 const heavy=[65,67,75,82,86,99].includes(code),showers=[80,81,82].includes(code),freezing=kind==='freezing-rain'||[56,57,66,67].includes(code);
 const drops=rain?(heavy?74:54):drizzle?40:0,flakes=snow?(heavy?72:46):0,stones=hail?34:0;
 const leaves=windy&&!rain&&!drizzle&&!snow&&!hail&&!fog,motes=isDay&&kind==='sun'&&!windy;
 return <svg className="weather-effect-layer" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" aria-hidden="true" data-weather-effect={kind} data-is-day={isDay} data-reduced-motion={reduced} style={style({'--weather-phase':startPhase.current+'ms','--weather-wind':speed/90,'--weather-slant':slant+'px'})}>
  <defs>
   <radialGradient id={id+'-halo'}><stop stopColor={isDay?'#ffe2a3':'#dfe9f2'} stopOpacity=".95"/><stop offset=".35" stopColor={isDay?'#ffc864':'#a9c3d8'} stopOpacity=".4"/><stop offset="1" stopColor={isDay?'#ffc864':'#a9c3d8'} stopOpacity="0"/></radialGradient>
   <linearGradient id={id+'-ray'} x1="0" x2="1"><stop stopColor="#fff2cc" stopOpacity=".55"/><stop offset="1" stopColor="#fff2cc" stopOpacity="0"/></linearGradient>
   <linearGradient id={id+'-fog'} x1="0" x2="1"><stop stopColor="#c9d2d7" stopOpacity="0"/><stop offset=".5" stopColor="#c9d2d7" stopOpacity=".75"/><stop offset="1" stopColor="#c9d2d7" stopOpacity="0"/></linearGradient>
   <filter id={id+'-cloud'} x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>
   <filter id={id+'-soft'} x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="14"/></filter>
  </defs>
  {isDay&&clear&&<g className="weather-effect-sun" transform="translate(1640 150)">
   <circle className="weather-effect-halo" r="520" fill={`url(#${id}-halo)`}/>
   <g className="weather-effect-rays">{Array.from({length:12},(_,i)=><path key={i} d="M0 -14 L760 -60 L760 60 L0 14Z" fill={`url(#${id}-ray)`} transform={`rotate(${i*30})`}/>)}</g>
   <circle r="92" fill="#ffd77a" opacity=".85"/>
  </g>}
  {!isDay&&clear&&<g className="weather-effect-night">
   <circle className="weather-effect-halo" cx="1650" cy="160" r="420" fill={`url(#${id}-halo)`}/>
   <path d="M1630 70a95 95 0 1 0 118 130a92 92 0 0 1-118-130" fill="#e9f0f5" opacity=".8"/>
   {Array.from({length:42},(_,i)=><circle key={i} className="weather-effect-star" cx={Math.round(seeded(i,1)*1880+20)} cy={Math.round(seeded(i,2)*620+20)} r={(1+seeded(i,3)*2.4).toFixed(1)} fill="#eef4f8" style={style({'--particle-offset':Math.round(seeded(i,4)*6000)+'ms','--particle-speed':(3+seeded(i,5)*4).toFixed(1)+'s'})}/>)}
  </g>}
  {fog&&<g className="weather-effect-fog">{[0,1,2,3,4].map(i=><rect key={i} className="weather-effect-fog-band" x="-900" y={180+i*170} width="3700" height={110+(i%2)*60} rx="80" fill={`url(#${id}-fog)`} filter={`url(#${id}-soft)`} style={style({'--particle-offset':i*5300+'ms','--particle-speed':(38+i*9)+'s'})}/>)}</g>}
  {cloudy&&<g className="weather-effect-clouds" opacity={storm?.8:.6} filter={`url(#${id}-cloud)`}>
   {[0,1,2,3,4,5].map(i=><g key={i} className="weather-effect-cloud-bank" style={style({'--particle-offset':Math.round(seeded(i,6)*60000)+'ms','--particle-speed':Math.round((windy?34:70)+i*11-(i%2)*8)+'s'})}><Cloud x={0} y={60+(i*(storm?95:115))%560} scale={.55+seeded(i,7)*.65} fill={cloudColor}/></g>)}
  </g>}
  {storm&&<g className="weather-effect-lightning"><rect className="weather-effect-flash" width="1920" height="1080" fill="#f5f7ff"/><path className="weather-effect-bolt" d="M1180 40 L1080 380 L1170 380 L1040 760 L1270 300 L1170 300 L1270 40Z" fill="#fff9d6"/></g>}
  {windy&&!fog&&<g className="weather-effect-wind">{Array.from({length:7},(_,i)=><path key={i} className="weather-effect-gust" d={`M0 ${150+i*130} q240 -60 480 0 t480 0`} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="260 1400" style={style({'--particle-offset':Math.round(seeded(i,8)*5000)+'ms','--particle-speed':(4.5-speed/40+seeded(i,9)).toFixed(1)+'s'})}/>)}</g>}
  {drops>0&&Array.from({length:drops},(_,i)=>{const x=Math.round(seeded(i,10)*2100-90),length=drizzle?14:28+Math.round(seeded(i,11)*34);return <g key={i} className="weather-effect-rain" style={style({'--particle-offset':Math.round(seeded(i,12)*4000)+'ms','--particle-speed':(drizzle?1.9:0.9+seeded(i,13)*.5).toFixed(2)+'s'})}>
   <path d={`M${x} 0l${-Math.round(slant*length/400)} ${length}`} fill="none" stroke="currentColor" strokeWidth={drizzle?1.4:1.6+seeded(i,14)*1.4} strokeLinecap="round" opacity={.45+seeded(i,15)*.45}/>
  </g>})}
  {rain&&Array.from({length:14},(_,i)=><ellipse key={i} className="weather-effect-splash" cx={Math.round(seeded(i,16)*1860+30)} cy={1030+Math.round(seeded(i,17)*40)} rx="18" ry="5" fill="none" stroke="currentColor" strokeWidth="2" style={style({'--particle-offset':Math.round(seeded(i,18)*1600)+'ms'})}/>)}
  {flakes>0&&Array.from({length:flakes},(_,i)=>{const x=Math.round(seeded(i,19)*1960-20),r=2+seeded(i,20)*6;return <g key={i} className="weather-effect-snow" style={style({'--particle-offset':Math.round(seeded(i,21)*14000)+'ms','--particle-speed':(8+seeded(i,22)*8).toFixed(1)+'s','--particle-sway':Math.round(20+seeded(i,23)*50)+'px'})}>
   {r>5?<g transform={`translate(${x} 0)`} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity=".85">{[0,60,120].map(angle=><path key={angle} d={`M${-r*1.4} 0H${r*1.4}`} transform={`rotate(${angle})`}/>)}</g>:<circle cx={x} cy="0" r={r.toFixed(1)} fill="currentColor" opacity={.5+seeded(i,24)*.4}/>}
  </g>})}
  {stones>0&&Array.from({length:stones},(_,i)=><g key={i} className="weather-effect-hail" style={style({'--particle-offset':Math.round(seeded(i,25)*2000)+'ms','--particle-speed':(0.7+seeded(i,26)*.4).toFixed(2)+'s'})}><circle cx={Math.round(seeded(i,27)*1900+10)} cy="0" r={(3+seeded(i,28)*4).toFixed(1)} fill="#f2f6f8" opacity=".9"/></g>)}
 {isDay&&showers&&<g className="weather-effect-rainbow" fill="none" strokeWidth="26" opacity=".55">{['#e84a4a','#f39a3d','#f5d547','#6cc06a','#4a9ee8','#7a5bd6'].map((color,i)=><path key={color} d={`M${260+i*26} 1080A${700-i*26} ${700-i*26} 0 0 1 ${1660-i*26} 1080`} stroke={color}/>)}</g>}
  {snow&&<path className="weather-effect-drift" d="M0 1080V1012Q240 968 480 1004T960 996T1440 1006T1920 990V1080Z" fill="#f4f8fa" opacity=".85"/>}
  {freezing&&<g className="weather-effect-frost">{[[0,0,1],[1920,0,-1]].map(([x,,dir])=><path key={x} d={`M${x} 0h${dir*360}q${-dir*90} 40 ${-dir*150} 20t${-dir*120} 70t${-dir*90} 120V0Z`} fill="#dff3fb" opacity=".35"/>)}{Array.from({length:18},(_,i)=><path key={i} className="weather-effect-crystal" d="M0 -9V9M-8 -4.5L8 4.5M-8 4.5L8 -4.5" transform={`translate(${Math.round(seeded(i,30)*1880+20)} ${Math.round(seeded(i,31)*900+60)}) scale(${(.8+seeded(i,32)*1.4).toFixed(2)})`} stroke="#eaf8ff" strokeWidth="1.6" strokeLinecap="round" style={style({'--particle-offset':Math.round(seeded(i,33)*4000)+'ms'})}/>)}</g>}
  {leaves&&Array.from({length:16},(_,i)=><g key={i} className="weather-effect-leaf" style={style({'--particle-offset':Math.round(seeded(i,34)*9000)+'ms','--particle-speed':(6+seeded(i,35)*5).toFixed(1)+'s','--leaf-y':Math.round(seeded(i,36)*820+60)+'px'})}><path d="M0 0C8 -10 22 -8 26 0C22 8 8 10 0 0Z" fill={['#c9772e','#a35a23','#d9a441','#7d8f3a'][i%4]} opacity=".85"/></g>)}
  {!isDay&&clear&&<g className="weather-effect-meteor"><path d="M1500 120L1260 220" stroke="#f4f8ff" strokeWidth="3" strokeLinecap="round"/></g>}
  {motes&&Array.from({length:22},(_,i)=><circle key={i} className="weather-effect-mote" cx={Math.round(seeded(i,37)*1880+20)} cy={Math.round(seeded(i,38)*900+100)} r={(2+seeded(i,39)*3).toFixed(1)} fill="#fff4cf" style={style({'--particle-offset':Math.round(seeded(i,40)*12000)+'ms','--particle-speed':(9+seeded(i,41)*8).toFixed(1)+'s'})}/>)}
 </svg>;
}
