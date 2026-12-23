// @ts-nocheck
/*
 * Saalscreen of the Philippus Gemeinde Bielefeld, ported 1:1 from screen.js (v231) for the
 * "Veranstaltungen" slide. It runs against the document of a same-origin iframe sized 1920×1080,
 * exactly like the standalone Saalscreen web page, so every measurement (pages, running texts,
 * borrowing space from the room column) behaves as on the real screen.
 *
 * Left out on purpose: the message banner at the bottom, the announcement (Durchsage) feature,
 * the top ticker, ads/media takeover, own Firebase connection, cookie clearing and page reloads.
 * Data (veranstaltungen, rooms, settings, feiertage) comes from GottesdienstRegie via update().
 * `new Date()` / `Date.now()` use the app clock (AppClock) so simulations work.
 */
export type SaalscreenData={events:unknown[];rooms:Record<string,unknown>;settings?:Record<string,unknown>|null;holiday?:{key:string;name?:string;localName?:string}|null;messages?:unknown[]};
/** One event judged with the Saalscreen rules (effective times with delays, cancellation, replacement location, reasons). */
export type SaalscreenEventFacts={eventKey:string;title:string;start:Date;end:Date;plannedStart:Date;plannedEnd:Date;cancelled:boolean;delayed:boolean;roomId:string;room:string;plannedRoomId:string;plannedRoom:string;roomChanged:boolean;reason:string;timeLabel:string};
export type SaalscreenEngine={update(data:SaalscreenData):void;relayout():void;pages():number;pageTitles():string[][];facts():SaalscreenEventFacts[];load(data:SaalscreenData):void;destroy():void};
export function createSaalscreenEngine(window:Window,options:{now:()=>number;startedAtMs:number;static?:boolean;reduced?:boolean;onlyToday?:boolean;singlePage?:boolean;banner?:boolean;onPages?:(pages:number)=>void}):SaalscreenEngine{
const document=window.document;
const __RealDate=globalThis.Date;
class Date extends __RealDate{constructor(...args){if(args.length===0)super(options.now());else super(...args)}static now(){return options.now()}}
const __timers=new Set(),__intervals=new Set();
/* Timers run in the app (the iframe is sandboxed without scripts, so admin texts can never run code). */
const __host_window=globalThis;
const setTimeout=(fn,ms,...rest)=>{const id=__host_window.setTimeout(()=>{__timers.delete(id);fn(...rest)},ms);__timers.add(id);return id};
const clearTimeout=id=>{__host_window.clearTimeout(id);__timers.delete(id)};
const setInterval=(fn,ms,...rest)=>{const id=__host_window.setInterval(fn,ms,...rest);__intervals.add(id);return id};
const clearInterval=id=>{__host_window.clearInterval(id);__intervals.delete(id)};
const requestAnimationFrame=fn=>__host_window.requestAnimationFrame(fn);
const console={log(){},warn(){},error(){}};
const eventsMap={};
const __host={static:Boolean(options.static),reduced:Boolean(options.reduced),holiday:null,banner:Boolean(options.banner)};
function __pageSlot(){
  const period=PAGE_DURATION_SECONDS*1000,start=Number.isFinite(options.startedAtMs)?options.startedAtMs:0;
  const slot=Math.max(0,Math.floor((Date.now()-start)/period));
  return{page:(slot%Math.max(1,totalPages))+1,next:start+(slot+1)*period};
}
// v209: Entfall-Zweig nutzt dieselbe alte/neue Datums- und Uhrzeitdarstellung wie reguläre Verschiebungen.
// v208: Entfall-Status mit Infobildschirm abgeglichen; ausdrücklich deaktivierte Absagen verdecken keine Verspätung.
// v206: Endzeit-/Enddatum-Verspätungen einzeln oder kombiniert korrekt, mehrtägige Tageszeilen konsistent; deaktivierte Verspätungen ignorieren.
// v204: Saalscreen-Trennzeichen ++ und kompakte Tagesgruppen wie Mo - Do 10:00 - 17:00, Sa 10:00 - 12:00.
// v201: Mehrtägige Tagesübersicht und pro Bildschirm freigegebene Programmpunkte.
// v200: Meldungslaufbanner berücksichtigt Titel/Beschreibung pro Meldung.
// v198: größere wechselnde Uhrzeiten, lesbare Zeitabstände, neutrale Tagesinfo.
// v196: Mehrtagestermine – zweizeilige Beschriftung „wechselnde / Uhrzeiten“.
// v194: Mehrtage-Uhrzeit – „je nach Tag“ statt „variabel“.
/* v17: mehrtägige Veranstaltung in einer Tabellenzeile, Tageszeiten und Ortswechsel. */
/* v19: Per-day statuses (only individual dates), same one-row display on both screens. */
// Mehrtagestermine mit mehreren echten Veranstaltungszeilen (Admin mehrtaegig.anzeigeZeilen).
function pgbMultiTableModeV2026(ev,target){
  const raw=ev?.mehrtaegig?.anzeigeZeilen?.[target];
  return ['rows_arrow','rows_line','rows_plain'].includes(raw)?raw:'compact';
}
function pgbMultiTableDaysV2026(ev,target){
  if(!ev||ev.__pgbMultiTableDay || pgbMultiTableModeV2026(ev,target)==='compact' || ev.mehrtaegig?.enabled===false)return [];
  const src=Array.isArray(ev.mehrtaegig?.tage)?ev.mehrtaegig.tage:[];
  const valid=src.filter(day=>day&&/^\d{4}-\d{2}-\d{2}$/.test(String(day.date||'')));
  if(valid.length<2)return [];
  return valid.slice().sort((a,b)=>a.date.localeCompare(b.date));
}
function pgbMultiTableShiftDateV2026(s,n){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(s||'')))return s;
  const d=new Date(s+'T12:00:00Z');if(!Number.isFinite(+d))return s;
  d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);
}
function pgbMultiTableDateDeltaV2026(ev,days){
  const before=String(ev.start_datum||'');
  const after=getDelayStartDateStr(ev);
  if(!after||!before||!days.length)return 0;
  const a=Date.parse(before+'T12:00:00Z'),b=Date.parse(after+'T12:00:00Z');
  return Number.isFinite(a)&&Number.isFinite(b)?Math.round((b-a)/86400000):0;
}
function pgbMultiTableExpandV2026(ev,target){
  const days=pgbMultiTableDaysV2026(ev,target);if(!days.length)return [ev];
  const delta=pgbMultiTableDateDeltaV2026(ev,days);
  const mode=pgbMultiTableModeV2026(ev,target);
  const globalStartClock=getDelayStartTimeStr(ev);
  const globalEndClock=getDelayEndTimeStr(ev);
  const globalEndDate=getDelayEndDateStr(ev);
  const validClock=s=>/^([01]\d|2[0-3]):[0-5]\d$/.test(String(s||''));
  const validDay=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||''));
  return days.map((day,i)=>{
    const stat=day.status||{};
    const date=pgbMultiTableShiftDateV2026(day.date,delta);
    const isCancel=hasFlag(ev.cancel?.enabled)||hasFlag(stat.cancel?.enabled)||hasFlag(day.entfaellt)||hasFlag(day.cancelled);
    const dayDelay=!isCancel&&hasFlag(stat.delay?.enabled);
    const hasReplacement=!isCancel&&hasFlag(stat.replacement?.enabled);
    const customPlace=hasReplacement?stat.replacement?.location:day.location;
    const originalStart=String(day.start||ev.start_uhrzeit||'');
    const originalEnd=String(day.end||ev.ende_uhrzeit||'');
    const globalStart=i===0&&validClock(globalStartClock)?globalStartClock:'';
    const globalEnd=i===days.length-1&&validClock(globalEndClock)?globalEndClock:'';
    // Tagesänderungen haben Vorrang, ansonsten globale Änderungen am ersten/letzten Tag.
    const nextStart=dayDelay&&validClock(stat.delay?.start)?stat.delay.start:(globalStart||originalStart);
    const nextEnd=dayDelay&&validClock(stat.delay?.end)?stat.delay.end:(globalEnd||originalEnd);
    const timeChanged=!isCancel&&(nextStart!==originalStart||nextEnd!==originalEnd);
    const hasDelay=!isCancel&&(dayDelay||timeChanged);
    const nextEndDate=i===days.length-1&&validDay(globalEndDate)?globalEndDate:date;
    const reason=dayDelay?String(stat.delay?.reason||''):(timeChanged?getDelayReason(ev):'');
    return {...ev,
      start_datum:date,ende_datum:nextEndDate,
      start_uhrzeit:originalStart,ende_uhrzeit:originalEnd,
      mehrtaegig:{enabled:false,tage:[]},
      delay:hasDelay?{enabled:true,start:{date:'',time:nextStart!==originalStart?nextStart:''},
        end:{date:'',time:nextEnd!==originalEnd?nextEnd:''},reason}:null,
      cancel:isCancel?{enabled:true,reason:stat.cancel?.reason||ev.cancel?.reason||''}:{enabled:false},
      ersatzort:hasReplacement?{...ev.ersatzort,enabled:true,
          typ:customPlace?.veranstaltungsort==='raum'?'raum':customPlace?.veranstaltungsort==='online'?'online':
            customPlace?.veranstaltungsort==='hybrid'?'hybrid':'ort',
          raum:customPlace?.raum||'',ort:customPlace?.ort||'',hybrid_vorort_typ:customPlace?.hybrid_vorort_typ||'',
          reason:stat.replacement?.reason||''}:null,
      Verspaetungsanfangsdatum:'',Verspaetungsenddatum:'',Verspaetungsanfangsuhrzeit:'',Verspaetungsenduhrzeit:'',
      __pgbMultiTableDay:{index:i,total:days.length,mode,date,originalDate:day.date,
        originalParentStart:String(ev.start_datum||''),day,status:stat,
        customPlace,hasReplacement,isCancel,hasDelay,dayDelay,
        originalStart,originalEnd,nextStart,nextEnd,nextEndDate,reason}
    };
  });
}
function pgbMultiTableFollowingLabelV2026(meta){
  if(meta.mode==='rows_plain')return '';
  if(meta.mode==='rows_line')return meta.index===meta.total-1?'└──':'│';
  return meta.index===meta.total-1?'↳':'↳';
}

function pgbMultiDayViewV16(ev, defaultLocation){
  const source=Array.isArray(ev?.mehrtaegig?.tage)?ev.mehrtaegig.tage:[];
  if(source.length<2 || ev?.mehrtaegig?.enabled===false) return null;
  const iso=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||''));
  const dateUTC=s=>iso(s)?new Date(s+'T12:00:00Z'):null;
  const weekdays=['So.','Mo.','Di.','Mi.','Do.','Fr.','Sa.'];
  const dayLabel=s=>{
    const d=dateUTC(s);
    return d&&!isNaN(d)?`${weekdays[d.getUTCDay()]} ${s.slice(8,10)}.${s.slice(5,7)}.`:String(s||'');
  };
  const time=s=>/^([01]\d|2[0-3]):[0-5]\d$/.test(String(s||''))?String(s):'';
  const timeSpan=(a,b)=>[time(a),time(b)].filter(Boolean).join('–');
  const roomName=id=>typeof saalRoomName==='function'?saalRoomName(id):String(id||'');
  const getPlace=(loc,fallback)=>{
    if(!loc||!loc.veranstaltungsort||loc.veranstaltungsort==='inherit')return fallback||'Ort folgt';
    const kind=loc.veranstaltungsort;
    if(kind==='online')return 'Digital';
    const room=loc.raumName||roomName(loc.raum)||'Ort folgt';
    const place=loc.ort_meta?.adressTitel||loc.ort_adresstitel||loc.ort||'Ort folgt';
    if(kind==='raum')return room;
    if(kind==='ort')return place;
    if(kind==='hybrid')return (loc.hybrid_vorort_typ==='ort'?place:room)+' · Digital';
    return fallback||'Ort folgt';
  };
  const rows=source.filter(d=>d&&iso(d.date)).slice().sort((a,b)=>a.date.localeCompare(b.date));
  if(rows.length<2)return null;
  const parentStart=typeof getBaseEventStartDateStr==='function'?getBaseEventStartDateStr(ev):String(ev?.start_datum||'');
  const movedStart=typeof getDelayStartDateStr==='function'?getDelayStartDateStr(ev):'';
  let shift=0;
  if(movedStart && rows[0].date===parentStart && iso(movedStart)){
    const delta=(Date.parse(movedStart+'T12:00:00Z')-Date.parse(parentStart+'T12:00:00Z'))/86400000;
    if(Number.isFinite(delta))shift=Math.round(delta);
  }
  const displayDate=s=>{
    const d=dateUTC(s);if(!d)return s;
    d.setUTCDate(d.getUTCDate()+shift);return d.toISOString().slice(0,10);
  };
  const norm=rows.map((d,index)=>{
    const s=d.status||{};
    const cancelled=hasFlag(s.cancel?.enabled)||hasFlag(d.cancelled)||hasFlag(d.entfaellt);
    const dayDelay=!cancelled&&hasFlag(s.delay?.enabled);
    const replacement=!cancelled&&hasFlag(s.replacement?.enabled);
    const oldTime=timeSpan(d.start,d.end);
    const globalStart=index===0?time(getDelayStartTimeStr(ev)):'';
    const globalEnd=index===rows.length-1?time(getDelayEndTimeStr(ev)):'';
    const newStart=dayDelay?(time(s.delay?.start)||globalStart||time(d.start)):(globalStart||time(d.start));
    const newEnd=dayDelay?(time(s.delay?.end)||globalEnd||time(d.end)):(globalEnd||time(d.end));
    const delay=!cancelled&&(dayDelay||newStart!==time(d.start)||newEnd!==time(d.end));
    const effectiveTime=timeSpan(newStart,newEnd);
    const originalPlace=getPlace(d.location,defaultLocation);
    const effectivePlace=replacement?getPlace(s.replacement?.location,originalPlace):originalPlace;
    const effectiveDate=displayDate(d.date);
    const details=[dayLabel(effectiveDate)];
    if(cancelled){
      details.push('ENTFÄLLT');
      if(s.cancel?.reason)details.push(String(s.cancel.reason));
    }else{
      details.push(delay&&oldTime!==effectiveTime ? oldTime+' → '+effectiveTime : effectiveTime || 'Uhrzeit folgt');
      if(delay){details.push('Zeitänderung');const reason=dayDelay?s.delay?.reason:getDelayReason(ev);if(reason)details.push(String(reason));}
      if(replacement || effectivePlace!==defaultLocation){details.push(effectivePlace);}
      if(replacement){details.push('Ersatzort');if(s.replacement?.reason)details.push(String(s.replacement.reason));}
    }
    if(d.note)details.push(String(d.note));
    return {date:effectiveDate,time:effectiveTime,originalTime:oldTime,oldPlace:originalPlace,
      place:effectivePlace,cancelled,delay,replacement, note:String(d.note||'').trim(),
      cancelReason:String(s.cancel?.reason||'').trim(),label:dayLabel(effectiveDate),
      detail:details.filter(Boolean).join(' ++ ')};
  });
  const active=norm.filter(d=>!d.cancelled);
  const times=new Set(active.map(d=>d.time));
  const places=new Set(active.map(d=>d.place));
  const variedTimes=times.size>1||norm.some(d=>d.cancelled||d.delay);
  const variedPlaces=places.size>1;
  const hasDayStatuses=norm.some(d=>d.cancelled||d.delay||d.replacement);
  const hasDayReplacement=norm.some(d=>d.replacement);
  // Aufeinanderfolgende Tage mit identischer Zeit und gleichem Ort gruppieren.
  // Tage mit Entfall, Zeitänderung, Raumwechsel oder Einzelnotiz bleiben einzeln.
  const shortWeekday=s=>{
    const d=dateUTC(s);
    return d&&!isNaN(d)?weekdays[d.getUTCDay()].replace(/\.$/,''):String(s||'');
  };
  const compactTime=s=>{
    const label=String(s||'').replace(/\s*[–—-]\s*/g,' - ').trim();
    return /^\d{2}:\d{2} - \d{2}:\d{2}$/.test(label) ? label+' Uhr' : (label||'Uhrzeit folgt');
  };
  const wholeDays=(a,b)=>Math.round((Date.parse(b+'T12:00:00Z')-Date.parse(a+'T12:00:00Z'))/86400000);
  const weekdayRange=(a,b)=>{
    if(a===b)return shortWeekday(a);
    // Ab 7 Tagen eindeutige Datumsangaben statt eines mehrdeutigen Mo - Mo.
    if(wholeDays(a,b)>=7)return `${shortWeekday(a)} ${a.slice(8,10)}.${a.slice(5,7)}. - ${shortWeekday(b)} ${b.slice(8,10)}.${b.slice(5,7)}.`;
    return `${shortWeekday(a)} - ${shortWeekday(b)}`;
  };
  const groups=[];
  for(const row of norm){
    const normal=!row.cancelled&&!row.delay&&!row.replacement&&!row.note;
    const last=groups[groups.length-1];
    if(normal&&last?.groupable&&last.time===row.time&&last.place===row.place&&wholeDays(last.end,row.date)===1){
      last.end=row.date;
    }else{
      groups.push({start:row.date,end:row.date,time:row.time,place:row.place,row,groupable:normal});
    }
  }
  const detailLines=groups.map(g=>{
    const r=g.row;
    if(g.groupable){
      const placeNote=g.place!==defaultLocation?' ++ '+g.place:'';
      return {text:`${weekdayRange(g.start,g.end)} ${compactTime(g.time)}${placeNote}`,
        status:'normal'};
    }
    const name=shortWeekday(r.date);
    if(r.cancelled){
      const old=`${name} ${compactTime(r.originalTime)}`;
      const cancelText=`${name} ++ ENTFÄLLT${r.cancelReason?' ++ '+r.cancelReason:''}`;
      return {text:cancelText,status:'cancel',cancelBase:old,cancelText};
    }
    const old=compactTime(r.originalTime);
    const current=compactTime(r.time);
    const head=`${name} ${r.delay&&old!==current?old+' → '+current:current}`;
    const rest=[];
    if(r.delay)rest.push('Zeitänderung');
    if(r.replacement)rest.push('Ersatzort');
    if(r.place!==defaultLocation)rest.push(r.place);
    if(r.note)rest.push(r.note);
    // Gründe und sonstige Zusatzinformationen aus dem bisherigen Datensatz bewahren.
    const detail=r.detail;
    const tokens=detail.split(' ++ ').slice(2);
    for(const token of tokens){
      const clean=String(token||'').trim();
      if(clean&&!rest.includes(clean)&&clean!==r.place)rest.push(clean);
    }
    return {text:head+(rest.length?' ++ '+rest.join(' ++ '):''),
      status:r.delay?'delay':r.replacement?'replacement':'normal'};
  });
  // Kompakte Saalscreen-Uebersicht: gleiche Uhrzeiten an aufeinanderfolgenden
  // Wochentagen zusammenfassen, z. B. Mo.–Do. 15:00–17:30 Uhr, Fr. ...
  // Abweichende Tage und Ausfaelle bleiben sichtbar, ohne einzelne Detailfolien.
  const overviewGroups=[];
  for(const row of norm){
    const prev=overviewGroups[overviewGroups.length-1];
    const key=row.cancelled ? 'cancel' : row.time;
    if(prev && prev.key===key && wholeDays(prev.end,row.date)===1){
      prev.end=row.date;
    }else{
      overviewGroups.push({start:row.date,end:row.date,key});
    }
  }
  // Nur Wochentage und Uhrzeiten in der kompakten Tagesuebersicht.
  // Keine ++-Trennzeichen, Ersatzort-, Status-, Orts- oder Grundtexte.
  const overview=overviewGroups.map(g=>{
    const dates=weekdayRange(g.start,g.end).replace(/\b(So|Mo|Di|Mi|Do|Fr|Sa)\b\.?/g,'$1.').replace(/ - /g,'–');
    if(g.key==='cancel')return dates+' entfällt';
    const rawTime=String(g.key||'');
    const match=rawTime.match(/^(\d{2}:\d{2})\s*[–—-]\s*(\d{2}:\d{2})$/);
    const times=match ? match[1]+'–'+match[2] : (rawTime.match(/^\d{2}:\d{2}$/)?.[0]||'');
    return dates+' '+(times ? times+' Uhr' : 'Uhrzeit folgt');
  }).join(', ');
  const dayLines=overview ? [{text:overview,status:'normal'}] : [];
  return {variedTimes,variedPlaces,hasDayStatuses,hasDayReplacement,
    details:overview, summary:overview,timeSummary:overview,
    location:variedPlaces?'wechselnde Orte':(active[0]?.place||defaultLocation||'Ort folgt'),
    dayLines};

}

