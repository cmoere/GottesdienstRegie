import {donationDefaults} from './donation/model';
import {SCREEN_QUIZ_ROUND_SECONDS} from './screenQuiz/model';
import {
  WEATHER_SCREEN_DURATION_MS,
  WEATHER_SCREEN_URL,
  type LoopItemType,
} from './loopDomain';
import {normalizeNowPlayingSettings,nowPlayingSettingsPatch} from './nowPlayingModel';
import {normalizeClockSettings,clockSettingsPatch} from './clockLoop/model';

export interface LoopItemDraft {
  type: LoopItemType;
  title: string;
  sectionId: string;
  body: string;
  metadata: Record<string, string | number | boolean>;
  durationMs: number;
}

const titles: Record<LoopItemType, string> = {
  announcement: 'Meldungen',
  birthday: 'Geburtstage',
  event: 'Veranstaltungen',
  weather: 'Wetter',
  loopQuiz: 'Loop-Quiz',
  loopCountdown: 'Loop-Countdown',
  clock: 'Uhrzeit',
  bibleVerse: 'Bibelvers',
  loopQr: 'QR-Code',
  siteMap: 'Lageplan',
  infoCard: 'Infokarte',
  today: 'Heute bei uns',
  nextEvents: 'Nächste Termine',
  nowPlaying: 'Läuft gerade',
  news: 'Nachrichten',
  football: 'Fußball',
  transit: 'ÖPNV · Beckhausstraße',
  screenQuiz: 'Screenquiz',
  sermons: 'Predigten',
  losung: 'Losung',
  socialNetworks: 'Soziale Netzwerke',
  donation: 'Spenden',
  communionOverview: 'Abendmahl',
  serviceOverview: 'Gottesdienste',
};

export function createLoopItem(
  type: LoopItemType,
  sectionId: string,
  _now = Date.now(),
  input: { body?: string; url?: string } = {},
): LoopItemDraft {
  const durationMs = type==='socialNetworks'||type==='donation'||type==='communionOverview'||type==='serviceOverview'?20000:type==='losung'?30000:type==='sermons'?60000:type === 'weather' ? WEATHER_SCREEN_DURATION_MS : type==='transit'?30000:type==='screenQuiz'?SCREEN_QUIZ_ROUND_SECONDS*1000:15_000;
  let body = input.body ?? '';
  const metadata: Record<string, string | number | boolean> = {
    source: ['announcement', 'birthday', 'event'].includes(type) ? 'firebase' : 'local',
  };
  if(type==='socialNetworks'){Object.assign(metadata,{socialHeading:'Folge uns',socialLinks:'[]'});
  } else if(type==='donation'){Object.assign(metadata,donationDefaults);
  } else if(type==='communionOverview'||type==='serviceOverview'){Object.assign(metadata,{source:'firebase',overviewDays:type==='communionOverview'?15:21,overviewLimit:6});
  } else if(type==='losung'){
    Object.assign(metadata,{source:'external',externalKind:'losung',losungMode:'random',losungYear:0,losungExcludeTag:false,durationSeconds:30});
  } else if(type==='sermons'){
    Object.assign(metadata,{source:'firebase',sermonLayout:'single',sermonCount:4});
  } else if(type==='screenQuiz'){
    metadata.source='original-web';
  } else if(type==='transit'){
    Object.assign(metadata,{source:'external',externalKind:'transit',durationSeconds:30});
  } else if(type==='news'||type==='football'){
    Object.assign(metadata,{source:'external',externalKind:type,durationSeconds:15,...(type==='news'?{newsSources:'westfalen-blatt,wdr-owl',newsLimit:10}:{footballLeague:'bl1',footballMode:'matchday',footballTeamId:0})});
  } else if (type === 'weather') {
    metadata.weatherScreenUrl = WEATHER_SCREEN_URL;
    metadata.weatherDurationMs = durationMs;
    body ||= 'Wetterscreen · empfohlen: 20 Sekunden';
  } else if (type === 'loopQr') {
    metadata.url = input.url ?? body;
    body ||= input.url ?? '';
  } else if (type === 'loopQuiz') {
    body ||= 'Frage\n\nA  Antwort 1\nB  Antwort 2\nC  Antwort 3';
    metadata.questionDurationMs = 8_000;
  } else if (type === 'clock') {
    metadata.format = 'HH:mm:ss';
    Object.assign(metadata,clockSettingsPatch(normalizeClockSettings(metadata)));
    body ||= 'Aktuelle Uhrzeit';
  } else if (type === 'nowPlaying') {
    Object.assign(metadata,nowPlayingSettingsPatch(normalizeNowPlayingSettings({})));
  }
  return { type, title: titles[type], sectionId, body, metadata, durationMs };
}

const insertionGuards = new Map<string, number>();

export function consumeInsertionGuard(key: string, now = Date.now(), windowMs = 400): boolean {
  const previous = insertionGuards.get(key) ?? Number.NEGATIVE_INFINITY;
  if (now - previous < windowMs) return false;
  insertionGuards.set(key, now);
  return true;
}

export function resetInsertionGuards(): void {
  insertionGuards.clear();
}
