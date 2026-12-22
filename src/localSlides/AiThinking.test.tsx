import {expect,it} from 'vitest';
import {thinkingLines} from './AiThinking';
const tx=(text:string,values:Record<string,string|number>={})=>text.replace(/\{(\w+)\}/g,(_,key)=>String(values[key]??''));
it('describes what the local AI is really doing, with the details of this request',()=>{
 expect(thinkingLines({task:'draft',progress:{task:'draft',stage:'loading'}},tx)[0]).toBe('Ich starte das Sprachmodell auf diesem Computer …');
 const thinking=thinkingLines({task:'draft',progress:{task:'draft',stage:'thinking'},hasSource:true,sourceName:'Predigt.docx',bibleReference:'Johannes 15,1–8',audience:'kids',season:'Advent',songs:3},tx);
 expect(thinking).toEqual(expect.arrayContaining(['Ich lese das Manuskript „Predigt.docx“ …','Ich lese Johannes 15,1–8 …','Ich suche Worte, die Kinder verstehen …','Ich beziehe die Zeit im Kirchenjahr ein: Advent …','Ich schaue mir die Lieder des Gottesdienstes an …']));
 expect(thinkingLines({task:'draft',progress:{task:'draft',stage:'writing',items:2,total:4}},tx)[0]).toBe('Ich schreibe Folie 2 von 4 …');
 expect(thinkingLines({task:'draft',progress:{task:'draft',stage:'repairing',slide:3}},tx)[0]).toBe('Folie 3 war noch nicht brauchbar – ich schreibe sie neu …');
 expect(thinkingLines({task:'revise',progress:{task:'revise',stage:'thinking'},instruction:'shorter'},tx)[0]).toBe('Ich kürze die Folie und behalte den Kern …');
 expect(thinkingLines({task:'draft',progress:{task:'draft',stage:'thinking'},elapsedSeconds:50},tx).at(-1)).toBe('Dauert ein bisschen länger – das Modell rechnet direkt auf diesem PC …');
 expect(thinkingLines({task:'images',index:1,total:3},tx)[0]).toBe('Ich erstelle Bild 2 von 3 …');
});
