import {expect,it} from 'vitest';
import {prepareGermanSpeech} from './prepareGermanSpeech';

it('speaks calendar dates, weekdays and clock times before sentence segmentation',()=>{
 expect(prepareGermanSpeech('So., 25.10.2026 um 12:30 Uhr.')).toBe('Sonntag, der fünfundzwanzigste Oktober zweitausendsechsundzwanzig um zwölf Uhr dreißig.');
 expect(prepareGermanSpeech('Am 01.01.2027 um 09:00 Uhr.')).toBe('Am ersten Januar zweitausendsiebenundzwanzig um neun Uhr.');
 expect(prepareGermanSpeech('Beginn: 2026-10-25.')).toBe('Beginn: der fünfundzwanzigste Oktober zweitausendsechsundzwanzig.');
 expect(prepareGermanSpeech('Der 25.10.2026 ist ein Sonntag.')).toBe('Der fünfundzwanzigste Oktober zweitausendsechsundzwanzig ist ein Sonntag.');
});
it('retains invalid dates and version numbers instead of inventing calendar values',()=>{
 for(const text of ['31.02.2026','29.02.2025','25:90 Uhr','Version 1.10.2026','v1.10.2026','0.91.0','3.14'])expect(prepareGermanSpeech(text)).toBe(text);
 expect(prepareGermanSpeech('Am 29.02.2028.')).toBe('Am neunundzwanzigsten Februar zweitausendachtundzwanzig.');
});
it('handles date ranges with and without a year without changing the original record',()=>{
 expect(prepareGermanSpeech('Vom 14.04.2026 bis zum 08.12.2026.')).toBe('Vom vierzehnten April zweitausendsechsundzwanzig bis zum achten Dezember zweitausendsechsundzwanzig.');
 expect(prepareGermanSpeech('Zeitraum 14.04.–08.12.')).toBe('Zeitraum der vierzehnte April bis zum achten Dezember');
 expect(prepareGermanSpeech('Mo., 01.06.2026, 18:05–20:00 Uhr')).toBe('Montag, der erste Juni zweitausendsechsundzwanzig, achtzehn Uhr fünf bis zwanzig Uhr');
});
it('speaks written month dates with ordinal days, lists, ranges and years',()=>{
 expect(prepareGermanSpeech('bitte beachtet, dass am 25. und 26. Dezember 2026, dem ersten und zweiten Weihnachtsfeiertag, sowie am 1. Januar 2027, an Neujahr, keine Gottesdienste stattfinden.')).toBe('bitte beachtet, dass am fünfundzwanzigsten und sechsundzwanzigsten Dezember zweitausendsechsundzwanzig, dem ersten und zweiten Weihnachtsfeiertag, sowie am ersten Januar zweitausendsiebenundzwanzig, an Neujahr, keine Gottesdienste stattfinden.');
 expect(prepareGermanSpeech('Vom 24. bis 26. Dez. geschlossen.')).toBe('Vom vierundzwanzigsten bis zum sechsundzwanzigsten Dezember geschlossen.');
 expect(prepareGermanSpeech('Am 24./25. Dezember')).toBe('Am vierundzwanzigsten und fünfundzwanzigsten Dezember');
 expect(prepareGermanSpeech('am 1., 2. und 3. Mai')).toBe('am ersten, zweiten und dritten Mai');
 expect(prepareGermanSpeech('Donnerstag, 1. Januar 2027 um 10.30 Uhr')).toBe('Donnerstag, der erste Januar zweitausendsiebenundzwanzig um zehn Uhr dreißig');
 expect(prepareGermanSpeech('Ende Dezember 2026')).toBe('Ende Dezember zweitausendsechsundzwanzig');
 for(const text of ['am 31. Februar','Vers 2. Mai','Version 2.1. Mai'])expect(prepareGermanSpeech(text)).toBe(text);
});
import {improveGermanPronunciation as speak} from '../../shared/germanPronunciation';
it('says English first parts of compounds and more church words the German way',()=>{
 expect(speak('Teenkreis und Kidsgottesdienst')).toBe('Tienkreis und Kiddsgottesdienst');
 expect(speak('Worship-Abend im GD, mind. 20 Plätze')).toBe('Wörschipp Abend im Gottesdienst, mindestens 20 Plätze');
 expect(speak('Live-Stream')).toBe('Laif Striem');
});
