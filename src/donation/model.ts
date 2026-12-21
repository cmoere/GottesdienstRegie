import type {ServiceItem,SlideElement} from '../store';
import {publicSocialUrl,paymentProviderIds} from '../socialNetworks/model';
/** Editable fields of the donation slide (pre- and post-programme loop). Stored in item metadata. */
export const donationFields=['donationHeading','donationText','donationRecipient','donationIban','donationBic','donationBank','donationPurpose','donationUrl','donationUrlLabel'] as const;
export type DonationField=typeof donationFields[number];
export const donationDefaults:Record<DonationField,string>={donationHeading:'Spenden',donationText:'Unsere Gemeinde finanziert sich aus Spenden. Danke, wenn du mitträgst.',donationRecipient:'',donationIban:'',donationBic:'',donationBank:'',donationPurpose:'Spende',donationUrl:'',donationUrlLabel:'Online spenden'};
const limits:Record<DonationField,number>={donationHeading:120,donationText:400,donationRecipient:120,donationIban:42,donationBic:11,donationBank:80,donationPurpose:120,donationUrl:1000,donationUrlLabel:60};
export function donationValues(properties:Record<string,unknown>):Record<DonationField,string>{
 return Object.fromEntries(donationFields.map(field=>[field,String(properties[field]??donationDefaults[field]).slice(0,limits[field])])) as Record<DonationField,string>;
}
/** IBAN in groups of four for reading from a distance. */
export const formatIban=(value:string)=>value.replace(/\s+/g,'').toUpperCase().replace(/(.{4})/g,'$1 ').trim();
export const donationUrl=(properties:Record<string,unknown>)=>publicSocialUrl(String(properties.donationUrl??''));
/** Metadata is the persisted source; the protected full-size layer of every slide receives the same values. */
export function synchronizeDonationItem(item:ServiceItem):ServiceItem{
 if(item.type!=='donation')return item;
 const metadata={...item.metadata,...donationValues(item.metadata),donationMethods:JSON.stringify(donationMethods(item.metadata)),donationIconStyle:['tile','transparent'].includes(String(item.metadata.donationIconStyle))?String(item.metadata.donationIconStyle):'auto'};
 return {...item,metadata,slides:item.slides.map(slide=>{const core=slide.elements.find(e=>e.type==='loop'&&e.properties.loopType==='donation'),element:SlideElement=core?{...core,properties:{...core.properties,...donationValues(metadata),donationMethods:metadata.donationMethods,donationIconStyle:metadata.donationIconStyle,loopType:'donation',systemLayer:true}}:{id:slide.id+'-donation',type:'loop',name:'Spenden',x:0,y:0,width:1920,height:1080,rotation:0,opacity:1,visible:true,locked:true,zIndex:0,properties:{...donationValues(metadata),donationMethods:metadata.donationMethods,donationIconStyle:metadata.donationIconStyle,loopType:'donation',systemLayer:true}};return {...slide,body:'',elements:[element,...slide.elements.filter(e=>e.id!==core?.id&&!(!core&&e===slide.elements[0]&&e.type==='text'&&!String(e.properties.text??'').trim())&&!(e.type==='loop'&&e.properties.loopType==='donation'))]}})};
}

/** Further ways to give (PayPal, Stripe, Klarna, Apple Pay …), each with its own public link and QR code. */
export type DonationProvider=typeof paymentProviderIds[number]|'website';
export const donationProviders:readonly DonationProvider[]=[...paymentProviderIds,'website'];
export type DonationMethod={id:string;provider:DonationProvider;url:string;label:string};
export const MAX_DONATION_METHODS=6;
export function donationMethods(properties:Record<string,unknown>):DonationMethod[]{
 try{const rows=JSON.parse(String(properties.donationMethods??'[]'));if(!Array.isArray(rows))return [];
  return rows.slice(0,MAX_DONATION_METHODS).flatMap((row,index)=>row&&typeof row==='object'?[{id:String(row.id??index).slice(0,80),provider:donationProviders.includes(row.provider)?row.provider as DonationProvider:'website',url:String(row.url??'').slice(0,1000),label:String(row.label??'').slice(0,60)}]:[]);
 }catch{return []}
}
/** Only complete, public HTTPS links reach the congregation screen. */
export const visibleDonationMethods=(properties:Record<string,unknown>)=>donationMethods(properties).flatMap(row=>{const url=publicSocialUrl(row.url);return url?[{...row,url}]:[]});
