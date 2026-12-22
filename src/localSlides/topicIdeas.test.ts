import {describe,expect,it} from 'vitest';
import {bibleSuggestions,parseBibleInput,splitBibleInput,topicIdeas} from './topicIdeas';

describe('several Bible passages',()=>{
 it('splits only where a new book starts, so chapter,verse commas stay intact',()=>{
  expect(splitBibleInput('Joh 15,1–8, Ps 23,1-6; Röm 8,28')).toEqual(['Joh 15,1–8','Ps 23,1-6','Röm 8,28']);
  expect(splitBibleInput('1. Kor 13,4–7, 2. Kor 5,17')).toEqual(['1. Kor 13,4–7','2. Kor 5,17']);
  expect(splitBibleInput('Joh 15,1')).toEqual(['Joh 15,1']);
 });
 it('parses every passage and reports parts that are no reference',()=>{
  const result=parseBibleInput('Joh 15,1–8, Psalm 23,1–6');
  expect(result.passages.map(passage=>passage.label)).toEqual(['Johannes 15,1–8','Psalmen 23,1–6']);expect(result.invalid).toEqual([]);
  expect(parseBibleInput('Joh 15,1–8, Blumen').invalid).toEqual(['Blumen']);
 });
});

describe('suggestions while typing',()=>{
 it('completes book names and offers well-known passages of the book',()=>{
  const hints=bibleSuggestions('Joh');
  expect(hints).toContain('Johannes ');expect(hints.some(hint=>hint.startsWith('Johannes 15,1–8'))).toBe(true);
 });
 it('completes a chapter to known passages and keeps earlier passages',()=>{
  expect(bibleSuggestions('Ps 23, Joh 15')).toContain('Ps 23, Johannes 15,1–8');
 });
 it('suggests passages that fit the topic and leaves out ones already entered',()=>{
  expect(bibleSuggestions('','Gottes Liebe')).toContain('1. Korinther 13,1–13');
  expect(bibleSuggestions('1. Kor 13,1–13, ','Gottes Liebe')).not.toContain('1. Kor 13,1–13, 1. Korinther 13,1–13');
  expect(bibleSuggestions('','')).toEqual([]);
 });
});

describe('topic ideas',()=>{
 it('fit the church season and change with a new seed',()=>{
  const advent=topicIdeas('advent',0);
  expect(advent).toHaveLength(4);expect(advent[0].topic).toBe('Warten mit Hoffnung');
  expect(topicIdeas('advent',1)[0].topic).not.toBe(advent[0].topic);
  for(const idea of [...advent,...topicIdeas(undefined,2)])expect(parseBibleInput(idea.reference).passages).toHaveLength(1);
 });
});
