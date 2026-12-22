import {expect,it} from 'vitest';
import {findBibleReferences,splitBiblePassage,versesInRange,parseBiblePassage} from './passages';
it('finds Bible references in sermon text',()=>{
 const found=findBibleReferences('Wie es in Joh 3,16 heißt und in 1. Kor 13,4–7, vgl. Psalm 23,1. Seite 12,5 ist keine Stelle.');
 expect(found.map(entry=>entry.label)).toEqual(['Johannes 3,16','1. Korinther 13,4–7','Psalmen 23,1']);
 expect(parseBiblePassage('Offb 21,5')?.bookId).toBe('Revelation');
});
it('splits passages by verse, length and sentence and keeps verse ranges',()=>{
 const verses=[{number:1,text:'Am Anfang war das Wort. Und das Wort war bei Gott.'},{number:2,text:'Dasselbe war im Anfang bei Gott.'},{number:3,text:'Alle Dinge sind durch dasselbe gemacht.'}];
 expect(splitBiblePassage(verses,'verse')).toHaveLength(3);
 const byLength=splitBiblePassage(verses,'length',90);expect(byLength[0]).toMatchObject({fromVerse:1,toVerse:2});expect(byLength).toHaveLength(2);expect(byLength.at(-1)?.toVerse).toBe(3);
 const bySentence=splitBiblePassage(verses,'sentence',80);expect(bySentence.every(page=>/[.!?]$/.test(page.text))).toBe(true);
 expect(versesInRange(verses,2,3)).toBe('2 Dasselbe war im Anfang bei Gott. 3 Alle Dinge sind durch dasselbe gemacht.');
});
