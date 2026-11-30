import type {SermonSlot,SermonSnapshot} from '../../shared/sermons';
import {useState} from 'react';
import {UiIcon as Icon} from '../icons/UiIcon';
import './styles.css';
export function sermonDateLabel(date:string){return new Intl.DateTimeFormat('de-DE',{timeZone:'UTC',weekday:'short',day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date(date+'T12:00:00Z'))}
function SpeakerPhoto({url}:{url:string}){const [failed,setFailed]=useState(false);return failed?<Icon name="record_voice_over"/>:<img src={url} alt="" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>}
export function SermonView({slots,state,layout,page}:{slots:SermonSlot[];state:SermonSnapshot['state'];layout:'single'|'overview';page:number}){
 const pages=layout==='single'?slots.length:Math.ceil(slots.length/4),safePage=pages?Math.max(0,page)%pages:0;
 const visible=layout==='single'?slots.slice(safePage,safePage+1):slots.slice(safePage*4,safePage*4+4);
 return <section className={`sermon-slide sermon-${layout}`} aria-label="Predigten">
  <header className="sermon-header"><span><Icon name="menu_book"/>Predigten</span>{pages>1&&<small>{safePage+1} / {pages}</small>}</header>
  {state!=='ready'?<div className="sermon-status" role="status">{state==='loading'?<><span className="sermon-spinner"/>Predigten werden geladen …</>:'Die Predigten konnten nicht geladen werden.'}</div>:
   !visible.length?<div className="sermon-status">Keine Predigttermine vorhanden.</div>:<div className="sermon-cards">{visible.map(slot=><article key={slot.date} className={!slot.sermon?'sermon-unavailable':''}>
    <div className="sermon-date"><time dateTime={slot.date}>{sermonDateLabel(slot.date)}</time>{slot.sermon?.isNew&&<span className="sermon-new">NEU</span>}</div>
    {slot.sermon?<><h2 className={slot.sermon.title.length>100?'sermon-long-title':''}>{slot.sermon.title}</h2>
     {(slot.sermon.speakers||slot.sermon.photos.length>0)&&<div className="sermon-speakers">{slot.sermon.photos.length?<div className="sermon-photos">{slot.sermon.photos.slice(0,4).map(url=><SpeakerPhoto key={url} url={url}/>)}</div>:<Icon name="record_voice_over"/>}{slot.sermon.speakers&&<span>{slot.sermon.speakers}</span>}</div>}
     {slot.sermon.passage&&<p className="sermon-passage"><Icon name="menu_book"/>{slot.sermon.passage}</p>}
     {slot.sermon.series.length>0&&<div className="sermon-series">{slot.sermon.series.map((label,i)=><p key={i}>{label}</p>)}</div>}
    </>:<p>Diese Predigt ist nicht öffentlich verfügbar.</p>}
   </article>)}</div>}
 </section>;
}
