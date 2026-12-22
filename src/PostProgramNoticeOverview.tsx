import {useMemo,useState} from 'react';
import {useI18n} from './i18n';
import {UiIcon} from './icons/UiIcon';
import {PostProgramRoomNoticeView} from './PostProgramRoomNotice';
import {createTestEvents} from './community/postProgramTestData';
import {LEAVE_ROOM_TEXT,type PostProgramRoomNoticeSnapshot} from './community/PostProgramRoomNoticeService';

/** Overview page of the protected room notice: what it does, plus a live preview with sample data. */
export function PostProgramNoticeOverview(){
 const {tx}=useI18n(),[mode,setMode]=useState<'next-events'|'leave-room'>('next-events');
 const snapshot=useMemo<PostProgramRoomNoticeSnapshot>(()=>({sessionId:0,headerColor:'#699F3E',page:0,pageCount:1,startedAtMs:Date.now(),notice:mode==='leave-room'?{type:'leave-room',text:LEAVE_ROOM_TEXT}:{type:'next-events',events:createTestEvents('next-events:8:mixed',new Date())}}),[mode]);
 const facts:[string,string][]=[
  ['schedule',tx('Diese Folie steht immer am Anfang des Nachprogramms. Sie kann nicht bearbeitet, entfernt oder dupliziert werden.')],
  ['timer',tx('Mindestens 60 Sekunden sichtbar.')],
  ['undo',tx('Zurückschalten geht jederzeit, Weiterschalten erst nach einer Minute. Kommt die Folie wieder, beginnt die Minute von vorn.')],
  ['description',tx('Zeilen wie beim Saalscreen, nur eine Seite ohne Seitenwechsel: Veranstaltungen in diesem Raum in den nächsten 120 Minuten oder seit höchstens 15 Minuten begonnen; entfallene und bald endende nie.')],
  ['experiment',tx('Zum Prüfen: Testbetrieb starten → Raum verlassen oder Testveranstaltung.')],
 ];
 return <section className="production-workspace production-empty post-notice-overview">
  <header className="post-notice-overview-head"><span className="post-notice-overview-badge"><UiIcon name="lock"/>{tx('Systemfolie')}</span><h2>{tx("Nächste Veranstaltung / Raum verlassen")}</h2><p>{tx("Geschützte Systemfolie · wird automatisch aus der verknüpften Veranstaltung und dem Raum vorbereitet.")}</p></header>
  <div className="post-notice-overview-body">
   <div className="post-notice-overview-preview">
    <div className="segmented-switch" role="radiogroup" aria-label={tx('Vorschau')}>{([['next-events',tx('Nächste Veranstaltungen')],['leave-room',tx('Raum verlassen')]] as const).map(([value,label])=><button key={value} type="button" role="radio" aria-checked={mode===value} className={mode===value?'active':''} onClick={()=>setMode(value)}>{label}</button>)}</div>
    <div className="post-notice-overview-frame" aria-label={tx('Vorschau')}><PostProgramRoomNoticeView snapshot={snapshot}/></div>
    <small>{tx('Vorschau mit Beispieldaten')}</small>
   </div>
   <ul className="post-notice-overview-facts">{facts.map(([icon,text])=><li key={icon}><UiIcon name={icon}/><span>{text}</span></li>)}</ul>
  </div>
 </section>;
}
