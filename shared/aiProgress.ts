/** Live progress of the local AI, for the "thinking" lines in the interface. Contains no generated text. */
export type AiTask='draft'|'clarify'|'revise'|'timing';
export type AiStage='loading'|'thinking'|'writing'|'checking'|'repairing';
export type AiProgress={task:AiTask;stage:AiStage;items?:number;total?:number;slide?:number};
export function readAiProgress(value:unknown):AiProgress|null{
 if(!value||typeof value!=='object'||Array.isArray(value))return null;const data=value as Record<string,unknown>;
 if(!['draft','clarify','revise','timing'].includes(String(data.task))||!['loading','thinking','writing','checking','repairing'].includes(String(data.stage)))return null;
 const number=(entry:unknown)=>typeof entry==='number'&&Number.isInteger(entry)&&entry>=0&&entry<1000?entry:undefined;
 return{task:data.task as AiTask,stage:data.stage as AiStage,...(number(data.items)!==undefined?{items:number(data.items)}:{}),...(number(data.total)!==undefined?{total:number(data.total)}:{}),...(number(data.slide)!==undefined?{slide:number(data.slide)}:{})};
}
