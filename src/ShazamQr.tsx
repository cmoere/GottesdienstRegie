import {useEffect,useState} from 'react';
import QRCode from 'qrcode';
const cache=new Map<string,string|null>();
/** QR code to the song on Shazam; nothing is shown when Shazam does not know the song or the lookup fails. */
export function ShazamQr({title,artist}:{title:string;artist?:string}){
 const key=title+'\u0000'+(artist??''),[image,setImage]=useState<string|null>(()=>cache.get(key)??null);
 useEffect(()=>{
  let active=true;const api=window.desktop?.shazam;if(!api||!title.trim())return;
  if(cache.has(key)){setImage(cache.get(key)??null);return}
  void api(title,artist).then(async link=>{const data=link?await QRCode.toDataURL(link.url,{margin:1,width:240,color:{dark:'#000000',light:'#ffffff'}}):null;cache.set(key,data);if(active)setImage(data)}).catch(()=>{if(active)setImage(null)});
  return()=>{active=false};
 },[key,title,artist]);
 if(!image)return null;
 return <div className="now-playing-shazam"><img src={image} alt="Shazam"/><span>Shazam</span></div>;
}
