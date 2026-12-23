import {useEffect,useMemo,useRef,useState} from 'react';
import {useI18n} from '../i18n';
import {usePresentation} from '../store';
import {SlideRenderer} from '../SlideRenderer';
import {buildDraftItem,estimateDraftSeconds,insertDraftItemResult,DRAFT_LAYOUTS,type DraftLayout} from './draftInsertion';
import {formatDuration} from '../store';
import {DRAFT_MAX_SLIDES,type ReviseInstruction,type SlideAudience,type SlideDraft,type SlideDraftContext,type SlideTone} from '../../shared/localSlideDraft';
import type {SlidePackStatus} from '../../electron/localSlides/SlideModelPack';
import {churchSeasonFor} from '../../shared/churchYear';
import {findBibleReferences,parseBiblePassage,splitBiblePassage} from '../bible/passages';
import {loadBiblePassage} from '../bible/provider';
import {DEFAULT_OSB_SETTINGS} from '../osb/settingsModel';
import {expandBibleReference} from '../../shared/bibleBooks';
import {createBibleItem} from '../bible/createBibleItem';
import {contrastRatio,relativeLuminance,sampleImageLuminance} from '../imageContrast';
import {AiThinking,useAiProgress} from './AiThinking';
import {draftProgress,estimateDraftDurationSeconds,learnedDuration,recordDraftDuration} from './aiDuration';
import {bibleSuggestions,parseBibleInput,topicIdeas} from './topicIdeas';
import './localSlides.css';

const RECENT_KEY='gottesdienstregie.ai-slides.recent.v1';
type Recent={topics:string[];audience?:SlideAudience;tone?:SlideTone;layout?:DraftLayout;count?:number;speakerNotes?:boolean;lowerThird?:boolean};
function readRecent():Recent{try{const value=JSON.parse(localStorage.getItem(RECENT_KEY)??'{}');return{topics:Array.isArray(value.topics)?value.topics.filter((entry:unknown)=>typeof entry==='string').slice(0,6):[],...value}}catch{return{topics:[]}}}
function saveRecent(value:Recent){try{localStorage.setItem(RECENT_KEY,JSON.stringify(value))}catch{/* only a convenience */}}
/** Panel opacity over a full-bleed photo so white text reaches at least 4.5:1 (WCAG AA). */
export function readablePanelOpacity(imageLuminance:number){
 const panel=relativeLuminance(0x18,0x24,0x2a),white=1;
 for(let opacity=0.55;opacity<=0.95;opacity+=0.05){if(contrastRatio(white,opacity*panel+(1-opacity)*imageLuminance)>=4.5)return Math.round(opacity*100)/100}
 return 0.95;
}

