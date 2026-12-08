import {expect,it} from 'vitest';import {AnnouncementRun} from './AnnouncementRun';
const row={id:'one',title:'Hinweis',text:'Bitte nehmen Sie Platz.',englishText:'Please take your seats.',revision:'1',priority:'normal' as const};
it('prepares and plays DE then EN with one gong and continuous ducking',async()=>{const events:string[]=[];const run=new AnnouncementRun({synthesize:async(text,language)=>{events.push(`synth:${language}:${text}`);return new Uint8Array([language==='en'?2:1])},cancelSynthesis:()=>{},duck:async value=>{events.push(`duck:${value}`)},indicator:()=>{},play:async(kind,data)=>{events.push(`${kind}:${data[0]}`)}});await run.start(row,20,()=>true);expect(events).toEqual(['synth:de:Bitte nehmen Sie Platz.','synth:en:Please take your seats.','duck:20','gong:1','speech:1','speech:2','duck:null'])});
it('cancels between languages without playing the English part and restores music',async()=>{const events:string[]=[];let run!:AnnouncementRun;run=new AnnouncementRun({synthesize:async()=>new Uint8Array([1]),cancelSynthesis:()=>{},duck:async value=>{events.push(`duck:${value}`)},indicator:()=>{},play:async kind=>{events.push(kind);if(kind==='speech')run.cancel()}});await run.start(row,20,()=>true);expect(events).toEqual(['duck:20','gong','speech','duck:null'])});
it('requires a valid English part before starting either language',async()=>{const events:string[]=[];const run=new AnnouncementRun({synthesize:async()=>{events.push('synth');return new Uint8Array([1])},cancelSynthesis:()=>{},duck:async()=>{},indicator:()=>{},play:async()=>{events.push('audio')}});await expect(run.start({...row,englishText:undefined},20,()=>true)).rejects.toThrow();expect(events).not.toContain('audio')});
it('speaks enabled extra languages after English, translating from German or English, and skips a failing language',async()=>{
 const events:string[]=[];
 const failed:string[][]=[];const run=new AnnouncementRun({extraLanguages:()=>['es','pl','uk'],extraFailed:languages=>failed.push([...languages]),translate:async(text,_signal,target)=>{if(target==='uk')throw Error('kein Modell');return `${target}<${text}>`},synthesize:async(text,language)=>{events.push(`synth:${language}:${text}`);return new Uint8Array([language==='de'?1:language==='en'?2:language==='es'?3:4])},cancelSynthesis:()=>{},duck:async()=>{},indicator:()=>{},play:async(kind,data)=>{events.push(`${kind}:${data[0]}`)}});
 await run.start(row,20,()=>true);
 expect(events.filter(event=>event.startsWith('synth'))).toEqual(['synth:de:Bitte nehmen Sie Platz.','synth:en:Please take your seats.','synth:es:es<Bitte nehmen Sie Platz.>','synth:pl:pl<Please take your seats.>']);
 expect(events.filter(event=>!event.startsWith('synth'))).toEqual(['gong:1','speech:1','speech:2','speech:3','speech:4']);expect(failed).toEqual([['uk']]);
});
it('does not hang after English when a further language is not ready in time and restores the music',async()=>{
 const events:string[]=[],failed:string[][]=[];
 const run=new AnnouncementRun({extraLanguages:()=>['da','fr'],extraFailed:languages=>failed.push([...languages]),translate:async(text,_signal,target)=>target==='da'?new Promise<string>(()=>{}):`${target}<${text}>`,synthesize:async(_text,language)=>new Uint8Array([language==='de'?1:language==='en'?2:5]),cancelSynthesis:()=>{},duck:async value=>{events.push(`duck:${value}`)},pause:async()=>{events.push('pause')},play:async(kind,data,_signal,playing)=>{playing();events.push(`${kind}:${data[0]}`)},indicator:()=>{}});
 run.extraWaitMs=30;
 await run.start(row,20,()=>true);
 expect(events).toEqual(['duck:20','gong:1','speech:1','pause','speech:2','duck:null']);
 expect(failed).toEqual([['da','fr']]);
});
