import {useEffect,useRef,useState,type CSSProperties,type PointerEvent as ReactPointerEvent} from 'react';
import {useI18n} from './i18n';
import {UiIcon} from './icons/UiIcon';
import {usePreferences} from './preferences';
import type {ServiceItem,Slide} from './store';
import {stageChordRowsForSlide,type StageChordRow} from './songStructure';

/** Stage display built from blocks (clock, current slide, next slide, notes, countdown for the preacher, message from the
 *  control room). Positions are percentages of the STAGE screen so the layout fits every resolution. */
export type StageBlockKind='current'|'next'|'clock'|'timer'|'notes'|'message'|'item';
export type StageBlock={id:string;kind:StageBlockKind;x:number;y:number;w:number;h:number;scale:number};
export type StageLayout={enabled:boolean;blocks:StageBlock[];chordsAlways:boolean};
export const STAGE_BLOCK_KINDS:StageBlockKind[]=['current','next','clock','timer','notes','message','item'];
export const defaultStageLayout:StageLayout={enabled:true,chordsAlways:false,blocks:[
 {id:'message',kind:'message',x:0,y:0,w:100,h:11,scale:1},
 {id:'item',kind:'item',x:0,y:11,w:64,h:7,scale:1},
 {id:'current',kind:'current',x:0,y:18,w:64,h:60,scale:1},
 {id:'next',kind:'next',x:64,y:11,w:36,h:43,scale:1},
 {id:'notes',kind:'notes',x:64,y:54,w:36,h:24,scale:1},
 {id:'clock',kind:'clock',x:0,y:78,w:50,h:22,scale:1},
 {id:'timer',kind:'timer',x:50,y:78,w:50,h:22,scale:1},
]};
const clamp=(value:unknown,min:number,max:number,fallback:number)=>{const number=Number(value);return Number.isFinite(number)?Math.min(max,Math.max(min,number)):fallback};
export function readStageLayout(value:unknown):StageLayout{
 if(!value||typeof value!=='object')return structuredClone(defaultStageLayout);
 const raw=value as Partial<StageLayout>,blocks:StageBlock[]=[],seen=new Set<string>();
 for(const entry of Array.isArray(raw.blocks)?raw.blocks.slice(0,24):[]){
  if(!entry||typeof entry!=='object'||!STAGE_BLOCK_KINDS.includes((entry as StageBlock).kind))continue;
  const block=entry as StageBlock,id=typeof block.id==='string'&&block.id&&!seen.has(block.id)?block.id.slice(0,40):`${block.kind}-${blocks.length}`;seen.add(id);
  const w=clamp(block.w,5,100,30),h=clamp(block.h,5,100,20);
  blocks.push({id,kind:block.kind,x:clamp(block.x,0,100-w,0),y:clamp(block.y,0,100-h,0),w,h,scale:clamp(block.scale,.5,2.5,1)});
 }
 return{enabled:raw.enabled!==false,chordsAlways:raw.chordsAlways===true,blocks:Array.isArray(raw.blocks)?blocks:structuredClone(defaultStageLayout.blocks)};
}

