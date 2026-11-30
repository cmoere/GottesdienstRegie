import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/cera-pro.css';
import '../../src/icons/ui-icons.css';
import '../../src/styles.css';
import {SlideRenderer} from '../../src/SlideRenderer';
import {createServiceItem} from '../../src/store';
import {buildSermonSlots,type SermonSnapshot} from '../../shared/sermons';
const now=Date.parse('2026-11-29T14:00:00Z');
let snapshot:SermonSnapshot={revision:1,state:'ready',nextRefreshAt:Date.now()+60000,slots:buildSermonSlots({
 a:{title:'Hoffnung, die trägt – gemeinsam auf Gottes Zusagen vertrauen',date:'2026-11-29',type:'predigt',status:'published',prediger:[{first:'Anna',last:'Beispiel'},{first:'Paul',last:'Mustermann'}],bibelstelle:'Römer 15,13',series:[{id:'a',position:2},{id:'b',position:3}]},
 b:{title:'Privater Titel darf nicht erscheinen',date:'2026-11-22',type:'predigt',status:'draft',prediger:[{first:'Vertraulicher Name'}]},
 c:{title:'Gnade für jeden Tag',date:'2026-11-15',type:'sermon',status:'published',bibelstelle:'Epheser 2,8–10'},
 d:{title:'Gemeinschaft leben',date:'2026-11-08',type:'predigt',status:'published'}
},{a:{title:'Glaube im Alltag',plannedCount:5},b:{title:'Hoffnung entdecken',plannedCount:6,plannedCountUncertain:true}},now,4)};
let push:((snapshot:SermonSnapshot)=>void)|undefined;
window.desktop={community:{sermons:async()=>snapshot,onSermons:callback=>{push=callback;return()=>{push=undefined}}}};
const base=createServiceItem('sermons',{sectionId:'pre',title:'Predigten'}).slides[0];
function Demo(){const [layout,setLayout]=useState('single'),[start,setStart]=useState(Date.now()),[duration,setDuration]=useState(60000);
 const slide={...base,_presentAtMs:start,elements:[{id:'sermons',type:'loop' as const,name:'Predigten',x:0,y:0,width:1920,height:1080,rotation:0,opacity:1,locked:true,visible:true,zIndex:1,properties:{loopType:'sermons',sermonLayout:layout,sermonCount:4,durationMs:duration}}]};
 return <><div id="canvas" style={{width:'100vw',height:'calc(100vh - 60px)',position:'relative'}}><SlideRenderer slide={slide} mode="live"/></div><nav style={{height:60,display:'flex',gap:12,background:'#18232a'}}><button onClick={()=>{setLayout('single');setStart(Date.now());setDuration(60000)}}>Einzelpredigt</button><button onClick={()=>setLayout('overview')}>Übersicht</button><button onClick={()=>{setLayout('single');setStart(Date.now());setDuration(4000)}}>Rotation</button><button onClick={()=>{snapshot={...snapshot,revision:2,state:'error',slots:[]};push?.(snapshot)}}>Fehler</button></nav></>;
}createRoot(document.getElementById('root')!).render(<Demo/>);