// v201: Nur für den Saalscreen freigegebene Programmpunkte anzeigen.
// Das Feld programm.points ist dieselbe Firebase-Struktur wie in Admin – Veranstaltungen.
function pgbSaalIsoDayPlus(base, offset){
  const s=String(base||'');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return '';
  const d=new Date(s+'T12:00:00Z');
  if(isNaN(d))return '';
  d.setUTCDate(d.getUTCDate()+Math.max(0,Math.min(366,Math.trunc(Number(offset)||0))));
  return d.toISOString().slice(0,10);
}
function pgbSaalProgramLocation(loc){
  if(!loc || typeof loc!=='object')return '';
  const kind=String(loc.veranstaltungsort||'');
  if(kind==='online')return 'Digital';
  const room=String(loc.raumName||'').trim() || (loc.raum ? saalRoomName(String(loc.raum)) : '');
  const address=String(loc.ort_meta?.adressTitel||loc.ort_adresstitel||loc.ort||'').trim();
  if(kind==='raum')return room;
  if(kind==='ort')return address;
  if(kind==='hybrid')return (loc.hybrid_vorort_typ==='ort'?address:room)+' · Digital';
  return '';
}
function pgbSaalProgramEntries(ev){
  const program=ev?.programm||ev?.program;
  if(!program || program.enabled===false || !Array.isArray(program.points))return [];
  const base=String(ev?.__pgbMultiTableDay?.originalParentStart||ev?.start_datum||ev?.startDatum||ev?.startDate||'');
  const parentDateShift=ev?.__pgbMultiTableDay
    ? Math.round((Date.parse(ev.__pgbMultiTableDay.date+'T12:00:00Z')-
                  Date.parse(ev.__pgbMultiTableDay.originalDate+'T12:00:00Z'))/86400000)||0
    : (getDelayStartDateStr(ev) && getBaseEventStartDateStr(ev)
       ? Math.round((Date.parse(getDelayStartDateStr(ev)+'T12:00:00Z')-Date.parse(getBaseEventStartDateStr(ev)+'T12:00:00Z'))/86400000)||0 : 0);
  const multi=Array.isArray(ev?.mehrtaegig?.tage) && ev.mehrtaegig.tage.length>1;
  const names=['So.','Mo.','Di.','Mi.','Do.','Fr.','Sa.'];
  const prettyDay=s=>{
    const dt=new Date(s+'T12:00:00Z');
    return isNaN(dt)?s:`${names[dt.getUTCDay()]} ${s.slice(8,10)}.${s.slice(5,7)}.`;
  };
  const validTime=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(String(t||''));
  const selectedOriginalDay=ev?.__pgbMultiTableDay?.originalDate||'';
  const originalProgramStart=ev?.__pgbMultiTableDay?.originalParentStart||base;
  return program.points.slice(0,500).filter(p=>p&&typeof p==='object')
    .filter(p=>!selectedOriginalDay || pgbSaalIsoDayPlus(originalProgramStart,p.dayOffset)===selectedOriginalDay)
    .filter(p=>p.visibility!=='intern')
    .map(p=>{
      const settings=p.display?.saalscreen;
      const mode=String(settings?.mode||'hidden');
      if(!['full','compact','title','custom'].includes(mode))return null;
      const originalDate=pgbSaalIsoDayPlus(base,p.dayOffset);
      if(!originalDate)return null;
      const storedStatus=String(p.status||'normal');
      const target=storedStatus==='verschoben'
        ? (/^\d{4}-\d{2}-\d{2}$/.test(String(p.newDate||'')) ? p.newDate : pgbSaalIsoDayPlus(base,p.newDayOffset??p.dayOffset))
        :pgbMultiTableShiftDateV2026(originalDate,parentDateShift);
      // Entfällt der ganze Tag, darf ein zugehöriger regulärer Programmpunkt
      // nicht wie ein tatsächlich stattfindender Programmpunkt aussehen.
      const originalDayRows=ev?.__pgbMultiTableDay?.day ? [ev.__pgbMultiTableDay.day] : (ev?.mehrtaegig?.tage||[]);
      const cancelledRow=originalDayRows.find(d=>d?.date===originalDate && (d?.status?.cancel?.enabled||d?.cancelled||d?.entfaellt||ev?.cancel?.enabled));
      const implicitCancelled=!!cancelledRow && target===pgbMultiTableShiftDateV2026(originalDate,parentDateShift) && storedStatus!=='verschoben';
      const status=implicitCancelled?'entfaellt':storedStatus;
      if(implicitCancelled && settings?.showStatus===false)return null;
      const changed=['zeitaenderung','verschoben','zeit_und_ortwechsel'].includes(status);
      const from=changed&&(validTime(p.newStart))?p.newStart:p.start;
      const until=changed&&(validTime(p.newEnd))?p.newEnd:p.end;
      const clock=[from,until].filter(validTime).join('–');
      const title=stripHtmlToText(p.title)||'Programmpunkt';
      const desc=stripHtmlToText(p.description);
      const values=[];
      if(multi || originalDate!==target) values.push(prettyDay(target));
      if(mode==='custom')values.push(stripHtmlToText(settings?.customText)||title);
      else{
        values.push(title);
        if(['full','compact'].includes(mode) && clock)values.push(clock+' Uhr');
        if(mode==='full' && desc)values.push(desc);
        if(mode==='full'){
          const loc=pgbSaalProgramLocation((['ortwechsel','zeit_und_ortwechsel'].includes(status)&&p.replacementLocation)||p.location);
          if(loc)values.push(loc);
        }
      }
      if(settings?.showStatus!==false){
        const label={entfaellt:'ENTFÄLLT',zeitaenderung:'Zeitänderung',verschoben:'Verschoben',
          ortwechsel:'Ersatzort',zeit_und_ortwechsel:'Zeit und Ort geändert',unterbrochen:'Unterbrochen'}[status]||'';
        if(label)values.push(label + (status==='verschoben' && target!==originalDate ? ' von '+prettyDay(originalDate) : ''));
        const reason=implicitCancelled?(cancelledRow?.status?.cancel?.reason||''):p.reason;
        if(label && reason)values.push(stripHtmlToText(reason));
      }
      return {date:target,start:String(from||''),end:String(until||''),
        status:status==='entfaellt' && settings?.showStatus!==false ? 'cancel' : status==='normal'?'normal':'delay',
        text:values.filter(Boolean).join(' ++ ')};
    }).filter(Boolean)
    .sort((a,b)=>a.date.localeCompare(b.date)||a.start.localeCompare(b.start)||a.text.localeCompare(b.text));
}
// Erhält mehrtägige Veranstaltungen auch nach einer Datumverschiebung in der
// Liste, wenn nur der neue Anfang gesetzt wurde und das alte Ende abgelaufen ist.
function pgbSaalLatestMultiDayEnd(ev){
  if(ev?.mehrtaegig?.enabled===false || !Array.isArray(ev?.mehrtaegig?.tage))return 0;
  const days=ev.mehrtaegig.tage.filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(String(d?.date||'')));
  if(!days.length)return 0;
  const delta=pgbMultiTableDateDeltaV2026(ev,days);
  return days.reduce((latest,day)=>{
    const delay=day?.status?.delay?.enabled?day.status.delay:{};
    const rawEndDate=String(delay.endDate||delay.end_datum||'');
    const endDate=/^\d{4}-\d{2}-\d{2}$/.test(rawEndDate)?rawEndDate:pgbMultiTableShiftDateV2026(day.date,delta);
    const endClock=String(delay.end||day.end||'23:59');
    const hhmm=/^([01]\d|2[0-3]):[0-5]\d$/.test(endClock)?endClock:'23:59';
    const ts=Date.parse(endDate+'T'+hhmm+':00');
    return Number.isFinite(ts)?Math.max(latest,ts):latest;
  },0);
}
function pgbSaalLatestProgramEnd(ev){
  const entries=pgbSaalProgramEntries(ev).filter(p=>p.status!=='cancel');
  const latest=entries.reduce((best,p)=>{
    if(!/^\d{4}-\d{2}-\d{2}$/.test(p.date))return best;
    const ts=new Date(p.date+'T'+(/^[0-2]\d:[0-5]\d$/.test(p.end)?p.end:'23:59')+':00').getTime();
    return Number.isFinite(ts)?Math.max(best,ts):best;
  },0);
  return latest;
}
// Zwei kurze Zeilen pro Bereich; bei längeren Listen automatischer Wechsel.
let pgbSaalRotatorTimers=[];
function pgbSaalClearRotators(){
  pgbSaalRotatorTimers.forEach(clearInterval);
  pgbSaalRotatorTimers=[];
}
function pgbSaalRotatorSlotHTML(entry,kind){
  const cancel=entry.status==='cancel';
  const label=cancel
    ? `<span class="pgb-saal-cancel-original">${escapeHTML(entry.cancelBase||entry.text)}</span><span class="pgb-saal-cancel-label">${escapeHTML(entry.cancelText||'ENTFÄLLT')}</span>`
    : escapeHTML(entry.text);
  const content=kind==='days' && !cancel
    ? `<span class="pgb-saal-day-viewport"><span class="pgb-saal-day-track">${label}</span></span>`
    : label;
  return `<div class="pgb-saal-rotator__line${cancel?' is-cancelled is-cancel-animated':''}" title="${escapeHTML(entry.text)}">${content}</div>`;
}
function pgbSaalRotatorHtml(title, entries, kind){
  if(!entries?.length)return '';
  // Veranstaltungstage immer in EINER Zeile, kein verwirrender Zeilenumbruch.
  // Weitere Tagesgruppen erscheinen nacheinander an derselben Stelle.
  const visible=entries.slice(0,kind==='days'?1:2);
  return `<div class="pgb-saal-rotator pgb-saal-rotator--${kind} infotext infotext--scroll" data-pgb-rotator="${kind}" aria-label="${escapeHTML(title)}">
    <span class="info-icon"><i class="fa-solid fa-circle-info icon" aria-hidden="true"></i></span>
    <div class="pgb-saal-rotator__content">
      ${visible.map(r=>pgbSaalRotatorSlotHTML(r,kind)).join('')}
    </div>
  </div>`;
}
function pgbSaalAnimateDayTexts(root){
  root.querySelectorAll('.pgb-saal-day-viewport').forEach(view=>{
    const track=view.querySelector('.pgb-saal-day-track');
    if(!track)return;
    track.style.animation='none';
    track.style.transform='translateX(0)';
    const travel=Math.max(0,track.scrollWidth-view.clientWidth);
    if(travel>2){
      track.style.setProperty('--pgb-saal-day-offset',`-${travel}px`);
      track.style.animation=`pgbSaalDayPingPong ${Math.max(7,travel/12*2+3.2)}s linear infinite`;
    }
  });
}
function pgbSaalAttachRotatorRows(row, kind, entries){
  const el=row.querySelector(`[data-pgb-rotator="${kind}"]`);
  if(el)el._pgbRows=entries.slice();
}
function pgbSaalInitRotators(){
  pgbSaalClearRotators();
  document.querySelectorAll('#events-body [data-pgb-rotator]').forEach(el=>{
    const entries=el._pgbRows||[];
    const kind=el.dataset.pgbRotator;
    const slots=Array.from(el.querySelectorAll('.pgb-saal-rotator__line'));
    if(!slots.length)return;
    if(kind==='days')requestAnimationFrame(()=>pgbSaalAnimateDayTexts(el));
    if(entries.length<=slots.length)return;
    let index=0;
    const update=()=>{
      slots.forEach((slot,j)=>{
        const entry=entries[(index+j)%entries.length];
        const fresh=document.createElement('template');
        fresh.innerHTML=pgbSaalRotatorSlotHTML(entry,kind);
        const newSlot=fresh.content.firstElementChild;
        slot.className=newSlot.className;
        slot.title=entry.text;
        slot.replaceChildren(...Array.from(newSlot.childNodes));
      });
      if(kind==='days')requestAnimationFrame(()=>pgbSaalAnimateDayTexts(el));
    };
    pgbSaalRotatorTimers.push(setInterval(()=>{
      if(!el.isConnected)return;
      index=(index+slots.length)%entries.length;
      update();
    },kind==='days'?9000:7500));
  });
}

// v78 Saalscreen: korrigierte vollständige Farbhinterlegung mit Serien-Fallback.
// Saalscreen v77: gesamte Veranstaltungszeile gemäß Admin-Farbhinterlegung; ohne linken Infotext-Strich.
// Saalscreen v76: Individuelle Infotext-Icons und farbige Akzentlinie.


/* v75 – Infotext-/Grund-Lauftexte exakt auf Infobildschirm-Tempo: 12 px/s, Randpause 1600 ms. */
/* v74 – Abendmahl-Strich 0,065em; freie Breite vor Ort/Raum anhand des tatsächlich sichtbaren Ort-Inhalts berechnet. */
/* v73 – Roter Schrägstrich beim entfallenen Abendmahl minimal dünner. */
/* v72 – Infotext sowie Verspätungs-/Entfalls-/Raumwechselgrund erhalten exakt dieselbe dynamische Breite wie der Veranstaltungstitel. */
/* v71 – Zeichencodierung bereinigt: Umlaute/Sonderzeichen wie „entfällt“ korrekt. */
/* v70 – Saalscreen: Layout/Abendmahl-Anpassungen vom Infobildschirm übernommen
   – Veranstaltung minimal weiter links
   – Infotext/Gründe nutzen freien Ort/Raum-Platz
   – Abendmahl-Icon bei Entfall rot durchgestrichen
*/


/* screen.js — FINAL SAALSCREEN v69 MEDIA VIA SETTINGS
   – Header-Datum: "Samstag 4.10.2020 | 12:00"
   – Doppelpunkt zwischen HH und MM blinkt sekündlich
   – Gruppenlogik (Titel ODER groupID)
   – EG-/barrierefrei-Icon
   – Uhrzeit-Layout exakt "HH:MM - HH:MM"
   – Stabiles Paging, Ads-Trigger, Diff+Debounce, Feiertage NRW
   – Infotext EINZEILIG + SCROLL
   – Mehrtagestermine
   – Meldungen nur öffentlich/gültig
   – showMeldungBanner:true nur unten im Saalscreen-Banner
   – mehrere Banner-Meldungen werden gemeinsam angezeigt
   – Info-Icon bleibt fix, nur Text läuft
   – Footer-Banner läuft langsam als Loop
   – Footer-Banner startet mittig und läuft nach links
   – FIX: Meldungsbeschreibungen mit Umbruch bekommen Leerzeichen
   – FIX: „noch …“ erst ab 4 Stunden Restzeit, ab 60 Min. als Stunden
   – Firebase-Projekt: philippusgemeindebie
   – Admin-Einstellungen aus Pfad "settings"
   – Saalscreen/Infobildschirm getrennt über settings steuerbar
   – Durchsage-Audio läuft extern/kostenlos, Browser zeigt nur Live-Icon
   – v59: Entfalls-, Verspätungs- und Raumwechselgrund nur auf Deutsch
   – v59: Raumwechselgrund wie Entfalls-/Verspätungsgrund
   – v61: Deutlich größerer Abstand zwischen mehreren Banner-Meldungen
   – v62: Abstand zwischen Meldungen und mittlerem Punkt minimal reduziert
   – v63 TEMP: Nur Medien/Werbung/Ads deaktiviert; alle übrigen Funktionen unverändert
   – v67: Maximal 2 Infotexte untereinander + Altersangabe als eigene Infozeile darunter
   – v69: Medien/Werbung/Ads werden live über settings.saalMedia bzw. settings.infoMedia gesteuert
*/

//////////////////////////////
// 0) Debug & Utilities
//////////////////////////////


// Farbmarkierung der gesamten Veranstaltungszeile (Admin: anzeige_markierungen).
// Bewusst deaktivierte Einzeltermine bleiben deaktiviert; fehlende Einstellungen
// generierter Wiederholungen werden aus derselben Gruppe ergänzt.
function pgbApplyEventRowHighlight(row, ev, screen){
  if(!row || !ev || ev.__holiday) return;
  const own = ev.anzeige_markierungen && typeof ev.anzeige_markierungen === "object"
    ? ev.anzeige_markierungen[screen] : undefined;
  let entry = own;
  if(entry == null){
    const group = String(ev.groupID || ev.groupId || "").trim();
    if(group){
      const source = screen === "saal"
        ? (Array.isArray(eventsData) ? eventsData : [])
        : Object.values(eventsMap || {});
      const candidates = source.filter(item => item && item !== ev &&
        String(item.groupID || item.groupId || "").trim() === group &&
        item.anzeige_markierungen?.[screen] != null);
      const base = candidates.find(item => item.isBaseEvent === true) || candidates[0];
      entry = base?.anzeige_markierungen?.[screen];
    }
  }
  if(!entry || ![true,1,"true","1","yes","ja"].includes(entry.enabled)) return;
  const color = String(entry.color || "").trim();
  if(!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color)) return;
  row.classList.add("pgb-event-highlight-row");
  row.style.setProperty("background",color,"important");
  row.style.setProperty("background-color",color,"important");
  // Zellen haben im bestehenden Screen-Design eigene, teils wichtige Hintergründe.
  row.querySelectorAll(":scope > td, :scope > th").forEach(cell => {
    cell.style.setProperty("background",color,"important");
    cell.style.setProperty("background-color",color,"important");
    cell.style.setProperty("background-image","none","important");
  });
}


window.DEBUG_SCREEN = true;
window.ADS_PREOFFSET_MS = Number(window.ADS_PREOFFSET_MS ?? 12000);

const PAGE_DURATION_SECONDS = 35;

// Medien/Werbung/Ads werden live aus /settings gesteuert.
// Standardmäßig aktiv; applyScreenSettings() setzt den Wert nach dem Firebase-Load.
window.DISABLE_SCREEN_ADS = false;

function dbg(...args){
  if(window.DEBUG_SCREEN) console.log("[Screen]", ...args);
}

function hasFlag(val){
  if(val === true) return true;

  if(typeof val === "string"){
    const v = val.trim().toLowerCase();

    return (
      v === "ja" ||
      v === "true" ||
      v === "1" ||
      v === "x" ||
      v === "yes" ||
      v === "on"
    );
  }

  if(typeof val === "number") return val > 0;

  return false;
}

