import {useEffect,useState} from 'react';
import {serviceDelayText,type ServiceDelaySnapshot} from '../shared/serviceDelay';
import {AppClock} from './community/AppClock';
import {UiIcon} from './icons/UiIcon';
export function useVisibleServiceDelay(state:ServiceDelaySnapshot|null|undefined,hidden=false){
 const [now,setNow]=useState(()=>AppClock.now().getTime());
 useEffect(()=>{setNow(AppClock.now().getTime());if(!state||hidden)return;const timer=setInterval(()=>setNow(AppClock.now().getTime()),1000);return()=>clearInterval(timer)},[state?.plannedAtMs,state?.effectiveAtMs,Boolean(state),hidden]);
 const text=hidden?null:serviceDelayText(state,now);return text&&state?{text,reason:state.reason.trim()}:null;
}
export function ServiceDelayNotice({notice}:{notice:NonNullable<ReturnType<typeof useVisibleServiceDelay>>}){
 const reasonPrefix=/^(?:(?:Der\s+)?Grund\b|Nähere Informationen\b)/i.test(notice.reason)?'':'Grund: ';
 return <aside className="service-delay-layer" aria-label="Hinweis zum Gottesdienstbeginn" role="status"><UiIcon name="info"/><div><p>{notice.text}</p>{notice.reason&&<p className="service-delay-reason" title={notice.reason}>{reasonPrefix}{notice.reason}</p>}</div></aside>;
}
