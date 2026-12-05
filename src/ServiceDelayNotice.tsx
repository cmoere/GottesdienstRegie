import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {serviceDelayText,serviceDelayLanguage,type ServiceDelaySnapshot} from '../shared/serviceDelay';
import {AppClock} from './community/AppClock';
import {UiIcon} from './icons/UiIcon';
export function useVisibleServiceDelay(state:ServiceDelaySnapshot|null|undefined,hidden=false){
 const [now,setNow]=useState(()=>AppClock.now().getTime());
 useEffect(()=>{setNow(AppClock.now().getTime());if(!state||hidden)return;const timer=setInterval(()=>setNow(AppClock.now().getTime()),1000);return()=>clearInterval(timer)},[state?.plannedAtMs,state?.effectiveAtMs,Boolean(state),hidden]);
 const language=state?serviceDelayLanguage(state,now):'de',text=hidden?null:serviceDelayText(state,now,language);const phase=Math.max(0,now-(state?.cycleStartedAtMs??now))%85000;return text&&state?{text,language,phaseElapsedMs:language==='en'?phase-60000:phase,reason:(language==='en'?state.reasonEn??'':state.reason).trim()}:null;
}
export function ServiceDelayNotice({notice}:{notice:NonNullable<ReturnType<typeof useVisibleServiceDelay>>}){
 const viewport=useRef<HTMLDivElement>(null),body=useRef<HTMLParagraphElement>(null),motion=useRef<Animation|null>(null),elapsed=useRef(notice.phaseElapsedMs);elapsed.current=notice.phaseElapsedMs;
 useLayoutEffect(()=>{
  const box=viewport.current,node=body.current;if(!box||!node)return;
  const layer=box.parentElement,root=layer?.closest<HTMLElement>('.output-composition');let disposed=false;
  const measure=()=>{if(!root||!layer||!root.clientHeight)return;const style=getComputedStyle(layer),padding=['paddingTop','paddingBottom','borderTopWidth','borderBottomWidth'].reduce((sum,key)=>sum+(parseFloat(style[key as keyof CSSStyleDeclaration] as string)||0),0),icon=layer.querySelector('.ui-icon')?.getBoundingClientRect().height??0,natural=Math.max(node.scrollHeight,icon)+padding,height=Math.ceil(Math.min(natural,root.clientHeight*.18));if(height>0&&root.style.getPropertyValue('--delay-height')!==height+'px')root.style.setProperty('--delay-height',height+'px')};
  const update=()=>{measure();motion.current?.cancel();motion.current=null;const distance=Math.max(0,node.scrollHeight-box.clientHeight);box.dataset.overflow=String(distance>1);if(distance<=1||!node.animate)return;const duration=notice.language==='en'?25000:60000,pause=3000,travel=(duration-2*pause)/2;const end='translateY('+(-distance)+'px)';const animation=node.animate([{transform:'translateY(0)',offset:0},{transform:'translateY(0)',offset:pause/duration},{transform:end,offset:(pause+travel)/duration},{transform:end,offset:(2*pause+travel)/duration},{transform:'translateY(0)',offset:1}],{duration,fill:'forwards',easing:'linear'});animation.currentTime=elapsed.current;motion.current=animation};
  update();const observer=typeof ResizeObserver==='undefined'?undefined:new ResizeObserver(update);observer?.observe(box);observer?.observe(node);if(root)observer?.observe(root);void document.fonts?.ready.then(()=>{if(!disposed)update()});return()=>{disposed=true;observer?.disconnect();motion.current?.cancel();motion.current=null;root?.style.removeProperty('--delay-height')};
 },[notice.text,notice.reason,notice.language]);
 useLayoutEffect(()=>{if(motion.current)motion.current.currentTime=notice.phaseElapsedMs},[notice.phaseElapsedMs]);
 return <aside className="service-delay-layer" aria-label="Hinweis zum Gottesdienstbeginn" role="status" lang={notice.language}><UiIcon name="info"/><div ref={viewport}><p ref={body} className="service-delay-message">{notice.text}{notice.reason&&<> <span className="service-delay-reason" title={notice.reason}>{notice.reason}</span></>}</p></div></aside>;
}
