/** Lord's Supper series rules from /abendmahlSerienregeln, refreshed every two minutes while needed. */
let rules:Record<string,unknown>|null=null,timer:ReturnType<typeof setInterval>|undefined;
const listeners=new Set<()=>void>();
async function refresh(){
 const api=(window.desktop as unknown as {community?:{communionRules?:()=>Promise<Record<string,unknown>|null>}}|undefined)?.community;
 if(!api?.communionRules)return;
 try{const next=await api.communionRules();if(next&&JSON.stringify(next)!==JSON.stringify(rules)){rules=next;listeners.forEach(listener=>listener())}}catch{/* keep the last known rules */}
}
function start(){if(timer||typeof window==='undefined')return;void refresh();timer=setInterval(()=>void refresh(),120_000)}
export function getCommunionRules(){start();return rules}
export function subscribeCommunionRules(listener:()=>void){start();listeners.add(listener);return()=>{listeners.delete(listener)}}
/** For tests. */
export function setCommunionRulesForTest(value:Record<string,unknown>|null){rules=value}
