import {expect,it} from 'vitest';
import {orderFromShortcuts,sectionShortcut,stageChordRowsForSlide,transposeChordLine} from './songStructure';
const slide=(id:string,title:string,body:string)=>({id,itemId:'s',order:0,enabled:true,title,body,background:'',elements:[],transition:'',transitionDuration:0,notes:''});
const structure={sections:[{id:'a',label:'Strophe 1',slides:[]},{id:'b',label:'Refrain',slides:[]},{id:'c',label:'Strophe 2',slides:[]},{id:'d',label:'Bridge',slides:[]}],order:['a','b']};
it('reads an arrangement from short codes',()=>{
 expect(sectionShortcut(structure,'a')).toBe('V1');expect(sectionShortcut(structure,'b')).toBe('C');
 expect(orderFromShortcuts(structure,'V1 C V2 C B C C')).toEqual({order:['a','b','c','b','d','b','b'],unknown:[]});
 expect(orderFromShortcuts(structure,'S1 R S2 X9').unknown).toEqual(['X9']);
});
it('transposes chord lines for the band and matches chord blocks to sections',()=>{
 expect(transposeChordLine('G D/F# Em C',2)).toBe('A E/G# F#m D');
 expect(transposeChordLine('[Bb] [Ebmaj7]',-1)).toBe('[A] [Dmaj7]');
 const item={slides:[slide('1','Strophe 1','Zeile eins\nZeile zwei'),slide('2','Refrain','Halleluja')],metadata:{chords:'Strophe 1:\nG D\nEm C\n\nRefrain:\n[C] [G]'}};
 expect(stageChordRowsForSlide(item,item.slides[1])).toEqual([{lyrics:'Halleluja',chords:'C G'}]);
 expect(stageChordRowsForSlide(item,item.slides[0],2)[1]).toEqual({lyrics:'Zeile zwei',chords:'F#m D'});
});
