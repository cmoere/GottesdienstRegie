/** Read-only public projection. Raw records must never be sent to visitor screens. */
export type SermonRecord=Record<string,unknown>;
export interface PublicSermon {id:string;title:string;speakers:string;photos:string[];passage:string;series:string[];isNew:boolean}
export interface SermonSlot {date:string;sermon:PublicSermon|null}
export interface SermonSnapshot {revision:number;slots:SermonSlot[];state:'loading'|'ready'|'error';nextRefreshAt:number}
export const record=(value:unknown):SermonRecord=>value&&typeof value==='object'&&!Array.isArray(value)?value as SermonRecord:{};
const text=(value:unknown)=>typeof value==='string'?value.trim():'';
const firstValue=(...items:unknown[])=>items.find(value=>value!==undefined&&value!==null&&value!==0&&value!=='0'&&!(typeof value==='string'&&!value.trim()));
const values=(value:unknown):unknown[]=>value&&typeof value==='object'?Object.values(value):[];
const entries=(value:unknown)=>Object.entries(record(value));
export function sermonSettings(metadata:SermonRecord):{layout:'single'|'overview';count:number}{
 const count=Number(metadata.sermonCount);
 return{layout:metadata.sermonLayout==='overview'?'overview':'single',count:Number.isFinite(count)&&count>0?Math.max(1,Math.min(12,Math.round(count))):4};
}
function instant(value:unknown):number{
 if(typeof value==='number')return Number.isFinite(value)?value:NaN;
 const obj=record(value);if(typeof obj.seconds==='number')return obj.seconds*1000;
 const input=text(value);if(!input)return NaN;
 // Legacy datetime-local/date-only values belong to Berlin, never to the host's timezone.
 const local=input.match(/^(\d{4}-\d{2}-\d{2})(?:T([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d)(?:\.(\d{1,3}))?)?)?$/);
 if(local){
  if(!dateISO(local[1]))return NaN;
  const hour=Number(local[2]??0),minute=Number(local[3]??0),second=Number(local[4]??0),ms=Number((local[5]??'').padEnd(3,'0'));
  const base=Date.parse(local[1]+'T00:00:00Z')+hour*3600000+minute*60000+second*1000+ms;
  const candidates=[base-3600000,base-7200000].filter(time=>{const p=berlinParts(time);return p.date===local[1]&&p.minutes===hour*60+minute});
  // Invalid spring-forward and ambiguous autumn clock times fail closed.
  return candidates.length===1?candidates[0]:NaN;
 }
 return /T.*(?:Z|[+-]\d{2}:?\d{2})$/i.test(input)?Date.parse(input):NaN;
}
function dateISO(value:unknown):string{
 let input=text(value);const de=input.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
 if(de)input=`${de[3]}-${de[2]}-${de[1]}`;
 const candidate=input.slice(0,10);const parsed=Date.parse(candidate+'T00:00:00Z');
 if(/^\d{4}-\d{2}-\d{2}$/.test(candidate)&&Number.isFinite(parsed)&&new Date(parsed).toISOString().slice(0,10)===candidate)return candidate;
 return '';
}
function berlinParts(now:number){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now);
 const get=(type:string)=>parts.find(p=>p.type===type)!.value;
 return{date:`${get('year')}-${get('month')}-${get('day')}`,minutes:Number(get('hour'))*60+Number(get('minute'))};
}
export function expectedSermonDates(now:number,count=12):string[]{
 if(!Number.isFinite(now))return[];
 const local=berlinParts(now),day=new Date(local.date+'T00:00:00Z'),result:string[]=[];
 if(local.minutes<810)day.setUTCDate(day.getUTCDate()-1);
 const limit=Math.max(1,Math.min(52,Math.round(count)||12));
 while(result.length<limit){const iso=day.toISOString().slice(0,10);if(day.getUTCDay()===0||iso.endsWith('-12-24'))result.push(iso);day.setUTCDate(day.getUTCDate()-1)}
 return result;
}
function allowed(raw:SermonRecord,now:number){
 const access=record(raw.access),type=text(raw.type)||text(raw.art),start=firstValue(raw.scheduledPublishAt,raw.publishAt),end=firstValue(access.expiresAt,raw.expiresAt);
 return ['predigt','sermon'].includes(type.toLowerCase())&&raw.status==='published'&&raw.withheld!==true&&
  (access.mode===undefined||access.mode==='public')&&!!(text(raw.title)||text(raw.titel))&&
  (start===undefined||start===null||start===''||instant(start)<=now)&&
  (end===undefined||end===null||end===''||instant(end)>now);
}
function photo(value:unknown){const input=text(value);return /^https?:\/\/[^\s]+$/i.test(input)||/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=\r\n]+$/i.test(input)&&input.length<2000000?input:''}
function biblePassage(raw:SermonRecord):string{
 if(text(raw.bibelstelle))return text(raw.bibelstelle);
 const data=record(raw.bibleData);if(data.none===true)return '';
 const free=text(raw.bibleFreeText)||text(raw.bible);
 if(raw.bibleMode==='free'||raw.bibleMode==='text')return free;
 const references=values(data.items).flatMap(value=>{
  const entry=record(value),book=text(entry.bookDisplay)||text(entry.bookName)||text(entry.bookKey),chapter=Number(entry.chapter),start=Number(entry.verseStart),end=Number(entry.verseEnd);
  if(!book||!Number.isInteger(chapter)||chapter<1)return[];
  const verse=Number.isInteger(start)&&start>0?`,${start}${Number.isInteger(end)&&end>start?`–${end}`:''}${entry.followingVerses===true?' ff.':''}`:'';
  return[`${book} ${chapter}${verse}`];
 });
 return references.join('; ')||free;
}
function project(id:string,raw:SermonRecord,series:SermonRecord,isNew:boolean):PublicSermon{
 const speakers=values(raw.prediger).map(record),seriesRefs=typeof raw.series==='string'?[raw.series]:values(raw.series);
 const seriesLabels=seriesRefs.flatMap(value=>{
  const ref=typeof value==='string'?{id:value}:record(value),details=record(series[String(ref.id??'')]);
  const label=text(details.title)||text(details.titel)||text(details.name);if(!label)return[];
  const position=Number(ref.position??details.position),total=Number(details.plannedCount);
  if(!Number.isInteger(position)||position<1)return[label];
  const progress=details.plannedCountUnknown===true||!Number.isInteger(total)||total<1?`Folge ${position}`:`${position}/${details.plannedCountUncertain===true?`(${total})`:total}`;
  return[`${label} · ${progress}`];
 });
 return{id,title:text(raw.title)||text(raw.titel),speakers:typeof raw.prediger==='string'?text(raw.prediger):speakers.map(s=>[s.first,s.middle,s.last,s.extra].map(text).filter(Boolean).join(' ')).filter(Boolean).join(', '),photos:[...new Set(speakers.map(s=>photo(s.photo)).filter(Boolean))].slice(0,4),passage:biblePassage(raw),series:seriesLabels,isNew};
}
export function buildSermonSlots(raw:unknown,rawSeries:unknown,now:number,count=12):SermonSlot[]{
 const dates=expectedSermonDates(now,count),byDate=new Map<string,{id:string;raw:SermonRecord;updated:number}>();
 for(const [id,value] of entries(raw)){
  const sermon=record(value),date=dateISO(sermon.date)||dateISO(sermon.datum);
  if(!dates.includes(date)||!allowed(sermon,now))continue;
  const updated=[sermon.updatedAt,sermon.updated,sermon.createdAt,sermon.created].map(instant).find(Number.isFinite),rank=updated??0,previous=byDate.get(date);
  if(!previous||rank>previous.updated||rank===previous.updated&&id>previous.id)byDate.set(date,{id,raw:sermon,updated:rank});
 }
 const newest=dates.find(date=>byDate.has(date)),today=Number.isFinite(now)?berlinParts(now).date:'';
 return dates.map(date=>{const found=byDate.get(date),age=(Date.parse(today)-Date.parse(date))/86400000;return{date,sermon:found?project(found.id,found.raw,record(rawSeries),date===newest&&age>=0&&age<=14):null}});
}
export function nextSermonRefreshAt(raw:unknown,now:number):number{
 let next=(Math.floor(now/60000)+1)*60000;
 for(const [,value] of entries(raw)){const sermon=record(value);for(const boundary of [firstValue(sermon.scheduledPublishAt,sermon.publishAt),firstValue(record(sermon.access).expiresAt,sermon.expiresAt)]){const time=instant(boundary);if(time>now)next=Math.min(next,time)}}
 return next;
}
/**
 * Identity of the preacher(s) of the sermon planned for a service date, for operator-side timing only. It includes
 * unpublished sermons because the sermon is usually released after the service, so callers must only ever pass on a
 * one-way hash of it and never show it on visitor screens.
 */
