import {useMemo,useState} from 'react';
import {useI18n} from './i18n';
import {usePreferences} from './preferences';
import {SlideRenderer} from './SlideRenderer';
import {NOTICE_DESIGNS,NOTICE_TOPICS,buildNoticeItem,type NoticeDesignId,type NoticeTopicId} from './noticeSlides';
import './noticeSlides.css';

/** "Hinweisfolien" in the media library: phones silent, no smoking or cannabis, no alcohol or drugs, 15 designs each. */
export function NoticeSlideBrowser({onSelect}:{onSelect:(topic:NoticeTopicId,design:NoticeDesignId)=>boolean|void|Promise<boolean|void>}){
 const {tx}=useI18n(),font=usePreferences(state=>state.defaultFont)||'Inter';
 const [topic,setTopic]=useState<NoticeTopicId>('phone'),[design,setDesign]=useState<NoticeDesignId>('sign'),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const samples=useMemo(()=>Object.fromEntries(NOTICE_DESIGNS.map(entry=>[entry.id,buildNoticeItem(topic,entry.id,'service',font).slides[0]])),[topic,font]);
 const add=async(chosen=design)=>{if(busy)return;setBusy(true);setError('');try{if(await onSelect(topic,chosen)===false)throw Error('NOTICE_NOT_ADDED')}catch{setError(tx('Die Hinweisfolie konnte hier nicht eingefügt werden. Bitte einen anderen Bereich wählen.'))}finally{setBusy(false)}};
 const topicLabel=(id:NoticeTopicId)=>tx(NOTICE_TOPICS.find(entry=>entry.id===id)!.label);
 return <section className="notice-slide-library" aria-label={tx('Hinweisfolien')}>
  <div className="notice-slide-topics" role="tablist" aria-label={tx('Hinweis')}>
   {NOTICE_TOPICS.map(entry=><button type="button" role="tab" key={entry.id} aria-selected={topic===entry.id} onClick={()=>{setTopic(entry.id);setError('')}}>{topicLabel(entry.id)}</button>)}
  </div>
  <div className="notice-slide-body">
   <div className="notice-slide-grid" role="radiogroup" aria-label={tx('Design')}>
    {NOTICE_DESIGNS.map(entry=><button type="button" role="radio" key={entry.id} aria-label={tx(entry.label)} aria-checked={design===entry.id} className={design===entry.id?'active':''} onClick={()=>setDesign(entry.id)} onDoubleClick={()=>{setDesign(entry.id);void add(entry.id)}}>
     <span className="notice-slide-thumb"><SlideRenderer slide={samples[entry.id]} mode="thumbnail"/></span><span>{tx(entry.label)}</span>
    </button>)}
   </div>
   <aside className="notice-slide-preview" aria-label={tx('Vorschau')}>
    <div className="notice-slide-large"><SlideRenderer slide={samples[design]} mode="preview"/></div>
    <p>{topicLabel(topic)} · {tx(NOTICE_DESIGNS.find(entry=>entry.id===design)!.label)}</p>
    <small>{tx('Alle Texte, Farben und Symbole lassen sich danach im Editor ändern.')}</small>
    {error&&<p role="alert" className="notice-slide-error">{error}</p>}
    <button type="button" className="primary" disabled={busy} onClick={()=>void add()}>{tx('Zum Ablauf hinzufügen')}</button>
   </aside>
  </div>
 </section>;
}
