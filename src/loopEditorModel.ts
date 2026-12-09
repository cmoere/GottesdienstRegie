import type {ItemType} from './store';

const automaticLoopTypes=new Set<ItemType>([
  'announcement',
  'birthday',
  'event',
  'weather',
  'siteMap',
  'clock',
  'today',
  'nextEvents',
  'nowPlaying',
  'news',
  'football',
  'transit',
  'screenQuiz',
  'sermons',
  'losung',
  'socialNetworks',
  'donation',
  'communionOverview',
  'serviceOverview',
]);

export function usesAutomaticLoopEditor(type:ItemType|string):boolean{
  return automaticLoopTypes.has(type as ItemType);
}
