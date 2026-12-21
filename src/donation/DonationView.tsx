import {useMemo} from 'react';
import {qrImage} from '../qrImage';
import {donationUrl,donationValues,formatIban,visibleDonationMethods,type DonationMethod} from './model';
import {SocialPlatformIcon,socialIconStyle,type SocialIconStyle} from '../socialNetworks/SocialPlatformIcon';
import {brandIcons} from '../socialNetworks/brandIcons';
import './styles.css';
/** Donation slide: thank-you text, bank details and an optional QR code for online giving. */
export function DonationView({properties}:{properties:Record<string,unknown>}){
 const value=donationValues(properties),url=donationUrl(properties),qr=useMemo(()=>url?qrImage(url):'',[url]),methods=visibleDonationMethods(properties);
 const rows:[string,string][]=([['Empfänger',value.donationRecipient],['IBAN',formatIban(value.donationIban)],['BIC',value.donationBic],['Bank',value.donationBank],['Verwendungszweck',value.donationPurpose]] as [string,string][]).filter(([,text])=>text.trim());
 return <section className="donation-view" aria-label="Spenden">
  <div className="donation-copy"><h2>{value.donationHeading}</h2>{value.donationText&&<p>{value.donationText}</p>}
   {rows.length>0&&<dl className="donation-bank">{rows.map(([label,text])=><div key={label}><dt>{label}</dt><dd data-iban={label==='IBAN'}>{text}</dd></div>)}</dl>}
  </div>
  {(qr||methods.length>0)&&<div className="donation-side" data-methods={methods.length}>
  {qr&&<figure className="donation-qr"><img src={qr} alt={'QR-Code: '+value.donationUrlLabel} data-qr-value={url}/><figcaption>{value.donationUrlLabel}</figcaption></figure>}
  {methods.length>0&&<ul className="donation-methods" aria-label="Weitere Spendenmöglichkeiten">{methods.map(method=><DonationMethodTile key={method.id} method={method} compact={Boolean(qr)||methods.length>2} variant={socialIconStyle(properties.donationIconStyle)}/>)}</ul>}
  </div>}
 </section>;
}

function DonationMethodTile({method,compact,variant}:{method:DonationMethod;compact:boolean;variant:SocialIconStyle}){
 const qr=useMemo(()=>qrImage(method.url),[method.url]),name=method.label.trim()||(method.provider==='website'?'Online spenden':brandIcons[method.provider].name);
 return <li className="donation-method" data-compact={compact}><img src={qr} alt={'QR-Code: '+name} data-qr-value={method.url}/><span><SocialPlatformIcon platform={method.provider} variant={variant}/>{name}</span></li>;
}
