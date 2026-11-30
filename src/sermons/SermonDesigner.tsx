import {sermonSettings} from '../../shared/sermons';
import {usePresentation,type ServiceItem} from '../store';
import {useI18n} from '../i18n';
export function SermonDesigner({item,canEdit}:{item:ServiceItem;canEdit:boolean}){
 const {tx}=useI18n(),current=usePresentation(state=>state.items.find(value=>value.id===item.id))??item,settings=sermonSettings(current.metadata);
 const change=(patch:Record<string,string|number>)=>{
  const latest=usePresentation.getState().items.find(value=>value.id===item.id)??current;
  const metadata={...latest.metadata,...patch},duration=Math.max(5000,Math.min(3600000,Number(metadata.durationMs)||latest.plannedDuration||60000));
  usePresentation.getState().updateItem(item.id,{metadata:{...metadata,durationMs:duration},plannedDuration:duration});
 };
 return <fieldset className="sermon-designer" disabled={!canEdit}><legend>{tx('Predigten')}</legend>
  <label>{tx('Ansicht')}<select aria-label={tx('Ansicht')} value={settings.layout} onChange={e=>change({sermonLayout:e.target.value})}><option value="single">{tx('Einzelpredigt')}</option><option value="overview">{tx('Terminübersicht')}</option></select></label>
  <label>{tx('Letzte Predigttermine')}<input type="number" min="1" max="12" value={settings.count} onChange={e=>change({sermonCount:Math.max(1,Math.min(12,Math.round(Number(e.target.value)||1)))})}/></label>
  <label>{tx('Anzeigedauer (Sekunden)')}<input type="number" min="5" max="3600" value={(current.plannedDuration||60000)/1000} onChange={e=>change({durationMs:Math.max(5,Math.min(3600,Number(e.target.value)||5))*1000})}/></label>
  <p>{tx('Die letzten Sonntage und Heiligabend werden automatisch berücksichtigt. Der heutige Termin erscheint ab 13:30 Uhr (Europe/Berlin).')}</p>
  <p>{tx('Die Ansichten wechseln innerhalb der Anzeigedauer automatisch. Nicht öffentliche Predigten zeigen ausschließlich den Verfügbarkeitshinweis.')}</p>
 </fieldset>;
}