/** Data for the stage display, sent with every live slide. */
export type StagePacket={itemTitle:string;itemType:string;current:string;rows?:StageChordRow[];nextTitle:string;next:string;notes:string;itemStartedAtMs:number;itemPlannedMs:number};
let itemStart={itemId:'',startedAtMs:0};
/** Remembers when the current item went live, so the countdown counts the whole item and not only the slide. */
export function stageItemStartedAt(itemId:string,now:number){if(itemStart.itemId!==itemId)itemStart={itemId,startedAtMs:now};return itemStart.startedAtMs}
export function buildStagePacket(items:ServiceItem[],item:ServiceItem,slide:Slide,now:number,chordsAlways=false):StagePacket{
 const enabled=item.slides.filter(entry=>entry.enabled!==false),index=enabled.findIndex(entry=>entry.id===slide.id);
 let nextTitle='',next='';
 if(index>=0&&index<enabled.length-1){nextTitle=enabled[index+1].title||item.title;next=enabled[index+1].body}
 else{const ordered=items.filter(entry=>entry.enabled!==false&&!entry.disabled&&entry.sectionId===item.sectionId).sort((a,b)=>a.order-b.order),position=ordered.findIndex(entry=>entry.id===item.id),following=ordered[position+1];
  if(following){nextTitle=following.title;next=following.slides.find(entry=>entry.enabled!==false)?.body??''}}
 const showChords=item.type==='song'&&(chordsAlways||item.metadata.showChordsStage===true)&&String(item.metadata.chords??'').trim()!=='';
 const rows=showChords?stageChordRowsForSlide(item,slide,Number(item.metadata.stageTranspose)||0):undefined;
 return{itemTitle:item.title,itemType:item.type,current:slide.body,...(rows?.some(row=>row.chords)?{rows}:{}),nextTitle,next:next.slice(0,600),notes:[slide.notes,item.notes,item.stageDirection].map(value=>String(value??'').trim()).filter(Boolean).join('\n\n').slice(0,2000),itemStartedAtMs:stageItemStartedAt(item.id,now),itemPlannedMs:Math.max(0,Number(item.plannedDuration)||0)};
}
export function readStagePacket(value:unknown):StagePacket|undefined{
 if(!value||typeof value!=='object')return;const raw=value as StagePacket;
 if(typeof raw.current!=='string'||typeof raw.itemTitle!=='string')return;return raw;
}
export type StageMessage={revision:number;text:string;sentAtMs:number}|null;
const two=(value:number)=>String(value).padStart(2,'0');
export function formatStageTimer(ms:number){const negative=ms<0,total=Math.floor(Math.abs(ms)/1000),hours=Math.floor(total/3600),minutes=Math.floor(total%3600/60),seconds=total%60;return `${negative?'+':''}${hours?`${hours}:${two(minutes)}`:minutes}:${two(seconds)}`}

function useNow(interval=500){const [now,setNow]=useState(()=>Date.now());useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),interval);return()=>clearInterval(timer)},[interval]);return now}
const labels:Record<StageBlockKind,{de:string;en:string}>={current:{de:'JETZT',en:'NOW'},next:{de:'ALS NÄCHSTES',en:'UP NEXT'},clock:{de:'UHRZEIT',en:'TIME'},timer:{de:'RESTZEIT',en:'TIME LEFT'},notes:{de:'NOTIZEN',en:'NOTES'},message:{de:'NACHRICHT DER REGIE',en:'MESSAGE'},item:{de:'ELEMENT',en:'ITEM'}};
export function stageBlockLabel(kind:StageBlockKind,language:string){return labels[kind][language==='en'?'en':'de']}

function BlockContent({block,packet,message,now,language}:{block:StageBlock;packet?:StagePacket;message:StageMessage;now:number;language:string}){
 const label=stageBlockLabel(block.kind,language);
 if(block.kind==='clock')return <><small>{label}</small><strong className="stage-clock">{new Date(now).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}</strong></>;
 if(block.kind==='timer'){
  if(!packet?.itemPlannedMs)return <><small>{label}</small><strong className="stage-timer muted">–:––</strong></>;
  const rest=packet.itemStartedAtMs+packet.itemPlannedMs-now;
  return <><small>{rest<0?(language==='en'?'OVERTIME':'ÜBERZOGEN'):label}</small><strong className="stage-timer" data-state={rest<0?'over':rest<60000?'last':'ok'}>{formatStageTimer(rest)}</strong></>;
 }
 if(block.kind==='message')return message?.text?<strong className="stage-message-text">{message.text}</strong>:null;
 if(block.kind==='item')return <strong className="stage-item-title">{packet?.itemTitle??''}</strong>;
 if(block.kind==='notes')return <><small>{label}</small><div className="stage-notes">{packet?.notes||'—'}</div></>;
 if(block.kind==='next')return <><small>{label}{packet?.nextTitle?` · ${packet.nextTitle}`:''}</small><div className="stage-next">{packet?.next||'—'}</div></>;
 return <><small>{label}</small>{packet?.rows?.length?<div className="stage-chord-rows">{packet.rows.map((row,index)=><div className="stage-chord-row" key={`${index}-${row.lyrics}`}><span className="stage-chord-line">{row.chords}</span><span>{row.lyrics}</span></div>)}</div>:<div className="stage-current">{packet?.current||''}</div>}</>;
}
/** STAGE output: the configured blocks with live data. */
export function StageView({packet,message,layout,language='de'}:{packet?:StagePacket;message:StageMessage;layout:StageLayout;language?:string}){
 const now=useNow(),hasMessageBlock=layout.blocks.some(block=>block.kind==='message');
 return <div className="stage-layout-view">
  {layout.blocks.map(block=><section key={block.id} className={`stage-block stage-block-${block.kind}`} data-empty={block.kind==='message'&&!message?.text} style={{left:`${block.x}%`,top:`${block.y}%`,width:`${block.w}%`,height:`${block.h}%`,'--stage-scale':block.scale} as CSSProperties}>
   <BlockContent block={block} packet={packet} message={message} now={now} language={language}/>
  </section>)}
  {!hasMessageBlock&&message?.text&&<div className="stage-message-overlay">{message.text}</div>}
 </div>;
}

