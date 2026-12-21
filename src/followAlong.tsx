import {useEffect,useState} from 'react';
import QRCode from 'qrcode';
import {useI18n} from './i18n';
import {usePresentation,type ServiceItem,type Slide} from './store';
import {usePreferences} from './preferences';
import {followAlongCloze,type FollowAlongSnapshot} from '../shared/followAlong';
import {expandBibleReference} from '../shared/bibleBooks';

const slideText=(slide:Slide)=>{
 const elements=slide.elements.filter(element=>element.type==='text'&&element.visible!==false&&element.properties.overlay!==true).sort((a,b)=>a.y-b.y||a.x-b.x).map(element=>String(element.properties.text??'').trim()).filter(Boolean);
 return (elements.length?elements.join('\n\n'):slide.body??'').trim();
};
const toLines=(value:string)=>value.split(/\n{2,}/).map(block=>block.trim()).filter(Boolean);
/** Public reading text of the live take: only service content (not the pre/post loops), hidden blanks stay hidden. */
export function buildFollowAlongSnapshot(state:{onAir:boolean;items:ServiceItem[];liveItemId:string;liveSlideId:string;liveRevealStep?:number}):Omit<FollowAlongSnapshot,'revision'>{
 const item=state.items.find(entry=>entry.id===state.liveItemId),slide=item?.slides.find(entry=>entry.id===state.liveSlideId);
 if(!state.onAir||!item||!slide||item.sectionId==='pre'||item.sectionId==='post'||item.sectionId==='warmup')return{onAir:false};
 if(item.type==='song'){
  const slides=item.slides.filter(entry=>entry.enabled!==false);
  return{onAir:true,kind:'song',itemTitle:item.title,parts:slides.map(entry=>({label:entry.title,lines:[slideText(entry)].filter(Boolean)})),current:Math.max(0,slides.findIndex(entry=>entry.id===slide.id)),...(item.metadata.author?{source:String(item.metadata.author)}:{})};
 }
 const text=followAlongCloze(slideText(slide),state.liveRevealStep??0);
 if(item.type==='bible')return{onAir:true,kind:'bible',itemTitle:expandBibleReference(item.title),lines:toLines(text),source:'Die Bibel'};
 return{onAir:true,kind:'text',itemTitle:item.title,title:slide.title&&slide.title!==item.title?slide.title:undefined,lines:toLines(text)};
}
/** Sends the reading text to the phone page whenever the live take, its text or a revealed blank changes. */
export function FollowAlongController(){
 const enabled=usePreferences(state=>state.followAlongEnabled===true);
 useEffect(()=>{
  const api=window.desktop?.followAlong;if(!api)return;
  void api.setEnabled(enabled).catch(()=>undefined);
  if(!enabled)return;
  let timer:ReturnType<typeof setTimeout>|undefined,last='';
  const send=()=>{clearTimeout(timer);timer=setTimeout(()=>{const snapshot=buildFollowAlongSnapshot(usePresentation.getState()),key=JSON.stringify(snapshot);if(key===last)return;last=key;void api.update(snapshot).catch(()=>{last=''})},250)};
  send();const off=usePresentation.subscribe(send);return()=>{off();clearTimeout(timer)};
 },[enabled]);
 return null;
}
export function FollowAlongSettings(){
 const {tx}=useI18n(),enabled=usePreferences(state=>state.followAlongEnabled===true);
 const [status,setStatus]=useState<{active:boolean;url?:string;error?:string}>({active:false}),[qr,setQr]=useState('');
 useEffect(()=>{let active=true;const api=window.desktop?.followAlong;if(!api)return;const load=()=>void api.status().then(value=>{if(active)setStatus(value)}).catch(()=>undefined);load();const timer=setInterval(load,3000);return()=>{active=false;clearInterval(timer)}},[enabled]);
 useEffect(()=>{if(!status.url){setQr('');return}void QRCode.toDataURL(status.url,{margin:1,width:220}).then(setQr).catch(()=>setQr(''))},[status.url]);
 return <section className="settings-group follow-along-settings">
  <h3>{tx("Mitlesen auf dem Handy")}</h3>
  <label><input type="checkbox" checked={enabled} disabled={!window.desktop?.followAlong} onChange={event=>usePreferences.getState().setFollowAlongEnabled(event.target.checked)}/> {" "}{tx("Besucher können im Gemeinde-WLAN mitlesen")}</label>
  <p>{tx("Besucher scannen den QR-Code und sehen auf ihrem Handy den Text der aktuellen Folie, Liedtexte mit der gerade gesungenen Strophe und Bibeltexte. Vor- und Nachprogramm sowie Lücken, die noch nicht aufgedeckt sind, bleiben verborgen. Das Handy muss im selben WLAN sein.")}</p>
  {enabled&&status.error==='port-busy'&&<p role="alert">{tx("Mitlesen konnte nicht gestartet werden, weil der Anschluss 43180 bereits belegt ist.")}</p>}
  {enabled&&status.url&&<div className="follow-along-qr">{qr&&<img src={qr} alt={tx("QR-Code zum Mitlesen")} width={160} height={160}/>}<p><b>{status.url}</b><br/>{tx("Tipp: Den QR-Code als Bild auf eine Folie im Vorprogramm legen.")}</p></div>}
 </section>;
}
