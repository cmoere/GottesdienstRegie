import {usePresentation,type ServiceItem} from '../store';
import {useI18n} from '../i18n';
import {donationValues,type DonationField} from './model';
import {publicSocialUrl} from '../socialNetworks/model';
const publicDonationUrlValid=(value:string)=>Boolean(publicSocialUrl(value));
import './styles.css';
/** Editor of the donation slide; every change is stored in the item metadata at once. */
export function DonationDesigner({item,canEdit}:{item:ServiceItem;canEdit:boolean}){
 const {tx}=useI18n(),current=usePresentation(state=>state.items.find(value=>value.id===item.id))??item,value=donationValues(current.metadata);
 const save=(field:DonationField,text:string)=>{if(!canEdit)return;const latest=usePresentation.getState().items.find(entry=>entry.id===item.id);if(latest)usePresentation.getState().updateItem(item.id,{metadata:{...latest.metadata,[field]:text}})};
 const fields:[DonationField,string,number][]=[['donationHeading',tx('Überschrift'),120],['donationRecipient',tx('Empfänger'),120],['donationIban','IBAN',42],['donationBic','BIC',11],['donationBank',tx('Bank'),80],['donationPurpose',tx('Verwendungszweck'),120],['donationUrl',tx('Link zum Online-Spenden (QR-Code)'),1000],['donationUrlLabel',tx('Beschriftung unter dem QR-Code'),60]];
 return <fieldset className="donation-designer" disabled={!canEdit}><legend>{tx('Spenden')}</legend>
  {fields.slice(0,1).map(([field,label,max])=><label key={field}>{label}<input maxLength={max} value={value[field]} onChange={event=>save(field,event.target.value)}/></label>)}
  <label>{tx('Text')}<textarea rows={3} maxLength={400} value={value.donationText} onChange={event=>save('donationText',event.target.value)}/></label>
  {fields.slice(1).map(([field,label,max])=><label key={field}>{label}<input maxLength={max} type={field==='donationUrl'?'url':'text'} value={value[field]} onChange={event=>save(field,event.target.value)}/></label>)}
  {value.donationUrl.trim()&&!publicDonationUrlValid(value.donationUrl)&&<p role="alert">{tx('Bitte einen gültigen öffentlichen HTTPS-Link ohne Zugangsdaten eingeben.')}</p>}
  <p>{tx('Leere Angaben werden auf der Folie nicht angezeigt.')}</p>
 </fieldset>;
}