function escapeHTML(s){
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeHtml(value){
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function stripHtmlToText(html){
  const raw = String(html || "");

  const withSpaces = raw
    .replace(/<\s*br\s*\/?>/gi, " ")
    .replace(/<\/\s*(p|div|li|tr|td|th|h1|h2|h3|h4|h5|h6|section|article)\s*>/gi, " ")
    .replace(/<\s*(p|div|li|tr|td|th|h1|h2|h3|h4|h5|h6|section|article)(\s[^>]*)?>/gi, " ");

  const div = document.createElement("div");
  div.innerHTML = withSpaces;

  return String(div.textContent || "")
    .replace(/\u00a0/g, " ")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanSingleLine(text){
  return escapeHTML(stripHtmlToText(text));
}

//////////////////////////////
// v67) Maximal 2 Infotexte + Altersangabe als eigene Infozeile
//////////////////////////////

const EVENT_INFOTEXT_MAX = 12;

function normalizeEventAgeRange(range, value = ""){
  let min = Number(range?.min ?? range?.von ?? range?.from);
  let max = Number(range?.max ?? range?.bis ?? range?.to);

  if(!Number.isFinite(min) || !Number.isFinite(max)){
    const m = String(value || "").trim().match(/^(\d{1,3})\s*[-–]\s*(\d{1,3})(?:\s*Jahre?)?$/i);
    if(m){
      min = Number(m[1]);
      max = Number(m[2]);
    }
  }

  if(!Number.isFinite(min) || !Number.isFinite(max)) return null;

  min = Math.trunc(min);
  max = Math.trunc(max);

  if(min < 0 || max > 120 || min > max) return null;

  return { min, max };
}

function isEventAgeVisibleOnTarget(ev, target = "saal"){
  const source = ev?.altersanzeigeZiele || ev?.ageTargets || ev?.ageDisplayTargets;
  if(!source || typeof source !== "object" || !Object.keys(source).length) return true;

  const key = String(target || "").trim().toLowerCase();
  const aliases = {
    auskunft:["auskunft","veranstaltungsauskunft"],
    mum:["mum","mumListe","mum_liste"],
    flur:["flur","infobildschirm","info"],
    saal:["saal","saalscreen","screen"],
    schaukasten:["schaukasten","notice"]
  };
  const names = aliases[key] || [key];
  for(const name of names){
    if(Object.prototype.hasOwnProperty.call(source,name)) return hasFlag(source[name]);
  }
  return false;
}

function getEventAgeLabel(ev, target = "saal"){
  if(!isEventAgeVisibleOnTarget(ev, target)) return "";

  const range = normalizeEventAgeRange(ev?.altersbereich, ev?.altersfreigabe);
  if(range) return `${range.min} - ${range.max} Jahre`;

  const raw = String(ev?.altersfreigabe ?? ev?.altersFreigabe ?? ev?.ageRating ?? "").trim();
  if(!raw) return "";

  const key = raw.toLowerCase().trim();

  // Altersfreigaben immer einheitlich lesbar ausgeben.
  // Akzeptiert auch ältere/abweichende Speicherformen wie
  // „fsk12“, „FSK 12“, „fsk_12“ oder versehentlich „fsb12“.
  const fskMatch = key.match(/^fs[kb][\s_-]?(0|6|12|16|18)$/i);
  if(fskMatch){
    const level = Number(fskMatch[1]);
    return level === 0 ? "" : `FSK ${level}`;
  }


  if([
    "fsk0",
    "fsk 0",
    "0",
    "keine_altersbeschraenkung",
    "keine altersbeschränkung",
    "keine altersbeschraenkung",
    "keine angabe",
    "none",
    "alter_bereich"
  ].includes(key)){
    return "";
  }

  if(/^\d{1,3}$/.test(raw)) return `ab ${Number(raw)} Jahren`;

  return stripHtmlToText(raw);
}

function eventAgeLabelHTML(ev){
  const label = getEventAgeLabel(ev);
  if(!label) return "";

  return `<span class="event-age-label" title="Altersangabe">${escapeHTML(label)}</span>`;
}

function normalizeEventInfoTextArray(value){
  if(Array.isArray(value)) return value;
  if(value == null || value === "") return [];
  return [value];
}


// v199: Infotext-Icons aus dem Admin sind Font-Awesome-Namen, keine Material-Symbole.
// Eine leere individuelle Farbwahl bedeutet neutrales Grau.
const PGB_INFOTEXT_DEFAULT_COLOR_V199 = "#858585";
const PGB_INFOTEXT_LEGACY_ICONS_V199 = Object.freeze({
  info:"circle-info", info_outline:"circle-info", warning:"triangle-exclamation",
  error:"circle-exclamation", help:"circle-question", check_circle:"circle-check",
  cancel:"circle-xmark", event:"calendar", event_busy:"calendar-xmark",
  schedule:"clock", location_on:"location-dot", groups:"users", child_care:"child",
  directions_bus:"bus", campaign:"bullhorn", notifications:"bell",
  priority_high:"circle-exclamation", celebration:"gift", construction:"screwdriver-wrench",
  home:"house", public:"globe", calendar_month:"calendar-days", restaurant:"utensils",
  local_cafe:"mug-hot", accessibility_new:"wheelchair", favorite:"heart",
  music_note:"music", mic:"microphone", live_tv:"tv", videocam:"video",
  qr_code:"qrcode", event_available:"calendar-check", edit:"pencil",
  save:"floppy-disk", delete:"trash", person:"user", group:"users",
  work:"briefcase", security:"shield", report_problem:"triangle-exclamation",
  task_alt:"circle-check", paid:"euro-sign", payments:"credit-card",
  tips_and_updates:"lightbulb"
});
function pgbInfoIconNameV199(value){
  const raw=String(value ?? "").trim().toLowerCase();
  const stripped=raw.replace(/^fa-(solid|regular)-/,"").replace(/^fa-/,"");
  const name=PGB_INFOTEXT_LEGACY_ICONS_V199[raw] ||
    PGB_INFOTEXT_LEGACY_ICONS_V199[stripped] ||
    PGB_INFOTEXT_LEGACY_ICONS_V199[stripped.replace(/-/g,"_")] ||
    stripped.replace(/_/g,"-");
  return /^[a-z0-9][a-z0-9-]{0,79}$/.test(name) ? name : "circle-info";
}
function pgbInfoIconColorV199(ev,index,target){
  const rawSource = ev?.infotextIconColors ?? ev?.infoTextIconColors ?? ev?.infotextFarben;
  const targetValue = rawSource && !Array.isArray(rawSource) && typeof rawSource === "object" &&
    !Object.hasOwn(rawSource,index) && !Object.hasOwn(rawSource,String(index))
    ? rawSource[target] : rawSource;
  const raw=Array.isArray(targetValue) ? targetValue[index]
    : (targetValue && typeof targetValue === "object" ? targetValue[index] ?? targetValue[String(index)] : "");
  return /^#[0-9a-f]{6}$/i.test(String(raw||"")) ? String(raw) : PGB_INFOTEXT_DEFAULT_COLOR_V199;
}
function pgbInfoIconAtV199(ev,index){
  const src=ev?.infotextIcons ?? ev?.infoTextIcons;
  const value=Array.isArray(src) ? src[index] : (src && typeof src==="object" ? src[index] ?? src[String(index)] : "");
  return pgbInfoIconNameV199(value || "circle-info");
}


/* Kanalabhängige Infotext-Darstellung, kompatibel mit älteren Veranstaltungen. */
function pgbEventInfoPresentation(ev, channel){
  const src=ev?.infotextAnzeige?.[channel];
  const cfg=src && typeof src==='object'?src:{};
  const mode=String(cfg.mode||'standard');
  if(mode==='standard')return null; // Bestand: bisherige Infotextliste unverändert
  if(mode==='hidden')return '';
  const dateRE=/^\d{4}-\d{2}-\d{2}$/;
  const timeRE=/^([01]\d|2[0-3]):[0-5]\d$/;
  const dateLabel=s=>dateRE.test(String(s||'')) ? s.slice(8,10)+'.'+s.slice(5,7)+'.'+s.slice(0,4) : '';
  const dayLabel=s=>{
    if(!dateRE.test(String(s||'')))return '';
    const d=new Date(s+'T12:00:00Z');
    return isNaN(+d)?'':['So','Mo','Di','Mi','Do','Fr','Sa'][d.getUTCDay()];
  };
  const rawDays=ev?.mehrtaegig?.enabled!==false && Array.isArray(ev?.mehrtaegig?.tage)?ev.mehrtaegig.tage:[];
  const days=rawDays.filter(d=>d&&dateRE.test(String(d.date||'')))
    .sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  const first=days[0]||{};
  const last=days[days.length-1]||{};
  const timeAt=(d,k)=>d?.status?.delay?.enabled&&timeRE.test(String(d?.status?.delay?.[k]||''))
    ? String(d.status.delay[k]) : String(d?.[k]||'');
  const start=String(first.date||ev?.delay?.start?.date||ev?.start_datum||ev?.startDatum||'');
  const end=String(last.date||ev?.delay?.end?.date||ev?.ende_datum||ev?.endeDatum||start);
  const from=String(timeAt(first,'start')||ev?.delay?.start?.time||ev?.start_uhrzeit||ev?.beginn_uhrzeit||'');
  const until=String(timeAt(last,'end')||ev?.delay?.end?.time||ev?.ende_uhrzeit||ev?.end_uhrzeit||'');
  // Nur gemeinsame Tageszeiten zeigen, wenn sie wirklich an jedem Tag gleich
  // sind. Geänderte Beginn- UND Endzeiten der Tage / Veranstaltung beachten.
  const uniform=!days.length || days.every(d=>timeAt(d,'start')===timeAt(first,'start') && timeAt(d,'end')===timeAt(first,'end'));
  const timeFrom=uniform?from:'';
  const timeUntil=uniform?String(timeAt(first,'end')||ev?.delay?.end?.time||ev?.ende_uhrzeit||''):'';
  const range=(timeRE.test(timeFrom)&&timeRE.test(timeUntil))
    ?timeFrom+'–'+timeUntil+' Uhr'
    :(days.length>1 && !uniform?'wechselnde Uhrzeiten':timeRE.test(from)?from+' Uhr':'Uhrzeit folgt');
  const dateRange=start===end?dateLabel(start):dateLabel(start)+'–'+dateLabel(end);
  const dayRange=start===end?dayLabel(start):dayLabel(start)+'–'+dayLabel(end);
  const title=String(ev?.titel||ev?.title||'').trim();
  const location=String(ev?.raumName||ev?.ort||ev?.location||'').trim();
  const cancelled=!!(ev?.cancel?.enabled||ev?.cancelled||ev?.entfaellt);
  const cancelledDays=days.filter(d=>d?.status?.cancel?.enabled||d?.cancelled||d?.entfaellt);
  const delayed=!!(ev?.delay?.start?.date||ev?.delay?.start?.time||ev?.delay?.end?.date||ev?.delay?.end?.time);
  const status=cancelled?'ENTFÄLLT':cancelledDays.length?'Einzelne Tage entfallen':delayed?'Zeitänderung':'';
  const values={titel:title,datum:dateRange,datum_von:dateLabel(start),datum_bis:dateLabel(end),
    wochentage:dayRange,uhrzeit:range,beginn:timeRE.test(from)?from:'',ende:timeRE.test(until)?until:'',ort:location,status};
  const formats={
    title:title, date:dateRange, time:range, weekdays:dayRange,
    date_time:dateRange+' · '+range,
    weekday_time:dayRange+' '+range,
    weekday_date:dayRange+' · '+dateRange,
    weekday_date_time:dayRange+' · '+dateRange+' · '+range,
    time_title:range+' · '+title,
    date_time_title:dateRange+' · '+range+' · '+title,
    title_time:title+' · '+range,
    location:location,
    custom:String(cfg.customText||'').slice(0,500).replace(/\{(titel|datum|datum_von|datum_bis|wochentage|uhrzeit|beginn|ende|ort|status)\}/gi,
      (_,key)=>values[String(key).toLowerCase()]||'')
  };
  let result=String(formats[mode]??'').replace(/\s*·\s*·\s*/g,' · ').trim().replace(/^[ ·]+|[ ·]+$/g,'');
  if(cfg.showStatus===true && status && !result.includes(status))result+=(result?' · ':'')+status;
  return result.slice(0,800);
}

function getEventInfoTextsForTarget(ev, target){
  if(!ev || typeof ev !== "object") return [];

  const targetKey = String(target || "").trim().toLowerCase();
  if(targetKey === "saal" && !isInfoTargetSaal(ev)) return [];

  const listByTarget =
    (ev.infotexteByTarget && typeof ev.infotexteByTarget === "object" ? ev.infotexteByTarget : null) ||
    (ev.infoTextsByTarget && typeof ev.infoTextsByTarget === "object" ? ev.infoTextsByTarget : null) ||
    {};

  let rawList = normalizeEventInfoTextArray(
    listByTarget[targetKey] ?? listByTarget[targetKey.charAt(0).toUpperCase() + targetKey.slice(1)]
  );

  if(!rawList.length){
    rawList = normalizeEventInfoTextArray(ev.infotexte ?? ev.infoTexts);

    if(!rawList.length){
      rawList = normalizeEventInfoTextArray(ev.infotext ?? ev.infoText);
    }

    const byTarget =
      (ev.infotextByTarget && typeof ev.infotextByTarget === "object" ? ev.infotextByTarget : null) ||
      (ev.infoTextByTarget && typeof ev.infoTextByTarget === "object" ? ev.infoTextByTarget : null) ||
      {};

    const legacyDirect = targetKey === "saal"
      ? (ev.infotextSaal ?? ev.infoTextSaal)
      : undefined;

    const override = String(
      byTarget[targetKey] ??
      byTarget[targetKey.charAt(0).toUpperCase() + targetKey.slice(1)] ??
      legacyDirect ??
      ""
    ).trim();

    if(override){
      if(rawList.length) rawList[0] = override;
      else rawList.push(override);
    }
  }

  const seen = new Set();

  return rawList
    .map(stripHtmlToText)
    .filter(Boolean)
    .filter(text => {
      const key = text.normalize("NFKC").toLocaleLowerCase("de-DE");
      if(seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, EVENT_INFOTEXT_MAX);
}

function normalizeGermanReason(value){
  if(typeof value !== "string") return "";

  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function firstGermanReason(...values){
  for(const value of values){
    const text = normalizeGermanReason(value);
    if(text) return text;
  }

  return "";
}

function normalizeReasonKey(value){
  return normalizeGermanReason(value)
    .normalize("NFKC")
    .toLocaleLowerCase("de-DE");
}

// v208: Dieselbe Status-Priorität wie im Infobildschirm.
// Bei cancel.enabled=false darf ein altes cancel.active=true nicht erneut
// einen Entfall auslösen. Echte Absagen und alte Datensätze bleiben unterstützt.
function isCancelledEvent(ev){
  if(!ev || typeof ev !== "object") return false;
  const statusIsCancel = value => {
    if(typeof value !== "string") return false;
    return /^(?:entf(?:a|ä|ae)llt|entfallen|abgesagt|ausgefallen|cancelled|canceled|cancel|ausfall|findet[_ -]?nicht[_ -]?statt)$/i.test(value.trim());
  };
  const enabled = value => {
    if(value && typeof value === "object" && !Array.isArray(value)){
      // Eine explizite moderne Kennzeichnung hat Vorrang vor Legacy-Werten.
      return hasFlag(value.enabled ?? value.active ?? value.isActive ?? value.cancelled ?? value.canceled);
    }
    return hasFlag(value);
  };
  return (
    enabled(ev.cancel) ||
    enabled(ev.cancellation) ||
    enabled(ev.absage) ||
    enabled(ev.status?.cancel) ||
    enabled(ev.status?.cancellation) ||
    enabled(ev.cancelled) ||
    enabled(ev.canceled) ||
    enabled(ev.abgesagt) ||
    enabled(ev.entfaellt) ||
    enabled(ev["entfällt"]) ||
    enabled(ev.entfallen) ||
    enabled(ev.ausfall) ||
    enabled(ev.ausgefallen) ||
    enabled(ev.isCancelled) ||
    enabled(ev.is_cancelled) ||
    [ev.status, ev.eventStatus, ev.event_status, ev.terminStatus, ev.termin_status].some(statusIsCancel) ||
    ev.findetStatt === false || ev.findet_statt === false
  );
}

function pad(n, d = 2){
  return String(n).padStart(d, "0");
}

function formatRemainingLabel(minutes){
  const mins = Math.max(0, Math.ceil(Number(minutes) || 0));

  if(mins >= 60){
    const hours = Math.floor(mins / 60);
    const rest = mins % 60;

    if(rest === 0){
      return `noch ${hours} Std.`;
    }

    return `noch ${hours} Std. ${pad(rest)} Min.`;
  }

  return `noch ${pad(mins)} Min.`;
}

const weekdaysFull = [
  "Sonntag",
  "Montag",
  "Dienstag",
  "Mittwoch",
  "Donnerstag",
  "Freitag",
  "Samstag"
];

const weekdaysShort = [
  "So.",
  "Mo.",
  "Di.",
  "Mi.",
  "Do.",
  "Fr.",
  "Sa."
];

function normTitleKey(evOrStr){
  const s = typeof evOrStr === "string" ? evOrStr : (evOrStr?.titel || "");
  return s.toString().normalize("NFKC").trim().toLowerCase();
}


//////////////////////////////
// 0a) Abendmahl-Icon
//////////////////////////////

const ICON_ABENDMAHL = "wine_bar";

function valueMeansYes(v){
  if(v === true) return true;
  if(typeof v === "number") return v > 0;

  const s = String(v ?? "").trim().toLowerCase();

  return ["1", "x", "true", "ja", "yes", "on"].includes(s);
}

function valueIsUseful(v){
  if(v === true) return true;
  if(typeof v === "number") return v > 0;

  const s = String(v ?? "").trim().toLowerCase();

  if(!s) return false;

  return ![
    "-",
    "–",
    "nein",
    "false",
    "0",
    "aus",
    "none",
    "kein",
    "keins",
    "nicht",
    "null",
    "undefined"
  ].includes(s);
}

function normalizeAbendmahlKey(v){
  return String(v || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]/g, "");
}

function getAbendmahlObject(ev){
  if(!ev || typeof ev !== "object") return null;

  const direct = ev.abendmahl ?? ev.Abendmahl;

  if(direct && typeof direct === "object" && !Array.isArray(direct)){
    return direct;
  }

  return null;
}

function getAbendmahlConfig(ev){
  if(!ev || typeof ev !== "object") return null;

  const a = getAbendmahlObject(ev);

  if(a){
    const cfg = {
      enabled: valueMeansYes(a.enabled ?? a.aktiv ?? a.active ?? a.checked ?? a.ja),
      rhythmus: String(a.rhythmus ?? a.rhythm ?? a.repeat ?? "").trim().toLowerCase(),
      monatlich_wochentag: String(
        a.monatlich_wochentag ??
        a.monatlichWochentag ??
        a.monatlichWochentagOrdinal ??
        a.monthlyWeekdayOrdinal ??
        a.monatlich ??
        ""
      ).trim().toLowerCase(),
      intervall_zahl: String(
        a.intervall_zahl ??
        a.intervallZahl ??
        a.customIntervalNum ??
        a.intervalNum ??
        ""
      ).trim(),
      intervall_einheit: String(
        a.intervall_einheit ??
        a.intervallEinheit ??
        a.customIntervalUnit ??
        a.intervalUnit ??
        ""
      ).trim().toLowerCase(),
      beenden_ab: String(
        a.beenden_ab ??
        a.beendenAb ??
        a.endDate ??
        a.end_datum ??
        ""
      ).trim(),
      entfaellt: valueMeansYes(
        a.entfaellt ??
        a["entfällt"] ??
        a.faellt_aus ??
        a["fällt_aus"] ??
        a.faelltAus ??
        a["fälltAus"] ??
        a.cancelled ??
        a.canceled ??
        a.ausfall
      ),
      verschoben: valueMeansYes(a.verschoben ?? a.postponed),
      verschoben_auf: String(a.verschoben_auf ?? a.verschobenAuf ?? a.postponedTo ?? "").trim(),
      nachgeholt: valueMeansYes(a.nachgeholt ?? a.makeup),
      nachgeholt_von: String(a.nachgeholt_von ?? a.nachgeholtVon ?? a.makeupFrom ?? "").trim()
    };

    return cfg.enabled ? cfg : null;
  }

  const flatEnabled =
    valueMeansYes(ev.abendmahl) ||
    valueMeansYes(ev.Abendmahl) ||
    valueIsUseful(ev.abendmahlRhythmus) ||
    valueIsUseful(ev["Abendmahl-Rhythmus"]) ||
    valueIsUseful(ev.abendmahlMonatlich) ||
    valueIsUseful(ev["Abendmahl monatlich"]) ||
    valueIsUseful(ev.abendmahlBenutzerdefiniert) ||
    valueIsUseful(ev["Abendmahl benutzerdefiniert"]);

  if(!flatEnabled) return null;

  const flatEntfaellt =
    valueMeansYes(ev.abendmahlEntfaellt) ||
    valueMeansYes(ev["abendmahlEntfällt"]);

  return {
    enabled: true,
    rhythmus: String(
      ev.abendmahlRhythmus ||
      ev["Abendmahl-Rhythmus"] ||
      ev.abendmahlMonatlich ||
      ev["Abendmahl monatlich"] ||
      "einmalig"
    ).trim().toLowerCase(),
    monatlich_wochentag: String(
      ev.abendmahlMonatlich ||
      ev["Abendmahl monatlich"] ||
      ""
    ).trim().toLowerCase(),
    intervall_zahl: String(ev.abendmahlIntervallZahl || "").trim(),
    intervall_einheit: String(ev.abendmahlIntervallEinheit || "").trim().toLowerCase(),
    beenden_ab: String(
      ev.abendmahlEndetAb ||
      ev["Abendmahl endet ab"] ||
      ""
    ).trim(),
    entfaellt: flatEntfaellt,
    verschoben: false,
    verschoben_auf: "",
    nachgeholt: false,
    nachgeholt_von: ""
  };
}

function getAbendmahlDateOnly(ev){
  if(!ev) return null;

  let rawDate = "";
  let rawTime = "00:00";

  if(typeof getEventStartDateStr === "function"){
    rawDate = getEventStartDateStr(ev);
  }else{
    rawDate = String(
      ev.Verspaetungsanfangsdatum ||
      ev.verspaetungsanfangsdatum ||
      ev.start_datum ||
      ev.startDatum ||
      ev.startDate ||
      ev.date ||
      ev.datum ||
      ""
    ).trim();
  }

  if(typeof getEventStartTimeStr === "function"){
    rawTime = getEventStartTimeStr(ev);
  }else{
    rawTime = String(
      ev.start_uhrzeit ||
      ev.startUhrzeit ||
      ev.startTime ||
      "00:00"
    ).trim();
  }

  const d = typeof toLocalDate === "function"
    ? toLocalDate(rawDate, rawTime || "00:00")
    : new Date(`${rawDate}T${rawTime || "00:00"}:00`);

  if(!d || isNaN(+d)) return null;

  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

function ymdFromDate(d){
  if(!d || isNaN(+d)) return "";

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function parseAbendmahlDate(value){
  const s = String(value || "").trim();
  if(!s) return null;

  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if(m) return new Date(+m[1], +m[2] - 1, +m[3], 0, 0, 0, 0);

  m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if(m) return new Date(+m[3], +m[2] - 1, +m[1], 0, 0, 0, 0);

  const d = new Date(s);
  if(isNaN(+d)) return null;

  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

function sameAbendmahlDate(a, b){
  return !!a && !!b && ymdFromDate(a) === ymdFromDate(b);
}

function diffDays(a, b){
  const A = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const B = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((A - B) / 86400000);
}

function monthDiff(a, b){
  return (a.getFullYear() - b.getFullYear()) * 12 + (a.getMonth() - b.getMonth());
}

function weekdayOrdinalInMonth(d){
  let count = 0;
  const cur = new Date(d.getFullYear(), d.getMonth(), 1);

  while(cur <= d){
    if(cur.getDay() === d.getDay()) count++;
    cur.setDate(cur.getDate() + 1);
  }

  return count;
}

function isLastSameWeekdayInMonth(d){
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7);
  return next.getMonth() !== d.getMonth();
}

function normalizeMonthlyOrdinal(value, fallbackDate){
  const v = normalizeAbendmahlKey(value);

  if(["erster", "erste", "1", "1ter", "erst"].includes(v)) return "erster";
  if(["zweiter", "zweite", "2", "2ter"].includes(v)) return "zweiter";
  if(["dritter", "dritte", "3", "3ter"].includes(v)) return "dritter";
  if(["vierter", "vierte", "4", "4ter"].includes(v)) return "vierter";
  if(["fuenfter", "funfter", "fuenfte", "funfte", "5", "5ter"].includes(v)) return "fuenfter";
  if(["letzter", "letzte", "last"].includes(v)) return "letzter";

  const n = weekdayOrdinalInMonth(fallbackDate);
  return ["", "erster", "zweiter", "dritter", "vierter", "fuenfter"][n] || "letzter";
}

function matchesMonthlyWeekdayRule(date, baseDate, ordinalRaw){
  if(!date || !baseDate) return false;
  if(date.getDay() !== baseDate.getDay()) return false;

  const ordinal = normalizeMonthlyOrdinal(ordinalRaw, baseDate);

  if(ordinal === "letzter") return isLastSameWeekdayInMonth(date);

  const wanted = {
    erster: 1,
    zweiter: 2,
    dritter: 3,
    vierter: 4,
    fuenfter: 5
  }[ordinal];

  return weekdayOrdinalInMonth(date) === wanted;
}

function getAbendmahlGroupCandidates(ev){
  const list = Array.isArray(eventsData) ? eventsData : [];
  const gid = String(ev?.groupID || ev?.groupId || "").trim().toLowerCase();
  const title = normTitleKey(ev);

  return list.filter(other => {
    if(!other || typeof other !== "object") return false;
    if(isTrashed(other) || !isVisibleForScreen(other)) return false;
    if(!getAbendmahlConfig(other)) return false;

    const ogid = String(other.groupID || other.groupId || "").trim().toLowerCase();

    if(gid && ogid && gid === ogid) return true;
    return !!title && normTitleKey(other) === title;
  });
}

function getAbendmahlBaseEvent(ev){
  const candidates = getAbendmahlGroupCandidates(ev);

  if(!candidates.length) return ev;

  return candidates
    .slice()
    .sort((a, b) => {
      const da = getAbendmahlDateOnly(a);
      const db = getAbendmahlDateOnly(b);
      return (da ? +da : Infinity) - (db ? +db : Infinity);
    })[0] || ev;
}

function eventHasAbendmahlOnOwnDate(ev){
  const cfg = getAbendmahlConfig(ev);
  if(!cfg || cfg.entfaellt) return false;

  const eventDate = getAbendmahlDateOnly(ev);
  if(!eventDate) return false;

  const endDate = parseAbendmahlDate(cfg.beenden_ab);
  if(endDate && eventDate >= endDate) return false;

  const baseEvent = getAbendmahlBaseEvent(ev);
  const baseDate = getAbendmahlDateOnly(baseEvent) || eventDate;

  const rhythmus = normalizeAbendmahlKey(cfg.rhythmus || "einmalig");

  if(!rhythmus || rhythmus === "einmalig" || rhythmus === "nurdiesertermin"){
    return sameAbendmahlDate(eventDate, baseDate);
  }

  if(rhythmus === "jedeveranstaltung" || rhythmus === "immer" || rhythmus === "jede"){
    return eventDate >= baseDate;
  }

  if(rhythmus === "monatlich"){
    return eventDate >= baseDate &&
      matchesMonthlyWeekdayRule(
        eventDate,
        baseDate,
        cfg.monatlich_wochentag
      );
  }

  if(rhythmus === "quartal" || rhythmus === "quartalsweise"){
    const md = monthDiff(eventDate, baseDate);
    return eventDate >= baseDate &&
      md >= 0 &&
      md % 3 === 0 &&
      matchesMonthlyWeekdayRule(
        eventDate,
        baseDate,
        cfg.monatlich_wochentag || normalizeMonthlyOrdinal("", baseDate)
      );
  }

  if(rhythmus === "halbjaehrlich" || rhythmus === "halbjahrlich"){
    const md = monthDiff(eventDate, baseDate);
    return eventDate >= baseDate &&
      md >= 0 &&
      md % 6 === 0 &&
      matchesMonthlyWeekdayRule(
        eventDate,
        baseDate,
        cfg.monatlich_wochentag || normalizeMonthlyOrdinal("", baseDate)
      );
  }

  if(rhythmus === "jaehrlich" || rhythmus === "jahrlich"){
    const md = monthDiff(eventDate, baseDate);
    return eventDate >= baseDate &&
      md >= 0 &&
      md % 12 === 0 &&
      matchesMonthlyWeekdayRule(
        eventDate,
        baseDate,
        cfg.monatlich_wochentag || normalizeMonthlyOrdinal("", baseDate)
      );
  }

  if(rhythmus === "benutzerdefiniert"){
    const n = Math.max(
      1,
      Number.parseInt(cfg.intervall_zahl || "1", 10) || 1
    );

    const unit = normalizeAbendmahlKey(
      cfg.intervall_einheit || "wochen"
    );

    if(eventDate < baseDate) return false;

    if(unit.startsWith("tag")){
      return diffDays(eventDate, baseDate) % n === 0;
    }

    if(unit.startsWith("woch")){
      return diffDays(eventDate, baseDate) % (7 * n) === 0;
    }

    if(unit.startsWith("monat")){
      const md = monthDiff(eventDate, baseDate);
      return md >= 0 &&
        md % n === 0 &&
        matchesMonthlyWeekdayRule(
          eventDate,
          baseDate,
          cfg.monatlich_wochentag || normalizeMonthlyOrdinal("", baseDate)
        );
    }

    if(unit.startsWith("jahr")){
      const md = monthDiff(eventDate, baseDate);
      return md >= 0 &&
        md % (12 * n) === 0 &&
        matchesMonthlyWeekdayRule(
          eventDate,
          baseDate,
          cfg.monatlich_wochentag || normalizeMonthlyOrdinal("", baseDate)
        );
    }
  }

  return false;
}

function isAbendmahlNachholtermin(ev){
  if(!ev || typeof ev !== "object") return false;

  const cfg = getAbendmahlConfig(ev);
  const a = getAbendmahlObject(ev) || {};

  return !!(
    cfg?.nachgeholt ||
    valueMeansYes(a.nachgeholt ?? a.makeup) ||
    valueIsUseful(cfg?.nachgeholt_von) ||
    valueIsUseful(a.nachgeholt_von ?? a.nachgeholtVon ?? a.makeupFrom) ||
    valueIsUseful(ev.abendmahlNachgeholtVon ?? ev.abendmahlNachgeholt_von)
  );
}

function hasAbendmahl(ev){
  const cfg = getAbendmahlConfig(ev);

  // Ein ausdrücklich angelegter Nachholtermin gehört unabhängig vom
  // ursprünglichen Rhythmus (z. B. 1. Sonntag -> 2. Sonntag) zum Abendmahl.
  if(cfg?.entfaellt) return false;
  if(isAbendmahlNachholtermin(ev)) return true;

  return eventHasAbendmahlOnOwnDate(ev);
}

function materialIconHTML(iconName, className, title){
  return `<span class="material-symbols-outlined ${escapeHTML(className || "")}" title="${escapeHTML(title || "")}" aria-hidden="true">${escapeHTML(iconName)}</span>`;
}

function abendmahlIconHTML(ev){
  const cfg = getAbendmahlConfig(ev);
  if(!cfg) return "";

  if(cfg.entfaellt){
    return materialIconHTML(
      ICON_ABENDMAHL,
      "abendmahl-mi abendmahl-mi--entfaellt",
      cfg.verschoben ? "Abendmahl fällt aus – wird nachgeholt" : "Abendmahl fällt aus"
    );
  }

  if(!hasAbendmahl(ev)) return "";

  return materialIconHTML(
    ICON_ABENDMAHL,
    "abendmahl-mi",
    cfg.nachgeholt ? "Abendmahl – Nachholtermin" : "Abendmahl"
  );
}


//////////////////////////////
// 0b) Veranstaltungs-Sichtbarkeit
//////////////////////////////

function isPrivateVisibility(ev){
  const v =
    ev?.sichtbar ?? ev?.Sichtbar ??
    ev?.visibility ?? ev?.Visibility ??
    ev?.visible ?? ev?.Visible;

  if(v == null) return false;

  if(typeof v === "boolean") return v === false;
  if(typeof v === "number") return v === 0;

  const s = String(v).trim().toLowerCase();

  return (
    s === "privat" ||
    s === "private" ||
    s === "hidden" ||
    s === "versteckt" ||
    s === "nicht öffentlich" ||
    s === "nichtöffentlich" ||
    s === "nicht oeffentlich" ||
    s === "nichtoeffentlich" ||
    s === "nicht_oeffentlich" ||
    s === "nicht-oeffentlich" ||
    s === "false" ||
    s === "0" ||
    s === "nein" ||
    s === "no" ||
    s === "aus" ||
    s === "off"
  );
}

function isVisibleForScreen(ev){
  return !isPrivateVisibility(ev);
}


// 0c) Meldungsbanner – only on the "Veranstaltungen" slide (GottesdienstRegie option banner:true)
//////////////////////////////
// 0c) Meldungsfilter / Saalscreen-Banner
//////////////////////////////

function parseMessageDate(value, mode = "start"){
  const raw = String(value || "").trim();

  if(!raw) return null;

  if(raw === "Bis auf Weiteres"){
    return mode === "end" ? new Date(8640000000000000) : null;
  }

  if(/^\d{4}-\d{2}-\d{2}$/.test(raw)){
    return new Date(
      `${raw}T${mode === "end" ? "23:59:59" : "00:00:00"}`
    );
  }

  return new Date(raw);
}

function isNowInMessageValidity(message, now = new Date()){
  const start = parseMessageDate(message.giltAb, "start");
  const end = parseMessageDate(message.giltBis, "end");

  if(start && !isNaN(start) && now < start) return false;
  if(end && !isNaN(end) && now > end) return false;

  return true;
}

function bannerUsesShowFrom(message){
  return !!(
    message.bannerUseShowFrom ||
    message.bannerUseZeigenAb ||
    message.zeigenAbChannels?.meldungsscreenBanner
  );
}

function isBannerShowFromReached(message, now = new Date()){
  if(!bannerUsesShowFrom(message)) return true;

  const showFrom = parseMessageDate(message.showFrom, "start");

  if(!showFrom || isNaN(showFrom)) return true;

  return now >= showFrom;
}

function isPublicStatus(message){
  const status = String(message.status || "").trim().toLowerCase();

  return (
    status === "öffentlich" ||
    status === "öffentlich" ||
    status === "oeffentlich" ||
    status === "public"
  );
}

function isMessageTrashed(message){
  if(!message) return false;

  return (
    message.trash === true ||
    message.papierkorb === true ||
    message.Papierkorb === true ||
    message.deleted === true ||
    message.geloescht === true ||
    message["gelöscht"] === true
  );
}

// v202: Erlaubte Iconify-Icons aus Meldungen in Saalscreen-Bannern anzeigen.
function pgbSafeIconifyBannerUrlV202(src){
  const value=String(src||"").trim();
  return /^https:\/\/api\.iconify\.design\/[a-z0-9-]{1,55}\/[a-z0-9-]{1,100}\.svg\?height=24$/.test(value)
    ? value : "";
}

function pgbBannerRichInlineV202(raw){
  const tpl=document.createElement("template");
  tpl.innerHTML=String(raw||"");
  const blocked=new Set(["SCRIPT","STYLE","IFRAME","OBJECT","EMBED","SVG","MATH","TEMPLATE","FORM","META","LINK"]);
  const parts=[];
  function visit(node){
    if(node.nodeType===3){parts.push(escapeHtml(node.textContent||""));return;}
    if(node.nodeType!==1)return;
    const tag=node.tagName;
    if(blocked.has(tag))return;
    if(tag==="IMG"){
      const url=pgbSafeIconifyBannerUrlV202(node.getAttribute("src"));
      if(url)parts.push(`<img class="pgb-banner-icon" src="${escapeHtml(url)}" width="24" height="24" alt="Icon" referrerpolicy="no-referrer">`);
      return;
    }
    if(tag==="BR" || ["P","DIV","LI"].includes(tag))parts.push(" ");
    Array.from(node.childNodes).forEach(visit);
    if(["P","DIV","LI"].includes(tag))parts.push(" ");
  }
  Array.from(tpl.content.childNodes).forEach(visit);
  return parts.join("").replace(/[ \t\r\n]{2,}/g," ").trim();
}

function pgbMeldungBannerHtmlV202(message){
  if(!message || typeof message!=="object")return "";
  const title=stripHtmlToText(message.titel || message.title || "");
  const rawDesc=String(message.beschreibung || message.descriptionHtml || message.description || "");
  const desc=pgbBannerRichInlineV202(rawDesc);
  const mode=String(message.bannerTextMode||"").trim().toLowerCase().replace(/[\s-]+/g,"_");
  const saved=String(message.textBanner||"");
  const manual=String(message.textBannerManual||"");
  if(["title","titel","only_title","nur_titel","ohne_beschreibung"].includes(mode))return escapeHtml(title);
  if(["title_description","titel_beschreibung","mit_beschreibung","title_and_description"].includes(mode))
    return title ? escapeHtml(title)+(desc ? " – "+desc : "") : desc;
  if(["description","beschreibung","only_description","nur_beschreibung"].includes(mode))return desc || escapeHtml(title);
  if(["manual","manuell"].includes(mode))return pgbBannerRichInlineV202(manual||saved||title);
  if(manual)return pgbBannerRichInlineV202(manual);
  if(saved){
    // Falls ein alter automatisch gespeicherter Bannertext der Beschreibung entspricht,
    // die Icons aus der originalen Rich-Text-Beschreibung verwenden.
    return stripHtmlToText(saved)===stripHtmlToText(rawDesc) && desc
      ? desc : pgbBannerRichInlineV202(saved);
  }
  return desc || escapeHtml(title);
}

function pgbEnsureBannerIconStylesV202(){
  if(document.getElementById("pgb-banner-icon-styles-v202"))return;
  const style=document.createElement("style");
  style.id="pgb-banner-icon-styles-v202";
  style.textContent=`
    .meldung-banner-message__content img.pgb-banner-icon{
      width:1.15em!important;height:1.15em!important;display:inline-block!important;
      vertical-align:-.2em!important;margin:0 .1em!important;
      object-fit:contain!important;max-width:none!important;
    }
  `;
  document.head.appendChild(style);
}

/* v200: Jede Meldung bestimmt ihre Banner-Inhalte selbst. */
function getMeldungBannerText(message){
  if(!message || typeof message !== "object") return "";
  const title = stripHtmlToText(message.titel || "");
  const description = stripHtmlToText(message.beschreibung || "");
  const mode = String(message.bannerTextMode || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  const saved = stripHtmlToText(message.textBanner || "");
  const manual = stripHtmlToText(message.textBannerManual || "");

  // Explizite Auswahl hat Vorrang vor alten, bereits gespeicherten Bannertexten.
  // Eine andere Meldung kann gleichzeitig eine andere Auswahl nutzen.
  if(["title", "titel", "only_title", "nur_titel", "ohne_beschreibung"].includes(mode)){
    return title;
  }
  if(["title_description", "titel_beschreibung", "mit_beschreibung", "title_and_description"].includes(mode)){
    if(!title) return description;
    return description ? title + " – " + description : title;
  }
  if(["description", "beschreibung", "only_description", "nur_beschreibung"].includes(mode)){
    return description || title;
  }
  if(["manual", "manuell"].includes(mode)){
    return manual || saved || title;
  }

  // Abwärtskompatibilität für Meldungen ohne gespeicherten Modus.
  if(manual) return manual;
  if(saved) return saved;
  return description || title;
}

function shouldShowOnMeldungBanner(message, now = new Date()){
  if(!message) return false;

  if(IS_SAALSCREEN && !screenAnnouncementsEnabled) return false;
  if(isMessageTrashed(message)) return false;
  if(!isPublicStatus(message)) return false;
  if(!hasFlag(message.showMeldungBanner)) return false;
  if(!isNowInMessageValidity(message, now)) return false;
  if(!isBannerShowFromReached(message, now)) return false;

  return getMeldungBannerText(message).length > 0;
}

function getSortedBannerMessages(messages){
  const now = new Date();

  return messages
    .filter(message => shouldShowOnMeldungBanner(message, now))
    .sort((a, b) => {
      const prioA = Number(a.priority || 0);
      const prioB = Number(b.priority || 0);

      if(prioA !== prioB) return prioB - prioA;

      const startA = parseMessageDate(a.giltAb, "start")?.getTime() || 0;
      const startB = parseMessageDate(b.giltAb, "start")?.getTime() || 0;

      return startB - startA;
    });
}

function ensureMeldungBannerMarqueeStyles(){
  let style = document.getElementById("meldung-banner-marquee-js-style");

  if(!style){
    style = document.createElement("style");
    style.id = "meldung-banner-marquee-js-style";
    document.head.appendChild(style);
  }

  style.textContent = `
    .meldung-banner-footer.is-marquee .meldung-banner-footer__text{
      overflow:hidden !important;
      text-overflow:clip !important;
      display:flex !important;
      align-items:center !important;
    }

    .meldung-banner-footer.is-marquee .meldung-banner-footer__text > .meldung-banner-marquee-track{
      display:inline-flex !important;
      align-items:center !important;
      width:max-content !important;
      max-width:none !important;
      margin-left:50% !important;
      padding-left:0 !important;
      white-space:nowrap !important;
      will-change:transform;
      animation:meldungBannerLoopStable var(--meldung-banner-duration, 90s) linear infinite !important;
      line-height:1.08 !important;
      padding-top:0 !important;
      padding-bottom:0 !important;
    }

    .meldung-banner-marquee-item{
      flex:0 0 auto;
      display:inline-flex;
      align-items:center;
      white-space:nowrap;
      line-height:1.08 !important;
      padding-top:0 !important;
      padding-bottom:0 !important;
    }

    .meldung-banner-marquee-gap{
      flex:0 0 auto;
      width:var(--meldung-banner-gap, 14rem);
    }
    /* Übergang zum nächsten Durchlauf: Pause gleichmäßig vor/nach dem Punkt. */
    .meldung-banner-marquee-gap--half{
      width:var(--meldung-banner-half-gap, 7rem);
    }

    .meldung-banner-message{
      flex:0 0 auto;
      display:inline-flex;
      align-items:center;
      white-space:nowrap;
    }

    /* Nur die Schrift horizontal verdichten, nicht die Zeilenhöhe. */
    .meldung-banner-message__content{
      display:inline-block;
      flex:0 0 auto;
      width:max-content;
      white-space:nowrap;
      transform-origin:left center;
    }

    .meldung-banner-separator{
      flex:0 0 auto;
      display:inline-flex;
      align-items:center;
      margin:0 var(--meldung-banner-separator-gap, 3.5em);
    }

    @keyframes meldungBannerLoopStable{
      from{ transform:translateX(0); }
      to{ transform:translateX(-50%); }
    }
  `;
}

/*
 * v76: Sehr lange Meldungslaufbänder horizontal komprimieren.
 * Für jede Meldung wird die tatsächlich sichtbare Breite reduziert,
 * damit keine unsichtbaren Lücken entstehen. Der Laufband-Track und
 * seine nahtlose Animation bleiben unverändert.
 */
function squeezeMeldungBannerText(textEl, charCount, messageCount){
  const sample = textEl.querySelector(".meldung-banner-marquee-item");
  if(!sample) return;

  const labels = Array.from(sample.querySelectorAll(".meldung-banner-message__content"));
  const separators = Array.from(sample.querySelectorAll(".meldung-banner-separator"));
  if(!labels.length) return;

  // scrollWidth berücksichtigt die untransformierte Textbreite.
  const naturalTextWidth = labels.reduce((sum, el) => sum + el.scrollWidth, 0);
  const separatorsWidth = separators.reduce((sum, el) => sum + el.getBoundingClientRect().width, 0);
  const naturalCycleWidth = naturalTextWidth + separatorsWidth;
  const availableWidth = Math.max(320, textEl.clientWidth);

  // Erst bei größerem Textumfang sichtbar verdichten, maximal um 25 %.
  const amountFactor = 1
    - Math.max(0, Number(charCount) - 130) * 0.00085
    - Math.max(0, Number(messageCount) - 3) * 0.015;
  const widthFactor = naturalCycleWidth > 0
    ? (availableWidth * 1.55) / naturalCycleWidth
    : 1;
  const factor = Math.max(0.75, Math.min(1, amountFactor, widthFactor));

  textEl.querySelectorAll(".meldung-banner-message").forEach(message => {
    const label = message.querySelector(".meldung-banner-message__content");
    if(!label) return;

    // Auch den Platzbedarf reduzieren; scaleX() allein lässt Lücken.
    if(factor < 0.995){
      message.style.width = `${Math.ceil(label.scrollWidth * factor)}px`;
      label.style.transform = `scaleX(${factor.toFixed(3)})`;
    }else{
      message.style.removeProperty("width");
      label.style.removeProperty("transform");
    }
  });
}

let meldungBannerSqueezeResizeBound = false;
function bindMeldungBannerSqueezeResize(){
  if(meldungBannerSqueezeResizeBound) return;
  meldungBannerSqueezeResizeBound = true;

  window.addEventListener("resize", () => {
    for(const [bannerId, textId] of [["meldung-banner-footer","meldung-banner-footer-text"],["meldung-banner-extra","meldung-banner-extra-text"]]){
      const banner = document.getElementById(bannerId);
      const textEl = document.getElementById(textId);
      if(!banner?.classList.contains("is-marquee") || !textEl) continue;
      squeezeMeldungBannerText(textEl, Number(textEl.dataset.meldungCharCount || 0), Number(textEl.dataset.meldungCount || 0));
    }
  });
}

function renderMeldungBanner(messages, bannerId = "meldung-banner-footer", textId = "meldung-banner-footer-text", extraLine = false){
  const banner = document.getElementById(bannerId);
  const textEl = document.getElementById(textId);

  if(!banner || !textEl) return;

  const list = Array.isArray(messages) ? messages : [];

  const entries=list.map(message=>({
    text:stripHtmlToText(getMeldungBannerText(message)),
    html:pgbMeldungBannerHtmlV202(message)
  })).filter(item=>item.text || /<img\b/i.test(item.html));
  const texts=entries.map(item=>item.text);

  if(!entries.length){
    if(banner.dataset.bannerKey === "__hidden__") return;

    banner.dataset.bannerKey = "__hidden__";
    banner.hidden = true;
    textEl.textContent = "";
    textEl.style.removeProperty("--meldung-banner-duration");
    textEl.style.removeProperty("--meldung-banner-gap");
    textEl.style.removeProperty("--meldung-banner-half-gap");
    textEl.style.removeProperty("--meldung-banner-separator-gap");
    delete textEl.dataset.meldungCharCount;
    delete textEl.dataset.meldungCount;
    banner.classList.remove("is-marquee");
    return;
  }

  banner.hidden = false;

  pgbEnsureBannerIconStylesV202();
  const plainText = texts.join("    ++    ");

  const messagesHTML = entries
    .map(item =>
      `<span class="meldung-banner-message"><span class="meldung-banner-message__content">${item.html}</span></span>`
    )
    .join(
      '<span class="meldung-banner-separator" aria-hidden="true">++</span>'
    );
  /* GottesdienstRegie: the extra line also runs for several messages; a single short one stays static. */
  const useMarquee = plainText.length > 70 || (extraLine && entries.length > 1);

  const durationSeconds = Math.min(
    160,
    Math.max(80, Math.ceil(plainText.length / 1.25))
  );

  const gap = "14rem";
  const halfGap = "7rem";
  const separatorGap = plainText.length > 220 ? "2.3em" : "3.5em";

  textEl.style.setProperty(
    "--meldung-banner-separator-gap",
    separatorGap
  );

  const bannerKey = JSON.stringify({
    text: plainText,
    richHtml: entries.map(item=>item.html),
    marquee: useMarquee,
    duration: durationSeconds,
    gap,
    separatorGap
  });

  if(banner.dataset.bannerKey === bannerKey) return;

  banner.dataset.bannerKey = bannerKey;
  banner.classList.toggle("is-marquee", useMarquee);

  if(useMarquee){
    ensureMeldungBannerMarqueeStyles();
    bindMeldungBannerSqueezeResize();
    textEl.dataset.meldungCharCount = String(plainText.length);
    textEl.dataset.meldungCount = String(texts.length);

    textEl.style.setProperty(
      "--meldung-banner-duration",
      `${durationSeconds}s`
    );
    textEl.style.setProperty("--meldung-banner-gap", gap);
    textEl.style.setProperty("--meldung-banner-half-gap", halfGap);

    const oneItem = `
      <span class="meldung-banner-marquee-item">${messagesHTML}</span>
      <span class="meldung-banner-marquee-gap meldung-banner-marquee-gap--half" aria-hidden="true"></span>
      <span class="meldung-banner-separator" aria-hidden="true">++</span>
      <span class="meldung-banner-marquee-gap meldung-banner-marquee-gap--half" aria-hidden="true"></span>
    `;

    textEl.innerHTML = `
      <span class="meldung-banner-marquee-track">
        ${oneItem}
        ${oneItem}
        ${oneItem}
        ${oneItem}
      </span>
    `;

    // Die Komprimierung wird anhand der realen Schriftbreite berechnet.
    const applySqueeze = () => {
      if(banner.dataset.bannerKey !== bannerKey) return;
      squeezeMeldungBannerText(textEl, plainText.length, texts.length);
    };
    applySqueeze();
    if(document.fonts?.ready) document.fonts.ready.then(applySqueeze);
  }else{
    textEl.style.removeProperty("--meldung-banner-duration");
    textEl.style.removeProperty("--meldung-banner-gap");

    textEl.innerHTML = messagesHTML;
  }
}

let allMeldungenForBanner = [];

/* GottesdienstRegie: two lines. Messages with bannerExtraLine:true appear only in the extra line above the regular
   banner, in the order they were queued (bannerExtraLineQueuedAt, new ones at the end); empty lines are hidden. */
function __queuedAt(message){
  const raw = message?.bannerExtraLineQueuedAt;
  const value = typeof raw === "number" ? raw : Date.parse(String(raw || ""));
  return Number.isFinite(value) ? value : Number.MAX_SAFE_INTEGER;
}
function updateMeldungBanner(){
  if(!__host.banner) return;
  const visible = getSortedBannerMessages(allMeldungenForBanner);
  const extra = visible.filter(message => hasFlag(message.bannerExtraLine))
    .map((message, index) => ({ message, index }))
    .sort((a, b) => (__queuedAt(a.message) - __queuedAt(b.message)) || (a.index - b.index))
    .map(entry => entry.message);
  renderMeldungBanner(visible.filter(message => !hasFlag(message.bannerExtraLine)), "meldung-banner-footer", "meldung-banner-footer-text", false);
  renderMeldungBanner(extra, "meldung-banner-extra", "meldung-banner-extra-text", true);
  __layoutBanners();
}
/* The event table gives up exactly the room the visible message lines need. */
let __bannerSpace = -1;
function __layoutBanners(){
  const footer = document.querySelector(".footer");
  const lines = [...document.querySelectorAll(".meldung-banner-footer")].filter(line => !line.hidden);
  document.body.classList.toggle("footer-banner-active", lines.length > 0);
  const space = lines.length && footer ? Math.ceil(footer.getBoundingClientRect().height) + 8 : 0;
  if(space === __bannerSpace) return;
  __bannerSpace = space;
  if(mainEl){ if(space) mainEl.style.marginBottom = space + "px"; else mainEl.style.removeProperty("margin-bottom"); }
  scheduleRender();
}


//////////////////////////////
// 0e) Robuste Local-Date
//////////////////////////////

function toLocalDate(dateStr, timeStr){
  if(!dateStr) return new Date(NaN);

  const t = (
    timeStr &&
    typeof timeStr === "string"
  ) ? timeStr.trim() : "00:00";

  let ds = String(dateStr).trim();

  if(ds.includes("T")) ds = ds.split("T")[0];

  const m = ds.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);

  if(m){
    const y = +m[1];
    const mo = +m[2];
    const da = +m[3];

    const tm = String(t).match(/^(\d{1,2}):(\d{2})$/);
    const hh = tm ? +tm[1] : 0;
    const mm = tm ? +tm[2] : 0;

    return new Date(y, mo - 1, da, hh, mm, 0, 0);
  }

  try{
    return new Date(`${ds}T${t}:00`);
  }catch{
    return new Date(NaN);
  }
}


//////////////////////////////
// 0f) Datums-/Zeitformatierung
//////////////////////////////

function formatHeaderDateTime(d){
  const wd = weekdaysFull[d.getDay()];
  const day = d.getDate();
  const month = d.getMonth() + 1;
  const yyyy = d.getFullYear();
  const hh = d.getHours();
  const mi = pad(d.getMinutes());

  const colonVisible = d.getSeconds() % 2 === 0;
  const colonStyle = colonVisible ? "" : "visibility:hidden;";

  return `${wd} ${day}.${month}.${yyyy} | ${hh}<span class="clock-colon" style="${colonStyle}">:</span>${mi}`;
}

function formatTableDate(s){
  const d = (s instanceof Date) ? s : new Date(s);
  if(isNaN(d)) return "";

  const wd = weekdaysShort[d.getDay()];
  const dd = pad(d.getDate());
  const mm = pad(d.getMonth() + 1);
  const yyyy = d.getFullYear();

  return `${wd}, ${dd}.${mm}.${yyyy}`;
}

function formatSubdate(s){
  const d = (s instanceof Date) ? s : new Date(s);
  if(isNaN(d)) return "";

  const dd = pad(d.getDate());
  const mm = pad(d.getMonth() + 1);
  const yyyy = d.getFullYear();
  const thisY = new Date().getFullYear();

  return (yyyy > thisY)
    ? `${dd}.${mm}.${yyyy}`
    : `${dd}.${mm}.`;
}

function isSameLocalDay(a, b){
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}


//////////////////////////////
// 0g) Mehrtagestermine
//////////////////////////////

function getDelayObject(ev){
  return (
    ev?.delay &&
    typeof ev.delay === "object" &&
    !Array.isArray(ev.delay)
  ) ? ev.delay : null;
}

// "enabled: false" darf keine gespeicherten Altwerte als aktive Verspätung übernehmen.
function pgbSaalDelayDisabledV206(ev){
  const delay=getDelayObject(ev);
  return !!(delay && (Object.prototype.hasOwnProperty.call(delay,'enabled') ||
    Object.prototype.hasOwnProperty.call(delay,'active')) &&
    !hasFlag(delay.enabled ?? delay.active));
}

function getBaseEventStartDateStr(ev){
  return String(
    ev?.start_datum ||
    ev?.startDatum ||
    ev?.startDate ||
    ev?.date ||
    ""
  ).trim();
}

function getBaseEventStartTimeStr(ev){
  return String(
    ev?.start_uhrzeit ||
    ev?.startUhrzeit ||
    ev?.startZeit ||
    ev?.startTime ||
    "00:00"
  ).trim();
}

function getBaseEventEndDateStr(ev){
  return String(
    ev?.ende_datum ||
    ev?.end_datum ||
    ev?.endDate ||
    ev?.endeDatum ||
    ev?.endDatum ||
    getBaseEventStartDateStr(ev)
  ).trim();
}

function getBaseEventEndTimeStr(ev){
  return String(
    ev?.ende_uhrzeit ||
    ev?.end_uhrzeit ||
    ev?.endeUhrzeit ||
    ev?.endeZeit ||
    ev?.endTime ||
    "23:59"
  ).trim();
}

function getDelayStartDateStr(ev){
  const delay = getDelayObject(ev);
  if(pgbSaalDelayDisabledV206(ev))return "";

  return String(
    ev?.Verspaetungsanfangsdatum ||
    ev?.verspaetungsanfangsdatum ||
    ev?.["Verspätungsanfangsdatum"] ||
    delay?.start?.date ||
    delay?.startDate ||
    ""
  ).trim();
}

function getDelayStartTimeStr(ev){
  const delay = getDelayObject(ev);
  if(pgbSaalDelayDisabledV206(ev))return "";

  return String(
    ev?.Verspaetungsanfangsuhrzeit ||
    ev?.verspaetungsanfangsuhrzeit ||
    ev?.["Verspätungsanfangsuhrzeit"] ||
    delay?.start?.time ||
    delay?.startTime ||
    ""
  ).trim();
}

function getDelayEndDateStr(ev){
  const delay = getDelayObject(ev);
  if(pgbSaalDelayDisabledV206(ev))return "";

  return String(
    ev?.Verspaetungsenddatum ||
    ev?.verspaetungsenddatum ||
    ev?.["Verspätungsenddatum"] ||
    delay?.end?.date ||
    delay?.endDate ||
    ""
  ).trim();
}

function getDelayEndTimeStr(ev){
  const delay = getDelayObject(ev);
  if(pgbSaalDelayDisabledV206(ev))return "";

  return String(
    ev?.Verspaetungsenduhrzeit ||
    ev?.verspaetungsenduhrzeit ||
    ev?.["Verspätungsenduhrzeit"] ||
    delay?.end?.time ||
    delay?.endTime ||
    ""
  ).trim();
}

function getEventStartDateStr(ev){
  return (
    getDelayStartDateStr(ev) ||
    getBaseEventStartDateStr(ev)
  );
}

function getEventStartTimeStr(ev){
  return (
    getDelayStartTimeStr(ev) ||
    getBaseEventStartTimeStr(ev)
  );
}

function getEventEndDateStr(ev){
  const explicit=getDelayEndDateStr(ev);
  if(explicit)return explicit;
  const shiftedStart=getDelayStartDateStr(ev);
  const baseStart=getBaseEventStartDateStr(ev);
  const baseEnd=getBaseEventEndDateStr(ev);
  if(shiftedStart && /^\d{4}-\d{2}-\d{2}$/.test(baseStart) && /^\d{4}-\d{2}-\d{2}$/.test(baseEnd)){
    const a=new Date(baseStart+'T12:00:00Z');
    const b=new Date(baseEnd+'T12:00:00Z');
    const c=new Date(shiftedStart+'T12:00:00Z');
    if(!isNaN(a) && !isNaN(b) && !isNaN(c)){
      c.setUTCDate(c.getUTCDate()+Math.round((b-a)/86400000));
      return c.toISOString().slice(0,10);
    }
  }
  return shiftedStart || baseEnd;
}

function getEventEndTimeStr(ev){
  return (
    getDelayEndTimeStr(ev) ||
    getBaseEventEndTimeStr(ev)
  );
}

function isMultiDayEvent(ev){
  const st = toLocalDate(
    getEventStartDateStr(ev),
    getEventStartTimeStr(ev)
  );

  const en = toLocalDate(
    getEventEndDateStr(ev),
    getEventEndTimeStr(ev)
  );

  if(isNaN(st) || isNaN(en)) return false;

  return !isSameLocalDay(st, en);
}

function formatEventDateCell(ev){
  const st = toLocalDate(
    getEventStartDateStr(ev),
    getEventStartTimeStr(ev)
  );

  const en = toLocalDate(
    getEventEndDateStr(ev),
    getEventEndTimeStr(ev)
  );

  if(isNaN(st)) return "";

  if(isNaN(en) || isSameLocalDay(st, en)){
    return isSameLocalDay(st, new Date())
      ? "Heute"
      : formatTableDate(st);
  }

  const now = new Date();

  const activeToday =
    st.getTime() <= now.getTime() &&
    en.getTime() >= now.getTime();

  if(activeToday){
    return `
      Heute
      <div class="subdates multi-date-range">seit ${formatSubdate(st)} bis ${formatSubdate(en)}</div>
    `;
  }

  return `
    ${formatTableDate(st)}
    <div class="subdates multi-date-range">bis ${formatTableDate(en)}</div>
  `;
}

function formatSubdates(es){
  const dates = (es || [])
    .filter(e => !e.cancelled)
    .map(e => e.date)
    .filter(Boolean);

  if(!dates.length) return "";

  const list = dates
    .slice(0, 3)
    .map(formatSubdate)
    .filter(Boolean);

  if(!list.length) return "";
  if(list.length === 1) return `auch am ${list[0]}`;
  if(list.length === 2) return `auch am ${list[0]} und ${list[1]}`;

  return `auch am ${list[0]}, ${list[1]}, ${list[2]}`;
}


//////////////////////////////
// 0h) Infotarget / deutsche Gründe / Trash
//////////////////////////////

function isInfoTargetSaal(ev){
  if(ev && ev.infoTargets && typeof ev.infoTargets === "object"){
    return !!ev.infoTargets.saal;
  }

  return (
    hasFlag(ev?.["info-target-saal"]) ||
    hasFlag(ev?.info_target_saal) ||
    hasFlag(ev?.infoTargetSaal)
  );
}

function getDelayReason(ev){
  /*
   * Ausschließlich deutsche Felder.
   * Englische Felder und Ansagetexte werden bewusst nicht verwendet.
   */
  return firstGermanReason(
    ev?.delayReasonDe,
    ev?.delay?.reason_de,
    ev?.delayReason,
    ev?.delay?.reason,
    ev?.Verspaetungsgrund,
    ev?.verspaetungsgrund,
    ev?.["Verspätungsgrund"],
    ev?.verschiebungsgrund,
    ev?.delay_reason
  );
}

function getCancelReason(ev){
  /*
   * Ausschließlich deutsche Felder.
   * Englische Felder und Ansagetexte werden bewusst nicht verwendet.
   */
  return firstGermanReason(
    ev?.cancelReasonDe,
    ev?.cancel?.reason_de,
    ev?.cancelReason,
    ev?.cancel?.reason,
    ev?.entfallsgrund,
    ev?.Entfallsgrund,
    ev?.entfallgrund,
    ev?.entfall_grund,
    ev?.absagegrund,
    ev?.Absagegrund,
    ev?.cancel_reason
  );
}

function getRoomChangeReason(ev){
  /*
   * Ausschließlich deutsche Raumwechselgründe.
   * Unterstützt den flachen Firebase-Aufbau und verschachtelte Daten.
   */
  const ersatz =
    ev?.ersatzort &&
    typeof ev.ersatzort === "object" &&
    !Array.isArray(ev.ersatzort)
      ? ev.ersatzort
      : null;

  return firstGermanReason(
    ev?.roomchangeReasonDe,
    ersatz?.reason_de,
    ev?.roomchangeReason,
    ersatz?.reason,
    ev?.roomChangeReasonDe,
    ev?.roomChangeReason,
    ev?.raumwechselgrund,
    ev?.Raumwechselgrund,
    ev?.raumwechsel_grund,
    ev?.ersatzortGrund,
    ev?.ersatzort_grund
  );
}

function getReplacementLocationData(ev){
  const raw = ev?.ersatzort;
  const type = String(
    ev?.ersatzortType ||
    (
      raw &&
      typeof raw === "object"
        ? raw.typ || raw.type
        : ""
    ) ||
    ""
  ).trim().toLowerCase();

  if(raw && typeof raw === "object" && !Array.isArray(raw)){
    const roomId = String(
      raw.raum ||
      raw.room ||
      raw.raumId ||
      raw.roomId ||
      ""
    ).trim();

    const external = String(
      raw.ort ||
      raw.location ||
      raw.adresse ||
      raw.address ||
      raw.name ||
      raw.value ||
      ""
    ).trim();

    if(type === "hybrid"){
      const physicalType = String(
        raw.hybrid_vorort_typ ||
        raw.hybridVorortTyp ||
        raw.hybrid?.vorort_typ ||
        raw.hybrid?.onSiteType ||
        ""
      ).trim().toLowerCase();

      if(physicalType === "raum" && roomId){
        return { type:"hybrid", physicalType:"raum", value:roomId };
      }

      if(physicalType === "ort" && external){
        return { type:"hybrid", physicalType:"ort", value:external };
      }

      if(roomId) return { type:"hybrid", physicalType:"raum", value:roomId };
      if(external) return { type:"hybrid", physicalType:"ort", value:external };

      return { type:"hybrid", physicalType:"", value:"" };
    }

    if(type === "raum"){
      return roomId ? { type:"raum", value:roomId } : null;
    }

    if(type === "online" || type === "digital"){
      return { type:"online", value:"" };
    }

    if(external){
      return { type:type || "ort", value:external };
    }

    return roomId ? { type:"raum", value:roomId } : null;
  }

  const flat = String(raw || ev?.ersatzOrt || "").trim();

  if(type === "online" || type === "digital"){
    return { type:"online", value:"" };
  }

  if(type === "hybrid"){
    return {
      type:"hybrid",
      physicalType:flat && roomsMap?.[flat] ? "raum" : (flat ? "ort" : ""),
      value:flat
    };
  }

  if(!flat) return null;

  return {
    type:type || (roomsMap?.[flat] ? "raum" : "ort"),
    value:flat
  };
}

function buildReasonLineHTML(reason, type){
  const text = normalizeGermanReason(reason);
  if(!text) return "";

  return `
    <div class="event-reason event-reason--${escapeHTML(type || "info")}">
      <span class="event-reason__icon" aria-hidden="true">
        <i class="fas fa-info-circle icon"></i>
      </span>
      <div class="scrollable event-reason__scroll">
        <div class="inner-text">${escapeHTML(text)}</div>
      </div>
    </div>
  `;
}

function buildReasonsHTML(ev){
  const entries = [];

  if(isCancelledEvent(ev)){
    entries.push({
      type: "cancel",
      text: getCancelReason(ev)
    });
  }else{
    if(hasDelayData(ev)){
      entries.push({
        type: "delay",
        text: getDelayReason(ev)
      });
    }

    if(getReplacementLocationData(ev)){
      entries.push({
        type: "roomchange",
        text: getRoomChangeReason(ev)
      });
    }
  }

  const seen = new Set();

  const lines = entries
    .filter(entry => {
      const key = normalizeReasonKey(entry.text);

      if(!key || seen.has(key)){
        return false;
      }

      seen.add(key);
      return true;
    })
    .map(entry =>
      buildReasonLineHTML(
        entry.text,
        entry.type
      )
    )
    .filter(Boolean);

  return lines.length
    ? `<div class="reasons">${lines.join("")}</div>`
    : "";
}

function isTrashed(ev){
  if(!ev) return false;

  if(
    hasFlag(ev.trash) ||
    hasFlag(ev.papierkorb) ||
    hasFlag(ev.Papierkorb) ||
    hasFlag(ev.deleted) ||
    hasFlag(ev.geloescht) ||
    hasFlag(ev["gelöscht"])
  ){
    return true;
  }

  const status = (
    ev.status ||
    ev.state ||
    ev.zustand ||
    ""
  ).toString().trim().toLowerCase();

  return (
    status === "trash" ||
    status === "papierkorb" ||
    status === "deleted" ||
    status === "gelöscht" ||
    status === "geloescht"
  );
}


//////////////////////////////
// 0j) Feiertage NRW
//////////////////////////////

const HOLI_STATE_DEFAULT = "NW";
let holidayToday = null;

function _d2(n){
  return String(n).padStart(2, "0");
}

function _dateKeyFromDate(d){
  return `${d.getFullYear()}-${_d2(d.getMonth() + 1)}-${_d2(d.getDate())}`;
}

async function loadHolidayToday(){
  /* GottesdienstRegie: the holiday of today comes from the app (feiertage/NW/<heute>). */
  const key = _dateKeyFromDate(new Date());
  const val = __host.holiday && __host.holiday.key === key ? __host.holiday : null;
  holidayToday = val && (val.name || val.localName) ? { key, name: val.name || val.localName, ...val } : null;
}


//////////////////////////////
// 1) Global State
//////////////////////////////

window.adsActive = false;

let switchTimer = null;

let marqueeAnimId = null;
let marqueeOffset = 0;
let marqueeLastTs = 0;

let currentPage = 1;
let pageDuration = PAGE_DURATION_SECONDS;
let nextSwitchTs = 0;

const SETTINGS_PATH = window.ADMIN_SETTINGS_PATH || "settings";
const LEGACY_SETTINGS_PATH = "einstellungen";

const SCREEN_KIND = "saal";

const IS_SAALSCREEN = !(
  SCREEN_KIND === "info" ||
  SCREEN_KIND === "infobildschirm" ||
  SCREEN_KIND.includes("info") ||
  SCREEN_KIND.includes("flur")
);

let screenEventsEnabled = true;
let screenMediaEnabled = true;
let screenNewsEnabled = !IS_SAALSCREEN;
let screenAnnouncementsEnabled = true;

let infoEvents = true;
let infoNews = !IS_SAALSCREEN;

let eventsData = [];
let roomsMap = {};
let prevMessages = [];
let fullList = [];
let pages = [];
let totalPages = 1;
let timeElems = [];

const itemsPerPageFallback = 12;

let _prevSettingsJSON = "";
let _prevRoomsJSON = "";
let _prevEventsJSON = "";
let _renderTimer = null;

const RENDER_DEBOUNCE_MS = 200;

let _ad01LoggedForSwitchTs = null;

let _scrollHandles = [];
let _blinkIds = [];

function clearScrollHandles(){
  for(const h of _scrollHandles){
    try{
      if(h.i) clearInterval(h.i);
    }catch{}

    try{
      (h.t || []).forEach(id => clearTimeout(id));
    }catch{}
  }

  _scrollHandles = [];
}

function clearBlinkIntervals(){
  try{
    _blinkIds.forEach(id => clearInterval(id));
  }catch{}

  _blinkIds = [];
}


//////////////////////////////
// 5) DOM-Refs
//////////////////////////////

const dtEl = document.getElementById("date-time");
const eventsBody = document.getElementById("events-body");
const footerRow = document.getElementById("footer-row");
const clip = document.getElementById("messages");
const spinnerRow = document.getElementById("spinner-row");
const mainEl = document.querySelector(".main");
const tableEl = document.querySelector(".events-table");


//////////////////////////////
// 6) Live-Uhr & Zeit-Labels
//////////////////////////////

function __tick(){
  if(window.adsActive) return;

  const now = new Date();

  if(dtEl){
    dtEl.innerHTML = formatHeaderDateTime(now);
  }

  const np = document.getElementById("next-page");

  if(np && nextSwitchTs){
    const msLeft = Math.max(0, nextSwitchTs - Date.now());
    const s = Math.max(0, Math.ceil(msLeft / 1000));

    np.textContent = `Nächste Seite in: ${pad(s)} Sek.`;

    if(
      currentPage === totalPages &&
      msLeft <= 1000 &&
      msLeft > 0 &&
      _ad01LoggedForSwitchTs !== nextSwitchTs
    ){
      _ad01LoggedForSwitchTs = nextSwitchTs;
    }
  }

  const ts = Date.now();

  timeElems.forEach(el => {
    const start = +el.dataset.start;
    const end = +el.dataset.end;
    const ds = start - ts;
    const de = end - ts;

    el.classList.remove("soon", "now", "highlight");
    el.style.color = "";

    if(ds > 0 && ds <= 30 * 60 * 1000){
      const mins = Math.ceil(ds / 60000);
      el.textContent = `in ${String(mins).padStart(2, "0")} Min.`;
      el.classList.add("soon");
      el.style.color = "#699f3e";
      return;
    }

    if(Math.abs(ds) <= 30 * 1000){
      el.textContent = "jetzt";
      el.classList.add("now");
      el.style.color = "#699f3e";
      return;
    }

    if(de > 0 && de <= 4 * 3600 * 1000){
      const minsLeft = Math.ceil(de / 60000);
      el.textContent = formatRemainingLabel(minsLeft);
      el.classList.add("soon");
      el.style.color = "#699f3e";
      return;
    }

    el.textContent = formatTableDate(new Date(start));
  });
}
setInterval(__tick, 500);


//////////////////////////////
// 7) Scroll für lange Einzeiler
//////////////////////////////


function ensureLatestScreenLayoutStyles(){
  if(document.getElementById("screen-layout-v74")) return;

  const style = document.createElement("style");
  style.id = "screen-layout-v74";
  style.textContent = `
    .events-table thead th:nth-child(2),
    .events-table tbody td:nth-child(2){
      padding-right:.28rem!important;
    }

    .events-table thead th:nth-child(3),
    .events-table tbody td:nth-child(3){
      padding-left:.24rem!important;
    }

    .events-table tbody td.event-space-borrow{
      overflow:visible!important;
    }

    .events-table tbody td.event-space-borrow > .scrollable,
    .events-table tbody td.event-space-borrow > .infotext,
    .events-table tbody td.event-space-borrow > .reasons{
      width:var(--event-content-wide-width, calc(100% + var(--event-extra-space, 0px)))!important;
      max-width:var(--event-content-wide-width, calc(100% + var(--event-extra-space, 0px)))!important;
      box-sizing:border-box!important;
    }

    .events-table tbody td.event-space-borrow > .infotext .infotext-scroll,
    .events-table tbody td.event-space-borrow > .reasons .event-reason__scroll{
      width:100%!important;
      max-width:none!important;
      min-width:0!important;
      flex:1 1 auto!important;
    }

    .events-table tbody td.event-space-borrow > .reasons .event-reason{
      width:100%!important;
      max-width:none!important;
    }


    .events-table tbody td.event-space-borrow > .infotext,
    .events-table tbody td.event-space-borrow > .reasons{
      overflow:hidden!important;
    }

    .events-table tbody td.event-space-borrow > .infotext .infotext-scroll{
      width:auto!important;
      max-width:none!important;
      min-width:0!important;
      flex:1 1 0!important;
    }

    .events-table tbody td.event-space-borrow > .reasons .event-reason{
      width:100%!important;
      max-width:100%!important;
    }

    .events-table tbody td.event-space-borrow > .reasons .event-reason__scroll{
      width:auto!important;
      max-width:none!important;
      min-width:0!important;
      flex:1 1 0!important;
    }

    .material-symbols-outlined.abendmahl-mi{
      color:#699f3e!important;
      font-size:1.05em!important;
      margin-left:.30rem!important;
      vertical-align:-.12em!important;
      position:relative;
      overflow:visible;
    }

    .material-symbols-outlined.abendmahl-mi--entfaellt{
      color:#699f3e!important;
      position:relative;
      overflow:visible;
    }

    .material-symbols-outlined.abendmahl-mi--entfaellt::after{
      content:"";
      position:absolute;
      left:-.06em;
      right:-.06em;
      top:50%;
      border-top:.065em solid #d93025;
      transform:rotate(-38deg);
      transform-origin:center center;
      pointer-events:none;
    }
  `;
  document.head.appendChild(style);
}

function expandEventContentIntoLocationSpace(root = document){
  const rows = root.querySelectorAll?.(".events-table tbody tr") || [];
  const SAFE_GAP = 12;

  function actualVisibleContentLeft(cell){
    const rect = cell.getBoundingClientRect();
    let minLeft = rect.right;

    // Nur echte Textknoten messen. Wrapper wie .scrollable sind oft 100 % breit
    // und würden sonst fälschlich so wirken, als würde Ort/Raum die ganze Spalte belegen.
    const walker = document.createTreeWalker(
      cell,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node){
          return String(node.nodeValue || "").trim()
            ? NodeFilter.FILTER_ACCEPT
            : NodeFilter.FILTER_REJECT;
        }
      }
    );

    let node;
    while((node = walker.nextNode())){
      try{
        const range = document.createRange();
        range.selectNodeContents(node);
        const r = range.getBoundingClientRect();
        if(r.width > 0) minLeft = Math.min(minLeft, r.left);
      }catch(_){}
    }

    // Sichtbare Icons/Bilder ebenfalls berücksichtigen, aber keine breiten Wrapper.
    cell.querySelectorAll("img, svg, i, .material-symbols-outlined, .wc-mi").forEach(el => {
      const r = el.getBoundingClientRect();
      if(r.width > 0 && r.height > 0) minLeft = Math.min(minLeft, r.left);
    });

    return Math.max(rect.left, Math.min(minLeft, rect.right));
  }

  rows.forEach(row => {
    if(row.id === "spinner-row") return;

    const cells = row.children;
    if(!cells || cells.length < 4) return;

    const titleCell = cells[2];
    const roomCell = cells[3];
    if(!titleCell || !roomCell) return;

    titleCell.classList.remove("event-space-borrow");
    titleCell.style.removeProperty("--event-extra-space");
    titleCell.style.removeProperty("--event-content-wide-width");

    const directContent = Array.from(titleCell.children).filter(el =>
      el.matches(".scrollable, .infotext, .reasons")
    );

    directContent.forEach(el => {
      el.style.removeProperty("width");
      el.style.removeProperty("max-width");
    });

    titleCell.querySelectorAll(
      ".infotext-scroll, .event-reason, .event-reason__scroll"
    ).forEach(el => {
      el.style.removeProperty("width");
      el.style.removeProperty("max-width");
      el.style.removeProperty("min-width");
      el.style.removeProperty("flex");
    });

    const titleRect = titleCell.getBoundingClientRect();
    const roomContentLeft = actualVisibleContentLeft(roomCell);

    // Identische rechte Kante für Titel, Infotext und alle Gründe.
    const targetRight = Math.max(
      titleRect.right,
      roomContentLeft - SAFE_GAP
    );

    const wideWidth = Math.floor(targetRight - titleRect.left);
    const extra = Math.max(0, wideWidth - titleRect.width);

    if(extra <= 0) return;

    titleCell.style.setProperty("--event-extra-space", `${extra}px`);
    titleCell.style.setProperty("--event-content-wide-width", `${wideWidth}px`);
    titleCell.classList.add("event-space-borrow");

    directContent.forEach(el => {
      el.style.setProperty("width", `${wideWidth}px`, "important");
      el.style.setProperty("max-width", `${wideWidth}px`, "important");
    });

    // Infotext und Gründe hatten innen nochmals width:100%/max-width:100%.
    // Diese Container müssen die neu ausgeliehene Breite wirklich ausfüllen.
    titleCell.querySelectorAll(".infotext-scroll").forEach(el => {
      el.style.setProperty("width", "auto", "important");
      el.style.setProperty("max-width", "none", "important");
      el.style.setProperty("min-width", "0", "important");
      el.style.setProperty("flex", "1 1 0", "important");
    });

    titleCell.querySelectorAll(".event-reason").forEach(el => {
      el.style.setProperty("width", "100%", "important");
      el.style.setProperty("max-width", "100%", "important");
    });

    titleCell.querySelectorAll(".event-reason__scroll").forEach(el => {
      el.style.setProperty("width", "auto", "important");
      el.style.setProperty("max-width", "none", "important");
      el.style.setProperty("min-width", "0", "important");
      el.style.setProperty("flex", "1 1 0", "important");
    });
  });
}

function initScrollables(){
  ensureLatestScreenLayoutStyles();
  expandEventContentIntoLocationSpace(document);
  clearScrollHandles();

  document.querySelectorAll(".scrollable").forEach(c => {
    const txt = c.querySelector(".inner-text");
    if(!txt) return;

    const cw = c.clientWidth;
    const iw = txt.scrollWidth;
    const delta = iw - cw;

    const isReplacement = c.classList.contains("replacement");
    const isInfoLike =
      c.classList.contains("infotext-scroll") ||
      c.classList.contains("event-reason__scroll");

    if(delta <= 0){
      txt.style.transform = "translateX(0)";
      return;
    }

    if(__host.static || __host.reduced) return;

    // Infobildschirm: Infotext/Gründe = 12 px/s, Randpause 1600 ms.
    // 0.72 px alle 60 ms = exakt 12 px/s.
    const step = isInfoLike ? 0.72 : 0.50;
    const iv = isInfoLike ? 60 : 50;
    const pause = isInfoLike ? 1600 : 2000;

    let pos = isReplacement ? delta : 0;
    let dir = isReplacement ? -1 : 1;

    const handle = {
      i: null,
      t: []
    };

    _scrollHandles.push(handle);

    function startInterval(){
      handle.i = setInterval(animate, iv);
    }

    function scheduleStart(){
      const tid = setTimeout(
        () => startInterval(),
        pause
      );

      handle.t.push(tid);
    }

    function animate(){
      pos += dir * step;

      if(pos >= delta){
        pos = delta;
        dir = -1;

        if(handle.i){
          clearInterval(handle.i);
          handle.i = null;
        }

        scheduleStart();
      }else if(pos <= 0){
        pos = 0;
        dir = 1;

        if(handle.i){
          clearInterval(handle.i);
          handle.i = null;
        }

        scheduleStart();
      }

      txt.style.transform = `translateX(${-pos}px)`;
    }

    txt.style.transform = `translateX(${-pos}px)`;
    scheduleStart();
  });
}


//////////////////////////////
// 9) Render scheduling (from the Firebase listener section)
function scheduleRender(){
  if(window.adsActive) return;

  clearTimeout(_renderTimer);

  _renderTimer = setTimeout(() => {
    try{
      render();
    }catch(e){
      console.error("render() error:", e);
    }
  }, RENDER_DEBOUNCE_MS);
}

function applyScreenSettings(val = {}){
  if(IS_SAALSCREEN){
    screenEventsEnabled = val.saalEvents !== false;
    screenMediaEnabled = val.saalMedia !== false;
    screenNewsEnabled = false;
    screenAnnouncementsEnabled = val.saalAnnouncements !== false;
  }else{
    screenEventsEnabled = val.infoEvents !== false;
    screenMediaEnabled = val.infoMedia !== false;
    screenNewsEnabled = val.infoNews !== false;
    screenAnnouncementsEnabled = val.infoAnnouncements !== false;
  }

  // screenad.js kann diesen globalen Schalter jederzeit abfragen.
  window.DISABLE_SCREEN_ADS = !screenMediaEnabled;

  // Falls Medien während einer laufenden Übernahme deaktiviert werden,
  // den normalen Screen sofort wieder freigeben.
  if(!screenMediaEnabled && window.adsActive){
    window.resumeScreenJS();
  }

  infoEvents = screenEventsEnabled;
  infoNews = screenNewsEnabled;

  dbg(
    "Screen-Modus:",
    IS_SAALSCREEN
      ? "Saalscreen"
      : "Infobildschirm",
    {
      screenEventsEnabled,
      screenMediaEnabled,
      screenNewsEnabled,
      screenAnnouncementsEnabled,
      disableScreenAds: window.DISABLE_SCREEN_ADS
    }
  );
}


// 10) Render-Flow
//////////////////////////////

function render(){ __renderCore(); __afterRender(); }
function __renderCore(){
  function showNoEvents(){
    pgbSaalClearRotators();
    clearTimeout(switchTimer);
    clearScrollHandles();
    clearBlinkIntervals();

    timeElems = [];
    pages = [];
    totalPages = 1;
    currentPage = 1;
    pageDuration = PAGE_DURATION_SECONDS;
    nextSwitchTs = 0;

    window.pageDuration =
      PAGE_DURATION_SECONDS * 1000;

    eventsBody.innerHTML = `
      <tr class="no-events">
        <td colspan="4" style="color:#b22222; text-align:center; font-size:2.2rem; font-weight:bold; padding:1.25rem;">
          Veranstaltungsaushänge beachten!
        </td>
      </tr>
    `;

    footerRow.innerHTML = "";
  }

  try{
    const oldPage = currentPage;

    buildList();

    pages = paginateByMeasuring(fullList);
    /* GottesdienstRegie room notice: only the rows that fit on one page, no page change. */
    if(options.singlePage) pages = pages.slice(0, 1);
    totalPages = pages.length || 1;

    if(!screenEventsEnabled || fullList.length === 0){
      showNoEvents();
      return;
    }

    currentPage = __pageSlot().page;

    renderPage();
  }catch(e){
    console.error("[screen.js] render() error:", e);
    showNoEvents();
  }
}


//////////////////////////////
// 10b) Clustering nach Titel ODER groupID
//////////////////////////////

function gidKey(ev){
  return (
    ev?.groupID ??
    ev?.groupId ??
    ""
  ).toString().trim().toLowerCase();
}

function clusterByTitleOrGroupID(list){
  const n = list.length;
  const parent = Array.from(
    { length:n },
    (_, i) => i
  );

  const find = i => (
    parent[i] === i
      ? i
      : (parent[i] = find(parent[i]))
  );

  const union = (a, b) => {
    const ra = find(a);
    const rb = find(b);

    if(ra !== rb) parent[rb] = ra;
  };

  const byTitle = new Map();
  const byGid = new Map();

  for(let i = 0; i < n; i++){
    const t = normTitleKey(list[i]);
    const g = gidKey(list[i]);

    if(t){
      if(!byTitle.has(t)) byTitle.set(t, []);
      byTitle.get(t).push(i);
    }

    if(g){
      if(!byGid.has(g)) byGid.set(g, []);
      byGid.get(g).push(i);
    }
  }

  const unify = arr => {
    for(let i = 1; i < arr.length; i++){
      union(arr[0], arr[i]);
    }
  };

  for(const arr of byTitle.values()){
    if(arr.length > 1) unify(arr);
  }

  for(const arr of byGid.values()){
    if(arr.length > 1) unify(arr);
  }

  const groups = new Map();

  for(let i = 0; i < n; i++){
    const r = find(i);

    if(!groups.has(r)) groups.set(r, []);
    groups.get(r).push(i);
  }

  return [...groups.values()];
}


//////////////////////////////
// 10c) Liste bauen
//////////////////////////////

function buildList(){
  const now = Date.now();

  const filtered = (eventsData || [])
    .filter(ev => !isTrashed(ev) && isVisibleForScreen(ev));

  const clusters = clusterByTitleOrGroupID(filtered);

  fullList = clusters
    .map(indexes => {
      const evs = indexes.map(i => filtered[i]);

      const ups = evs
        .filter(ev => {
          const parentEnd = toLocalDate(
            getEventEndDateStr(ev),
            getEventEndTimeStr(ev)
          ).getTime();
          const endTs=Math.max(Number.isFinite(parentEnd)?parentEnd:0,
            pgbSaalLatestProgramEnd(ev),pgbSaalLatestMultiDayEnd(ev));
          return endTs >= now;
        })
        .sort((a, b) => {
          const at = toLocalDate(
            getEventStartDateStr(a),
            getEventStartTimeStr(a)
          ).getTime();

          const bt = toLocalDate(
            getEventStartDateStr(b),
            getEventStartTimeStr(b)
          ).getTime();

          if(at !== bt) return at - bt;

          return normTitleKey(a)
            .localeCompare(normTitleKey(b));
        });

      if(!ups.length) return null;

      return {
        main: ups[0],
        subdates: ups.slice(1).map(ev => ({
          date: getEventStartDateStr(ev),
          cancelled: isCancelledEvent(ev)
        }))
      };
    })
    .filter(Boolean);

  if(holidayToday){
    fullList.push({
      main: {
        __holiday: true,
        titel: holidayToday.name || "Feiertag"
      },
      subdates: []
    });
  }

  function sortTs(item){
    if(item.main.__holiday){
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    }

    return toLocalDate(
      getEventStartDateStr(item.main),
      getEventStartTimeStr(item.main)
    ).getTime();
  }

  fullList.sort((a, b) => {
    const at = sortTs(a);
    const bt = sortTs(b);

    if(isNaN(at) && isNaN(bt)) return 0;
    if(isNaN(at)) return 1;
    if(isNaN(bt)) return -1;

    if(at !== bt) return at - bt;

    return normTitleKey(a.main)
      .localeCompare(normTitleKey(b.main));
  });
  /* GottesdienstRegie „Heute bei uns“: only what takes place today (the holiday row stays). */
  if(options.onlyToday){
    const dayStart=new Date();dayStart.setHours(0,0,0,0);
    const dayEnd=new Date(dayStart.getTime());dayEnd.setDate(dayEnd.getDate()+1);
    fullList=fullList.filter(item=>{
      if(item.main.__holiday)return true;
      const st=toLocalDate(getEventStartDateStr(item.main),getEventStartTimeStr(item.main)).getTime();
      const en=toLocalDate(getEventEndDateStr(item.main),getEventEndTimeStr(item.main)).getTime();
      return st<dayEnd.getTime()&&(Number.isFinite(en)?en:st)>=dayStart.getTime();
    });
  }
  // Wenn in Admin – Veranstaltungen gewählt: echte Tageszeilen statt Sammelzeile.
  // Ausfälle und Zeitänderungen bleiben auf ihren individuellen Tag begrenzt.
  // Saalscreen: Mehrtagestermine als eine zusammengefasste Tabellenzeile belassen.
  // Die Tagesdaten bleiben unveraendert und werden unten kompakt gruppiert.

}


//////////////////////////////
// 11) Paging per Vorab-Messung
//////////////////////////////

function ensureMeasureTable(){
  let mt = document.getElementById("measure-table");

  if(mt) return mt;

  mt = document.createElement("table");
  mt.id = "measure-table";
  mt.className = "events-table";
  mt.style.position = "absolute";
  mt.style.left = "-99999px";
  mt.style.top = "-99999px";
  mt.style.visibility = "hidden";

  const realColgroup = tableEl?.querySelector("colgroup");

  if(realColgroup){
    mt.appendChild(realColgroup.cloneNode(true));
  }

  const thead = document.createElement("thead");

  thead.innerHTML = `
    <tr>
      <th>Datum</th>
      <th>Uhrzeit</th>
      <th>Veranstaltung</th>
      <th>Ort/Raum</th>
    </tr>
  `;

  mt.appendChild(thead);

  const tbody = document.createElement("tbody");
  mt.appendChild(tbody);

  document.body.appendChild(mt);

  return mt;
}

function paginateByMeasuring(list){
  try{
    const mt = ensureMeasureTable();
    const tbody = mt.querySelector("tbody");

    tbody.innerHTML = "";

    const mainH = (
      mainEl?.clientHeight ||
      window.innerHeight
    ) | 0;

    const thH =
      mt.querySelector("thead")
        .getBoundingClientRect()
        .height | 0;

    const limitH = Math.max(
      0,
      mainH - thH - 2
    );

    const pageList = [];
    let curPage = [];

    for(const item of list){
      const tr = buildRowElement(
        item.main,
        item.subdates,
        { forMeasure:true }
      );

      tbody.appendChild(tr);

      const totalH =
        tbody.getBoundingClientRect().height | 0;

      if(totalH > limitH && curPage.length > 0){
        tbody.removeChild(tr);

        pageList.push(curPage);
        curPage = [item];

        tbody.innerHTML = "";

        tbody.appendChild(
          buildRowElement(
            item.main,
            item.subdates,
            { forMeasure:true }
          )
        );
      }else{
        curPage.push(item);
      }
    }

    if(curPage.length){
      pageList.push(curPage);
    }

    if(!pageList.length){
      const chunks = [];

      for(
        let i = 0;
        i < list.length;
        i += itemsPerPageFallback
      ){
        chunks.push(
          list.slice(i, i + itemsPerPageFallback)
        );
      }

      return chunks.length ? chunks : [[]];
    }

    return pageList;
  }catch(e){
    console.warn(
      "paginateByMeasuring() fallback:",
      e
    );

    const chunks = [];

    for(
      let i = 0;
      i < list.length;
      i += itemsPerPageFallback
    ){
      chunks.push(
        list.slice(i, i + itemsPerPageFallback)
      );
    }

    return chunks.length ? chunks : [[]];
  }
}


//////////////////////////////
// 12) Seite rendern
//////////////////////////////

function renderPage(){
  pgbSaalClearRotators();
  clearTimeout(switchTimer);
  clearScrollHandles();
  clearBlinkIntervals();

  eventsBody.innerHTML = "";

  if(spinnerRow){
    spinnerRow.style.display = "none";
  }

  const page = pages[currentPage - 1] || [];

  pageDuration = PAGE_DURATION_SECONDS;

  window.pageDuration = pageDuration * 1000;
  /* GottesdienstRegie: pages turn on a clock shared by preview and output (slide start). */
  nextSwitchTs = __pageSlot().next;
  _ad01LoggedForSwitchTs = null;

  if(!__host.static && !options.singlePage){
    switchTimer = setTimeout(
      changePage,
      Math.max(50, nextSwitchTs - Date.now())
    );
  }

  const frag = document.createDocumentFragment();

  page.forEach(({ main:ev, subdates }) => {
    frag.append(
      buildRowElement(
        ev,
        subdates,
        { forMeasure:false }
      )
    );
  });

  eventsBody.append(frag);
  pgbSaalInitRotators();

  timeElems = Array.from(
    document.querySelectorAll(".time-remaining")
  );

  initScrollables();

  if(document.fonts?.ready && typeof document.fonts.ready.then === "function"){
    document.fonts.ready.then(() => {
      expandEventContentIntoLocationSpace(document);
      initScrollables();
    }).catch(() => {});
  }

  buildFooter();
}


//////////////////////////////
// 12b) Zeit-Helfer
//////////////////////////////

function hasTimeVal(s){
  if(typeof s !== "string") return false;

  return /^([0-1]?\d|2[0-3]):[0-5]\d$/
    .test(s.trim());
}


function getPublicTimeStatus(ev){
  const obj = ev?.zeitangabe && typeof ev.zeitangabe === "object" ? ev.zeitangabe : {};
  const raw = String(ev?.zeitstatus ?? ev?.zeitStatus ?? ev?.uhrzeit_status ?? obj.status ?? "fest").trim().toLowerCase();
  if(["voraussichtlich","vorlaeufig","vorläufig","ca","ungefaehr","ungefähr"].includes(raw)) return "voraussichtlich";
  if(["folgt","offen","tbd","unbekannt","noch_offen","noch-offen"].includes(raw)) return "folgt";
  if(["eigen","custom","frei","text"].includes(raw)) return "eigen";
  return "fest";
}

function getPublicTimeCustomText(ev){
  const obj = ev?.zeitangabe && typeof ev.zeitangabe === "object" ? ev.zeitangabe : {};
  return String(ev?.zeitstatus_text ?? ev?.zeitStatusText ?? ev?.uhrzeit_text ?? obj.text ?? "").trim();
}

function hasConfirmedPublicTime(ev){
  return getPublicTimeStatus(ev) === "fest";
}

function formatPublicTimeLabel(ev, startValue, endValue){
  const status = getPublicTimeStatus(ev);
  if(status === "folgt") return "Uhrzeit folgt";
  if(status === "eigen") return getPublicTimeCustomText(ev) || "Uhrzeit folgt";
  const start = formatTimeHHMM(startValue);
  const end = formatTimeHHMM(endValue);
  const range = start && end ? `${start} - ${end}` : (start || end || "Uhrzeit folgt");
  return status === "voraussichtlich" && range !== "Uhrzeit folgt" ? `ca. ${range}` : range;
}

function publicTimeCellHTML(ev, startValue, endValue){
  const label = formatPublicTimeLabel(ev, startValue, endValue);
  return `<div class="time-group time-group--public"><span class="time-public-label">${escapeHTML(label)}</span></div>`;
}

function formatTimeHHMM(s){
  if(!hasTimeVal(s)) return "";

  const [h, m] = s.trim().split(":");

  return `${pad(parseInt(h, 10), 2)}:${m}`;
}

function fmtTimeSafeHH(s){
  return hasTimeVal(s)
    ? formatTimeHHMM(s)
    : "";
}

function hasDelayData(ev){
  const delay = getDelayObject(ev);

  if(
    delay &&
    (
      Object.prototype.hasOwnProperty.call(delay, "enabled") ||
      Object.prototype.hasOwnProperty.call(delay, "active")
    ) &&
    !hasFlag(delay.enabled ?? delay.active)
  ){
    return false;
  }

  const startDate = getDelayStartDateStr(ev);
  const startTime = getDelayStartTimeStr(ev);
  const endDate = getDelayEndDateStr(ev);
  const endTime = getDelayEndTimeStr(ev);

  if(!startDate && !startTime && !endDate && !endTime){
    return false;
  }

  return (
    (startDate && startDate !== getBaseEventStartDateStr(ev)) ||
    (startTime && startTime !== getBaseEventStartTimeStr(ev)) ||
    (endDate && endDate !== getBaseEventEndDateStr(ev)) ||
    (endTime && endTime !== getBaseEventEndTimeStr(ev)) ||
    hasFlag(delay?.enabled) ||
    hasFlag(delay?.active)
  );
}


//////////////////////////////
// 12c) Tabellenzeile bauen
//////////////////////////////

function pgbSaalTableDayRowV2026(ev,forMeasure){
  const md=ev.__pgbMultiTableDay;
  const tr=document.createElement('tr');
  tr.className='pgb-multi-table-row '+(md.index===0?'pgb-multi-table-first':'pgb-multi-table-follow');
  if(md.index===md.total-1)tr.classList.add('pgb-multi-table-last');
  tr.dataset.pgbDay=md.date;
  const dt=new Date(md.date+'T12:00:00Z');
  const day=new Intl.DateTimeFormat('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',year:'numeric',timeZone:'UTC'}).format(dt);
  const oldTime=String(md.originalStart||md.day.start||'')+' - '+String(md.originalEnd||md.day.end||'');
  const newTime=String(md.nextStart||md.day.start||'')+' - '+String(md.nextEnd||md.day.end||'');
  const times=md.hasDelay && newTime!==oldTime?'<s>'+escapeHTML(oldTime)+'</s><div class="pgb-multi-table-changed">'+escapeHTML(newTime)+'</div>':escapeHTML(newTime);
  const prefix=pgbMultiTableFollowingLabelV2026(md);
  const title=md.index===0?escapeHTML(ev.titel||''):(md.mode==='rows_plain'?escapeHTML(ev.titel||''):'<span class="pgb-multi-table-arrow">'+escapeHTML(prefix)+'</span> <span class="pgb-multi-table-next">Fortsetzung</span>');
  const cancelHTML='<span class="pgb-multi-table-cancel">ENTFÄLLT</span>';
  const label=md.isCancel?title+'<div class="pgb-multi-table-cancel">ENTFÄLLT</div>':title;
  const loc=md.customPlace;
  const locationOverride=loc&&loc.veranstaltungsort&&loc.veranstaltungsort!=='inherit'&&!md.hasReplacement
    ? {...ev,veranstaltungsort:loc.veranstaltungsort,locationType:loc.veranstaltungsort,
        raum:loc.raum||ev.raum,ort:loc.ort||ev.ort,ort_meta:loc.ort_meta||ev.ort_meta,
        hybrid_vorort_typ:loc.hybrid_vorort_typ||ev.hybrid_vorort_typ,ersatzort:null}
    :ev;
  // Originale Ortsanzeige mit Rollstuhl-/Digital-Icons und ggf. rotem Ersatzort übernehmen.
  const place=renderLocation(locationOverride);
  const programPoints=pgbSaalProgramEntries(ev);
  const programHtml=programPoints.length ? pgbSaalRotatorHtml('Tagesablauf & Programm',programPoints,'program') : '';
  const reason=md.isCancel?(md.status.cancel?.reason||''):md.hasDelay?(md.reason||''):md.hasReplacement?(md.status.replacement?.reason||''):'';
  const originalDay=md.originalDate && md.originalDate!==md.date ? new Intl.DateTimeFormat('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',year:'numeric',timeZone:'UTC'}).format(new Date(md.originalDate+'T12:00:00Z')) : '';
  const endDateNote=md.nextEndDate&&md.nextEndDate!==md.date
    ? '<div class="pgb-multi-table-enddate">bis '+escapeHTML(new Intl.DateTimeFormat('de-DE',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'UTC'}).format(new Date(md.nextEndDate+'T12:00:00Z')))+'</div>':'';
  const dateHTML=(originalDay ? '<s class="pgb-multi-table-old-date">'+escapeHTML(originalDay)+'</s><div class="pgb-multi-table-changed pgb-multi-table-new-date">'+escapeHTML(day)+'</div>' : escapeHTML(day))+endDateNote;
  tr.innerHTML='<td>'+dateHTML+'</td><td>'+times+'</td><td class="pgb-multi-table-name">'+label+
    (md.day.note?'<div class="pgb-multi-table-note">'+escapeHTML(md.day.note)+'</div>':'')+
    (reason?'<div class="pgb-multi-table-note">'+escapeHTML(reason)+'</div>':'')+
    programHtml+'</td><td style="text-align:right">'+place+'</td>';
  if(md.isCancel)tr.classList.add('pgb-multi-table-cancelled');
  pgbSaalAttachRotatorRows(tr,'program',programPoints);
  pgbApplyEventRowHighlight(tr,ev,'saal');
  return tr;
}

// v209: EIN gemeinsamer Datums-/Zeitaufbau für reguläre UND entfallene Termine.
// Vorher hat der Entfall-Zweig die Verschiebung vollständig überschrieben.
// Alter Zeitraum: durchgestrichen, neuer Zeitraum: rot; auch bei Endzeit-only.
function pgbSaalChangedDateTimeCellsV209(ev){
  const changed=hasDelayData(ev);
  const oldStartDate=getBaseEventStartDateStr(ev);
  const oldEndDate=getBaseEventEndDateStr(ev);
  const newStartDate=getEventStartDateStr(ev);
  const newEndDate=getEventEndDateStr(ev);
  const dateChanged=changed &&
    (newStartDate!==oldStartDate || newEndDate!==oldEndDate);

  let dateHTML=formatEventDateCell(ev);
  if(dateChanged){
    const label=d=>formatTableDate(toLocalDate(d,'12:00'));
    const period=(start,end)=>start===end ? label(start) : label(start)+' bis '+label(end);
    dateHTML='<div class="pgb-shift-date-label pgb-date-old"><s>'+escapeHTML(period(oldStartDate,oldEndDate))+'</s></div>'+ 
      '<div class="delay-date pgb-shift-date-label">'+escapeHTML(period(newStartDate,newEndDate))+'</div>';
  }

  const origStart=formatTimeHHMM(getBaseEventStartTimeStr(ev));
  const origEnd=formatTimeHHMM(getBaseEventEndTimeStr(ev));
  const newStart=formatTimeHHMM(getEventStartTimeStr(ev));
  const newEnd=formatTimeHHMM(getEventEndTimeStr(ev));
  const timeChanged=changed && (newStart!==origStart || newEnd!==origEnd);
  // Wenn sich allein das Datum verschiebt, bleiben alte und neue Zeit dennoch
  // als zwei zugeordnete Zeitspannen erkennbar (wie auf dem Infobildschirm).
  const showOldAndNew=dateChanged || timeChanged;
  let timeHTML='';
  if(!hasConfirmedPublicTime(ev)){
    timeHTML=publicTimeCellHTML(ev,getBaseEventStartTimeStr(ev),getBaseEventEndTimeStr(ev));
  }else{
    timeHTML='<div class="time-group">'+
      '<span class="time-start'+(showOldAndNew?' strikethrough':'')+'">'+escapeHTML(origStart)+'</span>'+ 
      '<span class="sep">-</span>'+ 
      '<span class="time-end'+(showOldAndNew?' strikethrough':'')+'">'+escapeHTML(origEnd)+'</span></div>';
    if(showOldAndNew){
      timeHTML+='<div class="time-group pgb-delay-new-range">'+
        '<span class="delay-time">'+escapeHTML(newStart)+'</span>'+ 
        '<span class="sep delay-sep">-</span>'+ 
        '<span class="delay-end">'+escapeHTML(newEnd)+'</span></div>';
    }
  }
  const dayView=pgbMultiDayViewV16(ev,getEventLocationPresentation(ev).text);
  // Zeiten stehen bei mehrtaegigen Veranstaltungen gesammelt unter dem Titel.
  if(dayView)timeHTML='';
  return {dateHTML,timeHTML,dayView,changed,dateChanged,timeChanged};
}

function buildRowElement(ev, subdates, { forMeasure }){
  // Gemeinsame Unterdatumsanzeige fuer alle Darstellungszweige.
  const subdatesText = formatSubdates(subdates);
  const subdatesHTML = subdatesText
    ? `<div class="subdates">${subdatesText}</div>`
    : "";
  if(ev?.__pgbMultiTableDay)return pgbSaalTableDayRowV2026(ev,forMeasure);
  if(ev && ev.__holiday){
    const tr = document.createElement("tr");

    tr.className = "holiday-row";

    tr.innerHTML = `
      <td>Heute</td>
      <td></td>
      <td style="text-align:left">
        <div class="scrollable">
          <div class="inner-text">${escapeHTML(ev.titel || "Feiertag")}</div>
        </div>
      </td>
      <td></td>
    `;

    return tr;
  }

  const fRR = hasFlag(ev.RR) || hasFlag(ev.rr);
  const fFO = hasFlag(ev.FO) || hasFlag(ev.fo);
  const fKD = hasFlag(ev.KD) || hasFlag(ev.kd);
  const fPF = hasFlag(ev.PF) || hasFlag(ev.pf);
  const fPR = hasFlag(ev.PR) || hasFlag(ev.pr);

  const flagsParts = [];

  if(fRR){
    flagsParts.push(
      `<img src="https://rrcenter.de/Icons/stufeRRsmall.png" alt="RR" class="flag rr-flag">`
    );
  }

  if(fFO){
    flagsParts.push(
      `<img src="https://rrcenter.de/Icons/stufeFOsmall.png" alt="FO" class="flag fo-flag">`
    );
  }

  if(fKD){
    flagsParts.push(
      `<img src="https://rrcenter.de/Icons/stufeKDsmall.png" alt="KD" class="flag kd-flag">`
    );
  }

  if(fPF){
    flagsParts.push(
      `<img src="https://rrcenter.de/Icons/stufePFsmall.png" alt="PF" class="flag pf-flag">`
    );
  }

  if(fPR){
    flagsParts.push(
      `<img src="https://rrcenter.de/Icons/stufePRsmall.png" alt="PR" class="flag pr-flag">`
    );
  }

  const flagsHTML = flagsParts.length
    ? ` <span class="flags">${flagsParts.join(" ")}</span>`
    : "";

  const titleWithFlags =
    `${escapeHTML(ev.titel || "")}${abendmahlIconHTML(ev)}${flagsHTML}`;

  const pgbSaalCustomInfo=pgbEventInfoPresentation(ev,'saal');
  const eventInfoTexts = pgbSaalCustomInfo===null?getEventInfoTextsForTarget(ev,"saal").slice(0,2):(pgbSaalCustomInfo?[pgbSaalCustomInfo]:[]);
  const ageLabel = getEventAgeLabel(ev, "saal");

  // v199: ausgewähltes Font-Awesome-Icon und individuelle Farbe verwenden.
  function buildInfoStyleLineHTML(text, extraClass = "", selectedIcon = "circle-info", selectedColor = PGB_INFOTEXT_DEFAULT_COLOR_V199){
    const clean=cleanSingleLine(text);
    if(!clean) return "";
    const isEventInfo=extraClass === "infotext--event";
    const color=/^#[0-9a-f]{6}$/i.test(String(selectedColor)) ? selectedColor : PGB_INFOTEXT_DEFAULT_COLOR_V199;
    const icon=pgbInfoIconNameV199(selectedIcon);
    const style=isEventInfo ? ` style="--pgb-infotext-icon-color:${color}"` : "";
    return `
      <div class="infotext infotext--scroll${extraClass ? ` ${extraClass}` : ""}"${style}>
        <span class="info-icon">
          ${isEventInfo
            ? `<i class="fa-solid fa-${escapeHTML(icon)} icon pgb-event-info-icon" aria-hidden="true"></i>`
            : '<i class="fa-solid fa-circle-info icon" aria-hidden="true"></i>'}
        </span>
        <div class="scrollable infotext-scroll"><div class="inner-text">${clean}</div></div>
      </div>`;
  }
  const infotextHTML=eventInfoTexts.map((text,index)=>
    buildInfoStyleLineHTML(text,"infotext--event",pgbInfoIconAtV199(ev,index),pgbInfoIconColorV199(ev,index,"saal"))
  ).join("");

  const ageInfoHTML = ageLabel
    ? buildInfoStyleLineHTML(ageLabel, "infotext--age")
    : "";

  /*
   * Enthält ausschließlich deutsche Texte:
   * - Verspätungsgrund
   * - Entfallsgrund
   * - Raumwechselgrund
   *
   * Alle drei Zeilen besitzen exakt dieselbe Struktur.
   */
  const reasonsHTML = buildReasonsHTML(ev);

  const startDate = getEventStartDateStr(ev);
  const startTime = getEventStartTimeStr(ev);
  const endDate = getEventEndDateStr(ev);
  const endTime = getEventEndTimeStr(ev);

  const st = toLocalDate(startDate, startTime);
  const en = toLocalDate(endDate, endTime);

  const replacementForRow = getReplacementLocationData(ev);

  const isExternal =
    hasFlag(ev.externerOrt) ||
    hasFlag(ev.externenOrt) ||
    replacementForRow?.type === "ort" ||
    replacementForRow?.type === "online" ||
    replacementForRow?.type === "hybrid" ||
    hasFlag(ev?.ersatzort?.ort_meta?.extern);

  if(isCancelledEvent(ev)){
    const tr = document.createElement("tr");

    if(isExternal){
      tr.classList.add("external-row");
    }

    const changedCells=pgbSaalChangedDateTimeCellsV209(ev);
    tr.innerHTML = `
      <td>${changedCells.dateHTML}</td>
      <td>${changedCells.timeHTML}</td>
      <td style="text-align:left">
        <div class="scrollable">
          <div class="inner-text">${titleWithFlags}</div>
        </div>
        ${reasonsHTML}
        ${infotextHTML}
        ${ageInfoHTML}
      </td>
      <td style="text-align:right">${renderLocation(ev)}</td>
    `;

    if(!forMeasure){
      const txt = tr.querySelector(
        ".scrollable .inner-text"
      );

      let show = false;

      function blink(){
        if(!txt) return;

        if(show){
          txt.textContent = "entfällt";
          txt.style.color = "red";
        }else{
          txt.innerHTML = titleWithFlags;
          txt.style.color = "";
        }

        show = !show;
      }

      blink();

      const id = setInterval(blink, 1800);
      _blinkIds.push(id);
    }

    pgbApplyEventRowHighlight(tr, ev, "saal");
    return tr;
  }

  if(Math.max(en.getTime()||0,pgbSaalLatestProgramEnd(ev)) < Date.now()){
    const tr = document.createElement("tr");

    tr.style.display = "none";
    tr.innerHTML =
      `<td></td><td></td><td></td><td></td>`;

    return tr;
  }

  const nowTs = Date.now();
  const sTs = st.getTime();
  const eTs = en.getTime();

  const hasDelay = hasDelayData(ev);

  if(
    !hasDelay &&
    hasConfirmedPublicTime(ev) &&
    !isMultiDayEvent(ev) &&
    (
      (
        nowTs < sTs &&
        sTs - nowTs <= 30 * 60 * 1000
      ) ||
      (
        nowTs >= sTs &&
        nowTs <= eTs
      )
    )
  ){
    const tr = document.createElement("tr");

    if(isExternal){
      tr.classList.add("external-row");
    }

    const timeCellHTML = forMeasure
      ? `<div class="time-remaining">in 00 Min.</div>`
      : `<div class="time-remaining" data-start="${sTs}" data-end="${eTs}"></div>`;

    tr.innerHTML = `
      <td colspan="2" class="time-remaining-cell">${timeCellHTML}</td>
      <td style="text-align:left">
        <div class="scrollable">
          <div class="inner-text">${titleWithFlags}</div>
        </div>
        ${subdatesHTML}
        ${reasonsHTML}
        ${infotextHTML}
        ${ageInfoHTML}
      </td>
      <td style="text-align:right">${renderLocation(ev)}</td>
    `;

    pgbApplyEventRowHighlight(tr, ev, "saal");
    return tr;
  }

  const tr2 = document.createElement("tr");

  if(isExternal){
    tr2.classList.add("external-row");
  }

  const changedCells=pgbSaalChangedDateTimeCellsV209(ev);
  const dateHTML=changedCells.dateHTML;
  const timeHTML=changedCells.timeHTML;
  const pgbDayView=changedCells.dayView;
  // Mehrtägige Tageszeiten, Entfall und Ortswechsel im Saalscreen nicht abschneiden.
  const pgbDayEntries=pgbDayView?.dayLines||[];
  const pgbDayLine=pgbDayEntries.length
    ? pgbSaalRotatorHtml('Veranstaltungstage',pgbDayEntries,'days') : '';
  // Pro Programmpunkt ausschließlich die Saalscreen-Freigabe aus Admin beachten.
  const pgbProgramEntries=pgbSaalProgramEntries(ev);
  const pgbProgramLine=pgbProgramEntries.length
    ? pgbSaalRotatorHtml('Tagesablauf & Programm',pgbProgramEntries,'program') : '';

  tr2.innerHTML = `
    <td>${dateHTML}</td>
    <td>${timeHTML}</td>
    <td style="text-align:left">
      <div class="scrollable">
        <div class="inner-text">${titleWithFlags}</div>
      </div>
      ${subdatesHTML}
      ${pgbDayLine}
      ${pgbProgramLine}
      ${reasonsHTML}
      ${infotextHTML}
      ${ageInfoHTML}
    </td>
    <td style="text-align:right">${pgbDayView?.variedPlaces && !hasDelay && !replacementForRow
      ? escapeHTML("wechselnde Orte")
      : pgbDayView?.hasDayReplacement && !hasDelay && !replacementForRow
        ? escapeHTML(pgbDayView.location)
        : renderLocation(ev, replacementForRow && pgbDayView?.variedPlaces ? 'wechselnde Orte' : '')}</td>
  `;

  pgbSaalAttachRotatorRows(tr2,'days',pgbDayEntries);
  pgbSaalAttachRotatorRows(tr2,'program',pgbProgramEntries);
  pgbApplyEventRowHighlight(tr2, ev, "saal");
  return tr2;
}


//////////////////////////////
// 13) Render-Helfer
//////////////////////////////

function normalizeEtage(s = ""){
  return s
    .toString()
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "")
    .replace(/\.+/g, "");
}

function isEGToken(token){
  const c = normalizeEtage(token);

  return (
    c === "EG" ||
    c === "ERDGESCHOSS" ||
    c === "0" ||
    c === "0OG" ||
    c === "PARTERRE"
  );
}

function isRoomEG(roomId){
  const id = (roomId || "")
    .toString()
    .trim();

  const entry = roomsMap && roomsMap[id];
  const etage = entry?.etage ?? entry?.Etage ?? "";

  return !!entry && isEGToken(etage || "");
}

function wcIconHTML(){
  return ` <span class="material-symbols-outlined wc-mi" aria-label="barrierefrei" title="barrierefrei">accessible_forward</span>`;
}

function getEventLocationType(ev){
  return String(
    ev?.veranstaltungsort ||
    ev?.locationType ||
    ev?.ortTyp ||
    ""
  ).trim().toLowerCase();
}

function getHybridPhysicalType(ev){
  return String(
    ev?.hybrid_vorort_typ ||
    ev?.hybridVorortTyp ||
    ev?.hybrid?.vorort_typ ||
    ev?.hybrid?.onSiteType ||
    ""
  ).trim().toLowerCase();
}

function saalRoomName(roomId){
  const id = String(roomId || "").trim();
  const entry = roomsMap?.[id];

  return String(
    entry?.raumname ||
    entry?.name ||
    entry?.localName ||
    id ||
    ""
  ).trim();
}

function getExternalEventLocationText(ev){
  return String(
    ev?.ort_meta?.adressTitel ||
    ev?.ort_meta?.addressTitle ||
    ev?.ort_adresstitel ||
    ev?.ortAdressTitel ||
    ev?.ort ||
    ev?.ort_meta?.adresse ||
    ev?.ort_adresse ||
    ""
  ).trim();
}

function getEventLocationPresentation(ev){
  const type = getEventLocationType(ev);
  const roomId = String(ev?.raum || ev?.ort || "").trim();

  if(type === "online" || type === "digital"){
    return { text:"Digital", digital:true, hybrid:false, roomId:"" };
  }

  if(type === "hybrid"){
    const physicalType = getHybridPhysicalType(ev);
    let physical = "";
    let usedRoomId = "";

    if(physicalType === "raum"){
      usedRoomId = roomId;
      physical = saalRoomName(roomId);
    }else if(physicalType === "ort"){
      physical = getExternalEventLocationText(ev);
    }else if(roomId && roomsMap?.[roomId]){
      usedRoomId = roomId;
      physical = saalRoomName(roomId);
    }else{
      physical = getExternalEventLocationText(ev);
    }

    if(!physical || physical.toLowerCase() === "kein ort") physical = "Ort folgt";

    return {
      text:`${physical} · Digital`,
      digital:true,
      hybrid:true,
      roomId:usedRoomId
    };
  }

  if(type === "raum"){
    return {
      text:saalRoomName(roomId) || "Ort folgt",
      digital:false,
      hybrid:false,
      roomId
    };
  }

  if(type === "ort"){
    return {
      text:getExternalEventLocationText(ev) || "Ort folgt",
      digital:false,
      hybrid:false,
      roomId:""
    };
  }

  if((hasFlag(ev?.digital) || hasFlag(ev?.online)) && !String(ev?.ort || "").trim()){
    return { text:"Digital", digital:true, hybrid:false, roomId:"" };
  }

  if(roomId && roomsMap?.[roomId]){
    return { text:saalRoomName(roomId), digital:false, hybrid:false, roomId };
  }

  const fallback = getExternalEventLocationText(ev);
  return { text:fallback || "Ort folgt", digital:false, hybrid:false, roomId:"" };
}

function digitalLocationIconHTML(){
  return ` <span class="material-symbols-outlined digital-location-mi" aria-label="digitale Teilnahme möglich" title="Digitale Teilnahme möglich" style="margin-left:.35rem;vertical-align:-.16em">videocam</span>`;
}

function getBoolFlag(obj, ...keys){
  for(const k of keys){
    if(Object.prototype.hasOwnProperty.call(obj || {}, k)){
      return hasFlag(obj[k]);
    }
  }

  return false;
}

function isAccessibleFlag(ev, prefix){
  const cands = [
    `${prefix}-barrierefrei`,
    `${prefix}_barrierefrei`,
    `${prefix}Barrierefrei`,
    `${prefix}-accessible`,
    `${prefix}_accessible`,
    `${prefix}Accessible`
  ];

  return getBoolFlag(ev, ...cands);
}

function shouldShowWheelchairFor(ev, roomKey, prefix){
  return (
    isRoomEG(roomKey) ||
    isAccessibleFlag(ev, prefix)
  );
}

function getReplacementLocationPresentation(data){
  if(!data) return null;

  if(data.type === "online" || data.type === "digital"){
    return { text:"Digital", digital:true, hybrid:false, roomId:"" };
  }

  if(data.type === "hybrid"){
    let physical = "";
    let roomId = "";

    if(data.physicalType === "raum"){
      roomId = String(data.value || "").trim();
      physical = saalRoomName(roomId);
    }else{
      physical = String(data.value || "").trim();
    }

    if(!physical || physical.toLowerCase() === "kein ort") physical = "Ort folgt";

    return { text:`${physical} · Digital`, digital:true, hybrid:true, roomId };
  }

  if(data.type === "raum"){
    const roomId = String(data.value || "").trim();
    return { text:saalRoomName(roomId) || "Ort folgt", digital:false, hybrid:false, roomId };
  }

  return {
    text:String(data.value || "").trim() || "Ort folgt",
    digital:false,
    hybrid:false,
    roomId:""
  };
}

function renderLocation(ev, originalLabelOverride = ''){
  const orig = getEventLocationPresentation(ev);
  const replacement = getReplacementLocationData(ev);
  const repl = getReplacementLocationPresentation(replacement);

  const origWC = !originalLabelOverride && (!orig.digital || orig.hybrid) && shouldShowWheelchairFor(
    ev,
    orig.roomId || String(ev?.ort || "").trim(),
    "ort"
  );

  const replIsRoom = !!replacement && (
    replacement.type === "raum" ||
    (replacement.type === "hybrid" && replacement.physicalType === "raum")
  );

  const ersWC = replacement
    ? (
        replIsRoom
          ? shouldShowWheelchairFor(ev, repl?.roomId || replacement.value, "ersatzort")
          : (
              hasFlag(ev?.ersatzOrtBarrierefrei) ||
              hasFlag(ev?.ersatzort?.ort_meta?.barrierefrei) ||
              isAccessibleFlag(ev, "ersatzort")
            )
      )
    : false;

  const origContent = `${escapeHTML(originalLabelOverride || orig.text)}${!originalLabelOverride && orig.digital ? digitalLocationIconHTML() : ""}${origWC ? wcIconHTML() : ""}`;

  const origHTML = `
    <div class="scrollable">
      <div class="inner-text">
        ${repl ? `<span class="strikethrough">${origContent}</span>` : origContent}
      </div>
    </div>
  `;

  const replHTML = repl
    ? `
      <div class="replacement scrollable">
        <div class="inner-text">
          ${escapeHTML(repl.text)}${repl.digital ? digitalLocationIconHTML() : ""}${(!repl.digital || repl.hybrid) && ersWC ? wcIconHTML() : ""}
        </div>
      </div>
    `
    : "";

  return origHTML + replHTML;
}

function changePage(){
  const prev = currentPage;

  currentPage = __pageSlot().page;

  dbg(`changePage(): ${prev} → ${currentPage}`);

  renderPage();
}

function buildFooter(){
  footerRow.innerHTML = "";

  const pi = document.createElement("div");
  pi.id = "page-indicator";
  pi.className = "page-indicator";
  pi.textContent = `Seite ${currentPage}/${totalPages}`;

  footerRow.append(pi);

  if(totalPages > 1){
    const np = document.createElement("div");
    np.id = "next-page";
    np.className = "next-page";

    footerRow.append(np);
  }
}


//////////////////////////////
// 14) Fallback-Styles per JS-Injection
//////////////////////////////

function ensureFlagStyles(){
  if(document.getElementById("screenjs-flag-styles")) return;

  const css = `
    .scrollable .inner-text{
      display:inline-flex;
      align-items:center;
      white-space:nowrap;
      line-height:1.1;
    }

    .flags{
      display:inline-flex;
      align-items:center;
      gap:0.35rem;
      margin-left:0.35rem;
    }

    .flags .flag{
      display:block;
      height:1.0em;
      width:auto;
      transform:translateY(0.02em);
    }

    .material-symbols-outlined.wc-mi,
    .material-symbols-outlined.abendmahl-mi{
      font-variation-settings:'FILL' 0,'wght' 400,'GRAD' 0,'opsz' 24;
      font-size:calc(1em * var(--wc-mi-scale, 1.12)) !important;
      line-height:1;
      display:inline-block;
      vertical-align:-0.16em;
      margin-left:0.45rem;
      -webkit-font-smoothing:antialiased;
    }

    .material-symbols-outlined.wc-mi{
      color:#000 !important;
    }

    .material-symbols-outlined.abendmahl-mi{
      color:#6a9d39 !important;
    }

    .material-symbols-outlined.abendmahl-mi--entfaellt{
      position:relative;
    }

    .material-symbols-outlined.abendmahl-mi--entfaellt::after{
      content:"";
      position:absolute;
      left:-0.14em;
      top:50%;
      width:1.28em;
      height:0.085em;
      background:#d32f2f;
      transform:translateY(-50%) rotate(-45deg);
      transform-origin:center;
      pointer-events:none;
    }

    .time-group{
      display:flex;
      align-items:center;
      flex-wrap:nowrap;
      max-width:100%;
      line-height:1.25;
      font-variant-numeric:tabular-nums;
      font-feature-settings:"tnum" 1;
      gap:0;
    }

    .time-group > span{
      display:inline-block;
      margin:0;
      padding:0;
      flex:0 0 auto;
      text-align:left;
    }

    .time-group > span.sep{
      min-width:auto;
      overflow:visible;
      padding:0 .08ch;
      letter-spacing:0;
    }

    .strikethrough{
      text-decoration:line-through;
      text-decoration-color:#000;
      text-decoration-thickness:0.11em;
      text-decoration-skip-ink:none;
    }

    .delay-time,
    .delay-end,
    .delay-sep{
      color:#d60000;
      font-weight:700;
    }

    .multi-date-range{
      font-size:1.75rem;
      font-weight:600;
      color:#222;
      line-height:1.15;
      margin-top:0.15rem;
    }

    .reasons{
      display:flex;
      flex-direction:column;
      gap:.12rem;
      width:100%;
      max-width:100%;
      min-width:0;
      overflow:hidden;
    }

    .event-reason{
      display:flex;
      align-items:center;
      gap:.35rem;
      width:100%;
      max-width:100%;
      min-width:0;
      overflow:hidden;
      white-space:nowrap;
      font-size:1.5rem;
      line-height:1.18;
      color:#888;
      font-weight:400;
    }

    .event-reason__icon{
      flex:0 0 auto;
      display:inline-flex;
      align-items:center;
    }

    .event-reason__icon .icon{
      margin-right:0;
      top:0;
      font-size:1.5rem;
    }

    .event-reason__scroll{
      flex:1 1 auto;
      min-width:0;
      overflow:hidden;
    }

    .holiday-row td{
      border-top:2px solid transparent;
      border-bottom:2px solid transparent;
    }

    .infotext.infotext--scroll{
      display:flex;
      align-items:center;
      gap:0.35rem;
      overflow:hidden;
      white-space:nowrap;
      font-size:1.5rem;
      color:#888;
      font-weight:400;
      margin-top:0.15rem;
    }

    .infotext.infotext--scroll .info-icon{
      flex:0 0 auto;
    }

    /* v199: Auswahl aus dem Admin – Font Awesome und neutrale Standardfarbe. */
    .infotext.infotext--event{
      border-left:none !important;
      padding-left:0;
      box-sizing:border-box;
    }
    .infotext.infotext--event .pgb-event-info-icon{
      display:inline-block;
      font-size:1.5rem;
      font-weight:900;
      color:var(--pgb-infotext-icon-color, #858585) !important;
      vertical-align:middle;
    }

    .infotext.infotext--scroll .icon{
      margin-right:0;
      font-size:1.5rem;
      top:0;
    }

    .infotext.infotext--scroll .scrollable{
      flex:1 1 auto;
      width:100%;
      overflow:hidden;
    }
  `;

  const st = document.createElement("style");
  st.id = "screenjs-flag-styles";
  st.textContent = css;

  document.head.appendChild(st);
}

function setupDurchsageAudioEnableButton(){
  /* Entfernt: kein Button, kein Popup, kein Browser-Audio. */
}


// ---------------------------------------------------------------------------
// GottesdienstRegie host API (replaces "9) Firebase Listener" and "15) Init").
// ---------------------------------------------------------------------------
ensureLatestScreenLayoutStyles();
ensureFlagStyles();

function __facts(ev){
  const st=toLocalDate(getEventStartDateStr(ev),getEventStartTimeStr(ev));
  const en=toLocalDate(getEventEndDateStr(ev),getEventEndTimeStr(ev));
  const pst=toLocalDate(getBaseEventStartDateStr(ev),getBaseEventStartTimeStr(ev));
  const pen=toLocalDate(getBaseEventEndDateStr(ev),getBaseEventEndTimeStr(ev));
  const base=getEventLocationPresentation(ev);
  const replacement=getReplacementLocationPresentation(getReplacementLocationData(ev));
  const cancelled=isCancelledEvent(ev),delayed=!cancelled&&Boolean(hasDelayData(ev));
  const reason=cancelled?getCancelReason(ev):delayed?getDelayReason(ev):replacement?getRoomChangeReason(ev):"";
  return{
    eventKey:String(ev?.eventKey??ev?.id??""),title:String(ev?.titel||"").trim(),
    start:st,end:en,plannedStart:pst,plannedEnd:pen,cancelled,delayed,
    roomId:replacement?replacement.roomId:base.roomId,room:replacement?replacement.text:base.text,
    plannedRoomId:base.roomId,plannedRoom:base.text,roomChanged:Boolean(replacement),
    reason:String(reason||"").trim(),
    timeLabel:formatPublicTimeLabel(ev,getEventStartTimeStr(ev),getEventEndTimeStr(ev))
  };
}
let __lastPages=-1;
const __afterRender=()=>{if(totalPages!==__lastPages){__lastPages=totalPages;options.onPages?.(totalPages)}if(__host.static){__timers.forEach(id=>__host_window.clearTimeout(id));__timers.clear();__intervals.forEach(id=>__host_window.clearInterval(id));__intervals.clear();__tick()}};
const __onResize=()=>requestAnimationFrame(()=>{expandEventContentIntoLocationSpace(document);initScrollables()});
window.addEventListener("resize",__onResize,{passive:true});
return{
  update(data){
    eventsData=Array.isArray(data?.events)?data.events:[];
    roomsMap=data?.rooms&&typeof data.rooms==="object"?data.rooms:{};
    applyScreenSettings(data?.settings&&typeof data.settings==="object"?data.settings:{});
    __host.holiday=data?.holiday??null;
    allMeldungenForBanner=Array.isArray(data?.messages)?data.messages:[];
    updateMeldungBanner();
    void loadHolidayToday().then(()=>{if(__host.static)render();else scheduleRender()});
  },
  /** Sets the data without drawing (for facts()). */
  load(data){eventsData=Array.isArray(data?.events)?data.events:[];roomsMap=data?.rooms&&typeof data.rooms==="object"?data.rooms:{};},
  relayout(){__onResize()},
  pages(){return totalPages},
  /** Titles per page, for tests and diagnostics. */
  pageTitles(){return pages.map(page=>page.map(item=>String(item.main?.titel??'')))},
  /** Every visible event (not trashed, not private) judged with the Saalscreen rules. */
  facts(){return(eventsData||[]).filter(ev=>!isTrashed(ev)&&isVisibleForScreen(ev)).map(__facts)},
  destroy(){
    window.removeEventListener("resize",__onResize);
    __timers.forEach(id=>__host_window.clearTimeout(id));__timers.clear();
    __intervals.forEach(id=>__host_window.clearInterval(id));__intervals.clear();
    try{pgbSaalClearRotators()}catch{}
  }
};
}
