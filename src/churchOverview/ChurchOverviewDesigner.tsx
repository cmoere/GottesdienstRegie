import {usePresentation,type ServiceItem} from '../store';
import {useI18n} from '../i18n';
import {churchOverviewTypes,isChurchOverviewType} from './item';
import {normalizeOverviewSettings} from './model';

/** Settings of the communion and service overview: heading, preview period and number of dates. */
export function ChurchOverviewDesigner({item,canEdit}:{item:ServiceItem;canEdit:boolean}){
 const {tx}=useI18n();
 if(!isChurchOverviewType(item.type))return null;
 const kind=churchOverviewTypes[item.type],settings=normalizeOverviewSettings(kind,item.metadata);
 const update=(patch:Record<string,string|number>)=>usePresentation.getState().updateItem(item.id,{metadata:{...item.metadata,...patch}});
 return <fieldset className="church-overview-designer">
  <legend>{kind==='communion'?tx('Abendmahlsübersicht'):tx('Gottesdienstübersicht')}</legend>
  <p>{kind==='communion'?tx('Die Termine kommen automatisch aus den Abendmahl-Angaben der Veranstaltungen und den Serienregeln. Ausfälle, Verschiebungen und Nachholtermine werden gekennzeichnet.'):tx('Alle Veranstaltungen mit der Kennzeichnung „Gottesdienst“ – mit Raum, Einlass, Abendmahl, Ausfällen und Verspätungen.')}</p>
  <label>{tx('Überschrift')}<input disabled={!canEdit} maxLength={80} placeholder={kind==='communion'?tx('Abendmahl'):tx('Gottesdienste')} value={String(item.metadata.overviewHeading??'')} onChange={event=>update({overviewHeading:event.target.value})}/></label>
  <label>{tx('Vorschau (Tage)')}<input type="number" min={1} max={365} disabled={!canEdit} value={settings.days} onChange={event=>update({overviewDays:Math.max(1,Math.min(365,Math.round(Number(event.target.value)||1)))})}/></label>
  <label>{tx('Höchstens Termine')}<input type="number" min={1} max={12} disabled={!canEdit} value={settings.limit} onChange={event=>update({overviewLimit:Math.max(1,Math.min(12,Math.round(Number(event.target.value)||1)))})}/></label>
 </fieldset>;
}
