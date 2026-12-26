import type {SharedAnnouncementState} from './settings';
import {correctGermanAnnouncementText} from '../../shared/germanSpeechCorrections';
import {useCallback, useEffect, useState,useRef} from 'react';
import {AnnouncementService} from '../community/AnnouncementService';
import {getCommunityAnnouncementRecords, getCommunityRuntimeSnapshot, subscribeCommunityRuntime} from '../community/communityRuntime';
import {CloudVoiceSettings as CloudVoicePanel} from './CloudVoiceSettings';
import {normalizeAnnouncementSettings, validateAnnouncementSettings,isBundledAnnouncementVoice,bundledAnnouncementVoice,announcementMusicMode,announcementMediaMaxWaitMinutes} from './settings';
import type {AnnouncementSettings as Settings, AnnouncementSettingsBridge} from './settings';
import type {SpokenAnnouncement} from './types';
import {useI18n} from '../i18n';
import type {TranslationKey} from '../i18n';
import './announcement-preparation.css';
import './announcement-settings.css';
import {useSpeechStatus} from './AnnouncementIndicator';
import {usePreferences} from '../preferences';
import {generalAnnouncementProbe,startAnnouncementTest,stopAnnouncementTest} from './AnnouncementTestRequests';
import {ReadingSettingsControls} from './ReadingSettingsControls';
import {normalizeReadingSettings} from './readingSettings';
import {bundledVoices} from './voices';
import {SpecialAnnouncementsPanel} from './SpecialAnnouncementsPanel';
import {extraAnnouncementLanguages,type ExtraAnnouncementLanguage} from './languages';
import {LanguageFlag} from './LanguageFlag';
import {translateAnnouncement} from './translation';

const service = new AnnouncementService();