/** Editor in Settings → Display: drag blocks, resize them at the lower right corner, switch blocks on and off. */
export function StageLayoutSettings(){
 const {tx,language}=useI18n(),layout=readStageLayout(usePreferences(state=>state.stageLayout)),set=(next:StageLayout)=>usePreferences.getState().setStageLayout(next);
 const board=useRef<HTMLDivElement>(null),[selected,setSelected]=useState<string>('current');
 const drag=(event:ReactPointerEvent,block:StageBlock,mode:'move'|'resize')=>{
  event.preventDefault();event.stopPropagation();setSelected(block.id);const rect=board.current?.getBoundingClientRect();if(!rect)return;
  const startX=event.clientX,startY=event.clientY,origin={...block};
  const move=(pointer:PointerEvent)=>{const dx=(pointer.clientX-startX)/rect.width*100,dy=(pointer.clientY-startY)/rect.height*100,snap=(value:number)=>Math.round(value);
   const updated=mode==='move'?{...origin,x:snap(Math.min(100-origin.w,Math.max(0,origin.x+dx))),y:snap(Math.min(100-origin.h,Math.max(0,origin.y+dy)))}:{...origin,w:snap(Math.min(100-origin.x,Math.max(5,origin.w+dx))),h:snap(Math.min(100-origin.y,Math.max(5,origin.h+dy)))};
   set({...layout,blocks:layout.blocks.map(entry=>entry.id===block.id?updated:entry)});};
  const up=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',up)};
  addEventListener('pointermove',move);addEventListener('pointerup',up);
 };
 const toggle=(kind:StageBlockKind,on:boolean)=>set({...layout,blocks:on?[...layout.blocks,{id:`${kind}-${Date.now().toString(36)}`,kind,x:30,y:35,w:40,h:30,scale:1}]:layout.blocks.filter(block=>block.kind!==kind)});
 const current=layout.blocks.find(block=>block.id===selected);
 const sample:StagePacket={itemTitle:tx('Predigt'),itemType:'content',current:tx('Gott ist treu.'),nextTitle:tx('Lied'),next:tx('Großer Gott, wir loben dich'),notes:tx('Nach der Predigt Stille, dann Musik einsetzen.'),itemStartedAtMs:Date.now()-5*60000,itemPlannedMs:20*60000};
 return <section className="settings-group stage-layout-settings">
  <h3>{tx('Stage-Display')}</h3>
  <label><input type="checkbox" checked={layout.enabled} onChange={event=>set({...layout,enabled:event.target.checked})}/> {' '}{tx('Bausteine auf der STAGE-Ausgabe anzeigen')}</label>
  <p>{tx('Ziehe die Bausteine an die gewünschte Stelle; mit der Ecke unten rechts änderst du die Größe. Ist das Stage-Display aus, zeigt STAGE die Folie wie MAIN.')}</p>
  <div className="stage-layout-kinds">{STAGE_BLOCK_KINDS.map(kind=><label key={kind}><input type="checkbox" checked={layout.blocks.some(block=>block.kind===kind)} onChange={event=>toggle(kind,event.target.checked)}/> {stageBlockLabel(kind,language)}</label>)}</div>
  <div className="stage-layout-board" ref={board}>
   <StageView packet={sample} message={{revision:1,text:tx('Bitte langsamer sprechen'),sentAtMs:Date.now()}} layout={layout} language={language}/>
   {layout.blocks.map(block=><div key={block.id} className="stage-layout-handle" data-selected={block.id===selected} style={{left:`${block.x}%`,top:`${block.y}%`,width:`${block.w}%`,height:`${block.h}%`}} onPointerDown={event=>drag(event,block,'move')} title={stageBlockLabel(block.kind,language)}>
    <span>{stageBlockLabel(block.kind,language)}</span><i onPointerDown={event=>drag(event,block,'resize')} aria-hidden="true"/>
   </div>)}
  </div>
  {current&&<label>{tx('Schriftgröße von „{value1}“',{value1:stageBlockLabel(current.kind,language)})}<input type="range" min={0.5} max={2.5} step={0.1} value={current.scale} onChange={event=>set({...layout,blocks:layout.blocks.map(block=>block.id===current.id?{...block,scale:Number(event.target.value)}:block)})}/><output>{Math.round(current.scale*100)} %</output></label>}
  <label><input type="checkbox" checked={layout.chordsAlways} onChange={event=>set({...layout,chordsAlways:event.target.checked})}/> {' '}{tx('Akkorde bei allen Songs zeigen, auch ohne Einstellung im Song')}</label>
  <button type="button" onClick={()=>set(structuredClone(defaultStageLayout))}>{tx('Standardanordnung wiederherstellen')}</button>
 </section>;
}

