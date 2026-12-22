import {useEffect,useRef,useState} from 'react';
import {create} from 'zustand';
import {useI18n} from './i18n';
import {UiIcon} from './icons/UiIcon';
import {defaultTransition,usePresentation,type ServiceItem,type ServiceSection,type Slide} from './store';

/** A second presentation running at the same time on the LOBBY output, for example in the children's room or the foyer.
 *  The main programme keeps running on MAIN, STAGE and LIVESTREAM; LOBBY shows the second presentation until it is stopped. */
export type SecondProgramSlide={slide:Slide;itemTitle:string;seconds:number};
type SecondProgramState={presentationId:string;title:string;slides:SecondProgramSlide[];index:number;playing:boolean;loop:boolean;defaultSeconds:number;slideStartedAtMs:number;active:boolean};
export const useSecondProgram=create<SecondProgramState>(()=>({presentationId:'',title:'',slides:[],index:0,playing:true,loop:true,defaultSeconds:10,slideStartedAtMs:0,active:false}));

const STATIC_TYPES=new Set(['content','image','video','song','bible','announcement','slideshow','pdf','countdown','timer']);
/** Slides of a saved presentation in programme order; dynamic live content (quizzes, web pages, data feeds) is left out. */
export function secondProgramSlides(document:unknown,defaultSeconds:number):SecondProgramSlide[]{
 const doc=document&&typeof document==='object'?document as {items?:ServiceItem[];sections?:ServiceSection[]}:{};
 const sections=new Map((Array.isArray(doc.sections)?doc.sections:[]).map(section=>[section.id,section.order]));
 const items=(Array.isArray(doc.items)?doc.items:[]).filter(item=>item&&item.enabled!==false&&!item.disabled&&STATIC_TYPES.has(item.type)&&Array.isArray(item.slides))
  .sort((a,b)=>(sections.get(a.sectionId)??0)-(sections.get(b.sectionId)??0)||a.order-b.order);
 return items.flatMap(item=>item.slides.filter(slide=>slide.enabled!==false).map(slide=>{
  const own=Number(slide.timing?.durationSeconds)||Number(item.timing?.slideDurationSeconds)||0;
  return{slide:{...slide,transitionOverride:{...defaultTransition,type:'fade',durationMs:600}},itemTitle:item.title,seconds:Math.max(3,Math.min(3600,own||defaultSeconds))};
 }));
}
async function show(index:number){
 const state=useSecondProgram.getState(),entry=state.slides[index];if(!entry)return;
 useSecondProgram.setState({index,slideStartedAtMs:Date.now(),active:true});
 await window.desktop?.sendLobbyProgram?.({...entry.slide,id:`second-${state.presentationId}-${entry.slide.id}-${index}`});
}
export async function stopSecondProgram(){useSecondProgram.setState({active:false,slides:[],presentationId:'',title:''});await window.desktop?.sendLobbyProgram?.(null)}
export function nextSecondProgramIndex(state:Pick<SecondProgramState,'index'|'slides'|'loop'>,step:1|-1){const next=state.index+step;if(next>=state.slides.length)return state.loop?0:-1;if(next<0)return state.loop?state.slides.length-1:0;return next}

/** Advances the second programme by its slide durations while it plays. */
export function SecondProgramController(){
 useEffect(()=>{const timer=setInterval(()=>{const state=useSecondProgram.getState(),entry=state.slides[state.index];if(!state.active||!state.playing||!entry)return;
  if(Date.now()-state.slideStartedAtMs>=entry.seconds*1000){const next=nextSecondProgramIndex(state,1);if(next<0)useSecondProgram.setState({playing:false});else void show(next)}},250);return()=>clearInterval(timer)},[]);
 const onAir=usePresentation(state=>state.onAir);
 useEffect(()=>{if(!onAir&&useSecondProgram.getState().active)useSecondProgram.setState({active:false})},[onAir]);
 return null;
}

