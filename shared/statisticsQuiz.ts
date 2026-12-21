import type {QuizQuestion} from './screenQuiz';
/** Number questions generated at runtime from open World Bank data (CC BY 4.0, no key) — the free counterpart to
 *  commercial statistics portals. No question text is stored in the program; only the indicator definitions. */
export const STATISTICS_SOURCE_URL='https://data.worldbank.org';
export const statisticsCountries:Record<string,string>={DEU:'Deutschland',FRA:'Frankreich',ITA:'Italien',ESP:'Spanien',POL:'Polen',NLD:'Niederlande',AUT:'Österreich',CHE:'Schweiz',GBR:'Vereinigtes Königreich',SWE:'Schweden',NOR:'Norwegen',DNK:'Dänemark',GRC:'Griechenland',TUR:'Türkei',USA:'USA',CAN:'Kanada',MEX:'Mexiko',BRA:'Brasilien',ARG:'Argentinien',CHN:'China',IND:'Indien',JPN:'Japan',KOR:'Südkorea',IDN:'Indonesien',AUS:'Australien',NGA:'Nigeria',EGY:'Ägypten',KEN:'Kenia',ZAF:'Südafrika',ETH:'Äthiopien'};
export type StatisticsIndicator={code:string;label:string;unit:string;digits:number;highest:string;lowest:string;scale?:number};
export const statisticsIndicators:readonly StatisticsIndicator[]=[
 {code:'SP.POP.TOTL',label:'Einwohnerzahl',unit:'Mio. Einwohner',digits:1,scale:1e-6,highest:'die meisten Einwohner',lowest:'die wenigsten Einwohner'},
 {code:'SP.DYN.LE00.IN',label:'Lebenserwartung bei Geburt',unit:'Jahre',digits:1,highest:'die höchste Lebenserwartung',lowest:'die niedrigste Lebenserwartung'},
 {code:'NY.GDP.PCAP.CD',label:'Wirtschaftsleistung pro Kopf',unit:'US-Dollar',digits:0,highest:'die höchste Wirtschaftsleistung pro Kopf',lowest:'die niedrigste Wirtschaftsleistung pro Kopf'},
 {code:'AG.LND.FRST.ZS',label:'Waldanteil an der Landfläche',unit:'%',digits:1,highest:'den größten Waldanteil',lowest:'den kleinsten Waldanteil'},
 {code:'SP.URB.TOTL.IN.ZS',label:'Anteil der Stadtbevölkerung',unit:'%',digits:1,highest:'den höchsten Anteil an Stadtbewohnern',lowest:'den niedrigsten Anteil an Stadtbewohnern'},
 {code:'IT.NET.USER.ZS',label:'Anteil der Internetnutzer',unit:'%',digits:0,highest:'den höchsten Anteil an Internetnutzern',lowest:'den niedrigsten Anteil an Internetnutzern'},
 {code:'SP.DYN.TFRT.IN',label:'Geburtenrate',unit:'Kinder pro Frau',digits:2,highest:'die höchste Geburtenrate',lowest:'die niedrigste Geburtenrate'},
 {code:'EG.FEC.RNEW.ZS',label:'Anteil erneuerbarer Energie am Endenergieverbrauch',unit:'%',digits:1,highest:'den höchsten Anteil erneuerbarer Energie',lowest:'den niedrigsten Anteil erneuerbarer Energie'},
 {code:'AG.SRF.TOTL.K2',label:'Fläche',unit:'km²',digits:0,highest:'die größte Fläche',lowest:'die kleinste Fläche'},
 {code:'SP.POP.65UP.TO.ZS',label:'Anteil der Menschen ab 65 Jahren',unit:'%',digits:1,highest:'den höchsten Anteil an Menschen ab 65',lowest:'den niedrigsten Anteil an Menschen ab 65'},
];
export type StatisticsValue={country:string;year:number;value:number};
/** Reads a World Bank API v2 JSON reply ([meta, rows]) into the most recent value per known country. */
export function parseWorldBank(raw:unknown):StatisticsValue[]{
 const rows=Array.isArray(raw)&&Array.isArray(raw[1])?raw[1]:[],best=new Map<string,StatisticsValue>();
 for(const row of rows){
  if(!row||typeof row!=='object')continue;const record=row as Record<string,unknown>,country=String(record.countryiso3code??''),year=Number(record.date),value=record.value;
  if(!Object.hasOwn(statisticsCountries,country)||typeof value!=='number'||!Number.isFinite(value)||!Number.isInteger(year)||year<1990||year>2100)continue;
  const previous=best.get(country);if(!previous||previous.year<year)best.set(country,{country,year,value});
 }
 return [...best.values()];
}
const format=(value:number,indicator:StatisticsIndicator)=>{const scaled=value*(indicator.scale??1);return scaled.toLocaleString('de-DE',{minimumFractionDigits:indicator.digits,maximumFractionDigits:indicator.digits})};
const random=(seed:number)=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
function pick<T>(list:readonly T[],count:number,next:()=>number){const copy=[...list],out:T[]=[];while(copy.length&&out.length<count)out.push(copy.splice(Math.floor(next()*copy.length),1)[0]);return out}
/** Builds comparison and estimate questions; deterministic for a seed so MAIN and preview show the same round. */
export function buildStatisticsQuestions(data:Record<string,StatisticsValue[]>,seed:number,limit=60):QuizQuestion[]{
 const next=random(seed),questions:QuizQuestion[]=[];
 for(const indicator of statisticsIndicators){
  const values=(data[indicator.code]??[]).filter(row=>row.value>0);if(values.length<4)continue;
  const url=`https://data.worldbank.org/indicator/${indicator.code}`;
  for(let round=0;round<4;round++){
   const chosen=pick(values,4,next);if(chosen.length<4)break;
   const highest=next()<.6,sorted=[...chosen].sort((a,b)=>highest?b.value-a.value:a.value-b.value),winner=sorted[0];
   if(Math.abs(sorted[0].value-sorted[1].value)/Math.max(sorted[0].value,1e-9)<.03)continue;
   const years=[...new Set(chosen.map(row=>row.year))],year=Math.max(...years);
   questions.push({id:`zahlen-wb-${indicator.code}-${round}-${chosen.map(row=>row.country).join('')}`,frage:`Welches dieser Länder hat ${highest?indicator.highest:indicator.lowest}?`,antworten:chosen.map(row=>statisticsCountries[row.country]),richtig:chosen.indexOf(winner),erklärung:`${sorted.map(row=>`${statisticsCountries[row.country]}: ${format(row.value,indicator)} ${indicator.unit}`).join(' · ')} (Stand ${year}, Weltbank).`,url});
  }
  const germany=values.find(row=>row.country==='DEU');
  if(germany){
   const factors=pick([.5,.7,1.35,1.6,2],3,next),options=[1,...factors].map(factor=>germany.value*factor),order=pick([0,1,2,3],4,next),answers=order.map(index=>`${format(options[index],indicator)} ${indicator.unit}`);
   if(new Set(answers).size===4)questions.push({id:`zahlen-wb-${indicator.code}-de`,frage:`${indicator.label} in Deutschland (${germany.year}): Welcher Wert stimmt ungefähr?`,antworten:answers,richtig:order.indexOf(0),erklärung:`Laut Weltbank: ${format(germany.value,indicator)} ${indicator.unit} im Jahr ${germany.year}.`,url});
  }
 }
 return pick(questions,Math.min(limit,questions.length),next);
}
