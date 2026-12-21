/** Competitions from OpenLigaDB (free community data, no key). Any other OpenLigaDB league can be entered by its
 *  shortcut; sports without a free live data source (e.g. tennis) cannot be shown. */
export const SPORT_LEAGUE_PATTERN=/^[A-Za-z0-9_-]{1,40}$/;
export type SportLeagueInfo={id:string;sport:string;name:string;table:boolean};
export const sportLeagues:readonly SportLeagueInfo[]=[
 {id:'bl1',sport:'Fußball',name:'1. Bundesliga',table:true},
 {id:'bl2',sport:'Fußball',name:'2. Bundesliga',table:true},
 {id:'bl3',sport:'Fußball',name:'3. Liga',table:true},
 {id:'dfb',sport:'Fußball',name:'DFB-Pokal',table:false},
 {id:'ucl',sport:'Fußball',name:'Champions League',table:false},
 {id:'ffb1',sport:'Frauenfußball',name:'Frauen-Bundesliga',table:true},
 {id:'dfbf',sport:'Frauenfußball',name:'DFB-Pokal der Frauen',table:false},
 {id:'pl',sport:'Fußball',name:'Premier League',table:true},
 {id:'del',sport:'Eishockey',name:'DEL',table:true},
 {id:'DEL2',sport:'Eishockey',name:'DEL2',table:true},
 {id:'CHL',sport:'Eishockey',name:'Champions Hockey League',table:false},
 {id:'PDCWM',sport:'Darts',name:'PDC Darts-WM',table:false},
];
export const sportNames=[...new Set(sportLeagues.map(league=>league.sport))];
export const sportLeagueInfo=(id:string):SportLeagueInfo=>sportLeagues.find(league=>league.id===id)??{id,sport:'Sport',name:id,table:true};
export const validSportLeague=(value:unknown):value is string=>typeof value==='string'&&SPORT_LEAGUE_PATTERN.test(value);
