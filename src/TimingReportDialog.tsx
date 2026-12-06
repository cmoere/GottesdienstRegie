import {useEffect,useRef} from 'react';
import {useTimingReport} from './SlideTimingRecorder';
import {bufferTone,timingText} from '../shared/slideTiming';
import {useI18n} from './i18n';
import './timingReport.css';

const duration=(ms:number)=>timingText(ms).slice(1);
/** After OFF AIR: planned against actual time per service item, so the next running order can be planned better. */
export function TimingReportDialog(){
 const {tx}=useI18n(),rows=useTimingReport(s=>s.rows),dismissed=useTimingReport(s=>s.dismissed),dialog=useRef<HTMLDialogElement>(null);
 const open=!dismissed&&rows.length>0;
 useEffect(()=>{const element=dialog.current;if(!open||!element)return;if(element.showModal&&!element.open)element.showModal();else element.setAttribute('open','')},[open]);
 if(!open)return null;
 const close=()=>useTimingReport.getState().dismiss();
 const planned=rows.reduce((sum,row)=>sum+row.plannedMs,0),actual=rows.reduce((sum,row)=>sum+row.actualMs,0);
 // Positive deviation means the item took longer than planned (shown red like a delay).
 const cell=(ms:number)=><td className="timing-report-deviation"><span data-tone={bufferTone(-ms)}>{timingText(ms)}</span></td>;
 return <dialog ref={dialog} className="timing-report-dialog" aria-labelledby="timing-report-title" onCancel={event=>{event.preventDefault();close()}}>
  <h2 id="timing-report-title">{tx('Zeitauswertung')}</h2>
  <table>
   <thead><tr><th scope="col">{tx('Ablauf')}</th><th scope="col">{tx('Geplant')}</th><th scope="col">{tx('Tatsächlich')}</th><th scope="col">{tx('Abweichung')}</th></tr></thead>
   <tbody>{rows.map(row=><tr key={row.itemId}><th scope="row">{row.title}</th><td>{duration(row.plannedMs)}</td><td>{duration(row.actualMs)}</td>{cell(row.actualMs-row.plannedMs)}</tr>)}</tbody>
   <tfoot><tr><th scope="row">{tx('Gesamt')}</th><td>{duration(planned)}</td><td>{duration(actual)}</td>{cell(actual-planned)}</tr></tfoot>
  </table>
  <div className="timing-report-actions"><button type="button" onClick={close} autoFocus>{tx('Schließen')}</button></div>
 </dialog>;
}
