import {normalizeServiceTimes} from './store';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {useI18n} from './i18n';
import {usePresentation} from './store';
import {getChurchEvent,updateEventDelay,updateEventDelayAt,updateEventDelayReason,type ChurchEvent} from './events';
import {EventService} from './community/EventService';
import {localServiceTime} from './serviceDelayModel';
import {AppClock} from './community/AppClock';
import {UiIcon} from './icons/UiIcon';
import {DelayReasonPicker} from './DelayReasonPicker';
import type {DelayReasonFields} from '../shared/delayReasons';
import {formatDelayShort} from '../shared/serviceDelay';
const Icon=({name}:{name:string})=><UiIcon name={name}/>;
function minutesBetween(planned: string, current: string) {
  const [ph, pm] = planned.split(":").map(Number),
    [ch, cm] = current.split(":").map(Number);
  const delta=ch*60+cm-ph*60-pm;return delta>720?delta-1440:delta< -720?delta+1440:delta;
}
export function ServiceTimePopover({
  time,
  onCancel,
  onSave,
}: {
  time: string;
  onCancel: () => void;
  onSave: (time: string) => void;
}) {
  const {tx,language}=useI18n();
  const changedDraft=useRef(false),dialog=useRef<HTMLDivElement>(null),[position,setPosition]=useState({left:16,top:16});
  useLayoutEffect(()=>{const node=dialog.current;if(!node)return;const anchor=node.parentElement?.closest('.section-label')??node.parentElement;
    const place=()=>{const rect=anchor?.getBoundingClientRect(),box=node.getBoundingClientRect(),left=Math.max(16,Math.min(rect?.left??16,window.innerWidth-box.width-16)),top=Math.max(16,Math.min((rect?.bottom??10)+6,window.innerHeight-box.height-16));setPosition(old=>old.left===left&&old.top===top?old:{left,top})};
    place();const observer=typeof ResizeObserver==='undefined'?undefined:new ResizeObserver(place);observer?.observe(node);window.addEventListener('resize',place);window.addEventListener('scroll',place,true);return()=>{observer?.disconnect();window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true)};
  },[]);
  const state = usePresentation(),
    [event, setEvent] = useState<ChurchEvent | null>(null);
  const [draft, setDraft] = useState(time || "10:30");
  const [reason,setReason]=useState<DelayReasonFields|undefined>(),[saving,setSaving]=useState(false),[error,setError]=useState('');
  const [now,setNow]=useState(()=>AppClock.now().getTime());
  useEffect(()=>{const timer=setInterval(()=>setNow(AppClock.now().getTime()),1000);return()=>clearInterval(timer)},[]);
  const elapsed=event&&state.onAir&&!state.serviceSession?.started?Math.max(0,Math.floor((now-(localServiceTime(event.start_datum||state.date,event.start_uhrzeit)??now))/60000)):0;
  const delayMinutes=event?Math.max(minutesBetween(event.start_uhrzeit,draft),elapsed):0;
  const valid = /^([01]\d|2[0-3]):[0-5]\d$/.test(draft);
  useEffect(() => {
    let active=true;setEvent(null);setReason(undefined);setError('');
    if(state.eventLink?.eventKey)void getChurchEvent(state.eventLink.eventKey).then(value=>{if(active){setEvent(value);if(value&&!changedDraft.current&&(!time||time===value.start_uhrzeit)){const effective=new EventService().getEffectiveStart(value);if(effective)setDraft(String(effective.getHours()).padStart(2,'0')+':'+String(effective.getMinutes()).padStart(2,'0'))}if(!value)setError(tx("Die Veranstaltung konnte nicht synchronisiert werden.\n\n{value1}",{value1:''}).trim())}}).catch(cause=>{if(active)setError(tx("Die Veranstaltung konnte nicht synchronisiert werden.\n\n{value1}",{value1:String(cause)}))});
    return()=>{active=false};
  }, [state.eventLink?.eventKey]);
  const save = async () => {
    if(!valid||saving||reason?.delayReasonId==='custom'&&!reason.delayReasonDe.trim())return;
    const presentationId=state.presentationId,eventKey=state.eventLink?.eventKey;setSaving(true);setError('');
    try{
      const isCurrent=()=>{const s=usePresentation.getState();return s.presentationId===presentationId&&s.eventLink?.eventKey===eventKey};
      if(!changedDraft.current){
        if(eventKey&&reason!==undefined)await updateEventDelayReason(eventKey,reason,isCurrent);
        if(isCurrent())onCancel();return;
      }
      let savedTime=draft;
      if(eventKey){state.markSaving();if(event&&elapsed>minutesBetween(event.start_uhrzeit,draft)){const at=AppClock.now();savedTime=String(at.getHours()).padStart(2,'0')+':'+String(at.getMinutes()).padStart(2,'0');await updateEventDelayAt(eventKey,at.getTime(),()=>{const s=usePresentation.getState();return s.presentationId===presentationId&&s.eventLink?.eventKey===eventKey},reason)}else await updateEventDelay(eventKey,draft,reason)}
      const current=usePresentation.getState();if(current.presentationId!==presentationId||current.eventLink?.eventKey!==eventKey)return;
      if(eventKey)current.markSaved();onSave(savedTime);
    }catch(cause){if(changedDraft.current&&usePresentation.getState().presentationId===presentationId)state.markSaveError();setError(tx("Die Veranstaltung konnte nicht synchronisiert werden.\n\n{value1}",{value1:String(cause)}))}
    finally{setSaving(false)}
  };
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) {
        event.preventDefault();
        onCancel();
      }
    };
    addEventListener("keydown", escape);
    return () => removeEventListener("keydown", escape);
  }, [onCancel,saving]);
  return (
    <div
      className="service-time-popover"
      ref={dialog}
      style={{position:"fixed",left:position.left,top:position.top,right:"auto",width:"min(440px,calc(100vw - 32px))",maxHeight:"calc(100dvh - 32px)",boxSizing:"border-box"}}
      role="dialog"
      aria-label={tx("Servicezeit")}
      onClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <header>
        <Icon name="schedule" />
        <b>{tx("Servicezeit")}</b>
        <button
          className="help-dot"
          type="button"
          title={tx("Hilfe: Servicezeit")}
          onClick={() =>
            window.dispatchEvent(
              new CustomEvent("gottesdienstregie:open-help", {
                detail: "Servicezeit & Verspätung",
              }),
            )
          }
        >
          ?
        </button>
      </header>
      {event && (
        <p>
          <b>{tx("Planmäßig:")}</b> {event.start_uhrzeit} {tx("Uhr")}</p>
      )}
      <label htmlFor="service-time-value">
        {event ? tx("Neue Servicezeit") : tx("Startzeit")}
      </label>
      <div className="service-time-list">
        <div>
          <input
            id="service-time-value"
            autoFocus
            type="time"
            step="60"
            value={draft}
            disabled={saving}
            onChange={(event) => {changedDraft.current=true;setDraft(event.target.value)}}
            onKeyDown={(event) => {
              if (event.key === "Enter" && valid) save();
            }}
          />
        </div>
      </div>
      <div className="service-time-extra">
        <b>{tx("Weitere Gottesdienste am selben Tag")}</b>
        <small>{tx("Wie in Proclaim: Nach dem Nachprogramm beginnt vor der nächsten Zeit automatisch wieder das Vorprogramm.")}</small>
        {(state.extraServiceTimes??[]).map((value,index)=><div key={index} className="service-time-extra-row">
          <input type="time" step="60" aria-label={tx("Weitere Servicezeit {value1}",{value1:String(index+1)})} value={value} disabled={saving} onChange={(event)=>{const next=[...(state.extraServiceTimes??[])];next[index]=event.target.value;state.updatePresentation({extraServiceTimes:normalizeServiceTimes(next,draft)})}}/>
          <button type="button" disabled={saving} onClick={()=>state.updatePresentation({extraServiceTimes:(state.extraServiceTimes??[]).filter((_,position)=>position!==index)})}>{tx("Entfernen")}</button>
        </div>)}
        {(state.extraServiceTimes??[]).length<4&&<button type="button" className="service-time-extra-add" disabled={saving||!valid} onClick={()=>{const [h,m]=draft.split(":").map(Number),last=(state.extraServiceTimes??[]).at(-1),base=last?last.split(":").map(Number):[h,m],total=Math.min(23*60+59,base[0]*60+base[1]+90);state.updatePresentation({extraServiceTimes:normalizeServiceTimes([...(state.extraServiceTimes??[]),`${String(Math.floor(total/60)).padStart(2,"0")}:${String(total%60).padStart(2,"0")}`],draft)})}}>{tx("Weitere Zeit hinzufügen")}</button>}
      </div>
      {event && valid && (
        <div className="service-delay-summary">
          <span>{delayMinutes < 0 ? tx("Früherer Beginn:") : tx("Verspätung:")}</span>
          <b data-early={delayMinutes < 0}>
            {delayMinutes < 0 ? "−" : "+"}{Math.abs(delayMinutes) >= 60 ? formatDelayShort(Math.abs(delayMinutes),language==='en'?'en':'de') : <>{Math.abs(delayMinutes)} {tx("Min.")}</>}</b>
          <span>{tx("Voraussichtliches Ende:")}</span>
          <b>
            {(() => {
              const [h, m] = event.ende_uhrzeit.split(":").map(Number),
                total = h * 60 + m + delayMinutes;
              return `${String(Math.floor(((total + 1440) % 1440) / 60)).padStart(2, "0")}:${String((total + 1440) % 60).padStart(2, "0")} ${tx("Uhr")}`;
            })()}
          </b>
        </div>
      )}
      {event&&<DelayReasonPicker key={event.eventKey} event={event} onChange={setReason} disabled={saving}/>}
      {error&&<p className="service-time-error" role="alert">{error}</p>}
      <footer>
        <button
          type="button"
          disabled={saving}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onCancel();
          }}
        >{tx("ABBRECHEN")}</button>
        <button
          className="primary"
          type="button"
          disabled={!valid||saving||Boolean(state.eventLink?.eventKey&&!event)||reason?.delayReasonId==='custom'&&!reason.delayReasonDe.trim()}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            save();
          }}
        >{tx("ÜBERNEHMEN")}</button>
      </footer>
    </div>
  );
}
