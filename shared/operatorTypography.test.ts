import {expect,it} from 'vitest';
import {operatorTypography,operatorSectionTitle} from './operatorTypography';
it.each([
 ['NACH UPDATES SUCHEN','Nach Updates suchen'],
 ['NEUE PRÄSENTATION','Neue Präsentation'],
 ['SCHLIESSEN','Schließen'],
 ['PRÄSENTATIONS-ID','Präsentations-ID'],
 ['LIVE AUF MAIN','Live auf MAIN'],
 ['INSTALLIEREN UND NEU STARTEN','Installieren und neu starten'],
 ['TESTBETRIEB STARTEN?','Testbetrieb starten?'],
 ['WIEDERGABE & ZEIT','Wiedergabe & Zeit'],
 ['{UPPER_VALUE} ENTFERNEN','{UPPER_VALUE} entfernen'],
 ['ON AIR · MAIN · PDF · QR-Code','ON AIR · MAIN · PDF · QR-Code'],
 ['Nach einer 2FA-Anmeldung auf diesem PC.','Nach einer 2FA-Anmeldung auf diesem PC.'],
])('formats operator template %s', (source,expected)=>expect(operatorTypography(source)).toBe(expected));
it('normalizes only canonical built-in section names',()=>{
 expect(operatorSectionTitle({id:'pre',title:'VORPROGRAMM'})).toBe('Vorprogramm');
 expect(operatorSectionTitle({id:'warmup',title:'WARM-UP'})).toBe('Warm-up');
 expect(operatorSectionTitle({id:'custom',title:'MEIN EIGENER ABSCHNITT'})).toBe('MEIN EIGENER ABSCHNITT');
 expect(operatorSectionTitle({id:'pre',title:'MEIN EIGENER ABSCHNITT'})).toBe('MEIN EIGENER ABSCHNITT');
});
