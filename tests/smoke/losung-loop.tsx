import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/cera-pro.css';
import '../../src/icons/ui-icons.css';
import '../../src/styles.css';
import {SlideRenderer} from '../../src/SlideRenderer';
import {createServiceItem,type Slide} from '../../src/store';
import {parseLosungPayload,losungSettingsMetadata,type LosungMode} from '../../shared/losung';
import {externalRequestKey} from '../../shared/externalLoopRequest';
import {hydrateExternalLoopData} from '../../src/externalLoop/model';
const day={success:true,typ:'tag',datum:'2026-11-30',text:'Gott schenkt uns Hoffnung für den neuen Tag.',bibelstelle:'Beispiel einer Bibelstelle',uebersetzung:null,quelle:'Nicht auf dem Bildschirm anzeigen',lehrtext:{text:'Wir können einander ermutigen, füreinander da sein und gemeinsam auf Gottes Liebe vertrauen.',bibelstelle:'Beispiel eines Lehrtextes',uebersetzung:null}};
const month={success:true,typ:'monat',jahr:2026,monat:11,text:'Wir gehen gemeinsam den Weg des Friedens.',bibelstelle:'Beispiel einer Bibelstelle',uebersetzung:'Beispielübersetzung'};
const year={success:true,jahr:2026,titel:'Jahreslosung 2026',text:'Siehe, ich mache alles neu!',bibelstelle:'Offenbarung 21,5',uebersetzung:'Lutherbibel 2017'};
const item=createServiceItem('losung',{sectionId:'pre',title:'Losung'}),base=item.slides[0];base.elements=[{...base.elements[0],x:0,y:0,width:1920,height:1080,type:'loop',properties:{loopType:'losung'}}];
function prepare(mode:LosungMode,long=false):Slide{
 const now=Date.now(),request={kind:'losung' as const,mode,year:null,excludeTag:false},settings={...request,durationSeconds:30};
 const raw=mode==='aktuell'?{success:true,tageslosung:day,monatsspruch:month,jahreslosung:year}:mode==='jahr'?year:long?{...day,text:'Dieser lange Beispieltext prüft die Lesbarkeit und den automatischen Zeilenumbruch auf der gesamten verfügbaren Bildschirmbreite. '.repeat(5),lehrtext:{text:'Auch ein längerer Lehrtext soll gut lesbar bleiben und gemeinsam mit dem Bibelvers auf die Folie passen. '.repeat(3),bibelstelle:'Beispiel eines Lehrtextes'}}:day;
 const payload=parseLosungPayload(raw,request,now)!;
 return hydrateExternalLoopData(base,{version:1,key:externalRequestKey(request),revision:String(now)+mode,fetchedAt:now,stale:false,payload},now,settings);
}
function Demo(){const[slide,setSlide]=useState(()=>prepare('jahr'));
 return <><div id="main" style={{width:'100vw',height:'calc(100vh - 60px)',position:'relative'}}><SlideRenderer slide={slide} mode="live"/></div><nav style={{height:60,display:'flex',gap:12,background:'#18232a'}}><button onClick={()=>setSlide(prepare('jahr'))}>Jahr</button><button onClick={()=>setSlide(prepare('random'))}>Tag</button><button onClick={()=>setSlide(prepare('random',true))}>Lang</button><button onClick={()=>setSlide(prepare('aktuell'))}>Alle</button><button onClick={()=>setSlide({...base,elements:[],title:'Willkommen',body:'Schön, dass Sie da sind.'})}>Fehler überspringen</button></nav><div id="mirror" style={{width:480,height:270,position:'relative'}}><SlideRenderer slide={slide} mode="mirror"/></div></>;
}createRoot(document.getElementById('root')!).render(<Demo/>);
