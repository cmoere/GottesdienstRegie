import {useCallback,useEffect,useId,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {useI18n} from './i18n';
import {UiIcon} from './icons/UiIcon';
import './regie-messages.css';

type Ack={deviceId:string;name:string;at:number};
type Message={id:string;text:string;target:string;sentAt:number;acks:Ack[];clearedAt?:number};
type Snapshot={active:Message|null;history:Message[];recipients?:{id:string;name:string}[]};
type MessagesApi={messages():Promise<Snapshot>;sendMessage(text:string,target:string):Promise<Snapshot>;clearMessage():Promise<Snapshot>;onMessages(callback:(snapshot:Snapshot)=>void):()=>void};

/** Ready-made notes for the most common situations; every text can also be typed freely. */
export const regieMessagePresets=['Bitte zum Schluss kommen','Noch 5 Minuten','Noch 2 Minuten','Bitte lauter sprechen','Mikrofon prüfen','Kurz warten – technisches Problem','Bitte nach vorne kommen','Alles in Ordnung'] as const;

const messagesApi=()=>(window.desktop as unknown as {remote?:Partial<MessagesApi>}|undefined)?.remote as MessagesApi|undefined;

function useRegieMessages(){
 const [snapshot,setSnapshot]=useState<Snapshot>({active:null,history:[]});
 useEffect(()=>{const api=messagesApi();if(!api?.messages)return;let alive=true;void api.messages().then(value=>{if(alive)setSnapshot(value)}).catch(()=>{});const off=api.onMessages?.(value=>{if(alive)setSnapshot(previous=>({...value,recipients:value.recipients??previous.recipients}))});return()=>{alive=false;off?.()}},[]);
 return [snapshot,setSnapshot] as const;
}

/** Button in the live area that opens the message dialog; shows whether a message is visible right now. */
export function RegieMessageAction(){
 const {tx}=useI18n(),[open,setOpen]=useState(false),[snapshot,setSnapshot]=useRegieMessages(),close=useCallback(()=>setOpen(false),[]);
 if(!messagesApi()?.messages)return null;
 const active=snapshot.active;
 return <><button type="button" aria-haspopup="dialog" aria-expanded={open} className={active?'active':''} title={active?tx('Nachricht sichtbar: {text}').replace('{text}',active.text):tx('Kurze Nachricht an Prediger- und Bühnenmonitore senden')} onClick={()=>setOpen(true)}>
  <div className="quick-screen-thumb"><UiIcon name="rate_review"/>{active&&<span className="regie-message-badge" aria-hidden="true">{active.acks.length||''}</span>}</div><span>{tx('Nachricht an Monitore')}</span>
 </button>{open&&createPortal(<RegieMessageDialog snapshot={snapshot} onSnapshot={setSnapshot} onClose={close}/>,document.body)}</>;
}

export function RegieMessageDialog({snapshot,onSnapshot,onClose}:{snapshot:Snapshot;onSnapshot:(snapshot:Snapshot)=>void;onClose:()=>void}){
 const {tx,locale}=useI18n(),titleId=useId(),box=useRef<HTMLElement>(null),[target,setTarget]=useState('all'),[text,setText]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null;box.current?.querySelector<HTMLElement>('select,button')?.focus();const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();onClose()}};addEventListener('keydown',key);return()=>{removeEventListener('keydown',key);previous?.focus?.()}},[onClose]);
 const recipients=snapshot.recipients??[],active=snapshot.active;
 const run=(action:()=>Promise<Snapshot>)=>{setBusy(true);setError('');void action().then(value=>{onSnapshot(value);setText('')}).catch(()=>setError(tx('Die Nachricht konnte nicht gesendet werden.'))).finally(()=>setBusy(false))};
 const send=(value:string)=>{const clean=value.trim();if(!clean)return;const api=messagesApi();if(api)run(()=>api.sendMessage(clean,target))};
 const time=(at:number)=>new Date(at).toLocaleTimeString(locale,{hour:'2-digit',minute:'2-digit'});
 const targetName=(id:string)=>id==='all'?tx('alle Monitore und Steuerungen'):recipients.find(entry=>entry.id===id)?.name??tx('ein Gerät');
 return <div className="modal-backdrop regie-message-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)onClose()}}>
  <section ref={box} className="modal regie-message-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
   <header><h2 id={titleId}><UiIcon name="rate_review" aria-hidden="true"/> {tx('Nachricht an Monitore')}</h2><button type="button" className="icon-button" aria-label={tx('Schließen')} onClick={onClose}><UiIcon name="close" aria-hidden="true"/></button></header>
   <p className="regie-message-intro">{tx('Die Nachricht erscheint groß auf den Webmonitoren und Web-Steuerungen, bis sie dort mit „Gesehen“ bestätigt wird.')}</p>
   {active&&<div className="regie-message-active" role="status">
    <div><small>{tx('Sichtbar seit {time} für {target}').replace('{time}',time(active.sentAt)).replace('{target}',targetName(active.target))}</small><strong>{active.text}</strong>
     <span className="regie-message-acks">{active.acks.length?<><UiIcon name="check_circle" aria-hidden="true"/> {tx('Gesehen von {names}').replace('{names}',active.acks.map(ack=>`${ack.name} (${time(ack.at)})`).join(', '))}</>:tx('Noch nicht bestätigt')}</span></div>
    <button type="button" disabled={busy} onClick={()=>{const api=messagesApi();if(api)run(()=>api.clearMessage())}}>{tx('Ausblenden')}</button>
   </div>}
   <label className="regie-message-target">{tx('Empfänger')}<select value={target} onChange={event=>setTarget(event.target.value)}>
    <option value="all">{tx('Alle Monitore und Steuerungen')}</option>
    {recipients.map(entry=><option key={entry.id} value={entry.id}>{entry.name}</option>)}
   </select></label>
   <div className="regie-message-presets" role="group" aria-label={tx('Schnellnachrichten')}>
    {regieMessagePresets.map(preset=><button key={preset} type="button" disabled={busy} onClick={()=>send(tx(preset))}>{tx(preset)}</button>)}
   </div>
   <form className="regie-message-custom" onSubmit={event=>{event.preventDefault();send(text)}}>
    <input value={text} maxLength={160} onChange={event=>setText(event.target.value)} placeholder={tx('Eigene Nachricht …')} aria-label={tx('Eigene Nachricht')}/>
    <button type="submit" className="primary" disabled={busy||!text.trim()}><UiIcon name="arrow_forward" aria-hidden="true"/> {tx('Senden')}</button>
   </form>
   {error&&<p className="regie-message-error" role="alert">{error}</p>}
   {snapshot.history.filter(entry=>entry.id!==active?.id).length>0&&<details className="regie-message-history"><summary>{tx('Frühere Nachrichten')}</summary><ul>{snapshot.history.filter(entry=>entry.id!==active?.id).map(entry=><li key={entry.id}><time>{time(entry.sentAt)}</time> {entry.text}{entry.acks.length?<small> · {tx('gesehen')}: {entry.acks.map(ack=>ack.name).join(', ')}</small>:null}</li>)}</ul></details>}
  </section>
 </div>;
}
