import {useI18n} from './i18n';
import {usePresentation} from './store';

/** Like Proclaim: "Bearbeiten ◯ Vorschau" as a switch next to ON AIR; both words can be clicked as well. */
export function EditorModeControl(){
 const {t,locale}=useI18n(),mode=usePresentation(state=>state.mode),setMode=usePresentation(state=>state.setMode);
 const label=(text:string)=>{if(text!==text.toLocaleUpperCase(locale))return text;const chars=Array.from(text.toLocaleLowerCase(locale));return(chars.shift()?.toLocaleUpperCase(locale)??'')+chars.join('')};
 const edit=label(t('edit')),preview=label(t('preview'));
 return <div className={`mode-switch editor-mode-toggle ${mode}`} role="group" aria-label={`${edit} / ${preview}`}>
  <button type="button" className={`mode-word ${mode==='edit'?'active':''}`} aria-pressed={mode==='edit'} onClick={()=>setMode('edit')}>{edit}</button>
  <button type="button" role="switch" className={`mode-toggle ${mode==='preview'?'on':''}`} aria-checked={mode==='preview'} aria-label={preview} title={`${edit} / ${preview}`} onClick={()=>setMode(mode==='preview'?'edit':'preview')} onKeyDown={event=>{
   if(event.key==='ArrowLeft'||event.key==='Home'){event.preventDefault();setMode('edit')}
   if(event.key==='ArrowRight'||event.key==='End'){event.preventDefault();setMode('preview')}
  }}><i aria-hidden="true"/></button>
  <button type="button" className={`mode-word ${mode==='preview'?'active':''}`} aria-pressed={mode==='preview'} onClick={()=>setMode('preview')}>{preview}</button>
 </div>;
}
