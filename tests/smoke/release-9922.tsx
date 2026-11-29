import {createRoot} from 'react-dom/client';
import {BackgroundAudioPanel,defaultBackgroundAudio} from '../../src/BackgroundAudioPanel';
import {TransitView} from '../../src/externalLoop/TransitView';
import {LiveSlideProgress,publishLiveSlideSchedule} from '../../src/LiveSlideProgress';
import {usePresentation} from '../../src/store';
import {useI18n} from '../../src/i18n';
import {TRANSIT_STOP_ID,TRANSIT_STOP_NAME,transitSettings,type TransitPayload} from '../../shared/transit';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '../../src/styles.css';
import '../../src/background-audio.css';
import '../../src/background-audio-fixes.css';
import '../../src/icons/ui-icons.css';
import '../../src/operator-design.css';
const q=new URLSearchParams(location.search),now=Date.now();document.documentElement.dataset.theme=q.get('theme')??'dark';
const payload:TransitPayload={kind:'transit',stopId:TRANSIT_STOP_ID,stopName:TRANSIT_STOP_NAME,walkMinutes:6,messagesUpdatedAt:now,departures:Array.from({length:6},(_,i)=>({line:i===2?'27':'2',destination:i%2?'Altenhagen':'Sieker – Innenstadt',platform:'1',plannedAt:now+(i+2)*60000,effectiveAt:now+(i+3)*60000,delayMinutes:1,cancelled:i===4,status:'',via:[]})),messages:[{id:'notice',title:'Hinweis zur Linie 2',text:'Bitte beachten Sie die aktuellen Hinweise an der Haltestelle.',lines:['2']}]};
usePresentation.setState({onAir:true,liveItemId:'i',liveSlideId:'s',liveTransitionRevision:1});publishLiveSlideSchedule({itemId:'i',slideId:'s',revision:1,startedAtMs:now,dueAtMs:now+60000,totalMs:60000});
function Demo(){const {t,tx}=useI18n();return q.get('view')==='matrix'?<div style={{width:'100vw',height:'56.25vw',containerType:'size'}}><TransitView snapshot={{version:1,key:'transit:beckhausstrasse',revision:'r',fetchedAt:now,stale:false,payload}} payload={payload} settings={transitSettings({transitDesign:'matrix'})} elapsed={0} reduced/></div>:q.get('view')==='controls'?<main style={{padding:30,color:'var(--operator-text)',background:'var(--operator-surface)'}}><button>{t('edit')}</button><button>{t('preview')}</button><button>{t('checkUpdates')}</button><section className="live-slide-panel"><h2>{tx('LIVE AUF MAIN')}<LiveSlideProgress/></h2></section></main>:<BackgroundAudioPanel title="Vorprogramm" targetId="pre" targetType="section" value={defaultBackgroundAudio([{assetId:'radio:ffn',name:'radio ffn – Radio Bollerwagen und ein ausführlicher Sendername',url:'https://example.test/radio',artist:'Online-Radio'}])} onClose={()=>{}} onChange={()=>{}}/>}
createRoot(document.getElementById('root')!).render(<Demo/>);
