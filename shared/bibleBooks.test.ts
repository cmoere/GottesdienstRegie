import {expect,it} from 'vitest';
import {expandBibleReference} from './bibleBooks';
it('writes Bible book names out in full',()=>{
 expect(expandBibleReference('Offb 3,20')).toBe('Offenbarung 3,20');
 expect(expandBibleReference('Offb. 21,4')).toBe('Offenbarung 21,4');
 expect(expandBibleReference('1.Kor 13,4-7; Röm 8,28')).toBe('1. Korinther 13,4-7; Römer 8,28');
 expect(expandBibleReference('1 Joh 4,16')).toBe('1. Johannes 4,16');
 expect(expandBibleReference('Ps 23,1')).toBe('Psalm 23,1');
 expect(expandBibleReference('Mt 5,3')).toBe('Matthäus 5,3');
 expect(expandBibleReference('Johannes 3,16')).toBe('Johannes 3,16');
 expect(expandBibleReference('1. Mose 1,1')).toBe('1. Mose 1,1');
 expect(expandBibleReference('Jona 2,3')).toBe('Jona 2,3');
 expect(expandBibleReference('Vaterunser')).toBe('Vaterunser');
});
import {expandBibleReferencesInText} from './bibleBooks';
it('writes abbreviated references inside text out in full',()=>{
 expect(expandBibleReferencesInText('Siehe, ich mache alles neu! (Offb 21,5)')).toBe('Siehe, ich mache alles neu! (Offenbarung 21,5)');
 expect(expandBibleReferencesInText('Jahreslosung Offb. 21,5 und 1.Joh 4,16')).toBe('Jahreslosung Offenbarung 21,5 und 1. Johannes 4,16');
 expect(expandBibleReferencesInText('Am 5. Mai um 10,30 Uhr')).toBe('Am 5. Mai um 10,30 Uhr');
 expect(expandBibleReferencesInText('Ps 23,1')).toBe('Psalm 23,1');
});
