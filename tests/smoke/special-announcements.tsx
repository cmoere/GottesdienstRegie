import React from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/cera-pro.css';
import '../../src/styles.css';
import {AnnouncementSettings} from '../../src/announcements/AnnouncementSettings';
import {usePreferences} from '../../src/preferences';
import type {AnnouncementSettings as Settings} from '../../src/announcements/settings';
usePreferences.setState({language:'de',germanRegion:null});
document.documentElement.dataset.theme='dark';
const bridge={
 readSettings:async()=>JSON.parse(localStorage.getItem('special-settings')??JSON.stringify({enabled:true,intervalMinutes:5,musicRemainingPercent:20,voiceId:'marytts:dfki-pavoque-neutral',speakerId:0,voiceAccepted:true})),
 writeSettings:async(value:Settings)=>{localStorage.setItem('special-settings',JSON.stringify(value));return value},
 engineStatus:async()=>({ready:true,name:'Mitgelieferte Stimmen verfügbar'}),synthesize:async()=>new Uint8Array(),
};
createRoot(document.getElementById('root')!).render(<main style={{maxWidth:820,margin:'24px auto',padding:20}}><AnnouncementSettings bridge={bridge} rows={[{id:'one',title:'Hinweis zum Ausgang',text:'Bitte nutzen Sie auch den Ausgang auf der rechten Seite.',revision:'1',priority:'normal'}]}/></main>);
