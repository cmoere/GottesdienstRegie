import {act,cleanup,render,fireEvent,screen} from '@testing-library/react';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {AutomaticAnnouncements} from './AutomaticAnnouncements';
import {createServiceItem,usePresentation} from '../store';
import {usePreferences} from '../preferences';
import {startCommunityRuntime} from '../community/communityRuntime';
import {useSpeechStatus} from './AnnouncementIndicator';
import {AnnouncementSettings} from './AnnouncementSettings';
import {startAnnouncementTest,stopAnnouncementTest,startSpecialAnnouncement,stopSpecialAnnouncement} from './AnnouncementTestRequests';
import {useServiceDelay} from '../ServiceDelayController';
const translationBoundary=vi.hoisted(()=>({translate:vi.fn(async()=> 'English translation.')}));
vi.mock('./translation',()=>({translateAnnouncement:translationBoundary.translate}));
const boundary=vi.hoisted(()=>({events:[] as string[],urls:[] as string[],hold:false,signal:null as AbortSignal|null}));
vi.mock('../BackgroundAudioEngine',()=>({backgroundAudioEngine:{setAnnouncementDucking:async(value:number|null)=>{boundary.events.push(`duck:${value}`)},setAnnouncementPause:async(value:boolean)=>{boundary.events.push(`pause:${value}`)}}}));
vi.mock('./AnnouncementPlayer',()=>({playAnnouncementAudio:async(url:string,signal:AbortSignal,playing:()=>void)=>{if(url.endsWith('#pause'))return;boundary.urls.push(url);boundary.events.push(url.includes('gong')?'gong':'speech');playing();if(boundary.hold){boundary.signal=signal;await new Promise<void>((resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('abort')),{once:true}))}}}));
const saved=usePresentation.getState(),prefs=usePreferences.getState(),desktop=window.desktop;
let messages:(records:any[])=>void,events:(records:any[])=>void,started=false;
const settings={enabled:true,intervalMinutes:1,musicRemainingPercent:20,voiceId:'marytts:dfki-pavoque-neutral',speakerId:0,voiceAccepted:true};
beforeEach(()=>{translationBoundary.translate.mockReset().mockResolvedValue('English translation.');
 // EventService parses wall-clock event fields in the host zone; these fixtures
 // describe the Bielefeld venue, including the summer-time boundary.
 vi.stubEnv('TZ','Europe/Berlin');
 useServiceDelay.setState({state:null});
 vi.useFakeTimers();vi.setSystemTime(new Date('2026-10-24T10:00:00Z'));boundary.events=[];boundary.urls=[];boundary.hold=false;boundary.signal=null;
 window.desktop={community:{start:async()=>true,onEvents:(callback:any)=>{events=callback},onRooms:()=>{},onConnection:()=>{},onAnnouncements:(callback:any)=>{messages=callback}},announcements:{readSettings:async()=>settings,writeSettings:async(value:import('./settings').AnnouncementSettings)=>value,synthesize:async()=>new Uint8Array([1]),cancel:async()=>{},setIndicator:async()=>{}}} as any;
 if(!started){startCommunityRuntime();started=true}
 events([]);
 messages([{messageId:'one',titel:'Hinweis',textDurchsageSaalscreen:'Bitte kommen.',status:'public',showDurchsage:true,durchsageSaalscreen:true}]);
 URL.createObjectURL=()=> 'blob:speech';URL.revokeObjectURL=()=>{};
 const item=createServiceItem('content',{sectionId:'pre'});usePresentation.setState({items:[item],onAir:true,liveItemId:item.id,eventLink:undefined,serviceSession:undefined,testPostProgramScenario:undefined});useSpeechStatus.setState({active:false,message:'',testing:false});
});
afterEach(async()=>{cleanup();await act(async()=>{});vi.useRealTimers();usePresentation.setState(saved,true);usePreferences.setState(prefs,true);window.desktop=desktop;useSpeechStatus.setState({active:false,message:''});vi.unstubAllEnvs()});
describe('single control shell announcement owner',()=>{
 it('uses the dedicated one-tone gong for special announcements, then the original gong for a general probe',async()=>{
  usePresentation.setState({onAir:false});render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});
  await act(async()=>{await startSpecialAnnouncement({kind:'preset',id:'welcome'})});expect(boundary.urls[0]).toMatch(/\/audio\/special-announcement-gong\.wav$/);
  boundary.urls=[];await act(async()=>{await startAnnouncementTest({kind:'general'},20)});expect(boundary.urls[0]).toMatch(/\/audio\/announcement-gong\.wav$/);
 });
 it('reports a missing English translation without playing German alone or exposing native details',async()=>{
  usePresentation.setState({onAir:false});translationBoundary.translate.mockRejectedValueOnce(Error('private translator path'));
  render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});
  await act(async()=>{await expect(startSpecialAnnouncement({kind:'message',id:'one'})).rejects.toThrow('englische Fassung')});expect(boundary.events).toEqual([]);
 });
 it('re-arms delay speech for an explicit new delay episode, without repeating on ordinary pre-loop updates',async()=>{
  const event={eventKey:'linked',titel:'Gottesdienst',start_datum:'2026-10-24',start_uhrzeit:'12:00',ende_datum:'2026-10-24',ende_uhrzeit:'13:00',Verspaetungsanfangsuhrzeit:'12:15'};
  events([event]);usePresentation.setState({eventLink:{eventKey:'linked'},date:'2026-10-24',serviceTime:'12:00'});
  const synth=vi.fn(async()=>new Uint8Array([1]));window.desktop!.announcements!.synthesize=synth;render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{await vi.advanceTimersByTimeAsync(3000)});expect(synth).toHaveBeenCalledTimes(2);
  act(()=>usePresentation.setState({serviceSession:{started:true}}));await act(async()=>{});act(()=>usePresentation.setState({serviceSession:{started:false,deferred:true,delayEpoch:1}}));await act(async()=>{await vi.advanceTimersByTimeAsync(3000)});expect(synth).toHaveBeenCalledTimes(4);
  act(()=>usePresentation.setState({serviceSession:{started:false,deferred:true,delayEpoch:1}}));await act(async()=>{await vi.advanceTimersByTimeAsync(5000)});expect(synth).toHaveBeenCalledTimes(4);
 });
 it.each(['de','en'] as const)('plays the requested preset language (%s) with gong and independent music restoration',async language=>{
  usePresentation.setState({onAir:false});window.desktop!.announcements!.readSettings=async()=>({...settings,enabled:false});
  const synth=vi.fn(async()=>new Uint8Array([1]));window.desktop!.announcements!.synthesize=synth;
  render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});
  expect(synth).not.toHaveBeenCalled();await act(async()=>{await startSpecialAnnouncement({kind:'preset',id:'welcome',language})});
  expect(synth.mock.calls).toEqual([['Sehr geehrte Gäste, herzlich willkommen in der Philippus Gemeinde. Unser Gottesdienst beginnt in Kürze. Bitte nehmen Sie jetzt Ihre Plätze ein. Wir wünschen Ihnen einen gesegneten Gottesdienst.','de'],['Dear guests, welcome to Philippus Church. Our service will begin shortly. Please take your seats now. We wish you a blessed service.','en']]);
  expect(boundary.events).toEqual(['duck:20','gong','speech','speech','duck:null']);
 });
 it('plays saved special texts during the service without enabling interval announcements and stops safely',async()=>{
  usePresentation.setState({items:usePresentation.getState().items.map(item=>({...item,sectionId:'service'}))});
  window.desktop!.announcements!.readSettings=async()=>({...settings,enabled:false,specialAnnouncements:[{id:'welcome',title:'Willkommen',text:'Bitte nehmen Sie Platz.'}]});
  const synth=vi.fn(async()=>new Uint8Array([1]));window.desktop!.announcements!.synthesize=synth;boundary.hold=true;
  render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});let pending!:Promise<void>;
  await act(async()=>{pending=startSpecialAnnouncement({kind:'saved',id:'welcome'})});
  expect(synth).toHaveBeenCalledWith('Bitte nehmen Sie Platz.','de');expect(boundary.events).toEqual(['duck:20','gong']);
  await expect(startSpecialAnnouncement({kind:'message',id:'one'})).rejects.toThrow();
  await act(async()=>{stopSpecialAnnouncement();await pending});expect(boundary.events.at(-1)).toBe('duck:null');
 });
 it('rejects unknown special IDs and stops manually selected messages if revoked',async()=>{
  boundary.hold=true;render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});
  await expect(startSpecialAnnouncement({kind:'saved',id:'missing'})).rejects.toThrow();let pending!:Promise<void>;
  await act(async()=>{pending=startSpecialAnnouncement({kind:'message',id:'one'})});
  act(()=>messages([]));await act(async()=>{await pending});expect(boundary.signal?.aborted).toBe(true);
 });
 it.each([undefined,'automatic' as const])('announces linked delays once in real or test operation (%s), again on changes, never after service starts',async testPostProgramScenario=>{
  const event={eventKey:'linked',titel:'Gottesdienst',start_datum:'2026-10-24',start_uhrzeit:'12:00',ende_datum:'2026-10-24',ende_uhrzeit:'13:00',Verspaetungsanfangsuhrzeit:'12:15',delayReasonDe:'Organisatorische Gründe'};
  events([event]);usePresentation.setState({eventLink:{eventKey:'linked'},date:'2026-10-24',serviceTime:'12:00',testPostProgramScenario});
  const spoken:string[]=[];window.desktop!.announcements!.synthesize=async(text,language)=>{if(language!=='en')spoken.push(text);return new Uint8Array([1])};
  render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});
  await act(async()=>{await vi.advanceTimersByTimeAsync(5000)});expect(spoken).toHaveLength(1);expect(spoken[0]).toContain('verzögert sich');expect(spoken[0]).not.toMatch(/\d\d:\d\d/);
  await act(async()=>{await vi.advanceTimersByTimeAsync(10_000)});expect(spoken).toHaveLength(1);
  act(()=>events([{...event,delayReasonDe:'Technische Störung'}]));await act(async()=>{await vi.advanceTimersByTimeAsync(3000)});expect(spoken).toHaveLength(2);
  act(()=>usePresentation.setState({serviceSession:{started:true}}));act(()=>events([{...event,Verspaetungsanfangsuhrzeit:'12:30'}]));
  await act(async()=>{await vi.advanceTimersByTimeAsync(5000)});expect(spoken).toHaveLength(2);
 });
 it('cancels delay speech when the service starts and restores music',async()=>{
  events([{eventKey:'linked',titel:'Gottesdienst',start_datum:'2026-10-24',start_uhrzeit:'12:00',ende_datum:'2026-10-24',ende_uhrzeit:'13:00',Verspaetungsanfangsuhrzeit:'12:15'}]);
  usePresentation.setState({eventLink:{eventKey:'linked'},date:'2026-10-24',serviceTime:'12:00'});boundary.hold=true;
  render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{await vi.advanceTimersByTimeAsync(3000)});
  expect(boundary.signal?.aborted).toBe(false);act(()=>usePresentation.setState({serviceSession:{started:true}}));await act(async()=>{});
  expect(boundary.signal?.aborted).toBe(true);expect(boundary.events.at(-1)).toBe('duck:null');
 });
 it('announces confirmed local start changes in test operation before the event echo arrives',async()=>{
  const event={eventKey:'linked',titel:'Gottesdienst',start_datum:'2026-10-24',start_uhrzeit:'12:00',ende_datum:'2026-10-24',ende_uhrzeit:'13:00'};
  events([event]);usePresentation.setState({eventLink:{eventKey:'linked'},date:'2026-10-24',serviceTime:'12:00',testPostProgramScenario:'automatic'});
  const spoken:string[]=[];window.desktop!.announcements!.synthesize=async(text,language)=>{if(language!=='en')spoken.push(text);return new Uint8Array([1])};
  render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});
  act(()=>usePresentation.setState({serviceTime:'12:20'}));await act(async()=>{await vi.advanceTimersByTimeAsync(3000)});
  expect(spoken).toHaveLength(1);expect(spoken[0]).toContain('verzögert sich');
  act(()=>events([event]));await act(async()=>{await vi.advanceTimersByTimeAsync(3000)});expect(spoken).toHaveLength(1);
  act(()=>events([{...event,Verspaetungsanfangsuhrzeit:'12:20'}]));await act(async()=>{await vi.advanceTimersByTimeAsync(3000)});expect(spoken).toHaveLength(1);
 });
 it('can disable delay announcements independently, and skips cancelled linked events',async()=>{
  const event={eventKey:'linked',titel:'Gottesdienst',start_datum:'2026-10-24',start_uhrzeit:'12:00',ende_datum:'2026-10-24',ende_uhrzeit:'13:00',Verspaetungsanfangsuhrzeit:'12:15'};
  events([event]);usePresentation.setState({eventLink:{eventKey:'linked'},date:'2026-10-24',serviceTime:'12:00'});
  window.desktop!.announcements!.readSettings=async()=>({...settings,delayAnnouncements:false});const synth=vi.fn(async()=>new Uint8Array([1]));window.desktop!.announcements!.synthesize=synth;
  render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{await vi.advanceTimersByTimeAsync(5000)});expect(synth).not.toHaveBeenCalled();
  act(()=>events([{...event,cancelled:true}]));window.desktop!.announcements!.readSettings=async()=>settings;
  act(()=>window.dispatchEvent(new Event('gottesdienstregie:announcement-settings')));await act(async()=>{await vi.advanceTimersByTimeAsync(5000)});expect(synth).not.toHaveBeenCalled();
 });
 it('does not use a previous event display snapshot when another event has the same planned time',async()=>{
  const plannedAtMs=new Date('2026-10-24T10:00:00Z').getTime();useServiceDelay.setState({state:{revision:1,plannedAtMs,effectiveAtMs:plannedAtMs+60_000,reason:'Alter Termin'}});
  events([{eventKey:'new-event',titel:'Aktuell',start_datum:'2026-10-24',start_uhrzeit:'12:00',ende_datum:'2026-10-24',ende_uhrzeit:'13:00',Verspaetungsanfangsuhrzeit:'12:15',delayReasonDe:'Aktueller Grund'}]);
  usePresentation.setState({eventLink:{eventKey:'new-event'},date:'2026-10-24',serviceTime:'12:00'});
  const spoken:string[]=[];window.desktop!.announcements!.synthesize=async(text,language)=>{if(language!=='en')spoken.push(text);return new Uint8Array([1])};
  render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{await vi.advanceTimersByTimeAsync(3000)});
  expect(spoken[0]).toContain('verzögert sich');expect(spoken[0]).toContain('Aktueller Grund');expect(spoken[0]).not.toContain('Alter Termin');
 });
 it('does not interrupt a normal live announcement when an unrelated special text is saved',async()=>{
  boundary.hold=true;render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{await vi.advanceTimersByTimeAsync(60_000)});
  expect(boundary.signal?.aborted).toBe(false);
  window.desktop!.announcements!.readSettings=async()=>({...settings,specialAnnouncements:[{id:'later',title:'Später',text:'Ein anderer Text.'}],delayAnnouncements:false});
  act(()=>window.dispatchEvent(new Event('gottesdienstregie:announcement-settings')));await act(async()=>{});
  expect(boundary.signal?.aborted).toBe(false);
 });
 it('can play a just-saved special before the asynchronous settings notification has arrived',async()=>{
  const spoken:string[]=[];window.desktop!.announcements!.synthesize=async(text,language)=>{if(language!=='en')spoken.push(text);return new Uint8Array([1])};
  render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});
  window.desktop!.announcements!.readSettings=async()=>({...settings,specialAnnouncements:[{id:'fresh',title:'Neu',text:'Bitte kommen Sie in den Saal.'}]});
  await act(async()=>{await startSpecialAnnouncement({kind:'saved',id:'fresh'})});expect(spoken).toEqual(['Bitte kommen Sie in den Saal.']);
 });
 it('uses the original three-tone chime even with obsolete local and shared settings',async()=>{
  usePresentation.setState({onAir:false});
  const legacyReadSharedGong = vi.fn(async () => 'bright');
  Object.assign(window.desktop!.announcements!, {
    readSharedGong: legacyReadSharedGong,
    readSettings: async () => ({...settings, gongId: 'soft'}),
  });
  render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});
  await act(async()=>{await startAnnouncementTest({kind:'general'},20)});
  expect(boundary.urls[0]).toMatch(/\/audio\/announcement-gong\.wav$/);
  act(()=>usePresentation.setState({onAir:true}));
  await act(async()=>{await vi.advanceTimersByTimeAsync(60000)});
  expect(boundary.urls.filter(url=>url.endsWith('announcement-gong.wav'))).toHaveLength(2);
  expect(legacyReadSharedGong).not.toHaveBeenCalled();
 });
 it('keeps a Firebase message named general distinct from the built-in test phrase',async()=>{
  usePresentation.setState({onAir:false});const spoken:string[]=[];
  messages([{messageId:'general',titel:'Meldung',textDurchsageSaalscreen:'Die tatsächliche Meldung.',status:'public',showDurchsage:true,durchsageSaalscreen:true}]);
  window.desktop!.announcements!.synthesize=async(text,language)=>{if(language!=='en')spoken.push(text);return new Uint8Array([1])};
  render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});
  await act(async()=>{await startAnnouncementTest({kind:'message',id:'general'},20)});
  expect(spoken).toEqual(['Die tatsächliche Meldung.']);
 });
 it('shows a regionalizable probe failure instead of leaking a native engine exception',async()=>{
  usePresentation.setState({onAir:false});
  window.desktop!.announcements!.synthesize=async()=>{throw Error('native worker failed at C:/private/voice/runtime')};
  render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});
  await act(async()=>{await expect(startAnnouncementTest({kind:'general'},20)).rejects.toThrow('Tonprobe fehlgeschlagen. Stimme und Background-Audio-Ausgang prüfen.')});
  expect(useSpeechStatus.getState()).toMatchObject({active:false,testing:false,message:'Tonprobe fehlgeschlagen. Stimme und Background-Audio-Ausgang prüfen.'});
  expect(boundary.events).toEqual([]);
 });
 it('offers a settings probe with a selected text and stops it when settings close',async()=>{
  usePreferences.setState({language:'de',germanRegion:null});usePresentation.setState({onAir:false});boundary.hold=true;
  window.desktop!.announcements!.engineStatus=async()=>({ready:true,name:'Enthalten'});
  const view=render(<><AutomaticAnnouncements quick={null}/><AnnouncementSettings rows={[]}/></>);await act(async()=>{});
  fireEvent.click(screen.getByRole('button',{name:'Tonprobe starten'}));await act(async()=>{});
  expect(useSpeechStatus.getState().testing).toBe(true);expect(screen.getByRole('button',{name:'Tonprobe stoppen'})).toBeEnabled();
  view.rerender(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});
  expect(boundary.signal?.aborted).toBe(true);expect(useSpeechStatus.getState().testing).toBe(false);
 });
 it('allows a stopped full gong/speech probe OFF AIR without enabling automatic announcements',async()=>{
  usePresentation.setState({onAir:false});boundary.hold=true;
  window.desktop!.announcements!.readSettings=async()=>({...settings,enabled:false});
  render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});let pending!:Promise<void>;
  await act(async()=>{pending=startAnnouncementTest({kind:'general'},20)});
  expect(useSpeechStatus.getState()).toMatchObject({testing:true,active:true});expect(boundary.events).toEqual(['duck:20','gong']);
  await act(async()=>{stopAnnouncementTest();await pending});
  expect(boundary.events).toEqual(['duck:20','gong','duck:null']);expect(useSpeechStatus.getState()).toMatchObject({testing:false,active:false});
 });
 it('cancels a public-text probe as soon as the chosen message is revoked',async()=>{
  usePresentation.setState({onAir:false});boundary.hold=true;render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});let pending!:Promise<void>;
  await act(async()=>{pending=startAnnouncementTest({kind:'message',id:'one'},25)});act(()=>messages([]));await act(async()=>{await pending});
  expect(boundary.signal?.aborted).toBe(true);expect(boundary.events.at(-1)).toBe('duck:null');
 });
 it('never replaces automatic live speech with a test and rejects tests during the service',async()=>{
  boundary.hold=true;render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});await act(async()=>{await vi.advanceTimersByTimeAsync(60000)});
  await expect(startAnnouncementTest({kind:'general'},20)).rejects.toThrow();expect(useSpeechStatus.getState().testing).toBe(false);expect(boundary.signal?.aborted).toBe(false);
  act(()=>usePresentation.setState({items:usePresentation.getState().items.map(item=>({...item,sectionId:'service'}))}));await act(async()=>{});
  await expect(startAnnouncementTest({kind:'general'},20)).rejects.toThrow();
 });
 it('stops an OFF AIR probe when the operator goes ON AIR',async()=>{
  usePresentation.setState({onAir:false});boundary.hold=true;render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});let pending!:Promise<void>;
  await act(async()=>{pending=startAnnouncementTest({kind:'general'},20)});act(()=>usePresentation.setState({onAir:true}));await act(async()=>{await pending});
  expect(boundary.signal?.aborted).toBe(true);expect(useSpeechStatus.getState().testing).toBe(false);
 });
 it('stops current audio when the operator disables and saves announcements',async()=>{
  usePreferences.setState({language:'de',germanRegion:null});boundary.hold=true;
  window.desktop!.announcements!.engineStatus=async()=>({ready:true,name:'eSpeak NG'});
  let selected={...settings};
  window.desktop!.announcements!.readSettings=async()=>selected;
  window.desktop!.announcements!.writeSettings=async value=>{selected=value as typeof settings;return value};
  render(<><AutomaticAnnouncements quick={null}/><AnnouncementSettings rows={[]}/></>);await act(async()=>{});
  await act(async()=>{await vi.advanceTimersByTimeAsync(60000)});expect(useSpeechStatus.getState().active).toBe(true);
  fireEvent.click(screen.getByRole('checkbox',{name:'Automatische Ansagen aktivieren'}));
  fireEvent.click(screen.getByRole('button',{name:'Ansageneinstellungen speichern'}));await act(async()=>{});
  expect(boundary.signal?.aborted).toBe(true);expect(useSpeechStatus.getState().active).toBe(false);
 });
 it('resets its session even when ON AIR is restarted before cancelled playback has finished cleaning up',async()=>{
  const spoken:string[]=[];window.desktop!.announcements!.synthesize=async(text,language)=>{if(language!=='en')spoken.push(text);return new Uint8Array([1])};
  messages([{messageId:'one',titel:'Hinweis',textDurchsageSaalscreen:'Erste.',status:'public',showDurchsage:true,durchsageSaalscreen:true},{messageId:'two',titel:'Hinweis',textDurchsageSaalscreen:'Zweite.',status:'public',showDurchsage:true,durchsageSaalscreen:true}]);
  boundary.hold=true;render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});await act(async()=>{await vi.advanceTimersByTimeAsync(60000)});
  act(()=>{usePresentation.setState({onAir:false});usePresentation.setState({onAir:true})});await act(async()=>{});
  await act(async()=>{await vi.advanceTimersByTimeAsync(60000)});expect(spoken).toEqual(['Erste.','Erste.']);
 });
 it('keeps interval announcements coming while delay announcements repeat before a late service',async()=>{
  const extra={...settings,intervalMinutes:4,delayAnnouncements:true};(window.desktop as any).announcements.readSettings=async()=>extra;
  render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});
  await act(async()=>{await vi.advanceTimersByTimeAsync(4*60000)});const first=boundary.events.filter(e=>e==='gong').length;expect(first).toBeGreaterThanOrEqual(1);
  await act(async()=>{await vi.advanceTimersByTimeAsync(4*60000)});expect(boundary.events.filter(e=>e==='gong').length).toBeGreaterThan(first);
 });
 it('runs gong and speech only after the configured interval and restores music',async()=>{render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});await act(async()=>{await vi.advanceTimersByTimeAsync(59000)});expect(boundary.events).toEqual([]);await act(async()=>{await vi.advanceTimersByTimeAsync(1000)});expect(boundary.events).toEqual(['duck:20','gong','speech','speech','duck:null']);expect(useSpeechStatus.getState().active).toBe(false)});
 it('cancels on OFF AIR and revocation while keeping the source out of the next run',async()=>{boundary.hold=true;render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});await act(async()=>{await vi.advanceTimersByTimeAsync(60000)});expect(useSpeechStatus.getState().active).toBe(true);act(()=>usePresentation.setState({onAir:false}));await act(async()=>{});expect(boundary.signal?.aborted).toBe(true);expect(useSpeechStatus.getState().active).toBe(false);expect(boundary.events).toEqual(['duck:20','gong','duck:null'])});
 it('does not schedule in the service section or OFF AIR',async()=>{usePresentation.setState({items:[{...usePresentation.getState().items[0],sectionId:'service'}]});render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});await act(async()=>{await vi.advanceTimersByTimeAsync(180000)});expect(boundary.events).toEqual([])});
 it('removes the speaker immediately when an emergency quick screen interrupts playback',async()=>{boundary.hold=true;const view=render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});await act(async()=>{await vi.advanceTimersByTimeAsync(60000)});view.rerender(<AutomaticAnnouncements quick={{id:'black',type:'black',name:'Schwarz',enabled:true,targets:['main'],order:0}}/>);await act(async()=>{});expect(boundary.signal?.aborted).toBe(true);expect(useSpeechStatus.getState().active).toBe(false)});
});
it.each([undefined,'automatic' as const])('repeats bilingual delay speech after three minutes and stops repeats when service starts (%s)',async testPostProgramScenario=>{
 events([{eventKey:'repeat',titel:'Gottesdienst',start_datum:'2026-10-24',start_uhrzeit:'12:00',ende_datum:'2026-10-24',ende_uhrzeit:'13:00',Verspaetungsanfangsuhrzeit:'12:15'}]);
 usePresentation.setState({eventLink:{eventKey:'repeat'},date:'2026-10-24',serviceTime:'12:00',testPostProgramScenario});const speech:{text:string;language:unknown}[]=[];window.desktop!.announcements!.synthesize=async(text,language)=>{speech.push({text,language});return new Uint8Array([1])};
 render(<AutomaticAnnouncements quick={null}/>);await act(async()=>vi.advanceTimersByTimeAsync(3000));const german=()=>speech.filter(row=>row.language==='de'&&row.text.includes('verzögert sich'));expect(german()).toHaveLength(1);
 await act(async()=>vi.advanceTimersByTimeAsync(178000));expect(german()).toHaveLength(1);// The repeat waits until the pause after the admin message that ran in between has passed.
 await act(async()=>vi.advanceTimersByTimeAsync(70000));expect(german()).toHaveLength(2);expect(speech.filter(row=>row.language==='en'&&row.text.includes('is delayed'))).toHaveLength(2);
 act(()=>usePresentation.setState({serviceSession:{started:true}}));await act(async()=>vi.advanceTimersByTimeAsync(200000));expect(german()).toHaveLength(2);
});

