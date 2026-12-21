import {usePresentation,type ServiceItem} from '../store';
import {useI18n} from '../i18n';
import {donationValues,donationMethods,donationProviders,MAX_DONATION_METHODS,type DonationField,type DonationMethod} from './model';
import {brandIcons} from '../socialNetworks/brandIcons';
import {socialIconStyle} from '../socialNetworks/SocialPlatformIcon';
import {publicSocialUrl} from '../socialNetworks/model';
const publicDonationUrlValid=(value:string)=>Boolean(publicSocialUrl(value));
import './styles.css';
/** Editor of the donation slide; every change is stored in the item metadata at once. */
export function DonationDesigner({item,canEdit}:{item:ServiceItem;canEdit:boolean}){
 const {tx}=useI18n(),current=usePresentation(state=>state.items.find(value=>value.id===item.id))??item,value=donationValues(current.metadata);
 const methods=donationMethods(current.metadata);
 const saveMethods=(rows:DonationMethod[])=>{if(!canEdit)return;const latest=usePresentation.getState().items.find(entry=>entry.id===item.id);if(latest)usePresentation.getState().updateItem(item.id,{metadata:{...latest.metadata,donationMethods:JSON.stringify(rows)}})};
 const providerName=(id:DonationMethod['provider'])=>id==='website'?tx('Andere Webseite'):brandIcons[id].name;
 const save=(field:DonationField,text:string)=>{if(!canEdit)return;const latest=usePresentation.getState().items.find(entry=>entry.id===item.id);if(latest)usePresentation.getState().updateItem(item.id,{metadata:{...latest.metadata,[field]:text}})};
 const fields:[DonationField,string,number][]=[['donationHeading',tx('Überschrift'),120],['donationRecipient',tx('Empfänger'),120],['donationIban','IBAN',42],['donationBic','BIC',11],['donationBank',tx('Bank'),80],['donationPurpose',tx('Verwendungszweck'),120],['donationUrl',tx('Link zum Online-Spenden (QR-Code)'),1000],['donationUrlLabel',tx('Beschriftung unter dem QR-Code'),60]];
 return <fieldset className="donation-designer" disabled={!canEdit}><legend>{tx('Spenden')}</legend>
  {fields.slice(0,1).map(([field,label,max])=><label key={field}>{label}<input maxLength={max} value={value[field]} onChange={event=>save(field,event.target.value)}/></label>)}
  <label>{tx('Text')}<textarea rows={3} maxLength={400} value={value.donationText} onChange={event=>save('donationText',event.target.value)}/></label>
  {fields.slice(1).map(([field,label,max])=><label key={field}>{label}<input maxLength={max} type={field==='donationUrl'?'url':'text'} value={value[field]} onChange={event=>save(field,event.target.value)}/></label>)}
  {value.donationUrl.trim()&&!publicDonationUrlValid(value.donationUrl)&&<p role="alert">{tx('Bitte einen gültigen öffentlichen HTTPS-Link ohne Zugangsdaten eingeben.')}</p>}
  <fieldset className="donation-methods-editor"><legend>{tx('Weitere Spendenmöglichkeiten')}</legend>
   <p>{tx('Zum Beispiel PayPal, Stripe, Klarna, Apple Pay oder Google Pay. Jede Möglichkeit erhält auf der Folie einen eigenen QR-Code.')}</p>
   {methods.map((method,index)=><div key={method.id} className="donation-method-row">
    <label>{tx('Anbieter {value1}',{value1:index+1})}<select value={method.provider} onChange={event=>saveMethods(methods.map(row=>row.id===method.id?{...row,provider:event.target.value as DonationMethod['provider']}:row))}>{donationProviders.map(id=><option key={id} value={id}>{providerName(id)}</option>)}</select></label>
    <label>{tx('Link {value1}',{value1:index+1})}<input type="url" maxLength={1000} value={method.url} onChange={event=>saveMethods(methods.map(row=>row.id===method.id?{...row,url:event.target.value}:row))}/></label>
    <label>{tx('Beschriftung {value1}',{value1:index+1})}<input maxLength={60} value={method.label} placeholder={providerName(method.provider)} onChange={event=>saveMethods(methods.map(row=>row.id===method.id?{...row,label:event.target.value}:row))}/></label>
    {method.url.trim()&&!publicDonationUrlValid(method.url)&&<p role="alert">{tx('Bitte einen gültigen öffentlichen HTTPS-Link ohne Zugangsdaten eingeben.')}</p>}
    <button type="button" onClick={()=>saveMethods(methods.filter(row=>row.id!==method.id))}>{tx('Entfernen')}</button>
   </div>)}
   <label>{tx('Symbolstil')}<select value={socialIconStyle(current.metadata.donationIconStyle)} onChange={event=>{if(!canEdit)return;const latest=usePresentation.getState().items.find(entry=>entry.id===item.id);if(latest)usePresentation.getState().updateItem(item.id,{metadata:{...latest.metadata,donationIconStyle:event.target.value}})}}><option value="auto">{tx('Automatisch (wie das Netzwerk)')}</option><option value="tile">{tx('Farbige Kachel')}</option><option value="transparent">{tx('Transparent (ohne Hintergrund)')}</option></select></label>
   <button type="button" disabled={methods.length>=MAX_DONATION_METHODS} onClick={()=>saveMethods([...methods,{id:crypto.randomUUID(),provider:'paypal',url:'',label:''}])}>{tx('Spendenmöglichkeit hinzufügen')}</button>
  </fieldset>
  <p>{tx('Leere Angaben werden auf der Folie nicht angezeigt.')}</p>
 </fieldset>;
}
