import {specialAnnouncementPresets,resolveSpecialPreset,type SpecialPresetLanguage} from './specialPresets';
import {useId,useState} from 'react';
import {useI18n} from '../i18n';
import {useSpeechStatus} from './AnnouncementIndicator';
import {startSpecialAnnouncement,stopSpecialAnnouncement} from './AnnouncementTestRequests';
import {validateSpecialAnnouncements,type SpecialAnnouncement} from './specialTexts';
import type {SpokenAnnouncement} from './types';

export function SpecialAnnouncementsPanel({value,rows,onSave,disabled,canPlay=true}:{value:SpecialAnnouncement[];rows:SpokenAnnouncement[];onSave:(rows:SpecialAnnouncement[])=>Promise<void>;disabled:boolean;canPlay?:boolean}){
 const {tx,language}=useI18n();
 const [presetLanguage,setPresetLanguage]=useState<SpecialPresetLanguage>(language==='en'?'en':'de');
 const textId=useId();
 const [selected,setSelected]=useState(''),[title,setTitle]=useState(''),[text,setText]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const manual=useSpeechStatus(state=>state.manual),speaking=useSpeechStatus(state=>state.active),testing=useSpeechStatus(state=>state.testing);
 const kind=selected.startsWith('saved:')?'saved':selected.startsWith('preset:')?'preset':'message',id=selected.slice(selected.indexOf(':')+1);
 const row=kind==='preset'?resolveSpecialPreset(id,presetLanguage):kind==='saved'?value.find(row=>row.id===id):rows.find(row=>row.id===id);
 const dirty=kind==='saved'&&row&&(row.title!==title||row.text!==text);
 const select=(key:string)=>{setSelected(key);setError('');const saved=key.startsWith('saved:')?value.find(row=>row.id===key.slice(6)):undefined;setTitle(saved?.title??'');setText(saved?.text??'')};
 async function store(remove=false){
  setBusy(true);setError('');
  try{
   const nextId=kind==='saved'&&row?id:crypto.randomUUID();
   const next=remove?value.filter(row=>row.id!==id):[...value.filter(row=>row.id!==nextId),{id:nextId,title:title.trim(),text:text.trim()}];
   validateSpecialAnnouncements(next);await onSave(next);
   if(remove)select('');else{setSelected(`saved:${nextId}`);setTitle(title.trim());setText(text.trim())}
  }catch(reason){setError(reason instanceof Error?reason.message:'Sonderansage konnte nicht gespeichert werden.')}
  finally{setBusy(false)}
 }
 async function play(){setError('');try{await startSpecialAnnouncement(kind==='preset'?{kind,id,language:presetLanguage}:{kind,id})}catch(reason){setError(reason instanceof Error?reason.message:'Sonderansage fehlgeschlagen. Stimme und Audioausgang prüfen.')}}
 return <fieldset className="announcement-test-controls special-announcement-controls">
  <legend>{tx('Sonderansagen')}</legend>
  <p>{tx('Eigene Texte speichern oder freigegebene Meldungen gezielt abspielen. Gong, Stimme, Audioausgang und Musikabsenkung entsprechen den Ansageneinstellungen. Abspielen ist auch während des Gottesdienstes und OFF AIR möglich.')}</p>
  <label>{tx('Gespeicherte Sonderansage oder Meldung')}<select value={selected} disabled={disabled||busy||manual} onChange={event=>select(event.target.value)}>
   <option value="">{tx('Neue Sonderansage')}</option>
   <optgroup label={tx('Vorlagen für Sonderansagen')}>{specialAnnouncementPresets.map(preset=><option key={preset.id} value={`preset:${preset.id}`}>{preset[presetLanguage].title}</option>)}</optgroup>
   <optgroup label={tx('Eigene Sonderansagen')}>{value.map(row=><option key={row.id} value={`saved:${row.id}`}>{row.title}</option>)}</optgroup>
   <optgroup label={tx('Freigegebene Meldungen')}>{rows.map(row=><option key={row.id} value={`message:${row.id}`}>{row.title||row.text}</option>)}</optgroup>
  </select></label>
  {kind==='preset'&&row&&<>
   <label>{tx('Sprache der Vorlage')}<select value={presetLanguage} disabled={disabled||busy||manual} onChange={event=>setPresetLanguage(event.target.value as SpecialPresetLanguage)}><option value="de">Deutsch</option><option value="en">English</option></select></label>
   <button type="button" disabled={disabled||busy||manual} onClick={()=>{setSelected('');setTitle(row.title);setText(row.text);setError('')}}>{tx('Als eigene Sonderansage bearbeiten')}</button>
  </>}
  {(!selected||kind==='saved')&&<>
   <label>{tx('Titel der Sonderansage')}<input maxLength={150} value={title} disabled={disabled||busy||manual} onChange={event=>setTitle(event.target.value)}/></label>
   <label htmlFor={textId}>{tx('Ansagetext')}</label><textarea id={textId} rows={5} maxLength={6000} value={text} disabled={disabled||busy||manual} onChange={event=>setText(event.target.value)}/>
   <div className="announcement-test-actions">
    <button type="button" disabled={disabled||busy||manual||!title.trim()||!text.trim()} onClick={()=>void store()}>{tx('Sonderansage speichern')}</button>
    {row&&<button type="button" disabled={disabled||busy||manual} onClick={()=>void store(true)}>{tx('Sonderansage löschen')}</button>}
   </div>
  </>}
  {row&&<p className="special-announcement-preview">{row.text}</p>}
  {dirty&&<p role="note">{tx('Bitte Änderungen vor dem Abspielen speichern.')}</p>}
  <div className="announcement-test-actions">
   <button type="button" disabled={disabled||busy||!canPlay||!row||Boolean(dirty)||manual||speaking||testing} onClick={()=>void play()}>{tx('Sonderansage abspielen')}</button>
   <button type="button" disabled={!manual} onClick={stopSpecialAnnouncement}>{tx('Sonderansage stoppen')}</button>
  </div>
  {manual&&<p role="status">{speaking?tx('Sonderansage läuft …'):tx('Sonderansage wird vorbereitet …')}</p>}
  {error&&<p role="alert">{tx(error)}</p>}
 </fieldset>;
}
