import {expect,it} from 'vitest';
import {buildStatisticsQuestions,parseWorldBank} from './statisticsQuiz';
it('turns open World Bank data into deterministic quiz questions with the source',()=>{
 const raw=[{page:1},[['DEU',84.5e6],['FRA',68.2e6],['POL',36.7e6],['NLD',17.9e6],['AUT',9.1e6],['XYZ',1e9]].map(([country,value])=>({countryiso3code:country,date:'2023',value}))];
 const rows=parseWorldBank(raw);expect(rows.map(row=>row.country)).toEqual(['DEU','FRA','POL','NLD','AUT']);
 const data={'SP.POP.TOTL':rows},a=buildStatisticsQuestions(data,7),b=buildStatisticsQuestions(data,7);
 expect(a).toEqual(b);expect(a.length).toBeGreaterThan(0);
 for(const q of a){expect(q.id.startsWith('zahlen-wb-')).toBe(true);expect(q.antworten).toHaveLength(4);expect(q.url).toBe('https://data.worldbank.org/indicator/SP.POP.TOTL');expect(q.erklärung).toMatch(/Weltbank/)}
 const estimate=a.find(q=>q.id.endsWith('-de'));if(estimate)expect(estimate.antworten[estimate.richtig]).toBe('84,5 Mio. Einwohner');
 const compare=a.find(q=>q.frage.includes('die meisten Einwohner'));if(compare)expect(compare.antworten[compare.richtig]).toBe(['Deutschland','Frankreich','Polen','Niederlande','Österreich'].find(name=>compare.antworten.includes(name)));
});