export function SecondProgramButton(){
 const {tx}=useI18n(),[open,setOpen]=useState(false),[list,setList]=useState<{id:string;title:string;date?:string}[]>([]),[choice,setChoice]=useState(''),[error,setError]=useState('');
 const state=useSecondProgram(),onAir=usePresentation(value=>value.onAir),currentId=usePresentation(value=>value.presentationId),root=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(!open)return;void window.desktop?.presentation.list().then(items=>setList(items.filter(item=>item.id!==currentId).map(item=>({id:item.id,title:item.title,date:(item as {date?:string}).date}))));},[open,currentId]);
 const start=async()=>{setError('');const document=await window.desktop?.presentation.load(choice);const slides=secondProgramSlides(document,state.defaultSeconds);
  if(!slides.length){setError(tx('Diese Präsentation enthält keine Folien, die sich im Zweitprogramm zeigen lassen.'));return}
  const title=list.find(item=>item.id===choice)?.title??'';useSecondProgram.setState({presentationId:choice,title,slides,index:0,playing:true});
  await show(0);};
 const entry=state.slides[state.index];
 return <div className="second-program-control" ref={root}>
  <button type="button" className="menu-icon" data-active={state.active} title={tx('Zweite Präsentation auf LOBBY')} aria-label={tx('Zweite Präsentation auf LOBBY')} onClick={()=>setOpen(value=>!value)}><UiIcon name="connected_tv" aria-hidden="true"/></button>
  {open&&<div className="toolbar-popover second-program-popover" role="dialog" aria-label={tx('Zweite Präsentation')}>
   <strong>{tx('Zweite Präsentation gleichzeitig')}</strong>
   <p>{tx('Läuft auf der Ausgabe LOBBY, zum Beispiel im Kinderraum oder Foyer. MAIN, STAGE und LIVESTREAM zeigen weiter den Gottesdienst. Weise LOBBY unter Einstellungen → Bildschirme einen Bildschirm zu.')}</p>
   {!onAir&&<p className="notice">{tx('Die Ausgaben sind erst nach ON AIR geöffnet.')}</p>}
   {!state.active?<>
    <label>{tx('Präsentation')}<select value={choice} onChange={event=>setChoice(event.target.value)}><option value="">{tx('Bitte wählen')}</option>{list.map(item=><option key={item.id} value={item.id}>{item.title}{item.date?` · ${item.date}`:''}</option>)}</select></label>
    <label>{tx('Sekunden pro Folie, wenn keine Dauer eingestellt ist')}<input type="number" min={3} max={600} value={state.defaultSeconds} onChange={event=>useSecondProgram.setState({defaultSeconds:Math.max(3,Math.min(600,Number(event.target.value)||10))})}/></label>
    <label><input type="checkbox" checked={state.loop} onChange={event=>useSecondProgram.setState({loop:event.target.checked})}/> {tx('Am Ende von vorn beginnen')}</label>
    <button type="button" className="primary" disabled={!choice||!onAir} onClick={()=>void start()}>{tx('Auf LOBBY starten')}</button>
   </>:<>
    <div className="second-program-now"><small>{state.title}</small><b>{entry?.itemTitle}</b><span>{tx('Folie {value1} von {value2}',{value1:state.index+1,value2:state.slides.length})}</span></div>
    <div className="second-program-buttons">
     <button type="button" aria-label={tx('Vorherige Folie')} onClick={()=>{const next=nextSecondProgramIndex(state,-1);void show(next)}}><UiIcon name="skip_previous" aria-hidden="true"/></button>
     <button type="button" aria-label={state.playing?tx('Anhalten'):tx('Abspielen')} onClick={()=>useSecondProgram.setState({playing:!state.playing,slideStartedAtMs:Date.now()})}><UiIcon name={state.playing?'pause':'play_arrow'} aria-hidden="true"/></button>
     <button type="button" aria-label={tx('Nächste Folie')} onClick={()=>{const next=nextSecondProgramIndex(state,1);if(next>=0)void show(next)}}><UiIcon name="skip_next" aria-hidden="true"/></button>
     <button type="button" onClick={()=>void stopSecondProgram()}><UiIcon name="stop" aria-hidden="true"/> {tx('Beenden')}</button>
    </div>
    <label><input type="checkbox" checked={state.loop} onChange={event=>useSecondProgram.setState({loop:event.target.checked})}/> {tx('Am Ende von vorn beginnen')}</label>
   </>}
   {error&&<p className="notice" role="alert">{error}</p>}
  </div>}
 </div>;
}
