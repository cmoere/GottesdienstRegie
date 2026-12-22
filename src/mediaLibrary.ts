import {CHURCH_SEASONS,type ChurchSeason,type ChurchSeasonId} from '../shared/churchYear';

/** Built-in media: calm backgrounds for every season of the church year, drawn as SVG so they are sharp on every
 *  screen, small enough to travel inside the presentation and free of any licence. */
export type LibraryVariant='soft'|'motif'|'light';
export type LibraryBackground={id:string;season:ChurchSeasonId;variant:LibraryVariant;name:string;url:string};
const enc=(svg:string)=>`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace(/\s+/g,' '))}`;
const frame=(season:ChurchSeason,body:string,glow='50% 40%')=>{const [a,b,c]=season.colors;const [gx,gy]=glow.split(' ');return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".62" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
<radialGradient id="r" cx="${gx}" cy="${gy}" r="60%"><stop offset="0" stop-color="${season.accent}" stop-opacity=".32"/><stop offset="1" stop-color="${season.accent}" stop-opacity="0"/></radialGradient>
<filter id="b"><feGaussianBlur stdDeviation="18"/></filter></defs>
<rect width="1920" height="1080" fill="url(#g)"/><rect width="1920" height="1080" fill="url(#r)"/>${body}
<rect width="1920" height="1080" fill="#000" opacity=".22"/></svg>`};
const stars=(color:string,count:number,seed:number)=>{let s=seed,out='';const rand=()=>{s=(s*9301+49297)%233280;return s/233280};for(let i=0;i<count;i++)out+=`<circle cx="${Math.round(rand()*1920)}" cy="${Math.round(rand()*760)}" r="${(rand()*2.4+.6).toFixed(1)}" fill="${color}" opacity="${(rand()*.6+.25).toFixed(2)}"/>`;return out};
const rays=(color:string,x:number,y:number,count:number,opacity=.12)=>Array.from({length:count},(_,i)=>{const angle=(i/count)*Math.PI*2,x2=x+Math.cos(angle)*2400,y2=y+Math.sin(angle)*2400;return `<path d="M${x} ${y} L${Math.round(x2-60*Math.sin(angle))} ${Math.round(y2+60*Math.cos(angle))} L${Math.round(x2+60*Math.sin(angle))} ${Math.round(y2-60*Math.cos(angle))}Z" fill="${color}" opacity="${opacity}"/>`}).join('');
function motif(season:ChurchSeason):string{
 const accent=season.accent;
 switch(season.id){
  case 'advent':return `${stars('#fff',70,7)}${[0,1,2,3].map(i=>`<circle cx="${600+i*240}" cy="760" r="70" fill="${accent}" opacity=".35" filter="url(#b)"/><rect x="${585+i*240}" y="800" width="30" height="190" rx="8" fill="${accent}" opacity=".18"/>`).join('')}`;
  case 'christmas':case 'epiphany':return `${stars('#fff',90,11)}${rays(accent,1440,260,24,.07)}<path d="M1440 170 L1458 242 L1530 260 L1458 278 L1440 350 L1422 278 L1350 260 L1422 242Z" fill="${accent}" opacity=".85"/><circle cx="1440" cy="260" r="90" fill="${accent}" opacity=".3" filter="url(#b)"/>`;
  case 'passion':return `<rect x="1388" y="180" width="44" height="720" rx="6" fill="${accent}" opacity=".16"/><rect x="1230" y="360" width="360" height="44" rx="6" fill="${accent}" opacity=".16"/>`;
  case 'goodfriday':return `<rect x="955" y="140" width="10" height="800" fill="${accent}" opacity=".35"/><rect x="820" y="340" width="280" height="10" fill="${accent}" opacity=".35"/>`;
  case 'easter':return `${rays('#fff4cc',960,1180,30,.08)}<circle cx="960" cy="1150" r="300" fill="#fff4cc" opacity=".55" filter="url(#b)"/>`;
  case 'pentecost':case 'reformation':return [0,1,2,3,4].map(i=>`<path d="M${520+i*220} 1080 C ${440+i*220} 860, ${640+i*220} 760, ${560+i*220} ${560-(i%2)*80} C ${720+i*220} 700, ${700+i*220} 900, ${640+i*220} 1080Z" fill="${i%2?accent:'#ff8a3d'}" opacity=".22"/>`).join('');
  case 'trinity':case 'harvest':return [0,1,2,3,4,5,6].map(i=>`<path d="M${180+i*260} 1080 Q ${260+i*260} 820 ${200+i*260} ${640+(i%3)*40} Q ${360+i*260} 820 ${300+i*260} 1080Z" fill="${accent}" opacity=".14"/>`).join('');
  case 'eternity':return `${stars('#fff',120,5)}<path d="M0 820 Q 960 740 1920 820 L1920 1080 L0 1080Z" fill="#000" opacity=".35"/><circle cx="960" cy="790" r="160" fill="${accent}" opacity=".18" filter="url(#b)"/>`;
  default:return `<path d="M0 760 C 480 660, 1440 900, 1920 760 L1920 1080 L0 1080Z" fill="${accent}" opacity=".12"/><path d="M0 860 C 520 760, 1400 980, 1920 860 L1920 1080 L0 1080Z" fill="${accent}" opacity=".1"/>`;
 }
}
export function libraryBackgroundUrl(seasonId:ChurchSeasonId,variant:LibraryVariant){
 const season=CHURCH_SEASONS[seasonId];
 if(variant==='soft')return enc(frame(season,'','30% 30%'));
 if(variant==='light')return enc(frame(season,rays(season.accent,960,-200,36,.05),'50% 0%'));
 return enc(frame(season,motif(season)));
}
const variantNames:Record<LibraryVariant,string>={soft:'Ruhig',motif:'Motiv',light:'Licht'};
export function libraryBackgrounds(seasonId:ChurchSeasonId):LibraryBackground[]{
 return (['motif','soft','light'] as LibraryVariant[]).map(variant=>({id:`${seasonId}-${variant}`,season:seasonId,variant,name:`${CHURCH_SEASONS[seasonId].name} · ${variantNames[variant]}`,url:libraryBackgroundUrl(seasonId,variant)}));
}
export const LIBRARY_SEASONS:ChurchSeasonId[]=['advent','christmas','epiphany','passion','goodfriday','easter','pentecost','trinity','harvest','reformation','eternity','general'];