/** Preparatory controls remain usable without loading a speech model or starting audio. */
export function AnnouncementSettings({bridge, rows}: {bridge?: AnnouncementSettingsBridge; rows?: SpokenAnnouncement[]}) {
  const {t,tx}=useI18n();
  const native = bridge ?? window.desktop?.announcements;
  const [saved, setSaved] = useState<Settings>(() => normalizeAnnouncementSettings(undefined));
  const [shared, setShared] = useState<SharedAnnouncementState|null>(null);
  const [interval, setIntervalValue] = useState('5');
  const [percent, setPercent] = useState('20');
  const [mediaWait, setMediaWait] = useState('3');
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<TranslationKey|''>('');
  const [message, setMessage] = useState<TranslationKey|''>('');
  const [communityRows, setCommunityRows] = useState<SpokenAnnouncement[]>([]);
  const [specialRows, setSpecialRows] = useState<SpokenAnnouncement[]>([]);
  const [loaded, setLoaded] = useState(Boolean(rows));
  const [engine,setEngine]=useState({ready:false,name:''});
  const [voiceState,setVoiceState]=useState<Partial<Record<ExtraAnnouncementLanguage,'loading'|'ready'|'failed'>>>({});
  const [testId,setTestId]=useState(''),[testError,setTestError]=useState(''),alive=useRef(true);
  const testing=useSpeechStatus(state=>state.testing),speaking=useSpeechStatus(state=>state.active);
  const manual=useSpeechStatus(state=>state.manual);
  const status=useSpeechStatus(state=>state.message),german=usePreferences(state=>state.language==='de');
  const refreshTexts = useCallback(() => {
    setLoaded(getCommunityRuntimeSnapshot().loaded?.announcements === true);
    setCommunityRows(service.getSpoken(getCommunityAnnouncementRecords(), new Date()));
    setSpecialRows(service.getSpecialSpoken(getCommunityAnnouncementRecords(), new Date()));
  }, []);

  useEffect(() => {
    if (rows) return;
    refreshTexts();
    return subscribeCommunityRuntime(refreshTexts);
  }, [rows, refreshTexts]);

  useEffect(() => {
    let active = true;
    setReady(false);
    void native?.engineStatus?.().then(value=>{if(active)setEngine(value)}).catch(()=>{if(active)setEngine({ready:false,name:''})});
    if (native) void native.readSettings().then(value => {
      if (!active) return;
      const settings = normalizeAnnouncementSettings(value);
      setSaved(settings);
      setIntervalValue(String(settings.intervalMinutes));
      setPercent(String(settings.musicRemainingPercent));setMediaWait(String(announcementMediaMaxWaitMinutes(settings)));
      setError('');setReady(true);
    }).catch(() => {if (active) setError('speechSettingsLoadError');});
    // Music level and languages changed on another PC (shared through GitHub): show the new values.
    const offShared=native?.onSettingsChanged?.(()=>{window.dispatchEvent(new Event('gottesdienstregie:announcement-settings'));void native.readSettings().then(value=>{if(!active)return;const settings=normalizeAnnouncementSettings(value);setSaved(previous=>({...previous,musicRemainingPercent:settings.musicRemainingPercent,extraLanguages:settings.extraLanguages,musicMode:settings.musicMode,mediaMaxWaitMinutes:settings.mediaMaxWaitMinutes}));setPercent(String(settings.musicRemainingPercent));setMediaWait(String(announcementMediaMaxWaitMinutes(settings)))}).catch(()=>{})});
    void native?.sharedState?.().then(state=>{if(active)setShared(state)}).catch(()=>{});
    const offState=native?.onSharedState?.(state=>{if(active)setShared(state)});
    return () => {active = false;offShared?.();offState?.();};
  }, [native]);

  async function save(override:Partial<Settings>={}) {
    if (!native || !ready || busy) return false;
    setMessage('');setError('');
    let value: Settings;
    try {
      if (!interval.trim() || !percent.trim()) throw Error('empty');
      value = validateAnnouncementSettings({...saved,...override,
        intervalMinutes:Number(interval), musicRemainingPercent:Number(percent)});
    } catch {
      setError('speechSettingsValidation');
      return false;
    }
    setBusy(true);
    try {
      const stored = validateAnnouncementSettings(await native.writeSettings(value));
      setSaved(stored);setMessage('speechSettingsSaved');
      window.dispatchEvent(new Event('gottesdienstregie:announcement-settings'));
      return true;
    } catch {setError('speechSettingsSaveError');return false;}
    finally {setBusy(false);}
  }

  const texts = rows ?? communityRows;
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;stopAnnouncementTest()}},[]);
  const selectedMessage=texts.find(row=>row.id===testId),selectedProbe=selectedMessage??generalAnnouncementProbe;
  async function startProbe(){
    setTestError('');
    try{await startAnnouncementTest(selectedMessage?{kind:'message',id:selectedMessage.id}:{kind:'general'},Number(percent))}
    catch(reason){if(alive.current)setTestError(reason instanceof Error?reason.message:'Tonprobe fehlgeschlagen.')}
  }
  return <section className="settings-group announcement-preparation-settings" aria-labelledby="announcement-preparation-title">
    <h3 id="announcement-preparation-title">{t('speechSettingsHeading')}</h3>
    <p>{t('speechSettingsHelp')}</p>
    <p role="note">{german?tx("Die deutsche Stimme ist im Update enthalten. Keine zusätzliche Installation, kein Konto und keine Windows-Stimme erforderlich. Die Stimmen sprechen mit kurzen Satzpausen und ruhigem Tempo. Die erste automatische Durchsage erfolgt nach dem gespeicherten Intervall, nur während ON AIR im Vor- oder Nachprogramm."):'The German voice and its runtime are included in the update. No extra installation, account or Windows voice is needed. The new local neural voices work offline with short sentence pauses and a calm speaking pace. Automatic announcements start after the saved interval, only ON AIR in pre/post programs.'}</p>
    <p role="status">{(engine.name?tx(engine.name):null)||(german?tx("Mitgelieferte Stimme wird geprüft."):'Checking the included voice.')}</p>
    {status&&<p role="alert">{tx(status)}</p>}
    {!native && <p>{t('speechSettingsDesktopOnly')}</p>}
    <label>{german?tx("Ansagenstimme"):'Announcement voice'}<select disabled={!ready||busy||!engine.ready||testing||speaking||manual} value={isBundledAnnouncementVoice(saved.voiceId)?saved.voiceId:bundledAnnouncementVoice} onChange={event=>{stopAnnouncementTest();setSaved(value=>({...value,voiceId:event.target.value,speakerId:0,voiceAccepted:true}));setMessage('')}}>{bundledVoices.map(voice=><option key={voice.id} value={voice.id}>{voice.name} ({voice.gender==='female'?'W':'M'}) · {german?tx("Deutsch"):'German'}</option>)}</select></label>
    <p>{german?tx("Die gespeicherte Stimme gilt auf diesem Regie-PC für alle Präsentationen und alle angemeldeten Benutzer. Alle fünf Stimmen sind enthalten. Nach dem Speichern verwendet auch die Tonprobe diese Auswahl."):'The saved voice applies to every presentation and signed-in operator on this control computer. All five voices are included. Save before testing the new selection.'}</p>
    <CloudVoicePanel value={saved.cloudVoice} disabled={!ready||busy} onSave={async cloudVoice=>{setSaved(value=>({...value,cloudVoice}));return save({cloudVoice})}}/>
    <p>{t('speechSettingsGong')} · {t('speechGongClassic')}</p>
    <label><input type="checkbox" checked={saved.enabled} disabled={!ready||busy||(!saved.enabled&&!engine.ready)} onChange={event=>setSaved(value=>({...value,enabled:event.target.checked,...(event.target.checked?{voiceId:isBundledAnnouncementVoice(value.voiceId)?value.voiceId:bundledAnnouncementVoice,speakerId:0,voiceAccepted:true}:{})}))}/> {t('speechSettingsEnable')}</label>
    <label>{t('speechSettingsInterval')}<input className="settings-number-input" type="number" min="1" max="120" step="1" disabled={!ready || busy} value={interval} onChange={event => {setIntervalValue(event.target.value);setMessage('');}}/></label>
    <label><input type="checkbox" checked={saved.delayAnnouncements!==false} disabled={!ready||busy} onChange={event=>{setSaved(value=>({...value,delayAnnouncements:event.target.checked}));setMessage('')}}/>{tx('Verspätung der verknüpften Veranstaltung automatisch ansagen')}</label>
    <p>{tx('Bei aktivierten automatischen Ansagen wird eine Verspätung vor Gottesdienstbeginn alle drei Minuten angesagt, auch im Testbetrieb. Eine geänderte Anfangszeit oder ein geänderter Grund löst eine neue Ansage aus. Ohne verknüpfte Veranstaltung und nach Beginn des Gottesdienstes bleibt sie aus.')}</p>
    <fieldset className="announcement-extra-languages">
      <legend>{tx('Ansagesprachen')}</legend>
      <SharedSettingsNote state={shared}/>
      <p>{tx('Jede aktivierte Sprache wird nacheinander angesagt, zuerst Deutsch, dann Englisch, dann die weiteren. Deutsch lässt sich nur abschalten, wenn mindestens eine andere Sprache an ist. Maschinelle Übersetzungen bitte mit der Tonprobe prüfen.')}</p>
      <div className="announcement-language-grid">
        {(()=>{const english=saved.englishEnabled!==false,others=english||(saved.extraLanguages?.length??0)>0,german=saved.germanEnabled!==false||!others;
          return <>
           <label title={!others?tx('Erst eine andere Sprache aktivieren, dann lässt sich Deutsch abschalten.'):undefined}><input type="checkbox" checked={german} disabled={!ready||busy||(german&&!others)} onChange={event=>{const next=event.target.checked;setSaved(value=>({...value,germanEnabled:next}));setMessage('');void save({germanEnabled:next})}}/><LanguageFlag code="de"/><span>{tx('Deutsch')} <span lang="de" className="announcement-language-native">Deutsch</span>{german&&!others?<small> · {tx('Immer an, solange keine andere Sprache aktiv ist')}</small>:null}</span></label>
           <label><input type="checkbox" checked={english} disabled={!ready||busy} onChange={event=>{const next=event.target.checked,keepGerman=!next&&!(saved.extraLanguages?.length);setSaved(value=>({...value,englishEnabled:next,...(keepGerman?{germanEnabled:true}:{})}));setMessage('');void save({englishEnabled:next,...(keepGerman?{germanEnabled:true}:{})})}}/><LanguageFlag code="en"/><span>{tx('Englisch')} <span lang="en" className="announcement-language-native">English</span></span></label>
          </>})()}
        {extraAnnouncementLanguages.map(language=>{const checked=saved.extraLanguages?.includes(language.code)??false,state=voiceState[language.code];return <label key={language.code}><input type="checkbox" checked={checked} disabled={!ready||busy} onChange={event=>{const on=event.target.checked,next=extraAnnouncementLanguages.map(item=>item.code).filter(code=>code===language.code?on:saved.extraLanguages?.includes(code));setSaved(value=>({...value,extraLanguages:next}));setMessage('');
          // Saved at once (no separate save click), then voice and translation model are loaded so the next announcement can use them.
          void save({extraLanguages:next});
          if(on){setVoiceState(value=>({...value,[language.code]:'loading'}));const sample=language.translation.source==='de'?'Bitte nehmen Sie Platz.':'Please take your seats.';void Promise.all([native?.prepareLanguage?native.prepareLanguage(language.code):Promise.resolve(),translateAnnouncement(sample,new AbortController().signal,language.code)]).then(()=>{if(alive.current)setVoiceState(value=>({...value,[language.code]:'ready'}))}).catch(()=>{if(alive.current)setVoiceState(value=>({...value,[language.code]:'failed'}))})}}}/><LanguageFlag code={language.code}/><span>{tx(language.label)} <span lang={language.code} className="announcement-language-native">{language.native}</span>{state==='loading'?<small> · {tx('Stimme wird geladen …')}</small>:state==='ready'?<small> · {tx('Bereit')}</small>:state==='failed'?<small role="alert"> · {tx('Stimme konnte nicht geladen werden. Internetverbindung prüfen.')}</small>:null}</span></label>})}
      </div>
    </fieldset>
    <label><input type="checkbox" checked={saved.duckExternalAudio!==false} disabled={!ready||busy} onChange={event=>{const next=event.target.checked;setSaved(value=>({...value,duckExternalAudio:next}));void save({duckExternalAudio:next})}}/>{tx('Andere Programme bei Durchsagen leiser stellen')}</label>
    <p>{tx('Unter Windows werden auch Spotify, Browser und andere Programme außerhalb von GottesdienstRegie während einer Durchsage auf den eingestellten Musikpegel abgesenkt und danach wiederhergestellt.')}</p>
    <label>{tx('Hintergrundmusik während einer Durchsage')}<select value={announcementMusicMode(saved)} disabled={!ready||busy} onChange={event=>{const musicMode=event.target.value==='pause'?'pause' as const:'duck' as const;setSaved(value=>({...value,musicMode}));void save({musicMode})}}>
      <option value="duck">{tx('Musik absenken')}</option>
      <option value="pause">{tx('Musik anhalten und danach fortsetzen')}</option>
    </select></label>
    <label>{t('speechSettingsMusicLevel')}<input className="settings-number-input" type="number" min="0" max="100" disabled={!ready || busy || announcementMusicMode(saved)==='pause'} value={percent} onChange={event => {setPercent(event.target.value);setMessage('');}}/></label>
    <SharedSettingsNote state={shared}/>
    <p>{t('speechSettingsMusicHelp')}</p>
    <label>{tx('Auf laufende Videos höchstens warten (Minuten)')}<input className="settings-number-input" type="number" min="0" max="15" step="1" disabled={!ready||busy} value={mediaWait} onChange={event=>{setMediaWait(event.target.value);setMessage('')}} onBlur={()=>{const minutes=Number(mediaWait);if(Number.isInteger(minutes)&&minutes>=0&&minutes<=15&&minutes!==announcementMediaMaxWaitMinutes(saved))void save({mediaMaxWaitMinutes:minutes})}}/></label>
    <p>{tx('Videos und Audio auf Folien werden für jede Durchsage vollständig angehalten und danach an derselben Stelle fortgesetzt. Automatische Durchsagen warten, bis ein Video endet, wenn es innerhalb dieser Zeit zu Ende ist. Läuft es länger oder in Dauerschleife, wird es für die Durchsage angehalten. Bei 0 wird sofort angehalten.')}</p>
    <ReadingSettingsControls value={normalizeReadingSettings(saved.reading)} disabled={!ready||busy||testing||speaking||manual} german={german} onChange={reading=>{setSaved(value=>({...value,reading}));setMessage('')}}/>
    <button type="button" disabled={!ready || busy} onClick={() => {void save();}}>{t('speechSettingsSave')}</button>
    {message && <p role="status">{t(message)}</p>}
    {error && <p role="alert">{t(error)}</p>}
    <SpecialAnnouncementsPanel value={saved.specialAnnouncements??[]} rows={rows??specialRows} disabled={!ready||busy} canPlay={engine.ready&&Boolean(native?.synthesize)} onSave={async specialAnnouncements=>{if(!await save({specialAnnouncements}))throw Error(t('speechSettingsSaveError'))}}/>
    <fieldset className="announcement-test-controls">
      <legend>{german?tx("Ansagen testen"):'Test announcements'}</legend>
      <p>{german?tx("Tonprobe mit Gong und anschließendem Text über den eingestellten Background-Audio-Ausgang, auch OFF AIR. Laufende Hintergrundmusik wird dabei abgesenkt. Automatische Ansagen werden dadurch nicht eingeschaltet."):'Play the gong and selected text through Background Audio, including OFF AIR. Background music is attenuated; automatic announcements stay unchanged.'}</p>
      <label>{german?tx("Testtext"):'Test text'}<select value={selectedMessage?.id??''} disabled={testing} onChange={event=>{setTestId(event.target.value);setTestError('')}}>
        <option value="">{german?tx("Allgemeine Testdurchsage"):'General test announcement'}</option>
        {texts.map(row=><option key={row.id} value={row.id}>{row.title||row.text}</option>)}
      </select></label>
      <p style={{whiteSpace:'pre-wrap'}}>{selectedProbe.text}</p>
      <div className="announcement-test-actions"><button type="button" disabled={!ready||busy||!engine.ready||!native?.synthesize||testing||speaking||manual} onClick={()=>{void startProbe()}}>{german?tx("Tonprobe starten"):'Start audio test'}</button>
      <button type="button" disabled={!testing} onClick={stopAnnouncementTest}>{german?tx("Tonprobe stoppen"):'Stop audio test'}</button></div>
      {testing&&<p role="status">{speaking?(german?tx("Tonprobe läuft …"):'Audio test playing …'):(german?tx("Tonprobe wird vorbereitet …"):'Preparing audio test …')}</p>}
      {testError&&<p role="alert">{tx(testError)}</p>}
    </fieldset>
    <h4>{t('speechSettingsPublicTexts')}</h4>
    <p>{t('speechSettingsPublicHelp')}</p>
    <p>{tx('Typische eindeutige Schreibfehler werden nur im Vorlesetext berichtigt. Gespeicherte Meldungen und Namen bleiben erhalten.')}</p>
    {!rows && <button type="button" onClick={refreshTexts}>{t('speechSettingsRefresh')}</button>}
    {texts.length ? <ol aria-label={t('speechSettingsPublicTexts')}>{texts.map(row => <li key={row.id}><strong>{(row.title||tx("Durchsage"))}</strong><p style={{whiteSpace:'pre-wrap'}}>{correctGermanAnnouncementText(row.text)}</p></li>)}</ol> : <p>{t(loaded || rows ? 'speechSettingsEmpty' : 'speechSettingsNotLoaded')}</p>}
  </section>;
}

/** Music level and further languages apply to all control PCs (shared through a file in GitHub). */
function SharedSettingsNote({state}:{state:SharedAnnouncementState|null}){
 const {tx}=useI18n();if(!state)return null;
 const time=state.lastSyncAt?new Date(state.lastSyncAt).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}):'';
 const text=state.status==='synced'?tx('Gilt für alle Regie-PCs · zuletzt abgeglichen {value1} Uhr',{value1:time}):state.status==='pending'?tx('Gilt für alle Regie-PCs · wird gespeichert …'):state.status==='offline'?tx('Gilt für alle Regie-PCs · gerade keine Verbindung, der letzte Stand gilt'):state.status==='login-required'?tx('Für alle Regie-PCs: Auf diesem PC fehlt die GitHub-Anmeldung (Git).'):state.status==='no-access'?tx('Für alle Regie-PCs: Kein Zugriff auf {value1}.',{value1:state.repository}):tx('Für alle Regie-PCs: Abgleich gerade nicht möglich.');
 return <small className="shared-settings-note" data-status={state.status} role="status">{text}</small>;
}
