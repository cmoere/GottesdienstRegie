import {useMemo,useState} from 'react';
import {useI18n} from './i18n';
import {usePresentation,type Slide} from './store';
import {CHURCH_SEASONS,churchSeasonFor,type ChurchSeasonId} from '../shared/churchYear';
import {LIBRARY_SEASONS,libraryBackgrounds,libraryBackgroundUrl,type LibraryBackground} from './mediaLibrary';
import {MotionBackground,type MotionBackgroundId} from './motionBackgrounds';

const THEMED_TYPES=new Set(['content','song','bible','announcement']);
/** Applies the church-year theme to all slides that have no own picture or moving background. Returns the count. */
export function applyChurchYearTheme(seasonId:ChurchSeasonId){
 const state=usePresentation.getState(),url=libraryBackgroundUrl(seasonId,'soft');let count=0;
 for(const item of state.items){
  if(!THEMED_TYPES.has(item.type))continue;
  const slides=item.slides.map(slide=>{const own=(slide.backgroundImage&&!slide.churchYearTheme)||slide.motionBackground||slide.elements.some(element=>element.type==='video'&&element.visible!==false);if(own)return slide;count++;return{...slide,backgroundImage:url,backgroundFit:'cover' as const,churchYearTheme:seasonId}});
  if(slides.some((slide,index)=>slide!==item.slides[index]))usePresentation.getState().updateItem(item.id,{slides});
 }
 return count;
}
export function removeChurchYearTheme(){
 const state=usePresentation.getState();let count=0;
 for(const item of state.items){if(!item.slides.some(slide=>slide.churchYearTheme))continue;usePresentation.getState().updateItem(item.id,{slides:item.slides.map(slide=>{if(!slide.churchYearTheme)return slide;count++;const {churchYearTheme:_theme,backgroundImage:_image,...rest}=slide;return rest as Slide})})}
 return count;
}

/** Media library with backgrounds for every season of the church year, moving backgrounds and the church-year theme. */
export function MediaLibraryDialog({close}:{close:()=>void}){
 const {tx}=useI18n(),date=usePresentation(state=>state.date),current=useMemo(()=>churchSeasonFor(date||new Date()),[date]);
 const [season,setSeason]=useState<ChurchSeasonId>(current.id),[chosen,setChosen]=useState<LibraryBackground|null>(null),[status,setStatus]=useState('');
 const motionLabels:Record<MotionBackgroundId,string>={aurora:tx('Polarlicht'),dawn:tx('Morgenrot'),waves:tx('Wellen'),light:tx('Lichtstrahlen'),bokeh:tx('Lichtpunkte'),stars:tx('Sternenhimmel'),meadow:tx('Grün und Ruhe'),mono:tx('Schlicht dunkel')};
 const variantLabel={soft:tx('Ruhig'),motif:tx('Motiv'),light:tx('Licht')};
 const backgrounds=libraryBackgrounds(season),motion=CHURCH_SEASONS[season].motion as MotionBackgroundId;
 const state=usePresentation(),item=state.items.find(entry=>entry.id===state.selectedItemId),slide=item?.slides.find(entry=>entry.id===state.selectedSlideId);
 const setSlide=(patch:Partial<Slide>)=>{state.updateSlide({...patch,churchYearTheme:undefined});setStatus(tx('Für diese Folie übernommen.'))};
 const setItem=(patch:Partial<Slide>)=>{if(!item)return;state.updateItem(item.id,{slides:item.slides.map(entry=>({...entry,...patch,churchYearTheme:undefined}))});setStatus(tx('Für alle Folien des Elements übernommen.'))};
 const countdown=()=>{if(!chosen)return;const before=usePresentation.getState().items.length;state.addItem('countdown',{title:tx('Countdown'),section:'',sectionId:item?.sectionId??'pre',body:''});const after=usePresentation.getState();if(after.items.length===before){setStatus(tx('In diesem Bereich ist kein Countdown möglich.'));return}after.updateSlide({backgroundImage:chosen.url,backgroundFit:'cover'});setStatus(tx('Countdown mit diesem Hintergrund eingefügt.'))};
 return <div className="modal-backdrop media-library-backdrop" onMouseDown={event=>event.target===event.currentTarget&&close()}>
  <section className="media-library-dialog" role="dialog" aria-modal="true" aria-labelledby="media-library-title">
   <header><div><small>{tx('MEDIENBIBLIOTHEK')}</small><h2 id="media-library-title">{tx('Hintergründe nach Kirchenjahr')}</h2></div><button onClick={close} aria-label={tx('Schließen')}>×</button></header>
   <section className="church-year-theme">
    <div><strong>{tx('Kirchenjahr am {value1}: {value2}',{value1:date||'—',value2:tx(current.name)})}</strong><small>{tx('Liturgische Farbe: {value1}',{value1:tx(current.liturgicalColor)})}</small></div>
    <span className="church-year-swatches">{current.colors.map(color=><i key={color} style={{background:color}}/>)}</span>
    <button type="button" className="primary" onClick={()=>{const count=applyChurchYearTheme(current.id);setStatus(tx('Kirchenjahr-Thema auf {value1} Folien angewendet.',{value1:count}))}}>{tx('Thema auf alle Folien anwenden')}</button>
    <button type="button" onClick={()=>{const count=removeChurchYearTheme();setStatus(tx('Thema von {value1} Folien entfernt.',{value1:count}))}}>{tx('Thema entfernen')}</button>
    <small>{tx('Folien mit eigenem Bild, Video oder bewegtem Hintergrund bleiben unverändert.')}</small>
   </section>
   <nav className="media-library-seasons" aria-label={tx('Kirchenjahr')}>{LIBRARY_SEASONS.map(id=><button type="button" key={id} className={id===season?'active':''} data-current={id===current.id} onClick={()=>{setSeason(id);setChosen(null)}}>{tx(CHURCH_SEASONS[id].name)}</button>)}</nav>
   <div className="media-library-grid">
    {backgrounds.map(entry=><button type="button" key={entry.id} className={chosen?.id===entry.id?'active':''} onClick={()=>setChosen(entry)}><img src={entry.url} alt=""/><span>{tx(CHURCH_SEASONS[season].name)} · {variantLabel[entry.variant]}</span></button>)}
    <button type="button" className="media-library-motion" onClick={()=>{if(slide)setSlide({motionBackground:motion,backgroundImage:undefined})}} disabled={!slide}><span className="media-library-motion-preview"><MotionBackground id={motion} still/></span><span>{tx('Bewegt: {value1}',{value1:motionLabels[motion]??motion})}</span></button>
   </div>
   <footer>
    <small role="status">{status||tx('Wähle einen Hintergrund und lege fest, wo er gelten soll.')}</small>
    <div>
     <button type="button" disabled={!chosen||!slide} onClick={()=>chosen&&setSlide({backgroundImage:chosen.url,backgroundFit:'cover',motionBackground:undefined})}>{tx('Für diese Folie')}</button>
     <button type="button" disabled={!chosen||!item} onClick={()=>chosen&&setItem({backgroundImage:chosen.url,backgroundFit:'cover',motionBackground:undefined})}>{tx('Für alle Folien des Elements')}</button>
     <button type="button" disabled={!chosen} onClick={countdown}>{tx('Countdown mit diesem Hintergrund')}</button>
     <button type="button" className="primary" onClick={close}>{tx('Fertig')}</button>
    </div>
   </footer>
  </section>
 </div>;
}