it('alternates repeated delay notices with admin messages instead of only repeating the delay',async()=>{
 events([{eventKey:'alt',titel:'Gottesdienst',start_datum:'2026-10-24',start_uhrzeit:'12:00',ende_datum:'2026-10-24',ende_uhrzeit:'13:00',Verspaetungsanfangsuhrzeit:'12:30'}]);
 const four={...settings,intervalMinutes:4,delayAnnouncements:true};(window.desktop as any).announcements.readSettings=async()=>four;
 usePresentation.setState({eventLink:{eventKey:'alt'},date:'2026-10-24',serviceTime:'12:00'});const speech:{text:string;language:unknown}[]=[];window.desktop!.announcements!.synthesize=async(text,language)=>{speech.push({text,language});return new Uint8Array([1])};
 render(<AutomaticAnnouncements quick={null}/>);await act(async()=>vi.advanceTimersByTimeAsync(20*60_000));
 const order=speech.filter(row=>row.language==='de').map(row=>row.text.includes('verzögert sich')?'D':row.text==='Bitte kommen.'?'M':'?');
 const first=order.indexOf('M');expect(first).toBeGreaterThan(0);expect(order.slice(first-1,first+5)).toEqual(['D','M','D','M','D','M']);
});
describe('music and slide media during announcements',()=>{
 const withMedia=()=>{let report!:(value:unknown)=>void;const hold=vi.fn(async(held:boolean,resume:boolean)=>{boundary.events.push(`media:${held}:${resume}`)});
  (window.desktop as any).announcementMedia={hold,onActivity:(callback:(value:unknown)=>void)=>{report=callback;return()=>{}},report:()=>{},onHold:()=>()=>{}};
  return {hold,report:(value:unknown)=>report(value)}};
 it('pauses background music instead of lowering it when set, and pauses slide media completely around the whole announcement',async()=>{
  usePresentation.setState({onAir:false});window.desktop!.announcements!.readSettings=async()=>({...settings,enabled:false,musicMode:'pause'});withMedia();
  render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});
  await act(async()=>{await startSpecialAnnouncement({kind:'preset',id:'welcome'})});
  expect(boundary.events).toEqual(['media:true:false','pause:true','gong','speech','speech','pause:false','media:false:true']);
 });
 it('lowers music by default and also holds media for manual announcements immediately',async()=>{
  usePresentation.setState({onAir:false});window.desktop!.announcements!.readSettings=async()=>({...settings,enabled:false});const media=withMedia();
  render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});
  media.report({playing:true,loop:false,remainingSeconds:60});
  await act(async()=>{await startSpecialAnnouncement({kind:'preset',id:'welcome'})});
  expect(boundary.events).toEqual(['media:true:false','duck:20','gong','speech','speech','duck:null','media:false:true']);
 });
 it('lets automatic announcements wait for a video that ends within the allowed time, then speaks',async()=>{
  const media=withMedia();const spoken:string[]=[];window.desktop!.announcements!.synthesize=async(text,language)=>{if(language!=='en')spoken.push(text);return new Uint8Array([1])};
  render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});
  const playing=()=>media.report({playing:true,loop:false,remainingSeconds:90});
  for(let second=0;second<70;second++){playing();await act(async()=>{await vi.advanceTimersByTimeAsync(1000)})}
  expect(spoken).toEqual([]);
  media.report({playing:false,loop:false,remainingSeconds:null});
  await act(async()=>{await vi.advanceTimersByTimeAsync(2000)});
  expect(spoken).toEqual(['Bitte kommen.']);expect(boundary.events.slice(0,2)).toEqual(['media:true:false','duck:20']);
 });
 it('pauses a looping or long video instead of waiting, and continues it afterwards',async()=>{
  const media=withMedia();const spoken:string[]=[];window.desktop!.announcements!.synthesize=async(text,language)=>{if(language!=='en')spoken.push(text);return new Uint8Array([1])};
  render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});
  for(let second=0;second<62;second++){media.report({playing:true,loop:true,remainingSeconds:20});await act(async()=>{await vi.advanceTimersByTimeAsync(1000)})}
  expect(spoken).toEqual(['Bitte kommen.']);expect(boundary.events).toEqual(['media:true:false','duck:20','gong','speech','speech','duck:null','media:false:true']);
 });
 it('never continues media after an announcement that a fire or threat alarm cut off',async()=>{
  const {setEmergencySilence}=await import('../emergencySilence');
  usePresentation.setState({onAir:false});window.desktop!.announcements!.readSettings=async()=>({...settings,enabled:false});withMedia();boundary.hold=true;
  render(<AutomaticAnnouncements quick={null}/>);await act(async()=>{});let pending!:Promise<void>;
  await act(async()=>{pending=startSpecialAnnouncement({kind:'preset',id:'welcome'})});
  setEmergencySilence(true);await act(async()=>{stopSpecialAnnouncement();await pending.catch(()=>{})});setEmergencySilence(false);
  expect(boundary.events.at(-1)).toBe('media:false:false');
 });
});
