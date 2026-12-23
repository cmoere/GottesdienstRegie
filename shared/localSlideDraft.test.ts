import {describe,it,expect} from 'vitest';
import {readSlideDraftRequest,parseSlideDraft,parseSlideQuestions} from './localSlideDraft';
describe('local slide drafting contract',()=>{
 it('accepts controlled editable design briefs and local image prompts, preserving old text-only drafts',()=>{
  expect(readSlideDraftRequest({topic:'Gemeinschaft',notes:'',count:1,design:true})).toMatchObject({design:true});
  const draft={title:'Gemeinsam unterwegs',body:'Einander zuhören und füreinander da sein.',design:{layout:'split-left',accent:'#608f9a',imagePrompt:'A peaceful sunlit country path, no text, no people'}};
  expect(parseSlideDraft(JSON.stringify({slides:[draft]}),1)).toEqual([draft]);
  // Unsafe design values never pass: an unknown layout drops the design, markup in the image brief drops the brief, an unknown accent falls back to a fixed one, unknown fields are ignored.
  const read=(design:object)=>parseSlideDraft(JSON.stringify({slides:[{...draft,design}]}),1)[0].design;
  expect(read({...draft.design,layout:'javascript'})).toBeUndefined();
  expect(read({...draft.design,imagePrompt:'<lora:../private:1>'})).toEqual({layout:'split-left',accent:'#608f9a'});
  expect(read({...draft.design,accent:'url(secret)'})?.accent).toBe('#608f9a');
  expect(read({...draft.design,command:'execute'})).toEqual(draft.design);
 });
 it('only accepts bounded plain text clarification questions',()=>{
  expect(parseSlideQuestions('{"questions":[]}')).toEqual([]);
  expect(parseSlideQuestions('{"questions":["Wann beginnt der Gottesdienst?"]}')).toEqual(['Wann beginnt der Gottesdienst?']);
  for(const questions of [['<script>'],['a','b','c','d'],[null]])expect(()=>parseSlideQuestions(JSON.stringify({questions}))).toThrow();
 });
 it('bounds requests and preserves supplied German notes',()=>{
  expect(readSlideDraftRequest({topic:'Dankbarkeit',notes:'Für den Gottesdienst',count:3})).toEqual({topic:'Dankbarkeit',notes:'Für den Gottesdienst',count:3});
  for(const value of [{topic:'',notes:'',count:3},{topic:'x',notes:'',count:100},{topic:'x',notes:'x'.repeat(8001),count:2},{topic:'x',notes:'',count:2,url:'https://invalid'}])expect(readSlideDraftRequest(value)).toBeNull();
 });
 it('accepts only complete plain text model drafts, not executable content or truncated fallback',()=>{
  const valid=JSON.stringify({slides:[{title:'Danke sagen',body:'Wofür bist du heute dankbar?'}]});
  expect(parseSlideDraft(valid,1)).toEqual([{title:'Danke sagen',body:'Wofür bist du heute dankbar?'}]);
  for(const value of ['{slides:',valid.replace('Danke sagen','<script>alert(1)</script>'),JSON.stringify({slides:[{title:'x'.repeat(181),body:'y'}]})])expect(()=>parseSlideDraft(value,1)).toThrow();
  expect(parseSlideDraft(JSON.stringify({slides:[{title:'x',body:'y',command:'run'}]}),1)).toEqual([{title:'x',body:'y'}]);
  expect(()=>parseSlideDraft(valid,2)).toThrow();
 });
 it('normalizes fenced output and recovers JSON surrounded by a sentence, but rejects output without slides',()=>{
  const array='[{"title":"Dankbarkeit","body":"Kleine gute Dinge wahrnehmen."}]';
  expect(parseSlideDraft('```json\n'+array+'\n```',1)).toEqual([{title:'Dankbarkeit',body:'Kleine gute Dinge wahrnehmen.'}]);
  expect(parseSlideDraft('Hier sind die Folien: '+array+' Viel Erfolg!',1)).toEqual([{title:'Dankbarkeit',body:'Kleine gute Dinge wahrnehmen.'}]);
  expect(()=>parseSlideDraft('Leider keine Folien.',1)).toThrow();
 });
});

