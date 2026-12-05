import type {SpokenAnnouncement} from './types';
export const generalAnnouncementProbe:SpokenAnnouncement={id:'general',title:'Allgemeine Testdurchsage',text:'Dies ist eine Testdurchsage der GottesdienstRegie. Herzlich willkommen zum Gottesdienst.',englishText:'This is a test announcement from GottesdienstRegie. Welcome to our church service.',revision:'general-probe-2',priority:'normal'};
export type AnnouncementTestSelection={kind:'general'}|{kind:'message';id:string};
type Controller={start(selection:AnnouncementTestSelection,musicPercent:number):Promise<void>;stop():void};
let owner:Controller|null=null;
/** The existing control-shell owner remains the only player, including manual probes. */
export function registerAnnouncementTestController(controller:Controller){owner=controller;return()=>{if(owner===controller)owner=null}}
export function startAnnouncementTest(selection:AnnouncementTestSelection,musicPercent:number){
 if(!owner)return Promise.reject(Error('Die Ansagensteuerung ist nicht verfügbar.'));
 return owner.start(selection,musicPercent);
}
export function stopAnnouncementTest(){owner?.stop()}

export type SpecialAnnouncementSelection={kind:'saved'|'message';id:string}|{kind:'preset';id:string;language?:'de'|'en'};
type SpecialController={start(selection:SpecialAnnouncementSelection):Promise<void>;stop():void};
let specialOwner:SpecialController|null=null;
export function registerSpecialAnnouncementController(controller:SpecialController){specialOwner=controller;return()=>{if(specialOwner===controller)specialOwner=null}}
export function startSpecialAnnouncement(selection:SpecialAnnouncementSelection){
 if(!specialOwner)return Promise.reject(Error('Die Ansagensteuerung ist nicht verfügbar.'));
 return specialOwner.start(selection);
}
export function stopSpecialAnnouncement(){specialOwner?.stop()}
