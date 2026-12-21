export type QuizQuestion={id:string;frage:string;antworten:string[];richtig:number;erklärung:string;url:string};
/** Link shown after the answer: http(s) addresses, also written without protocol ("www.example.de/quiz"); never credentials or other schemes. */
export function quizLink(value:unknown):string{
 const text=typeof value==='string'?value.trim():'';if(!text||text.length>1000)return '';
 const candidate=/^[a-z][a-z0-9+.-]*:/i.test(text)?text:/^[\w-]+(\.[\w-]+)+(\/|$)/.test(text)?'https://'+text:'';
 try{const u=new URL(candidate);return (u.protocol==='https:'||u.protocol==='http:')&&!u.username&&!u.password?u.href:''}catch{return ''}
}
/** Address as people read it: without protocol, "www." kept, trailing slash dropped. */
export function quizLinkLabel(url:string){return url.replace(/^https?:\/\//,'').replace(/\/$/,'')}
/** Treat all database content as plain text; never execute HTML or accept an arbitrary source URL. */
export function normalizeQuizQuestions(raw:unknown):QuizQuestion[]{
 if(!raw||typeof raw!=='object')return [];
 const rows=Array.isArray(raw)?raw.map((q,i)=>[String(i),q] as const):Object.entries(raw);
 return rows.slice(0,2000).flatMap(([id,q])=>{if(!q||typeof q!=='object')return [];const v=q as Record<string,unknown>,frage=typeof v.frage==='string'?v.frage.trim().slice(0,1000):'',antworten=Array.isArray(v.antworten)?v.antworten.map(a=>typeof a==='string'?a.trim().slice(0,700):''):[],richtig=Number(v.richtig);
 if(!frage||antworten.length<1||antworten.length>6||antworten.some(a=>!a)||v.richtig===undefined||v.richtig===null||!Number.isInteger(richtig)||richtig<0||richtig>=antworten.length)return [];
 const url=quizLink(v.url??v.URL??v.link??v.Link??v.quelle??v.Quelle??v.source);
 return[{id:String(v.id??id).slice(0,100),frage,antworten,richtig,erklärung:String(v.erklärung??v.erklaerung??'').slice(0,2000),url}];}).slice(0,100);
}
/** totalMs: length of the take. A remainder of a few seconds after the last full question would show the next
 *  question for a moment just before the slide changes; the last answer is held instead. */
export function quizPhase(questions:QuizQuestion[],elapsedMs:number,totalMs?:number){const raw=Math.max(0,Number.isFinite(elapsedMs)?elapsedMs:0),full=totalMs&&totalMs>=30000?Math.floor(totalMs/30000)*30000:0,elapsed=full&&totalMs!-full<8000?Math.min(raw,full-1):raw,phase=elapsed%30000;return{round:Math.floor(elapsed/30000),question:questions[Math.floor(elapsed/30000)%questions.length],elapsed:phase,answer:phase>=17000,highlight:phase>=13500,progress:Math.min(1,phase/17000)}};
