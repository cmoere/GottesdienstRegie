/**
 * Central Lord's Supper (Abendmahl) detection for the church database. Used by the communion overview and the
 * service overview alike, so both always agree. Only reads data; never writes to Firebase.
 *
 * Sources, in this order:
 * 1. the series rule `abendmahl_serienregel` of the rule carrier (`abendmahlRuleCarrier`) or base event of the series,
 * 2. any other `abendmahl_serienregel` in the series, 3. the older rule inside `abendmahl` of the carrier/base event,
 * 4. `/abendmahlSerienregeln/{encoded groupID}/rule`.
 * Single-date exceptions (`abendmahl_ausnahme`, or the older fields inside `abendmahl`) take precedence over the rule.
 * Dates are only ever taken from events that really exist.
 */
export type CommunionRule={enabled:boolean;rhythmus:string;monatlich_wochentag:string;regel_anker_datum:string;monatlich_wochentag_explizit:boolean;intervall_zahl:number;intervall_einheit:string;beenden_ab:string;entfaellt:boolean;hinweis:string};
export type CommunionState='scheduled'|'cancelled'|'moved'|'makeup';
export type CommunionInfo={state:CommunionState;movedTo?:string;makeupFrom?:string;note?:string;serviceCancelled?:boolean};
type RawEvent=Record<string,unknown>&{eventKey?:string};

const text=(value:unknown)=>typeof value==='string'?value.trim():typeof value==='number'&&Number.isFinite(value)?String(value):'';
const yes=(value:unknown)=>value===true||value==='true'||value===1;
const isoDay=(value:unknown)=>{const day=text(value).slice(0,10);return /^\d{4}-\d{2}-\d{2}$/.test(day)?day:''};
const record=(value:unknown):Record<string,unknown>|null=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:null;

/** Firebase key of a group: URL-encoded, dots additionally as %2E. */
export function encodeCommunionGroupId(groupId:string){return encodeURIComponent(groupId).replace(/\./g,'%2E')}

export function readCommunionRule(value:unknown):CommunionRule|null{
 const raw=record(value);if(!raw)return null;
 const rhythmus=text(raw.rhythmus);if(!rhythmus)return null;
 const count=Number(raw.intervall_zahl);
 return {enabled:yes(raw.enabled),rhythmus,monatlich_wochentag:text(raw.monatlich_wochentag),regel_anker_datum:isoDay(raw.regel_anker_datum),monatlich_wochentag_explizit:yes(raw.monatlich_wochentag_explizit),intervall_zahl:Number.isInteger(count)&&count>0?count:0,intervall_einheit:text(raw.intervall_einheit),beenden_ab:isoDay(raw.beenden_ab),entfaellt:yes(raw.entfaellt),hinweis:text(raw.hinweis)};
}

const ordinals=['erster','zweiter','dritter','vierter','fuenfter'];
const dayNumber=(day:string)=>Math.round(Date.UTC(+day.slice(0,4),+day.slice(5,7)-1,+day.slice(8,10))/86_400_000);
const weekday=(day:string)=>new Date(Date.UTC(+day.slice(0,4),+day.slice(5,7)-1,+day.slice(8,10))).getUTCDay();
const monthIndex=(day:string)=>+day.slice(0,4)*12+(+day.slice(5,7)-1);
const daysInMonth=(day:string)=>new Date(Date.UTC(+day.slice(0,4),+day.slice(5,7),0)).getUTCDate();
/** "erster" … "fuenfter" or "letzter" occurrence of the date's weekday within its month. */
export function weekdayOrdinal(day:string){const date=+day.slice(8,10);return {nth:ordinals[Math.floor((date-1)/7)]??'',last:date+7>daysInMonth(day)}}
const matchesOrdinal=(day:string,wanted:string)=>{const {nth,last}=weekdayOrdinal(day);return wanted==='letzter'?last:nth===wanted};

/** Whether the rule plans a Lord's Supper on this (existing) event date. */
export function ruleSelects(rule:CommunionRule,day:string,fallbackAnchor:string){
 if(!rule.enabled||rule.entfaellt)return false;
 const anchor=rule.regel_anker_datum||fallbackAnchor;if(!anchor||day<anchor)return false;
 if(rule.beenden_ab&&day>=rule.beenden_ab)return false;
 const ordinal=rule.monatlich_wochentag||weekdayOrdinal(anchor).nth;
 const sameWeekdayRule=()=>weekday(day)===weekday(anchor)&&matchesOrdinal(day,ordinal);
 const everyMonths=(step:number)=>step>0&&(monthIndex(day)-monthIndex(anchor))%step===0&&sameWeekdayRule();
 switch(rule.rhythmus){
  case 'einmalig':return day===anchor;
  case 'jede_veranstaltung':return true;
  case 'monatlich':return everyMonths(1);
  case 'quartal':return everyMonths(3);
  case 'halbjaehrlich':return everyMonths(6);
  case 'jaehrlich':return everyMonths(12);
  case 'benutzerdefiniert':{
   const n=rule.intervall_zahl;if(!n)return false;
   if(rule.intervall_einheit==='tage')return (dayNumber(day)-dayNumber(anchor))%n===0;
   if(rule.intervall_einheit==='wochen')return (dayNumber(day)-dayNumber(anchor))%(7*n)===0;
   if(rule.intervall_einheit==='monate')return everyMonths(n);
   if(rule.intervall_einheit==='jahre')return everyMonths(12*n);
   return false;
  }
  default:return false;
 }
}

