import {outputLength} from '../slideOutputLayout';
import {useMemo,useState} from 'react';
import type {ExternalSnapshot,NewsEntry} from '../../shared/externalLoop';
import {EventScrollViewport} from '../EventScrollViewport';
import {newsFrameAt,prepareNewsPresentation} from './newsPresentation';
/** Publisher logos are only used where the publisher's own file is bundled (see public/news-logos/README.md);
 *  other sources are named in plain type. */
const sources:Record<NewsEntry['source'],{name:string;alt:string;logo?:string;region:boolean}>={
 'wdr-owl':{name:'WDR.de',alt:'WDR',logo:'wdr.svg',region:true},
 'westfalen-blatt':{name:'Westfalen-Blatt',alt:'Westfalen-Blatt',logo:'westfalen-blatt.svg',region:true},
 tagesschau:{name:'tagesschau.de',alt:'tagesschau.de',region:false},
 zdfheute:{name:'ZDFheute',alt:'ZDFheute',region:false},
 deutschlandfunk:{name:'Deutschlandfunk',alt:'Deutschlandfunk',region:false},
};
function Story({frame,reduced,stale}:{frame:NonNullable<ReturnType<typeof newsFrameAt>>;reduced:boolean;stale:boolean}){
 const [failed,setFailed]=useState(false),{entry,lines,pages,plan,elapsed,durationMs}=frame,source=sources[entry.source];
 const visibleLines=reduced?pages[Math.min(pages.length-1,Math.floor(elapsed/(durationMs/pages.length)))]??[]:lines;
 return <><header><h2>{source.region?'Nachrichten aus der Region':'Nachrichten'}</h2><div className="external-source-logos">{source.logo?<img alt={source.alt} src={import.meta.env.BASE_URL+'news-logos/'+source.logo}/>:<span className="external-source-name" data-source={entry.source}>{source.name}</span>}</div></header>
  <div className="external-loop-body"><article className="news-story" aria-label={entry.title} data-has-image={!!entry.imageDataUrl&&!failed}>
   {entry.imageDataUrl&&!failed&&<figure><img alt="Nachrichtenbild" src={entry.imageDataUrl} onError={()=>setFailed(true)}/>{entry.imageCredit&&<figcaption>{entry.imageCredit}</figcaption>}</figure>}
   <div className="news-story-text"><EventScrollViewport plan={plan} elapsed={elapsed} reduced={reduced}>
    {visibleLines.map((line,index)=><div className={'news-story-'+line.kind} style={{height:outputLength(line.height/19.2)}} key={index}>{line.text||'\u00a0'}</div>)}
   </EventScrollViewport></div>
  </article></div>
  <footer>{entry.publishedAt?new Date(entry.publishedAt).toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',year:'numeric'}):''}{stale?' · Offline':''}</footer></>;
}
// Retain article publication dates and image credits; omit retrieval timestamps.
export function NewsStoryView({snapshot,entries,durationSeconds,elapsed,reduced,fixedInterval=false}:{snapshot:ExternalSnapshot;entries:NewsEntry[];durationSeconds:number;elapsed:number;reduced:boolean;fixedInterval?:boolean}){
 const plan=useMemo(()=>prepareNewsPresentation(entries,durationSeconds,fixedInterval),[entries,durationSeconds,fixedInterval]);
 const frame=newsFrameAt(plan,elapsed);if(!frame)return null;
 return <div className="external-loop-frame external-news" data-revision={snapshot.revision} data-reduced={reduced}><Story key={frame.entry.id} frame={frame} reduced={reduced} stale={snapshot.stale}/></div>;
}