/** Message from the control room to the stage; shown until cleared. */
export function StageMessageButton(){
 const {tx}=useI18n(),[open,setOpen]=useState(false),[text,setText]=useState(''),[sent,setSent]=useState('');
 const send=async(value:string)=>{const clean=value.trim().slice(0,200);await window.desktop?.sendStageMessage?.(clean?{revision:Date.now(),text:clean,sentAtMs:Date.now()}:null);setSent(clean)};
 const presets=[tx('Bitte langsamer'),tx('Noch 5 Minuten'),tx('Bitte zum Schluss kommen'),tx('Mikrofon ist aus'),tx('Lauter sprechen')];
 return <div className="stage-message-control">
  <button type="button" className="menu-icon" data-active={Boolean(sent)} title={tx('Nachricht an die Bühne')} aria-label={tx('Nachricht an die Bühne')} onClick={()=>setOpen(value=>!value)}><UiIcon name="speaker_notes" aria-hidden="true"/></button>
  {open&&<div className="toolbar-popover stage-message-popover" role="dialog" aria-label={tx('Nachricht an die Bühne')}>
   <strong>{tx('Nachricht an die Bühne')}</strong>
   <input autoFocus value={text} maxLength={200} placeholder={tx('Text für das Stage-Display')} onChange={event=>setText(event.target.value)} onKeyDown={event=>{if(event.key==='Enter')void send(text);if(event.key==='Escape')setOpen(false)}}/>
   <div className="stage-message-presets">{presets.map(value=><button type="button" key={value} onClick={()=>{setText(value);void send(value)}}>{value}</button>)}</div>
   <div className="stage-message-actions"><button type="button" className="primary" disabled={!text.trim()} onClick={()=>void send(text)}>{tx('Senden')}</button><button type="button" disabled={!sent} onClick={()=>{setText('');void send('')}}>{tx('Ausblenden')}</button></div>
   {sent&&<small>{tx('Auf STAGE sichtbar: {value1}',{value1:sent})}</small>}
  </div>}
 </div>;
}