type Exception={entfaellt:boolean;verschoben:boolean;verschobenAuf:string;nachgeholt:boolean;nachgeholtVon:string};
function readException(event:RawEvent):Exception{
 const current=record(event.abendmahl_ausnahme),legacy=record(event.abendmahl),pick=(name:string)=>current&&current[name]!==undefined&&current[name]!==''?current[name]:legacy?.[name];
 return {entfaellt:yes(pick('entfaellt')),verschoben:yes(pick('verschoben')),verschobenAuf:isoDay(pick('verschoben_auf')),nachgeholt:yes(pick('nachgeholt')),nachgeholtVon:isoDay(pick('nachgeholt_von'))};
}

function groupRule(group:RawEvent[],rules:Record<string,unknown>|null|undefined,groupId:string):{rule:CommunionRule|null;anchor:string}{
 const sorted=[...group].sort((a,b)=>isoDay(a.start_datum).localeCompare(isoDay(b.start_datum)));
 const carrier=sorted.find(event=>yes(event.abendmahlRuleCarrier))??sorted.find(event=>yes(event.isBaseEvent))??sorted[0];
 const anchor=isoDay(carrier?.start_datum);
 const local=readCommunionRule(carrier?.abendmahl_serienregel)??sorted.map(event=>readCommunionRule(event.abendmahl_serienregel)).find(Boolean)??null;
 if(local)return {rule:local,anchor};
 const legacy=readCommunionRule(carrier?.abendmahl);if(legacy?.enabled)return {rule:legacy,anchor};
 const remote=groupId?record(rules?.[encodeCommunionGroupId(groupId)])??record(rules?.[groupId]):null;
 return {rule:readCommunionRule(remote?.rule),anchor};
}

/** Communion information for every event that has one; events without a Lord's Supper are not in the map. */
export function communionByEvent(events:readonly RawEvent[],rules?:Record<string,unknown>|null,isCancelled:(event:RawEvent)=>boolean=event=>yes(event.cancelled)):Map<string,CommunionInfo>{
 const result=new Map<string,CommunionInfo>(),groups=new Map<string,RawEvent[]>();
 for(const event of events){if(!event?.eventKey||!isoDay(event.start_datum))continue;const id=text(event.groupID)||'single:'+event.eventKey;const list=groups.get(id)??[];list.push(event);groups.set(id,list)}
 for(const [id,group] of groups){
  const groupId=id.startsWith('single:')?'':id,{rule,anchor}=groupRule(group,rules,groupId);
  for(const event of group){
   const day=isoDay(event.start_datum),exception=readException(event),planned=rule?ruleSelects(rule,day,anchor):false,note=rule?.hinweis||undefined;
   let info:CommunionInfo|null=null;
   if(exception.nachgeholt)info={state:'makeup',...(exception.nachgeholtVon?{makeupFrom:exception.nachgeholtVon}:{}),...(note?{note}:{})};
   else if(planned&&exception.entfaellt)info={state:'cancelled',...(note?{note}:{})};
   else if(planned&&exception.verschoben)info={state:'moved',...(exception.verschobenAuf?{movedTo:exception.verschobenAuf}:{}),...(note?{note}:{})};
   else if(planned)info={state:'scheduled',...(note?{note}:{})};
   if(!info)continue;
   // Without the service there is no Lord's Supper either; a cancelled Lord's Supper alone keeps the service.
   if(isCancelled(event)&&(info.state==='scheduled'||info.state==='makeup'))info={...info,state:'cancelled',serviceCancelled:true};
   result.set(event.eventKey!,info);
  }
  // A moved Lord's Supper also shows at its new date, if an event of the series exists there.
  for(const event of group){const info=result.get(event.eventKey!);if(info?.state!=='moved'||!info.movedTo)continue;
   const target=group.find(candidate=>isoDay(candidate.start_datum)===info.movedTo&&candidate.eventKey!==event.eventKey);
   if(target&&!result.has(target.eventKey!))result.set(target.eventKey!,isCancelled(target)?{state:'cancelled',makeupFrom:isoDay(event.start_datum),serviceCancelled:true}:{state:'makeup',makeupFrom:isoDay(event.start_datum)});}
 }
 return result;
}

/** German date with weekday, e.g. "Do., 01.01.2026" (Europe/Berlin calendar day as stored). */
export function germanWeekdayDate(day:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day))return '';
 return ['So.','Mo.','Di.','Mi.','Do.','Fr.','Sa.'][weekday(day)]+', '+day.slice(8,10)+'.'+day.slice(5,7)+'.'+day.slice(0,4);
}
