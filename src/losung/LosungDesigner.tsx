import {useContext,useSyncExternalStore} from 'react';
import {usePresentation,type ServiceItem} from '../store';
import {useI18n} from '../i18n';
import {losungSettings,losungMinimumDuration} from '../../shared/losung';
import {ExternalLoopContext} from '../externalLoop/context';
import {externalRequestForSettings} from '../externalLoop/model';
import {RecommendedDuration} from '../RecommendedDuration';
export function LosungDesigner({item,canEdit}:{item:ServiceItem;canEdit:boolean}){
 const {tx}=useI18n(),current=usePresentation(state=>state.items.find(value=>value.id===item.id))??item,settings=losungSettings(current.metadata),controller=useContext(ExternalLoopContext);
 useSyncExternalStore(controller?.subscribe??(()=>()=>{}),controller?.getVersion??(()=>0));
 const payload=controller?.peek(externalRequestForSettings(settings)).snapshot?.payload;
 const recommended=payload?.kind==='losung'?losungMinimumDuration(payload,0)/1000:0;
 const minimum=payload?.kind==='losung'?Math.ceil(losungMinimumDuration(payload,settings.durationSeconds)/1000):settings.durationSeconds;
 const change=(patch:Record<string,string|number|boolean>)=>{const latest=usePresentation.getState().items.find(value=>value.id===item.id)??current,metadata={...latest.metadata,...patch};usePresentation.getState().updateItem(item.id,{metadata,plannedDuration:Math.max(5000,Math.min(86400000,(Number(metadata.durationSeconds)||30)*1000))})};
 return <fieldset className="losung-designer" disabled={!canEdit}><legend>{tx('Losung')}</legend>
  <label>{tx('Losungsart')}<select aria-label={tx('Losungsart')} value={settings.mode} onChange={event=>change({losungMode:event.target.value})}><option value="tag">{tx('Tageslosung')}</option><option value="monat">{tx('Monatsspruch')}</option><option value="jahr">{tx('Jahreslosung')}</option><option value="random">{tx('Zufall')}</option><option value="aktuell">{tx('Alle drei nacheinander')}</option></select></label>
  {settings.mode==='random'&&<label><input type="checkbox" checked={settings.excludeTag} onChange={event=>change({losungExcludeTag:event.target.checked})}/>{tx('Zufall ohne Tageslosung, sofern möglich')}</label>}
  {settings.mode==='jahr'&&<><label><input type="checkbox" checked={settings.year===null} onChange={event=>change({losungYear:event.target.checked?0:new Date().getFullYear()})}/>{tx('Aktuelles Jahr verwenden')}</label>{settings.year!==null&&<label>{tx('Jahr')}<input type="number" min="1" max="9999" value={settings.year} onChange={event=>change({losungYear:Math.max(1,Math.min(9999,Number(event.target.value)||1))})}/></label>}</>}
  <label>{tx('Anzeigedauer (Sekunden)')}<input type="number" min="5" max="86400" value={settings.durationSeconds} onChange={event=>change({durationSeconds:Math.max(5,Math.min(86400,Number(event.target.value)||5))})}/></label>
  <RecommendedDuration seconds={recommended} current={settings.durationSeconds} canEdit={canEdit} onApply={value=>change({durationSeconds:Math.max(5,value)})}/>
  <p>{tx('Die Mindestdauer berücksichtigt den Bibelvers, den Lehrtext und alle angezeigten Losungen.')} {minimum} s</p>
  <p>{tx('Die Losungen aktualisieren sich automatisch nach Europe/Berlin. Fehlende oder veraltete Losungen werden übersprungen.')}</p>
 </fieldset>;
}
