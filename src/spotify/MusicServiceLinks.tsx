import {useState} from 'react';
import './musicServices.css';
import {useI18n} from '../i18n';
import {UiIcon} from '../icons/UiIcon';
import {SocialPlatformIcon} from '../socialNetworks/SocialPlatformIcon';
import {brandIcons} from '../socialNetworks/brandIcons';
import {musicServices,normalizeMusicServiceUrl,readMusicServiceLinks,type MusicServiceId,type MusicServiceLink} from '../../shared/musicServices';

const savedKey='gottesdienstregie.music-service-links';
const load=()=>{try{return readMusicServiceLinks(JSON.parse(localStorage.getItem(savedKey)??'[]'))}catch{return []}};
const serviceName=(id:MusicServiceId)=>musicServices.find(entry=>entry.id===id)?.name??id;
function ServiceIcon({provider}:{provider:MusicServiceId}){return provider in brandIcons?<SocialPlatformIcon platform={provider as keyof typeof brandIcons}/>:<span className="social-platform-icon" style={{background:'#232f3e',color:'#fff'}}><UiIcon name="music_note"/></span>}
const detect=(value:string)=>{try{return normalizeMusicServiceUrl(value)}catch{return null}};

/** Links to titles or playlists on Spotify, Apple Music, SoundCloud and other services. They are opened in the provider's
 *  own app or website; GottesdienstRegie neither plays nor records the stream. */
export function MusicServiceLinks(){
 const {tx}=useI18n();
 const [links,setLinks]=useState<MusicServiceLink[]>(load),[url,setUrl]=useState(''),[title,setTitle]=useState(''),[error,setError]=useState('');
 const store=(rows:MusicServiceLink[])=>{setLinks(rows);try{localStorage.setItem(savedKey,JSON.stringify(rows))}catch{/* storage full or unavailable */}};
 const found=url.trim()?detect(url):null;
 const add=()=>{if(!found){setError('Bitte einen Link von Spotify, Apple Music, SoundCloud, Deezer, YouTube Music, Tidal, Amazon Music oder Bandcamp einfügen.');return}
  store([{id:crypto.randomUUID(),provider:found.provider,url:found.url,title:title.trim()||serviceName(found.provider)},...links.filter(row=>row.url!==found.url)].slice(0,200));setUrl('');setTitle('');setError('')};
 const open=(row:MusicServiceLink)=>{void window.desktop?.musicServices?.open(row.url).catch(()=>setError('Der Link konnte nicht geöffnet werden.'))};
 return <section className="music-service-links">
  <header><div><b>{tx('Musikdienste')}</b><small>{tx('Titel oder Playlists von Spotify, Apple Music, SoundCloud, Deezer, YouTube Music, Tidal, Amazon Music oder Bandcamp verknüpfen. Die Wiedergabe startet in der jeweiligen App.')}</small></div>
   <div className="music-service-providers" aria-hidden="true">{musicServices.map(service=><ServiceIcon key={service.id} provider={service.id}/>)}</div></header>
  <label><span>{tx('Link zum Titel oder zur Playlist')}</span><input type="url" aria-label={tx('Link zum Titel oder zur Playlist')} value={url} placeholder="https://…" onChange={event=>{setUrl(event.target.value);setError('')}} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();add()}}}/></label>
  {found&&<p className="music-service-detected"><ServiceIcon provider={found.provider}/>{tx('Erkannt: {value1}',{value1:serviceName(found.provider)})}</p>}
  <label><span>{tx('Bezeichnung (optional)')}</span><input maxLength={200} value={title} onChange={event=>setTitle(event.target.value)}/></label>
  <button type="button" disabled={!url.trim()} onClick={add}>{tx('Verknüpfung speichern')}</button>
  {error&&<p role="alert">{tx(error)}</p>}
  {links.length>0&&<ul aria-label={tx('Gespeicherte Musikdienst-Verknüpfungen')}>{links.map(row=><li key={row.id}><ServiceIcon provider={row.provider}/><span><b>{row.title}</b><small>{serviceName(row.provider)}</small></span>
   <button type="button" onClick={()=>open(row)}>{tx('Öffnen')}</button><button type="button" aria-label={tx('Verknüpfung entfernen')} onClick={()=>store(links.filter(entry=>entry.id!==row.id))}><UiIcon name="delete"/></button></li>)}</ul>}
 </section>;
}