import {parseSlideDraftLenient,tidySlideDrafts,wrapDraftLines,readSlideDraftRequest as readRequestV60,readSlideReviseRequest,parseSlideRevision} from './localSlideDraft';
import {slideDraftMessages,slideReviseMessages} from './localSlidePrompts';
describe('AI slides 0.99.60',()=>{
 it('keeps usable slides, marks broken ones and reads kinds, notes and cloze',()=>{
  const slides=parseSlideDraftLenient(JSON.stringify({slides:[{title:'Gott ist treu',body:'Er hält, was er verspricht.',kind:'statement',notes:'Langsam sprechen.'},{title:'',body:'leer'},{title:'Lücke',body:'Gott ist [[treu]].',kind:'cloze'},{title:'Ohne Lücke',body:'Kein Wort markiert.',kind:'cloze'},{title:'<b>',body:'x'}]}));
  expect(slides[0]).toEqual({title:'Gott ist treu',body:'Er hält, was er verspricht.',kind:'statement',notes:'Langsam sprechen.'});
  expect(slides[1]).toEqual({title:'leer',body:'leer'});expect(slides[2]?.kind).toBe('cloze');expect(slides[3]?.kind).toBe('statement');expect(slides[4]).toBeNull();
 });
 it('splits slides that are too long for the projector',()=>{
  const long='Gott ruft uns. Er kennt unseren Namen und unsere Wege. Er geht mit, auch wenn wir zweifeln und nicht weiter wissen. Er schenkt neuen Mut für jeden Tag. Er bleibt bei uns bis ans Ende der Welt. Darum dürfen wir getrost sein. Und wir tragen dieses Licht weiter in unsere Häuser und Straßen.';
  const out=tidySlideDrafts([{title:'Zuspruch',body:long,notes:'Pause'}]);
  expect(out.length).toBeGreaterThan(1);expect(out.every(slide=>wrapDraftLines(slide.body).length<=6)).toBe(true);
  expect(out[1].title).toBe('Zuspruch (2)');expect(out[0].notes).toBe('Pause');expect(out[1].notes).toBeUndefined();
  expect(tidySlideDrafts([{title:'Bibel',body:long,kind:'scripture'}])).toHaveLength(1);
 });
 it('accepts manuscripts, Bible basis, audience, tone and service context and builds prompts from them',()=>{
  const request=readRequestV60({topic:'Weinstock',notes:'',count:4,source:'Liebe Gemeinde, ...',bibleReference:'Johannes 15,1–8',bibleText:'1 Ich bin der wahre Weinstock.',audience:'youth',tone:'simple',context:{date:'2026-12-27',season:'Weihnachten',songs:['Ich steh an deiner Krippen hier']},speakerNotes:true});
  expect(request).toMatchObject({audience:'youth',tone:'simple',context:{season:'Weihnachten'}});
  expect(readRequestV60({topic:'x',notes:'',count:4,audience:'everyone'})).toBeNull();
  expect(readRequestV60({topic:'x',notes:'',count:13})).toBeNull();
  const [system,user]=slideDraftMessages(request!);
  expect(system.content).toContain('manuscript');expect(system.content).toContain('teenagers');expect(system.content).toContain('notes');
  expect(JSON.parse(user.content)).toMatchObject({manuscript:'Liebe Gemeinde, ...',bible:{reference:'Johannes 15,1–8'},service:{season:'Weihnachten'}});
 });
 it('validates revisions of a single slide',()=>{
  const revise=readSlideReviseRequest({revise:true,title:'Titel',body:'Ein langer Text.',instruction:'shorter',topic:'Thema'});
  expect(revise).toMatchObject({instruction:'shorter'});expect(readSlideReviseRequest({revise:true,title:'T',body:'x',instruction:'delete'})).toBeNull();
  expect(slideReviseMessages(revise!)[0].content).toContain('shorter');
  expect(parseSlideRevision('{"title":"Kurz","body":"Text."}')).toEqual({title:'Kurz',body:'Text.'});
  expect(()=>parseSlideRevision('{"title":"","body":""}')).toThrow();
 });
});

describe('tolerant reading of small-model output',()=>{
 it('accepts German field names, points as a list and other single lists',()=>{
  expect(parseSlideDraftLenient(JSON.stringify({Folien:[{Titel:'Gnade',Inhalt:['Geschenkt','Nicht verdient']}]}))).toEqual([{title:'Gnade',body:'Geschenkt\nNicht verdient'}]);
  expect(parseSlideDraftLenient(JSON.stringify({slides:[{text:'Gottes Gnade\nsie trägt uns'}]}))).toEqual([{title:'Gottes Gnade',body:'sie trägt uns'}]);
  expect(parseSlideDraftLenient(JSON.stringify({title:'Eine',body:'Folie'}))).toEqual([{title:'Eine',body:'Folie'}]);
 });
});
describe('strict retry prompt',()=>{
 it('asks for title and body only, with an example',async()=>{
  const {slideDraftMessages:messages}=await import('./localSlidePrompts');
  const [system]=messages({topic:'Gnade',notes:'',count:3,strict:true});
  expect(system.content).toContain('"slides"');expect(system.content).toContain('Write 3 short German presentation slides');expect(system.content).not.toContain('kind is one of');
 });
});

import {polishSlideDraft} from './localSlideDraft';
it('polishes model output: no markdown, bullets or emojis, German typography, titles without a full stop',()=>{
 const draft=polishSlideDraft({title:'Folie 2: **Gott bleibt treu.**',body:'- Er hält, was er verspricht 🙏\n* Auch heute ...\n\n1. Er sagt: "Fürchte dich nicht"'});
 expect(draft.title).toBe('Gott bleibt treu');
 expect(draft.body).toBe('Er hält, was er verspricht\nAuch heute …\nEr sagt: „Fürchte dich nicht“');
 const scripture=polishSlideDraft({title:'Psalm 23',body:'Der HERR ist mein Hirte...',kind:'scripture'});
 expect(scripture.body).toBe('Der HERR ist mein Hirte...');
});
