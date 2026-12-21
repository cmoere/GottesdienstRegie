import {expect,it} from 'vitest';
import {createServiceItem} from './store';
import {buildFollowAlongSnapshot} from './followAlong';
it('shares only service text, the whole song with the current verse, and keeps blanks hidden',()=>{
 const song=createServiceItem('song',{title:'Großer Gott',sectionId:'service',metadata:{author:'Ignaz Franz'}});
 song.slides=[{...song.slides[0],id:'v1',title:'Vers 1',body:'Großer Gott, wir loben dich',elements:[]},{...song.slides[0],id:'v2',title:'Vers 2',body:'Alles, was dich preisen kann',elements:[]}];
 const sermon=createServiceItem('content',{title:'Predigt',sectionId:'service'});sermon.slides=[{...sermon.slides[0],id:'p1',title:'Kernsatz',body:'Gott ist [[treu]] und [[gnädig]].',elements:[]}];
 const loop=createServiceItem('content',{title:'Meldung',sectionId:'pre'});
 const base={onAir:true,items:[song,sermon,loop]};
 expect(buildFollowAlongSnapshot({...base,liveItemId:song.id,liveSlideId:'v2'})).toMatchObject({kind:'song',current:1,parts:[{label:'Vers 1'},{label:'Vers 2'}],source:'Ignaz Franz'});
 expect(buildFollowAlongSnapshot({...base,liveItemId:sermon.id,liveSlideId:'p1',liveRevealStep:1}).lines).toEqual(['Gott ist treu und ______.']);
 expect(buildFollowAlongSnapshot({...base,liveItemId:loop.id,liveSlideId:loop.slides[0].id})).toEqual({onAir:false});
 expect(buildFollowAlongSnapshot({...base,onAir:false,liveItemId:song.id,liveSlideId:'v1'})).toEqual({onAir:false});
});
