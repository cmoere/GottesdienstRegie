import {useMemo} from 'react';
import {qrImage} from '../qrImage';
import {donationUrl,donationValues,formatIban} from './model';
import './styles.css';
/** Donation slide: thank-you text, bank details and an optional QR code for online giving. */
export function DonationView({properties}:{properties:Record<string,unknown>}){
 const value=donationValues(properties),url=donationUrl(properties),qr=useMemo(()=>url?qrImage(url):'',[url]);
 const rows:[string,string][]=([['Empfänger',value.donationRecipient],['IBAN',formatIban(value.donationIban)],['BIC',value.donationBic],['Bank',value.donationBank],['Verwendungszweck',value.donationPurpose]] as [string,string][]).filter(([,text])=>text.trim());
 return <section className="donation-view" aria-label="Spenden">
  <div className="donation-copy"><span className="donation-kicker">Spenden</span><h2>{value.donationHeading}</h2>{value.donationText&&<p>{value.donationText}</p>}
   {rows.length>0&&<dl className="donation-bank">{rows.map(([label,text])=><div key={label}><dt>{label}</dt><dd data-iban={label==='IBAN'}>{text}</dd></div>)}</dl>}
  </div>
  {qr&&<figure className="donation-qr"><img src={qr} alt={'QR-Code: '+value.donationUrlLabel} data-qr-value={url}/><figcaption>{value.donationUrlLabel}</figcaption></figure>}
 </section>;
}
