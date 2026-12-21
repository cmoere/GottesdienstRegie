export const LOSUNG_API='https://jahreslosung-pg.social-1a3.workers.dev';
export const LOSUNG_MODES=['tag','monat','jahr','random','aktuell'] as const;
export type LosungMode=typeof LOSUNG_MODES[number];
export type LosungType='tag'|'monat'|'jahr';
export interface LosungRequest {kind:'losung';mode:LosungMode;year:number|null;excludeTag:boolean}
export interface LosungSettings extends LosungRequest {durationSeconds:number}
export interface LosungEntry {type:LosungType;title:string;text:string;reference:string;translation:string;period:string;validUntil:number;teaching:{text:string;reference:string;translation:string}|null}
export interface LosungPayload {kind:'losung';entries:LosungEntry[]}
const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const row=(value:unknown)=>object(value)?value:{};
const text=(value:unknown,max=20000)=>typeof value==='string'?value.trim().slice(0,max):'';
const shape=(value:Record<string,unknown>,keys:string[])=>Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key));
export function losungSettings(metadata:Record<string,unknown>):LosungSettings{
 const mode=LOSUNG_MODES.includes(metadata.losungMode as LosungMode)?metadata.losungMode as LosungMode:'random',year=Number(metadata.losungYear);
 return{kind:'losung',mode,year:mode==='jahr'&&Number.isInteger(year)&&year>0&&year<=9999?year:null,excludeTag:mode==='random'&&metadata.losungExcludeTag===true,durationSeconds:Math.max(1,Math.min(86400,Number(metadata.durationSeconds)||30))};
}
export const losungSettingsMetadata=(settings:LosungSettings)=>({externalKind:'losung',losungMode:settings.mode,losungYear:settings.year??0,losungExcludeTag:settings.excludeTag,durationSeconds:settings.durationSeconds});
export function losungEndpoint(request:LosungRequest):string{return request.mode==='tag'?'/api/tag':request.mode==='monat'?'/api/monat':request.mode==='jahr'?'/api'+(request.year?'?jahr='+request.year:''):request.mode==='aktuell'?'/api/aktuell':'/api/random'+(request.excludeTag?'?exclude=tag':'')}
function berlin(now:number){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(now),get=(type:string)=>parts.find(p=>p.type===type)!.value;
 return{date:`${get('year')}-${get('month')}-${get('day')}`,year:Number(get('year')),month:Number(get('month')),hour:Number(get('hour'))};
}
export function nextBerlinLosungBoundary(now:number):number{
 if(!Number.isFinite(new Date(now).getTime()))return NaN;
 const local=berlin(now),next=new Date(local.date+'T00:00:00Z');next.setUTCDate(next.getUTCDate()+1);const date=next.toISOString().slice(0,10);
 return [next.getTime()-3600000,next.getTime()-7200000].find(time=>{const p=berlin(time);return p.date===date&&p.hour===0})!;
}
function actualType(data:Record<string,unknown>,hint?:LosungType):LosungType|null{
 const type=text(data.typ).toLowerCase();if(['tag','tageslosung'].includes(type))return'tag';if(['monat','monatsspruch'].includes(type))return'monat';if(['jahr','jahreslosung'].includes(type))return'jahr';
 const title=text(data.titel).toLowerCase();if(title.startsWith('tageslosung'))return'tag';if(title.startsWith('monatsspruch'))return'monat';if(title.startsWith('jahreslosung'))return'jahr';
 return hint??null;
}
function entry(value:unknown,request:LosungRequest,now:number,hint?:LosungType):LosungEntry|null{
 const data=row(value);if(data.success!==true||!text(data.text))return null;
 const type=actualType(data,hint);if(!type||hint&&type!==hint)return null;
 const local=berlin(now),year=Number(data.jahr),month=Number(data.monat);let period='';
 if(type==='tag'){period=text(data.datum);if(period!==local.date)return null}
 if(type==='monat'){if(year!==local.year||month!==local.month)return null;period=`${year}-${String(month).padStart(2,'0')}`}
 if(type==='jahr'){const wanted=request.mode==='jahr'&&request.year?request.year:local.year;if(year!==wanted)return null;period=String(year).padStart(4,'0')}
 const teaching=row(data.lehrtext),teachingText=typeof data.lehrtext==='string'?text(data.lehrtext):text(teaching.text);
 const title=type==='tag'?'Tageslosung':type==='jahr'?`Jahreslosung ${year}`:`Monatsspruch ${new Intl.DateTimeFormat('de-DE',{month:'long',timeZone:'UTC'}).format(new Date(`${period}-15T12:00:00Z`))} ${year}`;
 return{type,title,text:text(data.text),reference:text(data.bibelstelle,1000),translation:text(data.uebersetzung,1000),period,validUntil:nextBerlinLosungBoundary(now),teaching:type==='tag'&&teachingText?{text:teachingText,reference:text(teaching.bibelstelle,1000),translation:text(teaching.uebersetzung,1000)}:null};
}
export function parseLosungPayload(value:unknown,request:LosungRequest,now:number):LosungPayload|null{
 if(!Number.isFinite(new Date(now).getTime()))return null;const data=row(value);if(data.success!==true)return null;
 const entries=request.mode==='aktuell'?(['tag','monat','jahr'] as const).map(type=>entry(data[type==='tag'?'tageslosung':type==='monat'?'monatsspruch':'jahreslosung'],request,now,type)).filter((v):v is LosungEntry=>!!v):[entry(data,request,now,request.mode==='random'?undefined:request.mode)].filter((v):v is LosungEntry=>!!v);
 return entries.length?{kind:'losung',entries}:null;
}
export function losungPayloadCurrent(payload:LosungPayload,now:number):boolean{return payload.entries.length>0&&payload.entries.every(entry=>entry.validUntil>now)}
export function validLosungPayload(value:unknown,key:string,fetchedAt?:number):value is LosungPayload{
 if(!object(value)||!shape(value,['kind','entries'])||value.kind!=='losung'||!Array.isArray(value.entries)||!value.entries.length||value.entries.length>3)return false;
 const match=key.match(/^losung:(tag|monat|jahr|random|aktuell):(current|[1-9]\d{0,3}):([01])$/);if(!match)return false;
 const mode=match[1] as LosungMode,year=match[2]==='current'?null:Number(match[2]);if(mode!=='jahr'&&year!==null||mode!=='random'&&match[3]!=='0'||mode!=='aktuell'&&value.entries.length!==1)return false;
 const seen=new Set<string>();return value.entries.every(raw=>{
  if(!object(raw)||!shape(raw,['type','title','text','reference','translation','period','validUntil','teaching'])||!['tag','monat','jahr'].includes(String(raw.type))||seen.has(String(raw.type))||typeof raw.validUntil!=='number'||!Number.isFinite(new Date(raw.validUntil).getTime())||raw.validUntil<0)return false;seen.add(String(raw.type));
  if(!['random','aktuell'].includes(mode)&&raw.type!==mode)return false;
  if(fetchedAt!==undefined&&raw.validUntil!==nextBerlinLosungBoundary(fetchedAt))return false;
  if(!['title','text','reference','translation','period'].every(field=>typeof raw[field]==='string'&&(raw[field] as string).length<=20000)||!(raw.title as string).trim()||!(raw.text as string).trim())return false;
  const expected=berlin(raw.validUntil-1),period=raw.type==='tag'?expected.date:raw.type==='monat'?expected.date.slice(0,7):String(year??expected.year).padStart(4,'0');if(raw.period!==period)return false;
  const teach=raw.teaching;return teach===null||raw.type==='tag'&&object(teach)&&shape(teach,['text','reference','translation'])&&['text','reference','translation'].every(field=>typeof teach[field]==='string'&&(teach[field] as string).length<=20000)&&!!(teach.text as string).trim();
 });
}
export function losungEntryDuration(entry:LosungEntry):number{return Math.max(10000,3000+(entry.text+' '+(entry.teaching?.text??'')).trim().split(/\s+/).length/2.5*1000)}
export function losungMinimumDuration(payload:LosungPayload,seconds:number):number{return Math.max(seconds*1000,payload.entries.reduce((sum,entry)=>sum+losungEntryDuration(entry),0))}
export function losungEntryAt(payload:LosungPayload,seconds:number,elapsed:number):LosungEntry{
 const duration=losungMinimumDuration(payload,seconds),extra=(duration-payload.entries.reduce((sum,e)=>sum+losungEntryDuration(e),0))/payload.entries.length;
 // After the last entry the slide holds it until the take changes (no jump back to the first entry).
 let time=Math.min(Math.max(0,elapsed),duration-1);for(const entry of payload.entries){time-=losungEntryDuration(entry)+extra;if(time<0)return entry}return payload.entries[payload.entries.length-1];
}
