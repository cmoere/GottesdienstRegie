import type {PublicWeatherWarning} from '../../shared/weatherWarnings';

/** Pictograms in the style of the official DWD warning icons (wettergefahren.de): blue pictogram on a light tile,
 *  framed in the colour of the DWD warning scale. Drawn as vectors so they stay sharp on large screens. */
export type DwdWarningKind='gewitter'|'wind'|'regen'|'schnee'|'glaette'|'tauwetter'|'nebel'|'frost'|'hitze'|'uv'|'allgemein';
/** DWD colour scale: level 1 yellow, 2 orange, 3 red, 4 violet; heat light/dark purple, UV pink. */
export const DWD_COLORS={gelb:'#fbe94b',orange:'#f59314',rot:'#e24944',violett:'#8c235c',hitze:'#cf9dfc',hitzeExtrem:'#9e46f8',uv:'#f773fc'} as const;
const BLUE='#38549d',TILE='#dddddd';
export function dwdWarningKind(warning:Pick<PublicWeatherWarning,'event'|'headline'>):DwdWarningKind{
 const text=`${warning.event} ${warning.headline}`.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('de-DE').replace(/ß/g,'ss');
 if(/gewitter|thunder|blitz/.test(text))return 'gewitter';
 if(/tauwetter|thaw/.test(text))return 'tauwetter';
 if(/\buv\b|uv-|ultraviolet/.test(text))return 'uv';
 if(/hitze|warmebelastung|heat|heiss/.test(text))return 'hitze';
 if(/glatt|glaze|eisregen|vereis|freezing|\bice\b/.test(text))return 'glaette';
 if(/frost/.test(text))return 'frost';
 if(/schnee|snow|blizzard/.test(text))return 'schnee';
 if(/sturm|wind|boen|orkan|gust/.test(text))return 'wind';
 if(/regen|rain/.test(text))return 'regen';
 if(/nebel|\b(?:fog|mist)\b/.test(text))return 'nebel';
 return 'allgemein';
}
export function dwdWarningColor(warning:Pick<PublicWeatherWarning,'event'|'headline'|'severity'>){
 const kind=dwdWarningKind(warning);
 if(kind==='uv')return DWD_COLORS.uv;
 if(kind==='hitze')return warning.severity==='Severe'||warning.severity==='Extreme'||/extrem/i.test(warning.event)?DWD_COLORS.hitzeExtrem:DWD_COLORS.hitze;
 return {Minor:DWD_COLORS.gelb,Moderate:DWD_COLORS.orange,Severe:DWD_COLORS.rot,Extreme:DWD_COLORS.violett}[warning.severity];
}
const label:Record<DwdWarningKind,string>={gewitter:'Gewitter',wind:'Wind und Sturm',regen:'Regen',schnee:'Schnee',glaette:'Glätte',tauwetter:'Tauwetter',nebel:'Nebel',frost:'Frost',hitze:'Hitze',uv:'UV-Strahlung',allgemein:'Wetterwarnung'};
const star=(cx:number,cy:number,r:number)=>Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,radius=i%2?r*.45:r;return `${(cx+Math.cos(a)*radius).toFixed(2)},${(cy+Math.sin(a)*radius).toFixed(2)}`}).join(' ');
const drop=(x:number,y:number,s=1)=>`M${x} ${y}C${x+1*s} ${y+3*s} ${x+5*s} ${y+6*s} ${x+5*s} ${y+9.5*s}A${5*s} ${5*s} 0 0 1 ${x-5*s} ${y+9.5*s}C${x-5*s} ${y+6*s} ${x-1*s} ${y+3*s} ${x} ${y}Z`;
function Flake({x,y,r}:{x:number;y:number;r:number}){
 return <g stroke={BLUE} strokeWidth={r*.16} strokeLinecap="round">{[0,60,120].map(angle=><g key={angle} transform={`rotate(${angle} ${x} ${y})`}><line x1={x} y1={y-r} x2={x} y2={y+r}/><path d={`M${x-r*.32} ${y-r*.78}L${x} ${y-r*.5}L${x+r*.32} ${y-r*.78}M${x-r*.32} ${y+r*.78}L${x} ${y+r*.5}L${x+r*.32} ${y+r*.78}`} fill="none"/></g>)}</g>;
}
function Thermometer(){return <g fill="none" stroke={BLUE} strokeWidth="1.8"><path d="M11 33V10a4 4 0 0 1 8 0v23a8 8 0 1 1-8 0z"/><circle cx="15" cy="39.5" r="4.6" fill={BLUE} stroke="none"/><line x1="15" y1="14" x2="15" y2="36" strokeWidth="3"/></g>}
function Pictogram({kind}:{kind:DwdWarningKind}){
 switch(kind){
  case 'wind':return <g fill={BLUE}><rect x="7" y="11" width="2.6" height="32"/><path d="M12 13l5-4 24 9-3 9-24-5z"/><path d="M19 11.2l3.6 1.4-2.4 10.6-3.4-.8zM28.2 14.7l3.6 1.4-2.2 9.7-3.4-.7z" fill={TILE}/></g>;
  case 'gewitter':return <g fill={BLUE}><circle cx="24" cy="13" r="5"/><circle cx="30.5" cy="11.5" r="6"/><circle cx="36" cy="15" r="4"/><circle cx="20" cy="24" r="7" stroke={TILE} strokeWidth="1.2"/><circle cx="28" cy="20" r="8.5" stroke={TILE} strokeWidth="1.2"/><circle cx="35" cy="25" r="6"/><rect x="13" y="24" width="28" height="8" rx="4"/><circle cx="20" cy="24" r="6.4"/><circle cx="28" cy="20" r="7.9"/><path d="M23 34h8l-3.4 5h4.8L19 49l4.2-7.4H19z"/></g>;
  case 'regen':return <g fill={BLUE}><path d={drop(23,9)}/><path d={drop(34,18)}/><path d={drop(20,29)}/></g>;
  case 'schnee':return <g fill={BLUE}><polygon points={star(20,15,8.5)}/><polygon points={star(35,27,8.5)}/><polygon points={star(17,35,8.5)}/></g>;
  case 'glaette':return <g><Flake x={25} y={14} r={8}/><path d="M19 30C14 32 15 36 19 37.5S23 42 11 45M33 30C28 32 29 36 33 37.5S37 42 25 45" fill="none" stroke={BLUE} strokeWidth="3" strokeLinecap="round"/></g>;
  case 'tauwetter':return <g fill={BLUE}><path d="M5 5h40l-2 6c-3 1-5 2-6 6l-1 5-1-5c-1-4-4-6-8-6-3 0-4 3-4 7l-1 10-1-12c0-4-3-6-6-6-2 0-3 2-3 5l-1 7-1-9C10 9 7 9 5 9z"/><path d={drop(36,22,.6)}/><path d={drop(25,30,.6)}/><path d="M5 43q3.5-3 7 0t7 0 7 0 7 0 7 0 6 0" fill="none" stroke={BLUE} strokeWidth="2"/></g>;
  case 'nebel':return <g fill="none" stroke={BLUE} strokeWidth="2.8" strokeLinecap="round"><path d="M11 13q9-1.5 19 0t12 0"/><path d="M15 21q9-1.5 19 0t8 0"/><path d="M11 28q9-1.5 19 0t9 0"/><path d="M14 36q9-1.5 19 0t7 0"/></g>;
  case 'frost':return <g><Thermometer/><Flake x={34} y={19} r={8}/></g>;
  case 'hitze':return <g><Thermometer/><g stroke={BLUE} strokeWidth="1.8" fill="none" strokeLinecap="round"><circle cx="32" cy="19" r="5"/>{Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return <line key={i} x1={32+Math.cos(a)*7.5} y1={19+Math.sin(a)*7.5} x2={32+Math.cos(a)*11} y2={19+Math.sin(a)*11}/>})}</g></g>;
  case 'uv':return <g fill={BLUE}>{[[10,9],[18,10],[26,9],[34,9],[12,15],[20,15],[28,15],[36,14],[13,21],[22,21],[30,20],[38,22],[14,26],[38,26]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="1.3"/>)}<text x="25" y="43" textAnchor="middle" fontFamily="Inter,Arial,sans-serif" fontWeight="700" fontSize="14">UV</text></g>;
  default:return <g fill={BLUE}><path d="M25 9l17 31H8z" fill="none" stroke={BLUE} strokeWidth="3" strokeLinejoin="round"/><rect x="23.4" y="18" width="3.2" height="12" rx="1.6"/><circle cx="25" cy="35" r="2"/></g>;
 }
}
export function DwdWarningIcon({warning,className}:{warning:Pick<PublicWeatherWarning,'event'|'headline'|'severity'>;className?:string}){
 const kind=dwdWarningKind(warning),color=dwdWarningColor(warning);
 return <svg className={className??'dwd-warning-icon'} viewBox="0 0 50 50" role="img" aria-label={`${label[kind]} (Warnsymbol des Deutschen Wetterdienstes)`} data-kind={kind}>
  <rect x="0" y="0" width="50" height="50" fill={color}/><rect x="2.4" y="2.4" width="45.2" height="45.2" fill={TILE}/><Pictogram kind={kind}/>
 </svg>;
}