export function sermonPreacherIdentity(raw:unknown,date:string):string|undefined{
 const wanted=dateISO(date);if(!wanted)return undefined;let best:{rank:number;id:string;identity:string}|undefined;
 for(const [id,value] of entries(raw)){
  const sermon=record(value),type=(text(sermon.type)||text(sermon.art)).toLowerCase();
  if(!['predigt','sermon'].includes(type)||sermon.deleted===true||sermon.trash===true||sermon.trashAt||(dateISO(sermon.date)||dateISO(sermon.datum))!==wanted)continue;
  const speakers=sermon.prediger,identity=typeof speakers==='string'?text(speakers).toLowerCase():Object.entries(record(speakers)).map(([key,entry])=>{const person=record(entry);return text(person.id)||key||[person.first,person.middle,person.last].map(text).filter(Boolean).join(' ').toLowerCase()}).filter(Boolean).sort().join('|');
  if(!identity)continue;
  const rank=[sermon.updatedAt,sermon.updated,sermon.createdAt,sermon.created].map(instant).find(Number.isFinite)??0;
  if(!best||rank>best.rank||rank===best.rank&&id>best.id)best={rank,id,identity};
 }
 return best?.identity;
}

/** "Nachname, Vorname" of the preacher(s) of the sermon planned for a date; only for local file names on the control PC. */
export function sermonPreacherDisplayName(raw:unknown,date:string):string|undefined{
 const wanted=dateISO(date);if(!wanted)return undefined;let best:{rank:number;id:string;name:string}|undefined;
 const person=(first:string,last:string)=>last&&first?`${last}, ${first}`:last||first;
 for(const [id,value] of entries(raw)){
  const sermon=record(value),type=(text(sermon.type)||text(sermon.art)).toLowerCase();
  if(!['predigt','sermon'].includes(type)||sermon.deleted===true||sermon.trash===true||sermon.trashAt||(dateISO(sermon.date)||dateISO(sermon.datum))!==wanted)continue;
  const speakers=sermon.prediger;let names:string[]=[];
  if(typeof speakers==='string'){const value=text(speakers);if(value.includes(','))names=[value];else{const parts=value.split(/\s+/).filter(Boolean);names=parts.length>1?[person(parts.slice(0,-1).join(' '),parts.at(-1)!)]:parts}}
  else names=Object.values(record(speakers)).map(entry=>{const item=record(entry);return person([item.first,item.middle].map(text).filter(Boolean).join(' '),text(item.last))}).filter(Boolean);
  if(!names.length)continue;
  const rank=[sermon.updatedAt,sermon.updated,sermon.createdAt,sermon.created].map(instant).find(Number.isFinite)??0;
  if(!best||rank>best.rank||rank===best.rank&&id>best.id)best={rank,id,name:names.join(' & ')};
 }
 return best?.name;
}
