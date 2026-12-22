import {useEffect} from 'react';
import {usePresentation,type ServiceItem,type ServiceSection} from './store';
import {formatDelayShort} from '../shared/serviceDelay';

/** What actually happened live: which item ran when. Kept per presentation on this computer for the report. */
export type ServiceLogEntry={itemId:string;title:string;type:string;sectionId:string;startedAtMs:number;endedAtMs?:number};
export type ServiceLog={presentationId:string;date:string;onAirAtMs?:number;offAirAtMs?:number;serviceStartedAtMs?:number;plannedStartMs?:number;scheduledStartMs?:number;entries:ServiceLogEntry[]};
const KEY='gottesdienstregie.service-log.v1';
function readAll():Record<string,ServiceLog>{try{const raw=localStorage.getItem(KEY);const value=raw&&raw.length<1_500_000?JSON.parse(raw):{};return value&&typeof value==='object'?value:{}}catch{return{}}}
function writeAll(value:Record<string,ServiceLog>){try{const keys=Object.keys(value);const kept=keys.length>20?Object.fromEntries(keys.slice(-20).map(key=>[key,value[key]])):value;localStorage.setItem(KEY,JSON.stringify(kept))}catch{/* the report is optional; never disturb live operation */}}
export function readServiceLog(presentationId:string):ServiceLog|undefined{return readAll()[presentationId]}
function update(presentationId:string,date:string,change:(log:ServiceLog)=>ServiceLog){const all=readAll(),current=all[presentationId]?.date===date?all[presentationId]:{presentationId,date,entries:[]};delete all[presentationId];all[presentationId]=change(current);writeAll(all)}

/** Records live takes (item changes) while ON AIR. */
export function ServiceLogController(){
 useEffect(()=>usePresentation.subscribe((state,previous)=>{
  if(!state.presentationId)return;const now=Date.now();
  if(state.onAir&&!previous.onAir)update(state.presentationId,state.date,log=>({...log,onAirAtMs:log.onAirAtMs??now,entries:log.entries}));
  if(state.onAir&&state.liveItemId&&state.liveItemId!==previous.liveItemId){
   const item=state.items.find(entry=>entry.id===state.liveItemId);if(item)update(state.presentationId,state.date,log=>{const entries=log.entries.slice(-400);const last=entries[entries.length-1];if(last&&!last.endedAtMs)last.endedAtMs=now;entries.push({itemId:item.id,title:item.title,type:item.type,sectionId:item.sectionId,startedAtMs:now});return{...log,entries}});
  }
  const session=state.serviceSession;
  if(state.onAir&&session&&(session.startedAtMs!==previous.serviceSession?.startedAtMs||session.plannedAtMs!==previous.serviceSession?.plannedAtMs||session.scheduledAtMs!==previous.serviceSession?.scheduledAtMs))update(state.presentationId,state.date,log=>({...log,...(session.startedAtMs?{serviceStartedAtMs:log.serviceStartedAtMs??session.startedAtMs}:{}),...(session.plannedAtMs?{plannedStartMs:session.plannedAtMs}:{}),...(session.scheduledAtMs?{scheduledStartMs:session.scheduledAtMs}:{})}));
  if(!state.onAir&&previous.onAir&&previous.presentationId)update(previous.presentationId,previous.date,log=>{const entries=[...log.entries];const last=entries[entries.length-1];if(last&&!last.endedAtMs)last.endedAtMs=now;return{...log,offAirAtMs:now,entries}});
 }),[]);
 return null;
}