export function LocalSlideDraftDialog({sectionId,close}:{sectionId:string;close:()=>void}){
 const {t,tx}=useI18n(),api=window.desktop?.localSlides,imageApi=window.desktop?.localImages,onAir=usePresentation(state=>state.onAir);
 const presentationId=useRef(usePresentation.getState().presentationId),anchorId=useRef(usePresentation.getState().selectedItemId),generation=useRef(0),imageRun=useRef(0),dialog=useRef<HTMLDivElement>(null);
 const recent=useMemo(readRecent,[]);
 const [topic,setTopic]=useState(''),[notes,setNotes]=useState(''),[count,setCount]=useState(recent.count&&recent.count<=DRAFT_MAX_SLIDES?recent.count:3),[layout,setLayout]=useState<DraftLayout>(recent.layout??'ai');
 const [source,setSource]=useState(''),[sourceName,setSourceName]=useState(''),[bibleReference,setBibleReference]=useState('');
 const [audience,setAudience]=useState<SlideAudience|''>(recent.audience??''),[tone,setTone]=useState<SlideTone|''>(recent.tone??''),[useContext,setUseContext]=useState(true),[speakerNotes,setSpeakerNotes]=useState(recent.speakerNotes!==false),[lowerThird,setLowerThird]=useState(recent.lowerThird!==false);
 const [withImages,setWithImages]=useState(Boolean(imageApi)&&!onAir),[images,setImages]=useState<Record<number,{id:string;preview:string}>>({}),[imageStatus,setImageStatus]=useState<{done:number;total:number}|null>(null),[panelOpacity,setPanelOpacity]=useState<Record<number,number>>({});
 const [pack,setPack]=useState<SlidePackStatus|null>(null),[busy,setBusy]=useState(false),[drafts,setDrafts]=useState<SlideDraft[]>([]),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [imagePack,setImagePack]=useState<SlidePackStatus|null>(null),[elapsed,setElapsed]=useState(0),[revising,setRevising]=useState<number|'all'|null>(null),[reviseInstruction,setReviseInstruction]=useState<ReviseInstruction>('regenerate'),[translateIndex,setTranslateIndex]=useState(0);
 const [confirmClose,setConfirmClose]=useState(false),[canRetry,setCanRetry]=useState(false),[english,setEnglish]=useState<Record<number,{title:string;body:string}>>({}),[extraBible,setExtraBible]=useState<Record<string,boolean>>({});
 const layoutLabels:Record<Exclude<DraftLayout,'ai'>,string>={light:tx('Hell'),dark:tx('Dunkel'),accent:tx('Mit Kopfbereich'),centered:tx('Zentriert'),sidebar:tx('Seitenleiste'),quote:tx('Zitat'),band:tx('Mit Farbband'),minimal:tx('Schlicht schwarz'),split:tx('Zweigeteilt')};
 const layoutSamples=useMemo(()=>Object.fromEntries((['ai',...DRAFT_LAYOUTS] as DraftLayout[]).map(value=>[value,buildDraftItem(tx('Gottes Gnade'),[{title:tx('Gottes Gnade'),body:tx('Sie trägt uns\njeden Tag neu'),design:{layout:'cover',accent:'#699f3e'}}],sectionId,value).slides[0]])) as Record<DraftLayout,ReturnType<typeof buildDraftItem>['slides'][number]>,[sectionId,tx]);
 const kindLabels:Record<string,string>={title:tx('Titel'),statement:tx('Kernaussage'),scripture:tx('Bibelzitat'),points:tx('Aufzählung'),question:tx('Frage'),cloze:tx('Lückentext')};
 const [questions,setQuestions]=useState<string[]>([]),[answers,setAnswers]=useState<string[]>([]),[clarifying,setClarifying]=useState(false);
 const resetQuestions=()=>{setQuestions([]);setAnswers([])};
 const [ideaSeed,setIdeaSeed]=useState<number|null>(null),[bibleFocus,setBibleFocus]=useState(false);
 const seasonId=useMemo(()=>{const date=usePresentation.getState().date;return /^\d{4}-\d{2}-\d{2}$/.test(date)?churchSeasonFor(date).id:undefined},[]);
 const ideas=ideaSeed===null?[]:topicIdeas(seasonId,ideaSeed);
 const bibleHints=useMemo(()=>bibleSuggestions(bibleReference,topic,seasonId?churchSeasonFor(usePresentation.getState().date).name:''),[bibleReference,topic,seasonId]);
 const progress=useAiProgress(busy||revising!==null);
 const model:'normal'|'live'=onAir?'live':'normal',loadDoneAt=useRef<number|null>(null);
 useEffect(()=>{if(busy&&progress&&progress.stage!=='loading'&&loadDoneAt.current===null)loadDoneAt.current=elapsed},[busy,progress,elapsed]);
 const estimate=useMemo(()=>estimateDraftDurationSeconds(model,count,{design:!onAir&&layout==='ai',notes:speakerNotes,source:Boolean(source.trim())}),[model,count,onAir,layout,speakerNotes,source]);
 const bar=clarifying?null:draftProgress(elapsed,estimate,progress,count,learnedDuration(model).load);
 const working=busy||revising!==null||imageStatus!==null;
 /** Closing while the AI works asks first, because the request is then cancelled. */
 const requestClose=()=>{if(working){setConfirmClose(true);return}close()};
 const contextSeason=useMemo(()=>{const date=usePresentation.getState().date;return useContext&&/^\d{4}-\d{2}-\d{2}$/.test(date)?churchSeasonFor(date).name:undefined},[useContext]);
 const songCount=useMemo(()=>useContext?usePresentation.getState().items.filter(entry=>entry.type==='song'&&entry.enabled!==false).length:0,[useContext]);
 useEffect(()=>{if(!busy){setElapsed(0);return}const started=Date.now(),timer=setInterval(()=>setElapsed(Math.floor((Date.now()-started)/1000)),1000);return()=>clearInterval(timer)},[busy]);
 useEffect(()=>{
  let active=true,polling=false;const previous=document.activeElement as HTMLElement|null;
  const refresh=async()=>{if(!api||polling)return;polling=true;try{const [status,pictures]=await Promise.all([api.status(),imageApi?.status().catch(()=>null)]);if(active){setPack(status);setImagePack(pictures??null)}}catch{if(active)setError('Die Folien-KI ist derzeit nicht verfügbar.')}finally{polling=false}};
  void refresh();const timer=setInterval(()=>void refresh(),1000);dialog.current?.querySelector<HTMLInputElement>('input')?.focus();
  return()=>{active=false;clearInterval(timer);generation.current++;imageRun.current++;void api?.cancel().catch(()=>{});void imageApi?.discard().catch(()=>{});previous?.focus()};
 },[api,imageApi]);
 useEffect(()=>{if(onAir){setWithImages(false);setImages({});imageRun.current++;void imageApi?.discard().catch(()=>{})}},[onAir,imageApi]);
 // Without a topic (e.g. „Ich habe keine Ahnung“: the AI chose one) the first slide title names the element.
 const draftTopic=topic.trim()||notes.trim().split('\n',1)[0].replace(/[<>]/g,'').slice(0,120).trim()||(bibleReference.trim()?expandBibleReference(bibleReference.trim()).slice(0,120):'')||sourceName.replace(/\.[a-z0-9]+$/i,'').slice(0,120)||(drafts[0]?.title??'').replace(/[<>]/g,'').slice(0,120).trim();
 const options=useMemo(()=>({...(lowerThird&&draftTopic?{lowerThird:{title:draftTopic,subtitle:source||bibleReference.trim()?tx('Predigt'):undefined}}:{}),translations:english,panelOpacity}),[lowerThird,draftTopic,source,bibleReference,english,panelOpacity,tx]);
 const item=useMemo(()=>drafts.length?buildDraftItem(draftTopic,drafts,sectionId,layout,Object.fromEntries(Object.entries(images).map(([key,value])=>[key,value.preview])),options):null,[draftTopic,drafts,sectionId,layout,images,options]);
 const serviceContext=():SlideDraftContext|undefined=>{
  if(!useContext)return undefined;const state=usePresentation.getState(),date=/^\d{4}-\d{2}-\d{2}$/.test(state.date)?state.date:undefined;
  const songs=state.items.filter(entry=>entry.type==='song'&&entry.enabled!==false&&!entry.disabled).map(entry=>entry.title.replace(/[<>]/g,'').trim()).filter(Boolean).slice(0,16);
  return{...(date?{date,season:churchSeasonFor(date).name}:{}),...(state.title.trim()?{serviceTitle:state.title.replace(/[<>]/g,'').trim().slice(0,200)}:{}),...(songs.length?{songs}:{})};
 };
 /** Bible basis: the passage text (verse numbers kept) and ready-made quotation slides from the real wording. */
 const loadBibleBasis=async()=>{
  const value=bibleReference.trim();if(!value)return null;
  const {passages,invalid}=parseBibleInput(expandBibleReference(value));if(!passages.length||invalid.length)throw Error('BIBLE_REFERENCE');
  const loaded=await Promise.all(passages.slice(0,4).map(async parsed=>{
   const passage=await loadBiblePassage({book:parsed.bookId,bookLabel:parsed.bookName,chapter:parsed.chapter,fromVerse:parsed.fromVerse,toVerse:parsed.toVerse,translation:DEFAULT_OSB_SETTINGS.defaultBibleTranslationId});
   const pages=splitBiblePassage(passage.verses,'length',240);
   return{label:parsed.label,text:`[${parsed.label}]\n${passage.verses.map(verse=>`${verse.number} ${verse.text.trim()}`).join('\n')}`,slides:pages.map((page,index):SlideDraft=>({title:pages.length>1?`${parsed.label} (${index+1})`:parsed.label,body:page.text,kind:'scripture',reference:`${parsed.label}${passage.translation?` · ${passage.translation}`:''}`}))};
  }));
  return{label:loaded.map(entry=>entry.label).join('; ').slice(0,300),text:loaded.map(entry=>entry.text).join('\n\n').slice(0,6000),slides:loaded.flatMap(entry=>entry.slides)};
 };
 const generateImages=async(result:SlideDraft[])=>{
  const run=++imageRun.current;setImages({});setPanelOpacity({});
  const livePrompt=`A calm illustrative nature or church motif without lettering for this theme: ${draftTopic.replace(/[<>\u0000-\u001f]/g,' ')}`;
  const prompts=onAir?[livePrompt]:result.map(draft=>draft.design?.imagePrompt);
  const total=prompts.filter(Boolean).length;if(!total||!imageApi)return;
  setImageStatus({done:0,total});let done=0;
  try{
   await imageApi.discard();
   if((await imageApi.status()).state!=='ready')throw Error('MODEL_MISSING');
   for(let index=0;index<prompts.length;index++){
    const prompt=prompts[index];if(!prompt)continue;
    if(imageRun.current!==run||onAir!==usePresentation.getState().onAir)return;
    const image=await imageApi.generate(prompt);
    if(imageRun.current!==run||onAir!==usePresentation.getState().onAir)return;
    setImages(current=>({...current,[index]:image}));done++;setImageStatus({done,total});
    // Readability: measure the photo under the text panel and let it show through only as far as contrast allows.
    if(result[index]?.design?.layout==='photo'){const luminance=await sampleImageLuminance(image.preview,{x:80,y:90,width:1050,height:900});if(luminance!==null&&imageRun.current===run)setPanelOpacity(current=>({...current,[index]:readablePanelOpacity(luminance)}))}
   }
  }catch(error){
   if(imageRun.current===run)setError(error instanceof Error&&error.message.includes('LOCAL_IMAGE_LOW_MEMORY')?'Zu wenig freier Arbeitsspeicher für das Bild. Der Textentwurf bleibt erhalten.':'Bilder konnten nicht erstellt werden. Der Textentwurf bleibt erhalten.');
  }finally{if(imageRun.current===run)setImageStatus(null)}
 };
 const generate=async()=>{
  const wantImages=withImages&&layout==='ai'&&Boolean(imageApi);
  if(!api||busy||pack?.state!=='ready'||(wantImages&&imagePack?.state!=='ready')||!draftTopic)return;
  const revision=++generation.current;imageRun.current++;setBusy(true);setError('');setNotice('');setImageStatus(null);setCanRetry(false);loadDoneAt.current=null;const startedAt=Date.now();
  saveRecent({topics:[draftTopic,...recent.topics.filter(entry=>entry!==draftTopic)].slice(0,6),...(audience?{audience}:{}),...(tone?{tone}:{}),layout,count,speakerNotes,lowerThird});
  try{
   const bible=await loadBibleBasis().catch(error=>{throw error instanceof Error&&error.message==='BIBLE_REFERENCE'?Error('BIBLE_REFERENCE'):Error('BIBLE_TEXT')});
   if(generation.current!==revision)return;
   const context=serviceContext();
   const request={topic:draftTopic,notes,count,design:!onAir,...(source.trim()?{source:source.trim().slice(0,16000)}:{}),...(bible?{bibleReference:bible.label,bibleText:bible.text}:{}),...(audience?{audience}:{}),...(tone?{tone}:{}),...(context&&Object.keys(context).length?{context}:{}),speakerNotes};
   if(!questions.length&&api.clarify&&!source.trim()&&!bible){
    setClarifying(true);
    const followUps=await api.clarify(request).catch(()=>[]);
    if(generation.current!==revision)return;
    setClarifying(false);
    if(followUps.length){setQuestions(followUps);return}
   }
   const details=questions.flatMap((question,index)=>answers[index]?.trim()?[question+' '+answers[index].trim()]:[]);
   const result=await api.generate({...request,...(details.length?{answers:details.join('\n')}:{})});
   if(generation.current!==revision)return;
   const all=[...(bible?.slides??[]),...result];
   recordDraftDuration(model,loadDoneAt.current??Math.min(30,(Date.now()-startedAt)/1000/2),(Date.now()-startedAt)/1000,count,{design:!onAir&&layout==='ai',notes:speakerNotes});
   setDrafts(all);setEnglish({});setExtraBible({});resetQuestions();
   if(result.length<count)setNotice(tx('{value1} von {value2} Folien waren brauchbar; die übrigen wurden weggelassen.',{value1:result.length,value2:count}));
   setBusy(false);
   // Texts are shown at once; pictures follow in the background, slide by slide.
   if(wantImages&&onAir===usePresentation.getState().onAir)void generateImages(all);
  }
  catch(error){if(generation.current===revision)setCanRetry(true);if(generation.current===revision&&(onAir||!usePresentation.getState().onAir))setError(error instanceof Error&&error.message==='BIBLE_REFERENCE'?'Die Bibelstelle wurde nicht erkannt, zum Beispiel „Joh 15,1–8“.':error instanceof Error&&error.message==='BIBLE_TEXT'?'Der Bibeltext konnte nicht geladen werden. Bitte die Verbindung prüfen.':'Es konnte kein gültiger Folienentwurf erstellt werden. Bitte kürzere Stichpunkte verwenden und erneut versuchen.')}
  finally{if(generation.current===revision){setBusy(false);setClarifying(false)}}
 };
 const revise=async(index:number,instruction:ReviseInstruction)=>{
  const draft=drafts[index];if(!api?.revise||!draft||revising!==null||busy)return;
  setRevising(index);setReviseInstruction(instruction);setError('');
  try{
   const result=await api.revise({revise:true,title:draft.title,body:draft.body,instruction,topic:draftTopic,...(audience?{audience}:{}),...(tone?{tone}:{})});
   if(instruction==='english')setEnglish(current=>({...current,[index]:result}));
   else setDrafts(current=>current.map((entry,i)=>i===index?{...entry,title:result.title,body:result.body,...(instruction==='question'?{kind:'question' as const}:{})}:entry));
  }catch{setError('Die Folie konnte nicht überarbeitet werden. Bitte erneut versuchen.')}
  finally{setRevising(null)}
 };
 const translateAll=async()=>{
  if(!api?.revise||revising!==null||busy)return;setRevising('all');setError('');
  try{for(let index=0;index<drafts.length;index++){if(english[index])continue;setTranslateIndex(index);const draft=drafts[index];const result=await api.revise({revise:true,title:draft.title,body:draft.body,instruction:'english',topic:draftTopic});setEnglish(current=>({...current,[index]:result}))}}
  catch{setError('Die Übersetzung konnte nicht vollständig erstellt werden.')}finally{setRevising(null)}
 };
 const removeDraft=(index:number)=>{
  const shift=<T,>(map:Record<number,T>)=>Object.fromEntries(Object.entries(map).flatMap(([key,value])=>Number(key)===index?[]:[[Number(key)>index?Number(key)-1:Number(key),value]]));
  setDrafts(current=>current.filter((_,i)=>i!==index));setEnglish(current=>shift(current));setImages(current=>shift(current));setPanelOpacity(current=>shift(current));
 };
 const mentioned=useMemo(()=>{const base=new Set(parseBibleInput(expandBibleReference(bibleReference.trim())).passages.map(passage=>passage.label));return findBibleReferences(drafts.map(draft=>`${draft.title}\n${draft.body}\n${draft.notes??''}`).join('\n')).filter(reference=>!base.has(reference.label)&&!drafts.some(draft=>draft.kind==='scripture'&&draft.reference?.startsWith(reference.label)))},[drafts,bibleReference]);
 const accept=async()=>{
  if(!item||busy)return;
  const revision=++generation.current;imageRun.current++;let accepted=item;const entries=layout==='ai'?Object.entries(images):[];setBusy(true);
  try{
   if(entries.length&&imageApi){const urls=await imageApi.accept(entries.map(([,image])=>image.id));accepted=buildDraftItem(draftTopic,drafts,sectionId,layout,Object.fromEntries(entries.map(([index],order)=>[index,urls[order]])),options)}
   if(generation.current!==revision)return;
   const before=new Set(usePresentation.getState().items.map(entry=>entry.id));
   const result=insertDraftItemResult(accepted,presentationId.current,sectionId,anchorId.current);
   if(result!=='ok'){setError(result==='empty'?tx('Jede Folie braucht einen Titel und einen Text. Bitte leere Felder ausfüllen.'):result==='presentation'?tx('Inzwischen ist eine andere Präsentation geöffnet. Bitte den Entwurf dort erneut erstellen.'):tx('Die Folien konnten an dieser Stelle nicht eingefügt werden. Bitte im Ablauf einen Bereich im Gottesdienst auswählen.'));return}
   // Mentioned Bible passages the user ticked follow right after the new item.
   const insertedId=usePresentation.getState().items.find(entry=>!before.has(entry.id))?.id;
   for(const reference of insertedId&&!usePresentation.getState().onAir?mentioned.filter(entry=>extraBible[entry.label]):[]){
    try{const passage=await loadBiblePassage({book:reference.bookId,bookLabel:reference.bookName,chapter:reference.chapter,fromVerse:reference.fromVerse,toVerse:reference.toVerse,translation:DEFAULT_OSB_SETTINGS.defaultBibleTranslationId});
     const pages=splitBiblePassage(passage.verses,'length',320);
     if(pages.length)createBibleItem({reference:reference.label,translationName:passage.translation,layout:'columns',pages:pages.map((page,index)=>({title:pages.length>1?`${reference.label} · ${index+1}`:reference.label,body:page.text}))},sectionId,insertedId);
    }catch{/* the main slides are inserted; a missing passage can be added later via the chips in the editor */}
   }
   close();
  }catch{if(generation.current===revision)setError('Die Folien-KI ist derzeit nicht verfügbar.')}finally{if(generation.current===revision)setBusy(false)}
 };
 const importDocument=async()=>{
  if(!api?.readDocument)return;setError('');
  try{const result=await api.readDocument();if(!result)return;setSource(result.text);setSourceName(result.name);resetQuestions();if(result.truncated)setNotice(tx('Der Text war sehr lang; die ersten 16 000 Zeichen werden verwendet.'))}
  catch{setError('Die Datei konnte nicht gelesen werden. Unterstützt werden Word (.docx), PDF, .txt und .md.')}
 };
 const generationUnavailable=busy||!api||pack?.state!=='ready'||Boolean(withImages&&layout==='ai'&&imageApi&&imagePack?.state!=='ready')||!draftTopic||!Number.isInteger(count)||count<1||count>DRAFT_MAX_SLIDES;
 const update=(index:number,key:'title'|'body'|'notes',value:string)=>setDrafts(current=>current.map((draft,i)=>i===index?{...draft,[key]:value}:draft));
 const reviseButtons:[ReviseInstruction,string][]=[['shorter',tx('Kürzer')],['simpler',tx('Einfacher')],['question',tx('Als Frage')],['regenerate',tx('Neu')],['english',tx('Englisch')]];
 return <div className="local-slide-backdrop" onPointerDown={event=>{if(event.target===event.currentTarget)requestClose()}}>
  <div ref={dialog} className="local-slide-dialog" role="dialog" aria-modal="true" aria-labelledby="local-slide-title" onKeyDown={event=>{
   if(event.key==='Escape'){event.stopPropagation();if(confirmClose)setConfirmClose(false);else requestClose()}
   if(event.key==='Tab'){
    const controls=[...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled)')],first=controls[0],last=controls.at(-1);
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
   }
  }}>
   <header><h2 id="local-slide-title">{tx('Folien mit KI erstellen')}</h2><button type="button" className="local-slide-close" aria-label={tx('Schließen')} title={tx('Schließen')} onClick={requestClose}>×</button></header>
   {confirmClose&&<div className="local-slide-confirm" role="alertdialog" aria-modal="true" aria-labelledby="local-slide-confirm-title"><div><h3 id="local-slide-confirm-title">{tx('Wirklich schließen?')}</h3><p>{tx('Die KI arbeitet gerade. Wenn du schließt, wird deine Anfrage abgebrochen und der bisherige Entwurf geht verloren.')}</p><div className="local-slide-confirm-actions"><button type="button" autoFocus onClick={()=>setConfirmClose(false)}>{tx('Weiterarbeiten lassen')}</button><button type="button" className="danger" onClick={()=>{setConfirmClose(false);close()}}>{tx('Abbrechen und schließen')}</button></div></div></div>}
   {onAir&&pack&&pack.state!=='ready'&&<p role="status">{tx('Das Textmodell für ON AIR muss vorher bei OFF AIR heruntergeladen werden.')}</p>}
   {!api&&<p role="alert">{tx('Die Folien-KI ist nur in der Desktop-Anwendung verfügbar.')}</p>}
   <div className="local-slide-inputs">
    <label>{tx('Thema')}<input maxLength={400} value={topic} onChange={event=>{setTopic(event.target.value);resetQuestions()}} disabled={busy} list="local-slide-recent"/></label>
    <div className="local-slide-ideas">
     <button type="button" disabled={busy} aria-expanded={ideaSeed!==null} onClick={()=>setIdeaSeed(current=>current===null?0:null)}>{tx('Keine Idee? Vorschläge zeigen')}</button>
     {ideaSeed!==null&&<div role="group" aria-label={tx('Themenvorschläge')}>{ideas.map(idea=><button type="button" key={idea.topic} disabled={busy} onClick={()=>{setTopic(idea.topic);if(!bibleReference.trim())setBibleReference(idea.reference);setIdeaSeed(null);resetQuestions()}}><b>{idea.topic}</b><small>{idea.reference}</small></button>)}<button type="button" className="local-slide-ideas-more" disabled={busy} onClick={()=>setIdeaSeed(current=>(current??0)+1)}>{tx('Andere Vorschläge')}</button></div>}
    </div>
    <datalist id="local-slide-recent">{recent.topics.map(entry=><option key={entry} value={entry}/>)}</datalist>
    {recent.topics.length>0&&!topic&&<div className="local-slide-recent" aria-label={tx('Zuletzt verwendet')}><small>{tx('Zuletzt verwendet')}</small>{recent.topics.slice(0,4).map(entry=><button type="button" key={entry} disabled={busy} onClick={()=>setTopic(entry)}>{entry}</button>)}</div>}
    <label>{t('localSlidesBrief')}<textarea maxLength={8000} value={notes} onChange={event=>{setNotes(event.target.value);resetQuestions()}} disabled={busy} rows={3}/></label>
    <details className="local-slide-source" open={Boolean(source)}>
     <summary>{tx('Vorhandenen Text verwenden (Predigtmanuskript, Notizen, Word oder PDF)')}</summary>
     <textarea aria-label={tx('Manuskript oder Notizen')} maxLength={16000} rows={6} value={source} disabled={busy} placeholder={tx('Text hier einfügen …')} onChange={event=>{setSource(event.target.value);setSourceName('');resetQuestions()}}/>
     <div className="local-slide-source-actions">{api?.readDocument&&<button type="button" disabled={busy} onClick={()=>void importDocument()}>{tx('Datei öffnen …')}</button>}{sourceName&&<small>{sourceName}</small>}<small>{tx('{value1} Zeichen',{value1:source.length})}</small>{source&&<button type="button" disabled={busy} onClick={()=>{setSource('');setSourceName('')}}>{tx('Entfernen')}</button>}</div>
    </details>
    <div className="local-slide-bible">
     <label>{tx('Bibelstellen als Grundlage (optional, mehrere mit Komma trennen)')}<input maxLength={300} value={bibleReference} disabled={busy} placeholder="Joh 15,1–8, Ps 23,1–6" autoComplete="off" onFocus={()=>setBibleFocus(true)} onBlur={()=>setTimeout(()=>setBibleFocus(false),150)} onChange={event=>{setBibleReference(event.target.value);resetQuestions()}}/></label>
     {bibleFocus&&!busy&&bibleHints.length>0&&<div className="local-slide-bible-hints" role="listbox" aria-label={tx('Passende Bibelstellen')}>{bibleHints.map(hint=><button type="button" role="option" aria-selected={false} key={hint} onMouseDown={event=>event.preventDefault()} onClick={()=>{setBibleReference(hint);resetQuestions()}}>{hint}</button>)}</div>}
    </div>
    <div className="local-slide-row">
     <label>{tx('Zielgruppe')}<select value={audience} disabled={busy} onChange={event=>setAudience(event.target.value as SlideAudience|'')}><option value="">{tx('Gemeinde allgemein')}</option><option value="kids">{tx('Kinder')}</option><option value="youth">{tx('Jugendliche')}</option><option value="adults">{tx('Erwachsene')}</option><option value="mixed">{tx('Alle Generationen')}</option></select></label>
     <label>{tx('Ton')}<select value={tone} disabled={busy} onChange={event=>setTone(event.target.value as SlideTone|'')}><option value="">{tx('Ausgewogen')}</option><option value="festive">{tx('Feierlich')}</option><option value="casual">{tx('Locker')}</option><option value="simple">{tx('Einfache Sprache')}</option><option value="joyful">{tx('Fröhlich')}</option><option value="reflective">{tx('Nachdenklich')}</option><option value="comforting">{tx('Tröstend')}</option><option value="encouraging">{tx('Ermutigend')}</option><option value="poetic">{tx('Poetisch')}</option><option value="humorous">{tx('Mit Humor')}</option></select></label>
     <label>{tx('Anzahl Folien')}<input type="number" min={1} max={DRAFT_MAX_SLIDES} value={count} onChange={event=>{setCount(Number(event.target.value));resetQuestions()}} disabled={busy}/></label>
    </div>
    <fieldset className="local-slide-layouts" disabled={busy} role="radiogroup" aria-label={tx('Layout')}><legend>{tx('Layout')}</legend>
     {(['ai',...DRAFT_LAYOUTS] as DraftLayout[]).map(value=><button type="button" key={value} role="radio" aria-checked={layout===value} className={layout===value?'active':''} onClick={()=>setLayout(value)}>
      <span className="local-slide-layout-preview"><SlideRenderer slide={layoutSamples[value]} mode="thumbnail"/></span><span>{value==='ai'?(onAir?tx('Standard'):tx('KI-Gestaltung')):layoutLabels[value]}</span>
     </button>)}
    </fieldset>
    <div className="local-slide-checks">
     <label><input type="checkbox" checked={useContext} disabled={busy} onChange={event=>setUseContext(event.target.checked)}/> {tx('Datum, Kirchenjahr und Lieder des Gottesdienstes einbeziehen')}</label>
     <label><input type="checkbox" checked={speakerNotes} disabled={busy} onChange={event=>setSpeakerNotes(event.target.checked)}/> {tx('Sprechernotizen für das Stage-Display')}</label>
     <label><input type="checkbox" checked={lowerThird} disabled={busy} onChange={event=>setLowerThird(event.target.checked)}/> {tx('Titel als Bauchbinde im Livestream')}</label>
     {imageApi&&!onAir&&layout==='ai'&&<label><input type="checkbox" checked={withImages} disabled={busy} onChange={event=>setWithImages(event.target.checked)}/> {tx('Bilder erzeugen')}</label>}
    </div>
   </div>
   {questions.length>0&&<fieldset className="local-slide-inputs">
    <legend>{t('localSlidesQuestions')}</legend>
    {questions.map((question,index)=><label key={question}>{question}<input maxLength={300} disabled={busy} value={answers[index]??''} onChange={event=>{const value=event.target.value;setAnswers(current=>Object.assign([...current],{[index]:value}))}}/></label>)}
   </fieldset>}
   <div className="local-slide-actions">
    <button disabled={generationUnavailable} onClick={()=>void generate()}>{clarifying?t('localSlidesCheckingBrief'):busy?(count===1?tx('Folie wird erstellt …'):tx('Folien werden erstellt …')):(count===1?tx('Folie erstellen'):tx('Folien erstellen'))}</button>
    {busy&&<><div className="local-slide-progress">{bar?<progress aria-label={tx('Folien werden erstellt …')} max={100} value={Math.round(bar.fraction*100)}/>:<progress aria-label={t('localSlidesCheckingBrief')}/>}<output>{bar?(bar.remaining>=10?tx('noch ca. {value1}',{value1:formatDuration(bar.remaining)}):tx('gleich fertig')):`${elapsed} s`}</output></div><button onClick={()=>{generation.current++;imageRun.current++;setBusy(false);setClarifying(false);setImages({});setImageStatus(null);void api?.cancel();void imageApi?.discard()}}>{tx('Erstellung abbrechen')}</button></>}
    {busy&&<AiThinking situation={{task:clarifying?'clarify':'draft',progress,elapsedSeconds:elapsed,hasSource:Boolean(source.trim()),sourceName,bibleReference:bibleReference.trim()?expandBibleReference(bibleReference.trim()):undefined,audience,tone,season:contextSeason,songs:songCount,speakerNotes,total:count}}/>}
    {imageStatus&&<div className="local-slide-image-status"><p role="status"><progress value={imageStatus.done} max={imageStatus.total}/> {tx('Bilder werden im Hintergrund erstellt: {value1} von {value2}',{value1:imageStatus.done,value2:imageStatus.total})}</p><AiThinking compact situation={{task:'images',index:imageStatus.done,total:imageStatus.total}}/></div>}
    {revising==='all'&&<AiThinking situation={{task:'translate',progress,index:translateIndex,total:drafts.length}}/>}
   </div>
   {error&&<div className="local-slide-error" role="alert"><p>{tx(error)}</p>{canRetry&&<button type="button" className="primary" disabled={generationUnavailable} onClick={()=>void generate()}>{tx('Erneut versuchen')}</button>}</div>}
   {notice&&<p role="status">{notice}</p>}
   {item&&<><p>{tx('KI-Entwurf: Bitte Inhalt, Bibelstellen und Formulierungen vor der Übernahme prüfen. Alle Folien bleiben bearbeitbar.')}</p>
    <p className="local-slide-duration" role="status">{tx('Geschätzte Dauer')}: <b>≈ {formatDuration(drafts.reduce((sum,draft)=>sum+estimateDraftSeconds(draft),0))}</b> · {tx('{value1} Folien',{value1:String(drafts.length)})}
     {api?.revise&&<button type="button" disabled={revising!==null} onClick={()=>void translateAll()}>{revising==='all'?tx('Übersetzung läuft …'):tx('Englische Zweitsprache erzeugen')}</button>}
    </p>
    <div className="local-slide-drafts">{item.slides.map((slide,index)=><article key={index} aria-busy={revising===index}>
     <div className="local-slide-preview"><SlideRenderer slide={slide} mode="thumbnail"/><span className="local-slide-seconds" title={tx('Geschätzte Lesedauer')}>≈ {formatDuration(estimateDraftSeconds(drafts[index]))}</span>{drafts[index].kind&&<span className="local-slide-kind">{kindLabels[drafts[index].kind!]}</span>}{withImages&&imageStatus&&drafts[index].design?.imagePrompt&&!images[index]&&<span className="local-slide-image-pending">{tx('Bild folgt …')}</span>}</div>
     <label>{tx('Titel')}<input value={drafts[index].title} maxLength={180} onChange={event=>update(index,'title',event.target.value)}/></label>
     <label>{tx('Text')}<textarea value={drafts[index].body} maxLength={1400} rows={4} onChange={event=>update(index,'body',event.target.value)}/></label>
     {(drafts[index].notes!==undefined||speakerNotes)&&<label>{tx('Sprechernotizen')}<textarea value={drafts[index].notes??''} maxLength={900} rows={2} onChange={event=>update(index,'notes',event.target.value)}/></label>}
     {english[index]&&<p className="local-slide-english"><small>{tx('Englisch')}</small>{english[index].body}<button type="button" onClick={()=>setEnglish(current=>{const next={...current};delete next[index];return next})} aria-label={tx('Englische Fassung entfernen')}>×</button></p>}
     {revising===index&&<AiThinking compact situation={{task:'revise',progress,instruction:reviseInstruction}}/>}
     <div className="local-slide-revise">{api?.revise&&drafts[index].kind!=='scripture'&&reviseButtons.map(([instruction,label])=><button type="button" key={instruction} disabled={revising!==null||busy} onClick={()=>void revise(index,instruction)}>{revising===index?'…':label}</button>)}<button type="button" disabled={drafts.length<=1||revising!==null||busy} onClick={()=>removeDraft(index)}>{tx('Löschen')}</button></div>
    </article>)}</div>
    {mentioned.length>0&&<fieldset className="local-slide-bible"><legend>{tx('Erwähnte Bibelstellen als Bibelfolien danach einfügen')}</legend>{mentioned.map(reference=><label key={reference.label}><input type="checkbox" checked={Boolean(extraBible[reference.label])} onChange={event=>setExtraBible(current=>({...current,[reference.label]:event.target.checked}))}/> {reference.label}</label>)}</fieldset>}
    <footer><button disabled={busy||revising!==null||!draftTopic} title={!draftTopic?tx('Bitte oben ein Thema eingeben.'):undefined} onClick={()=>void accept()}>{tx('In den Ablauf übernehmen')}</button>{!busy&&revising===null&&!draftTopic&&<small>{tx('Bitte oben ein Thema eingeben.')}</small>}{imageStatus&&<small>{tx('Noch fehlende Bilder werden nicht übernommen.')}</small>}</footer>
   </>}
  </div>
 </div>;
}
