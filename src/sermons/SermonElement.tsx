import {useEffect,useState} from 'react';
import {sermonSettings} from '../../shared/sermons';
import {useSermonCatalog} from './runtime';
import {SermonView} from './SermonView';
export function SermonElement({properties,startedAtMs=0,staticPreview=false}:{properties:Record<string,string|number|boolean>;startedAtMs?:number;staticPreview?:boolean}){
 const snapshot=useSermonCatalog(),settings=sermonSettings(properties),[now,setNow]=useState(Date.now);
 useEffect(()=>{if(staticPreview)return;setNow(Date.now());const timer=setInterval(()=>setNow(Date.now()),500);return()=>clearInterval(timer)},[staticPreview,startedAtMs]);
 const slots=snapshot.slots.slice(0,settings.count),pages=settings.layout==='single'?slots.length:Math.ceil(slots.length/4);
 const duration=Math.max(1000,Number(properties.durationMs)||60000),elapsed=startedAtMs>0?Math.max(0,now-startedAtMs):0;
 const page=staticPreview?0:Math.floor(elapsed/(duration/Math.max(1,pages)));
 return <SermonView slots={slots} state={snapshot.state} layout={settings.layout} page={page}/>;
}
