import type {TransitPayload,TransitSettings} from './transit';
import type {LosungPayload,LosungRequest,LosungSettings} from './losung';
export type NewsSource='westfalen-blatt'|'wdr-owl'|'tagesschau'|'zdfheute'|'deutschlandfunk';
/** OpenLigaDB league shortcut (see shared/sportLeagues.ts); historically only the Bundesliga. */
export type FootballLeague=string;
export type FootballMode='matchday'|'upcoming'|'table';
export type NewsEntry={id:string;title:string;source:NewsSource;publishedAt:string|null;url:string;description?:string;imageDataUrl?:string;imageCredit?:string};
export type FootballTeam={id:number;name:string;logoDataUrl?:string};
export type FootballMatch={id:number;startsAt:string;home:FootballTeam;away:FootballTeam;status:'scheduled'|'in-progress'|'finished';score:null|{home:number;away:number}};
export type FootballTableRow={rank:number;team:FootballTeam;played:number;goalsFor:number;goalsAgainst:number;goalDifference:number;points:number};
export type WeatherLocation={name:string;latitude:number;longitude:number};
export type WeatherHour={time:string;temperature:number;code:number;rainProbability:number;isDay?:boolean};
export type WeatherPayload={kind:'weather';location:WeatherLocation;observedAt:string;temperature:number;code:number;wind:number;isDay?:boolean;hourly?:WeatherHour[];days:Array<{date:string;code:number;minimum:number;maximum:number;rainProbability:number}>};
export type ExternalPayload=LosungPayload|TransitPayload|{kind:'news';entries:NewsEntry[]}|{kind:'football';league:FootballLeague;season:number;mode:FootballMode;teams:FootballTeam[];matches:FootballMatch[];table:FootballTableRow[]}|WeatherPayload;
export type ExternalRequest=LosungRequest|{kind:'transit';stopId?:string;stopName?:string;walkMinutes?:number}|{kind:'news';sources:NewsSource[]}|{kind:'football';league:FootballLeague;mode:FootballMode}|({kind:'weather'}&WeatherLocation);
export type ExternalSnapshot={version:1;key:string;revision:string;fetchedAt:number;stale:boolean;payload:ExternalPayload};
export type ExternalReply={snapshot:ExternalSnapshot|null;status:'ready'|'stale'|'empty'|'unavailable'};
export type ExternalSettings=LosungSettings|TransitSettings|({kind:'news';sources:NewsSource[];limit:number;newsRotation?:'per-take'|'interval';newsIntervalSeconds?:number}|{kind:'football';league:FootballLeague;mode:FootballMode;teamId:number|null}|({kind:'weather'}&WeatherLocation))&{durationSeconds:number};
