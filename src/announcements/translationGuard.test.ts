import {expect,it} from 'vitest';
import {guardedTranslation,plausibleTranslation,splitSentences} from './translationGuard';
it('rejects hallucinated encyclopedia text and keeps plausible sentence-wise translations',async()=>{
 const source='Januar 2027, Neujahr, es finden keine Gottesdienste statt.';
 expect(plausibleTranslation(source,'her, the Holy Father, was appointed to the priesthood. and 26. ==References====External links==* Official website January 2027, New Year, no church services take place')).toBe(false);
 expect(plausibleTranslation(source,'January 2027, New Year, no church services take place.')).toBe(true);
 expect(splitSentences('Bitte Platz nehmen. Der Gottesdienst beginnt gleich!')).toEqual(['Bitte Platz nehmen.','Der Gottesdienst beginnt gleich!']);
 const map:Record<string,string>={'Bitte Platz nehmen.':'Please take your seats.','Der Gottesdienst beginnt gleich!':'The service is about to begin!'};
 expect(await guardedTranslation('Bitte Platz nehmen. Der Gottesdienst beginnt gleich!',async text=>map[text])).toBe('Please take your seats. The service is about to begin!');
 expect(await guardedTranslation(source,async()=>'==References== * Official website')).toBeUndefined();
});
