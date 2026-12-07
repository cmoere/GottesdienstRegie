import {expect,it} from 'vitest';import {improveGermanPronunciation} from './germanPronunciation';
it('says zirka instead of a Latin c and writes out common abbreviations',()=>{
 expect(improveGermanPronunciation('verzögert sich um circa 45 Minuten')).toBe('verzögert sich um zirka 45 Minuten');
 expect(improveGermanPronunciation('ca. 10 Min., z.B. im OG1, bzw. EG')).toBe('zirka 10 Minuten, zum Beispiel im Obergeschoss 1, beziehungsweise Erdgeschoss');
 expect(improveGermanPronunciation('Kaffee & Kuchen für 5 €')).toBe('Kaffee und Kuchen für 5 Euro');
});
it('respells loanwords and compounds and spells consonant acronyms',()=>{
 expect(improveGermanPronunciation('Das Team lädt zum Gemeindecafé und zum Livestream auf YouTube ein.')).toBe('Das Tiem lädt zum Gemeindekaffee und zum Leifstriem auf Juhtjuhb ein.');
 expect(improveGermanPronunciation('Die PGB und das Technikteam')).toBe('Die Pe Ge Be und das Technik­tiem'.replace('­',''));
 expect(improveGermanPronunciation('Mehr unter https://pg-bielefeld.de/team')).toBe('Mehr unter https://pg-bielefeld.de/team');
});
