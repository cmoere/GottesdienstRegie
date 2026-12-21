import type {ExternalRequest} from './externalLoop';
import {currentNewsSources,isSelectableNewsSource} from './newsSourcePolicy';
import {LOSUNG_MODES,type LosungMode} from './losung';
import {TRANSIT_STOP_ID_PATTERN,transitKeyForStop} from './transit';
import {validSportLeague} from './sportLeagues';
export function readExternalRequest(value:unknown):ExternalRequest|null{
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const input=value as Record<string,unknown>,keys=Object.keys(input);
 if(input.kind==='losung'&&keys.length===4&&LOSUNG_MODES.includes(input.mode as LosungMode)&&typeof input.excludeTag==='boolean'&&(input.mode==='random'||input.excludeTag===false)&&(input.year===null||input.mode==='jahr'&&typeof input.year==='number'&&Number.isInteger(input.year)&&input.year>0&&input.year<=9999))return{kind:'losung',mode:input.mode as LosungMode,year:input.year as number|null,excludeTag:input.excludeTag};
 if(input.kind==='transit'&&keys.length===1)return{kind:'transit'};
 if(input.kind==='transit'&&keys.length===4&&typeof input.stopId==='string'&&TRANSIT_STOP_ID_PATTERN.test(input.stopId)&&typeof input.stopName==='string'&&input.stopName.trim().length>0&&input.stopName.length<=120&&typeof input.walkMinutes==='number'&&Number.isInteger(input.walkMinutes)&&input.walkMinutes>=0&&input.walkMinutes<=60)return{kind:'transit',stopId:input.stopId,stopName:input.stopName.trim(),walkMinutes:input.walkMinutes};
 if(input.kind==='weather'&&keys.length===4&&typeof input.name==='string'&&input.name.trim().length>0&&input.name.length<=160&&typeof input.latitude==='number'&&Number.isFinite(input.latitude)&&Math.abs(input.latitude)<=90&&typeof input.longitude==='number'&&Number.isFinite(input.longitude)&&Math.abs(input.longitude)<=180)return{kind:'weather',name:input.name,latitude:input.latitude,longitude:input.longitude};
 if(input.kind==='news'&&keys.length===2&&Array.isArray(input.sources)&&input.sources.length<=2&&new Set(input.sources).size===input.sources.length&&input.sources.every(source=>source==='wdr-owl'||isSelectableNewsSource(source)))return{kind:'news',sources:currentNewsSources(input.sources)};
 if(input.kind==='football'&&keys.length===3&&validSportLeague(input.league)&&['matchday','upcoming','table'].includes(String(input.mode)))return{kind:'football',league:input.league,mode:input.mode as 'matchday'|'upcoming'|'table'};
 return null;
}
export function externalRequestKey(request:ExternalRequest):string{return request.kind==='losung'?`losung:${request.mode}:${request.year??'current'}:${request.excludeTag?1:0}`:request.kind==='transit'?transitKeyForStop(request.stopId??''):request.kind==='weather'?`weather:${request.latitude},${request.longitude}:${request.name}`:request.kind==='news'?`news:${currentNewsSources(request.sources).join(',')}`:`football:${request.league}:${request.mode}`}
