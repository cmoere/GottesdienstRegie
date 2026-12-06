import {expect,it} from 'vitest';
import {sermonPreacherIdentity} from './sermons';
const sermon=(extra:Record<string,unknown>)=>({type:'predigt',date:'2026-12-06',title:'Titel',status:'draft',withheld:true,...extra});
it('finds the preacher of the sermon planned for the service date, also before it is published',()=>{
 const raw={a:sermon({prediger:{p1:{first:'Anna',last:'Meier'}}}),b:sermon({date:'2026-12-13',prediger:'Ben Neu'})};
 expect(sermonPreacherIdentity(raw,'2026-12-06')).toBe('p1');expect(sermonPreacherIdentity(raw,'2026-12-13')).toBe('ben neu');expect(sermonPreacherIdentity(raw,'2026-12-20')).toBeUndefined();
});
it('uses person ids when present, combines several preachers and prefers the most recently updated sermon',()=>{
 const raw={a:sermon({prediger:{x:{id:'person-2'},y:{id:'person-1'}},updatedAt:1}),b:sermon({prediger:{z:{id:'person-3'}},updatedAt:2})};
 expect(sermonPreacherIdentity(raw,'2026-12-06')).toBe('person-3');
 expect(sermonPreacherIdentity({a:raw.a},'2026-12-06')).toBe('person-1|person-2');
});
it('ignores other record types, deleted sermons, missing preachers and invalid dates',()=>{
 expect(sermonPreacherIdentity({a:sermon({type:'news',prediger:'X'}),b:sermon({deleted:true,prediger:'Y'}),c:sermon({prediger:{}})},'2026-12-06')).toBeUndefined();
 expect(sermonPreacherIdentity({a:sermon({datum:'06.12.2026',prediger:'Z'})},'2026-12-06')).toBe('z');
 expect(sermonPreacherIdentity({a:sermon({prediger:'Z'})},'kein Datum')).toBeUndefined();
});