const escape=(value:unknown)=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
const clock=(ms?:number)=>ms?new Date(ms).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}):'–';
const minutes=(ms:number)=>{const total=Math.round(ms/60000);return total>=60?formatDelayShort(total):`${total} Min.`};
const SECTION_NAMES:Record<string,string>={warmup:'Ankommen',pre:'Vorprogramm',service:'Gottesdienst',post:'Nachprogramm'};
export type ReportInput={title:string;date:string;serviceTime:string;eventTitle?:string;sections:ServiceSection[];items:ServiceItem[];log?:ServiceLog;generatedAtMs:number;church?:string};
/** Report for the church leadership: plan against what happened, songs with CCLI numbers, Bible passages, notes. */
export function buildServiceReportHtml(input:ReportInput){
 const order=new Map(input.sections.map(section=>[section.id,section.order]));
 const items=input.items.filter(item=>item.enabled!==false&&!item.disabled).sort((a,b)=>(order.get(a.sectionId)??0)-(order.get(b.sectionId)??0)||a.order-b.order);
 const service=items.filter(item=>item.sectionId==='service');
 const actual=new Map<string,number>();
 for(const entry of input.log?.entries??[]){const end=entry.endedAtMs??input.log?.offAirAtMs;if(end&&end>entry.startedAtMs)actual.set(entry.itemId,(actual.get(entry.itemId)??0)+end-entry.startedAtMs)}
 const sectionName=(id:string)=>SECTION_NAMES[id]??input.sections.find(section=>section.id===id)?.title??id;
 const rows=service.map((item,index)=>{const planned=Number(item.plannedDuration)||0,real=actual.get(item.id),diff=real!==undefined&&planned?real-planned:undefined;
  return `<tr><td>${index+1}</td><td>${escape(item.title)}</td><td>${planned?minutes(planned):'–'}</td><td>${real!==undefined?minutes(real):'–'}</td><td class="${diff!==undefined&&Math.abs(diff)>=120000?(diff>0?'over':'under'):''}">${diff===undefined?'–':`${diff>0?'+':diff<0?'−':''}${minutes(Math.abs(diff))}`}</td></tr>`}).join('');
 const plannedTotal=service.reduce((sum,item)=>sum+(Number(item.plannedDuration)||0),0),actualTotal=service.reduce((sum,item)=>sum+(actual.get(item.id)??0),0);
 const songs=items.filter(item=>item.type==='song').map(item=>`<tr><td>${escape(item.title)}</td><td>${escape(item.metadata.author)}</td><td>${escape(item.metadata.ccli??'')}</td><td>${escape(item.metadata.key??'')}</td><td>${escape(sectionName(item.sectionId))}</td></tr>`).join('');
 const bible=items.filter(item=>item.type==='bible').map(item=>`<li>${escape(item.title)}${item.metadata.translation?` <small>(${escape(item.metadata.translation)})</small>`:''}</li>`).join('');
 const notes=items.filter(item=>String(item.notes??'').trim()).map(item=>`<li><b>${escape(item.title)}:</b> ${escape(item.notes)}</li>`).join('');
 const log=input.log,planned=log?.plannedStartMs,started=log?.serviceStartedAtMs,delay=planned&&started?started-planned:undefined;
 const sectionsUsed=[...new Set(items.map(item=>item.sectionId))].map(id=>`<li>${escape(sectionName(id))}: ${items.filter(item=>item.sectionId===id).length} Elemente</li>`).join('');
 return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>${escape(input.title)}</title><style>
@page{size:A4;margin:18mm 16mm}body{font-family:Inter,"Segoe UI",Arial,sans-serif;color:#1c2529;font-size:10.5pt;line-height:1.4}
h1{font-size:20pt;margin:0 0 2mm}h2{font-size:12.5pt;margin:7mm 0 2mm;color:#1f5a64;border-bottom:1px solid #c9d6d9;padding-bottom:1mm}
.meta{color:#56676c;margin-bottom:4mm}.facts{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm;margin:4mm 0}
.facts div{border:1px solid #d5e0e2;border-radius:2mm;padding:2.5mm}.facts small{display:block;color:#56676c;font-size:8.5pt}.facts b{font-size:13pt}
table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:1.6mm 2mm;border-bottom:1px solid #e1e8ea;vertical-align:top}th{font-size:9pt;color:#56676c;font-weight:600}
td.over{color:#b3261e;font-weight:600}td.under{color:#2c6b3a;font-weight:600}tfoot td{font-weight:700;border-top:1.5px solid #9fb3b8}
ul{margin:0;padding-left:5mm}footer{margin-top:9mm;color:#7a898d;font-size:8.5pt}
</style></head><body>
<h1>Gottesdienst-Bericht</h1>
<div class="meta">${escape(input.title)} · ${escape(input.date)}${input.eventTitle?` · ${escape(input.eventTitle)}`:''}${input.church?` · ${escape(input.church)}`:''}</div>
<div class="facts"><div><small>Geplanter Beginn</small><b>${escape(input.serviceTime||clock(planned))}</b></div><div><small>Tatsächlicher Beginn</small><b>${clock(started)}</b></div><div><small>Verspätung</small><b>${delay!==undefined?(delay>30000?`+${minutes(delay)}`:'keine'):'–'}</b></div><div><small>Dauer Gottesdienst</small><b>${actualTotal?minutes(actualTotal):'–'}</b></div></div>
${log?.entries.length?'':'<p><i>Für diese Präsentation liegen auf diesem Computer keine Live-Daten vor. Der Bericht zeigt den Plan.</i></p>'}
<h2>Ablauf des Gottesdienstes</h2>
<table><thead><tr><th>#</th><th>Element</th><th>Geplant</th><th>Tatsächlich</th><th>Abweichung</th></tr></thead><tbody>${rows||'<tr><td colspan="5">Keine Elemente</td></tr>'}</tbody>
<tfoot><tr><td></td><td>Summe</td><td>${plannedTotal?minutes(plannedTotal):'–'}</td><td>${actualTotal?minutes(actualTotal):'–'}</td><td>${plannedTotal&&actualTotal?`${actualTotal>=plannedTotal?'+':'−'}${minutes(Math.abs(actualTotal-plannedTotal))}`:'–'}</td></tr></tfoot></table>
<h2>Lieder</h2>${songs?`<table><thead><tr><th>Titel</th><th>Autoren</th><th>CCLI-Nr.</th><th>Tonart</th><th>Bereich</th></tr></thead><tbody>${songs}</tbody></table>`:'<p>Keine Lieder.</p>'}
<h2>Bibeltexte</h2>${bible?`<ul>${bible}</ul>`:'<p>Keine Bibeltexte.</p>'}
<h2>Bereiche</h2><ul>${sectionsUsed}</ul>
${notes?`<h2>Notizen</h2><ul>${notes}</ul>`:''}
<footer>Erstellt mit GottesdienstRegie am ${new Date(input.generatedAtMs).toLocaleString('de-DE')}.</footer>
</body></html>`;
}
