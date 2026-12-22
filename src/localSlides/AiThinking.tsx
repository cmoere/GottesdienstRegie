import {useEffect,useMemo,useState} from 'react';
import {useI18n} from '../i18n';
import {readAiProgress,type AiProgress} from '../../shared/aiProgress';
import type {ReviseInstruction,SlideAudience,SlideTone} from '../../shared/localSlideDraft';

/** Latest progress report of the local AI (stage and counts only, never generated text). */
export function useAiProgress(active:boolean){
 const [progress,setProgress]=useState<AiProgress|null>(null);
 useEffect(()=>{if(!active){setProgress(null);return}const off=window.desktop?.localSlides?.onProgress?.(value=>{const parsed=readAiProgress(value);if(parsed)setProgress(parsed)});return()=>off?.()},[active]);
 return progress;
}
/** Seconds since `active` became true. */
export function useElapsedSeconds(active:boolean){
 const [seconds,setSeconds]=useState(0);
 useEffect(()=>{if(!active){setSeconds(0);return}const started=Date.now(),timer=setInterval(()=>setSeconds(Math.floor((Date.now()-started)/1000)),1000);return()=>clearInterval(timer)},[active]);
 return seconds;
}
export type ThinkingSituation={
 task:'draft'|'clarify'|'revise'|'translate'|'timing'|'images';
 progress?:AiProgress|null;elapsedSeconds?:number;
 sourceName?:string;hasSource?:boolean;bibleReference?:string;audience?:SlideAudience|'';tone?:SlideTone|'';season?:string;songs?:number;speakerNotes?:boolean;
 instruction?:ReviseInstruction;index?:number;total?:number;
};
type Tx=(text:string,values?:Record<string,string|number>)=>string;
/** Status lines like chat assistants show while they think ("Ich denke über den Aufbau nach …"). They follow what the
 *  local AI is really doing – loading the model, reading the manuscript or Bible text, writing slide 2 of 4, checking,
 *  writing a broken slide again – and use the details of this request (file name, passage, audience, season). */
export function thinkingLines(situation:ThinkingSituation,tx:Tx):string[]{
 const progress=situation.progress,stage=progress?.stage,elapsed=situation.elapsedSeconds??0;
 const slow=elapsed>=120?[tx('Noch einen Moment, ich bin dran …')]:elapsed>=40?[tx('Dauert ein bisschen länger – das Modell rechnet direkt auf diesem PC …')]:[];
 if(situation.task==='images')return[tx('Ich erstelle Bild {value1} von {value2} …',{value1:Math.min((situation.index??0)+1,situation.total??1),value2:situation.total??1}),tx('Ein Bild braucht ein paar Minuten – die Texte kannst du schon bearbeiten.')];
 if(stage==='loading'||!progress)return[tx('Ich starte das Sprachmodell auf diesem Computer …'),tx('Das Modell wird geladen – beim ersten Mal dauert das etwas …'),...slow];
 if(situation.task==='clarify')return[tx('Ich lese deine Angaben …'),tx('Ich prüfe, ob mir noch etwas fehlt …'),...slow];
 if(situation.task==='timing')return[tx('Ich schätze, wie lange jede Folie stehen bleibt …'),tx('Ich zähle Wörter, Liedteile und Wiederholungen …'),...slow];
 if(situation.task==='translate')return[tx('Ich übersetze Folie {value1} von {value2} ins Englische …',{value1:(situation.index??0)+1,value2:situation.total??1}),...slow];
 if(situation.task==='revise'){
  const byInstruction:Record<ReviseInstruction,string>={shorter:tx('Ich kürze die Folie und behalte den Kern …'),simpler:tx('Ich formuliere einfacher …'),question:tx('Ich mache eine Frage zum Nachdenken daraus …'),spelling:tx('Ich prüfe Rechtschreibung und Zeichensetzung …'),english:tx('Ich übersetze ins Englische …'),regenerate:tx('Ich schreibe eine neue Fassung …'),festive:tx('Ich formuliere feierlicher …')};
  return[byInstruction[situation.instruction??'regenerate'],...(stage==='writing'?[tx('Gleich fertig …')]:[]),...slow];
 }
 if(stage==='repairing')return[tx('Folie {value1} war noch nicht brauchbar – ich schreibe sie neu …',{value1:progress.slide??1}),...slow];
 if(stage==='checking')return[tx('Ich prüfe die Folien …'),tx('Ich teile zu lange Folien auf, damit alles gut lesbar bleibt …')];
 if(stage==='writing'&&(progress.items??0)>0){
  const total=progress.total??situation.total??0,current=total?Math.min(progress.items!,total):progress.items!;
  return[total?tx('Ich schreibe Folie {value1} von {value2} …',{value1:current,value2:total}):tx('Ich schreibe Folie {value1} …',{value1:current}),tx('Ich halte jede Folie kurz und gut lesbar …'),...(situation.speakerNotes?[tx('Ich notiere Hinweise für die Predigt …')]:[]),...(current>1?[tx('Ich achte auf einen roten Faden …')]:[]),...slow];
 }
 const lines=[tx('Ich denke über den Aufbau nach …')];
 if(situation.hasSource)lines.push(situation.sourceName?tx('Ich lese das Manuskript „{value1}“ …',{value1:situation.sourceName}):tx('Ich lese dein Manuskript …'),tx('Ich fasse die wichtigsten Gedanken zusammen …'));
 if(situation.bibleReference)lines.push(tx('Ich lese {value1} …',{value1:situation.bibleReference}),tx('Ich überlege, was der Text für uns heute bedeutet …'));
 if(situation.audience==='kids')lines.push(tx('Ich suche Worte, die Kinder verstehen …'));
 else if(situation.audience==='youth')lines.push(tx('Ich formuliere für Jugendliche …'));
 else if(situation.audience==='mixed')lines.push(tx('Ich formuliere so, dass alle Generationen mitkommen …'));
 if(situation.tone==='simple')lines.push(tx('Ich halte die Sätze kurz und einfach …'));else if(situation.tone==='festive')lines.push(tx('Ich wähle eine feierliche Sprache …'));else if(situation.tone==='comforting')lines.push(tx('Ich suche tröstende Worte …'));else if(situation.tone==='humorous')lines.push(tx('Ich bringe ein wenig Humor hinein …'));else if(situation.tone==='poetic')lines.push(tx('Ich suche passende Bilder und Worte …'));
 if(situation.season)lines.push(tx('Ich beziehe die Zeit im Kirchenjahr ein: {value1} …',{value1:situation.season}));
 if(situation.songs)lines.push(tx('Ich schaue mir die Lieder des Gottesdienstes an …'));
 lines.push(tx('Ich überlege, welche Folienarten passen …'));
 return[...lines,...slow];
}
/** Animated "thinking" line; it changes with the real progress and rotates through the fitting variants. */
export function AiThinking({situation,compact=false}:{situation:ThinkingSituation;compact?:boolean}){
 const {tx}=useI18n(),lines=useMemo(()=>thinkingLines(situation,tx),[situation,tx]),[step,setStep]=useState(0);
 const key=lines.join('|');
 useEffect(()=>{setStep(0);if(lines.length<2)return;const timer=setInterval(()=>setStep(value=>value+1),3600);return()=>clearInterval(timer)},[key]);
 const line=lines[step%Math.max(1,lines.length)]??'';
 return <p className={`ai-thinking${compact?' compact':''}`} role="status" aria-live="polite"><span className="ai-thinking-dots" aria-hidden="true"><i/><i/><i/></span><span key={line} className="ai-thinking-line">{line}</span></p>;
}
