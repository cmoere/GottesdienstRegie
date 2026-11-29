import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import mainSource from '../../src/main.tsx?raw';
import {SlideRenderer} from '../../src/SlideRenderer';
import {QuickOverlay} from '../../src/QuickOverlay';
import {OutputComposition} from '../../src/OutputComposition';
import {TestModeWatermark} from '../../src/TestModeWatermark';
import {ScreenQuizDesigner} from '../../src/screenQuiz/ScreenQuizDesigner';
import {createServiceItem,usePresentation} from '../../src/store';
import {usePreferences} from '../../src/preferences';
const item=createServiceItem('screenQuiz',{title:'Screenquiz',sectionId:'pre',plannedDuration:60000});item.slides[0].elements=[{id:'quiz',type:'loop',name:'Screenquiz',x:0,y:0,width:1920,height:1080,rotation:0,opacity:1,locked:false,visible:true,zIndex:0,properties:{loopType:'screenQuiz'}}];usePresentation.setState({items:[item],selectedItemId:item.id,selectedSlideId:item.slides[0].id});
function Demo(){const [mode,setMode]=useState('loop'),[started,setStarted]=useState(Date.now());return <><div className="demo-output"><OutputComposition banner={null} testOverlay={<TestModeWatermark role="main" visible/>}>{mode==='countdown'?<QuickOverlay quick={{id:'c',type:'countdown',name:'Countdown',enabled:true,targets:['main'],order:0,duration:300,screenQuiz:true,startedAtMs:started}}/>:<SlideRenderer slide={item.slides[0]} mode={mode==='thumbnail'?'thumbnail':'live'}/>}</OutputComposition></div><nav>{['loop','countdown','thumbnail'].map(value=><button key={value} onClick={()=>{setMode(value);setStarted(Date.now())}}>{value}</button>)}</nav><ScreenQuizDesigner item={item} canEdit/></>}
async function start(){await Promise.all([...mainSource.matchAll(/import '\.\/([^']+\.css)'/g)].map(match=>new Promise<void>((resolve,reject)=>{const link=document.createElement('link');link.rel='stylesheet';link.href='/src/'+match[1];link.onload=()=>resolve();link.onerror=reject;document.head.append(link)})));usePreferences.setState({language:'de',germanRegion:null});document.documentElement.dataset.theme='dark';const style=document.createElement('style');style.textContent='body{margin:0;background:#17212a;color:#eef3f5}.demo-output{position:relative;width:100vw;height:56.25vw;container-type:inline-size}nav,.screenquiz-designer{padding:16px;max-width:650px}nav{display:flex;gap:16px}';document.head.append(style);createRoot(document.getElementById('root')!).render(<Demo/>)}void start();
