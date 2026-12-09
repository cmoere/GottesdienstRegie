import {UiIcon} from '../icons/UiIcon';
import type {OverviewKind,OverviewRow} from './model';
import {useOverviewRowsJson} from './live';
import './styles.css';

function readRows(value:unknown):OverviewRow[]{try{const rows=JSON.parse(String(value??'[]'));return Array.isArray(rows)?rows as OverviewRow[]:[]}catch{return []}}

/** Communion overview and service overview slide; data is prepared in the control window (see model.ts). */
export function ChurchOverviewView({kind,properties}:{kind:OverviewKind;properties:Record<string,unknown>}){
 const rows=readRows(useOverviewRowsJson(kind,properties,properties.overviewRowsJson)),days=Number(properties.overviewDays)||(kind==='communion'?15:21);
 const heading=String(properties.overviewHeading??'').trim()||(kind==='communion'?'Abendmahl':'Gottesdienste');
 const kicker=kind==='communion'?'Nächste Abendmahlstermine':'Nächste Gottesdienste';
 return <section className={'church-overview church-overview-'+kind} aria-label={heading}>
  <header><span className="church-overview-mark"><UiIcon name={kind==='communion'?'communion':'church'} aria-hidden="true"/></span><div><small>{kicker}</small><h2>{heading}</h2></div></header>
  {rows.length===0?<p className="church-overview-empty">{kind==='communion'?`In den nächsten ${days} Tagen ist kein Abendmahl geplant.`:`In den nächsten ${days} Tagen sind keine Gottesdienste eingetragen.`}</p>:
  <ol>{rows.map(row=><OverviewLine key={row.id} kind={kind} row={row}/>)}</ol>}
 </section>;
}

function OverviewLine({kind,row}:{kind:OverviewKind;row:OverviewRow}){
 const communion=row.communion,communionOff=communion&&(communion.state==='cancelled'||communion.state==='moved');
 const struck=row.cancelled||(kind==='communion'&&communionOff);
 return <li className="church-overview-row" data-struck={struck} data-cancelled={row.cancelled}>
  <div className="church-overview-when"><b>{row.dateLabel}</b><span>{row.delayed&&row.plannedTime?<><s>{row.plannedTime}</s> <em>{row.time}</em></>:row.time}{row.admission?<small>Einlass {row.admission}</small>:null}</span></div>
  <div className="church-overview-what">
   <strong>{communion&&<span className="church-overview-cup" data-off={Boolean(communionOff)} title={communionOff?'Abendmahl entfällt':'Abendmahl'}><UiIcon name={communionOff?'communion_off':'communion'} aria-hidden="true"/></span>}<span className="church-overview-title">{row.title}</span></strong>
   <span className="church-overview-tags">
    {row.cancelled&&<i className="danger">Fällt aus</i>}
    {!row.cancelled&&communion?.state==='cancelled'&&<i className="danger">Abendmahl entfällt</i>}
    {communion?.state==='moved'&&<i className="danger">{(kind==='services'?'Abendmahl verschoben':'Verschoben')+(row.movedToLabel?' auf den '+row.movedToLabel:'')}</i>}
    {communion?.state==='makeup'&&!row.cancelled&&<i className="info">Nachholtermin{row.makeupFromLabel?' für '+row.makeupFromLabel:''}</i>}
    {row.delayed&&!row.cancelled&&<i className="warn">Verspätet{row.delayReason?' · '+row.delayReason:''}</i>}
    {communion?.note&&<i className="info">{communion.note}</i>}
    {row.note&&kind==='services'&&<i>{row.note}</i>}
   </span>
  </div>
  <div className="church-overview-where">{row.plannedLocation?<><s>{row.plannedLocation}</s><em>{row.location}</em></>:<span>{row.location}</span>}</div>
 </li>;
}
