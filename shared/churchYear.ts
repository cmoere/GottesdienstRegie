/** Church year (Protestant calendar in Germany) with liturgical colours and a matching palette for slides. */
export type ChurchSeasonId='advent'|'christmas'|'epiphany'|'passion'|'goodfriday'|'easter'|'pentecost'|'trinity'|'harvest'|'reformation'|'eternity'|'general';
export type ChurchSeason={id:ChurchSeasonId;name:string;nameEn:string;liturgicalColor:string;colors:[string,string,string];accent:string;text:string;motion:string};
export const CHURCH_SEASONS:Record<ChurchSeasonId,ChurchSeason>={
 advent:{id:'advent',name:'Advent',nameEn:'Advent',liturgicalColor:'Violett',colors:['#1d1033','#3f2163','#6b3f9a'],accent:'#f0c76a',text:'#ffffff',motion:'stars'},
 christmas:{id:'christmas',name:'Weihnachten',nameEn:'Christmas',liturgicalColor:'Weiß',colors:['#0f1c2e','#1f3a5c','#d9b45a'],accent:'#ffe7a3',text:'#ffffff',motion:'bokeh'},
 epiphany:{id:'epiphany',name:'Epiphanias',nameEn:'Epiphany',liturgicalColor:'Weiß und Grün',colors:['#0e2433','#1d4d4f','#e8d38a'],accent:'#ffe9a8',text:'#ffffff',motion:'stars'},
 passion:{id:'passion',name:'Passionszeit',nameEn:'Lent',liturgicalColor:'Violett',colors:['#140d1f','#2e1a40','#4f2d63'],accent:'#c9a7e6',text:'#ffffff',motion:'mono'},
 goodfriday:{id:'goodfriday',name:'Karfreitag',nameEn:'Good Friday',liturgicalColor:'Schwarz',colors:['#050505','#121212','#26201f'],accent:'#a8a09a',text:'#f2f2f2',motion:'mono'},
 easter:{id:'easter',name:'Osterzeit',nameEn:'Easter',liturgicalColor:'Weiß',colors:['#1b2a3a','#d58a3b','#f6e3a1'],accent:'#fff4cc',text:'#ffffff',motion:'dawn'},
 pentecost:{id:'pentecost',name:'Pfingsten',nameEn:'Pentecost',liturgicalColor:'Rot',colors:['#2a0707','#8c1b12','#e2571c'],accent:'#ffcf7a',text:'#ffffff',motion:'light'},
 trinity:{id:'trinity',name:'Trinitatiszeit',nameEn:'Trinity season',liturgicalColor:'Grün',colors:['#0b2017','#1c4a32','#3f7d4f'],accent:'#cfe8a3',text:'#ffffff',motion:'meadow'},
 harvest:{id:'harvest',name:'Erntedank',nameEn:'Harvest',liturgicalColor:'Grün',colors:['#2a1608','#7a3f12','#c98a2b'],accent:'#ffd98a',text:'#ffffff',motion:'dawn'},
 reformation:{id:'reformation',name:'Reformationstag',nameEn:'Reformation Day',liturgicalColor:'Rot',colors:['#1c0707','#6e1414','#b8862e'],accent:'#f3d58a',text:'#ffffff',motion:'light'},
 eternity:{id:'eternity',name:'Ewigkeitssonntag',nameEn:'Eternity Sunday',liturgicalColor:'Weiß',colors:['#0a0f1f','#1d2747','#4a5683'],accent:'#dfe6ff',text:'#ffffff',motion:'stars'},
 general:{id:'general',name:'Allgemein',nameEn:'General',liturgicalColor:'–',colors:['#0c1a24','#16384a','#2c6b80'],accent:'#bfe6ee',text:'#ffffff',motion:'waves'},
};
const day=(year:number,month:number,date:number)=>new Date(Date.UTC(year,month-1,date));
const addDays=(value:Date,days:number)=>new Date(value.getTime()+days*86400000);
/** Easter Sunday (Gregorian, anonymous algorithm). */
export function easterSunday(year:number){const a=year%19,b=Math.floor(year/100),c=year%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),month=Math.floor((h+l-7*m+114)/31),date=(h+l-7*m+114)%31+1;return day(year,month,date)}
/** First Sunday of Advent: the fourth Sunday before Christmas Day. */
export function firstAdvent(year:number){const christmas=day(year,12,25),weekday=christmas.getUTCDay();return addDays(christmas,-(weekday===0?7:weekday)-21)}
/** Season of a date ("YYYY-MM-DD" or Date). */
export function churchSeasonFor(input:string|Date):ChurchSeason{
 const date=typeof input==='string'?new Date(`${input.slice(0,10)}T00:00:00Z`):day(input.getFullYear(),input.getMonth()+1,input.getDate());
 if(!Number.isFinite(date.getTime()))return CHURCH_SEASONS.general;
 const year=date.getUTCFullYear(),time=date.getTime(),easter=easterSunday(year),advent=firstAdvent(year),between=(from:Date,to:Date)=>time>=from.getTime()&&time<=to.getTime();
 if(between(day(year,12,24),day(year,12,31))||between(day(year,1,1),day(year,1,5)))return CHURCH_SEASONS.christmas;
 if(between(advent,day(year,12,23)))return CHURCH_SEASONS.advent;
 if(between(addDays(advent,-7),addDays(advent,-1)))return CHURCH_SEASONS.eternity;
 if(between(addDays(easter,-2),addDays(easter,-2)))return CHURCH_SEASONS.goodfriday;
 if(between(addDays(easter,-46),addDays(easter,-1)))return CHURCH_SEASONS.passion;
 if(between(day(year,1,6),addDays(easter,-47)))return CHURCH_SEASONS.epiphany;
 if(between(addDays(easter,49),addDays(easter,55)))return CHURCH_SEASONS.pentecost;
 if(between(easter,addDays(easter,48)))return CHURCH_SEASONS.easter;
 const october=day(year,10,1),harvest=addDays(october,(7-october.getUTCDay())%7);
 if(between(harvest,addDays(harvest,6)))return CHURCH_SEASONS.harvest;
 if(between(day(year,10,31),day(year,10,31)))return CHURCH_SEASONS.reformation;
 return CHURCH_SEASONS.trinity;
}
