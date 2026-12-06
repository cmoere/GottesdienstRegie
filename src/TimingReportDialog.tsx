import {useEffect,useRef} from 'react';
import {useTimingReport} from './SlideTimingRecorder';
import {bufferTone,timingText} from '../shared/slideTiming';
import {useI18n} from './i18n';
import './timingReport.css';

const duration=(ms:number)=>timingText(ms).slice(1);
const clock=(ms:number|undefined)=>ms===undefined?'':new Date(ms).toLocaleTimeString('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit'});
/** After OFF AIR: planned against actual time per service item, so the next running order can be planned better. */
export function TimingReportDialog(){
 const {tx}=useI18n(),rows=useTimingReport(s=>s.rows),dismissed=useTimingReport(s=>s.dismissed),dialog=useRef<HTMLDialogElement>(null);
 const open=!dismissed&&rows.length>0;
 useEffect(()=>{const element=dialog.current;if(!open||!element)return;if(element.showModal&&!element.open)element.showModal();else element.setAttribute('open','')},[open]);
 if(!open)return null;
 const close=()=>useTimingReport.getState().dismiss();
 // The sermon row overlaps the items it spans, so it is shown separately and not added to the total.
 const items=rows.filter(row=>row.kind!=='sermon'),sermon=rows.find(row=>row.kind==='sermon');
 const planned=items.reduce((sum,row)=>sum+row.plannedMs,0),actual=items.reduce((sum,row)=>sum+row.actualMs,0);
 // Positive deviation means the item took longer than planned (shown red like a delay).
 const cell=(ms:number)=><td className="timing-report-deviation"><span data-tone={bufferTone(-ms)}>{timingText(ms)}</span></td>;
 return <dialog ref={dialog} className="timing-report-dialog" aria-labelledby="timing-report-title" onCancel={event=>{event.preventDefault();close()}}>
  <h2 id="timing-report-title">{tx('Zeitauswertung')}</h2>
  <table>
   <thead><tr><th scope="col">{tx('Ablauf')}</th><th scope="col">{tx('Geplant')}</th><th scope="col">{tx('Tatsächlich')}</th><th scope="col">{tx('Abweichung')}</th></tr></thead>
   <tbody>{items.map(row=><tr key={row.itemId}><th scope="row">{row.title}</th><td>{duration(row.plannedMs)}</td><td>{duration(row.actualMs)}</td>{cell(row.actualMs-row.plannedMs)}</tr>)}
    {sermon&&<tr className="timing-report-sermon"><th scope="row">{tx('Predigt')} · {clock(sermon.startedAtMs)}–{clock(sermon.endedAtMs)}</th><td>{sermon.plannedMs?duration(sermon.plannedMs):'–'}</td><td>{duration(sermon.actualMs)}</td>{sermon.plannedMs?cell(sermon.actualMs-sermon.plannedMs):<td/>}</tr>}</tbody>
   <tfoot><tr><th scope="row">{tx('Gesamt')}</th><td>{duration(planned)}</td><td>{duration(actual)}</td>{cell(actual-planned)}</tr></tfoot>
  </table>
  <div className="timing-report-actions"><button type="button" onClick={close} autoFocus>{tx('Schließen')}</button></div>
 </dialog>;
}
