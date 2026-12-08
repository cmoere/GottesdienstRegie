import crypto from 'node:crypto';

/** A short note from the control desk to web monitors and web controls (e.g. "Bitte zum Schluss kommen"). */
export type RegieMessage={id:string;text:string;target:string;sentAt:number;acks:{deviceId:string;name:string;at:number}[];clearedAt?:number};
export type RegieRecipient={id:string;name:string};
export type RegieMessagesSnapshot={active:RegieMessage|null;history:RegieMessage[]};

const MAX_TEXT=160,HISTORY=10;

/** Keeps the messages of the current session in memory only; nothing is stored on disk. */
export class RegieMessages{
 private messages:RegieMessage[]=[];
 constructor(private readonly changed:(snapshot:RegieMessagesSnapshot)=>void=()=>{},private readonly now:()=>number=Date.now){}
 snapshot():RegieMessagesSnapshot{const active=this.messages.find(entry=>!entry.clearedAt)??null;return {active:active?structuredClone(active):null,history:structuredClone(this.messages.slice(0,HISTORY))}}
 /** Sends a message; a newer message replaces the visible one. Target is "all" or the id of one device. */
 send(text:unknown,target:unknown,recipients:RegieRecipient[]){
  const clean=typeof text==='string'?text.replace(/\s+/g,' ').trim().slice(0,MAX_TEXT):'';
  if(!clean)throw Error('REGIE_MESSAGE_EMPTY');
  const to=typeof target==='string'&&(target==='all'||recipients.some(entry=>entry.id===target))?target:'all';
  const at=this.now();for(const entry of this.messages)entry.clearedAt??=at;
  const message:RegieMessage={id:crypto.randomUUID(),text:clean,target:to,sentAt:at,acks:[]};
  this.messages=[message,...this.messages].slice(0,HISTORY);this.changed(this.snapshot());return structuredClone(message);
 }
 clear(){const at=this.now();let changed=false;for(const entry of this.messages)if(!entry.clearedAt){entry.clearedAt=at;changed=true}if(changed)this.changed(this.snapshot());return this.snapshot()}
 /** The message a device should see right now, with whether it has already confirmed it. */
 forDevice(deviceId:string){const active=this.messages.find(entry=>!entry.clearedAt);if(!active||(active.target!=='all'&&active.target!==deviceId))return undefined;return {id:active.id,text:active.text,sentAt:active.sentAt,acknowledged:active.acks.some(ack=>ack.deviceId===deviceId)}}
 acknowledge(id:unknown,device:RegieRecipient){
  const message=this.messages.find(entry=>entry.id===id&&!entry.clearedAt);
  if(!message||(message.target!=='all'&&message.target!==device.id))return false;
  if(!message.acks.some(ack=>ack.deviceId===device.id)){message.acks.push({deviceId:device.id,name:device.name.slice(0,80),at:this.now()});this.changed(this.snapshot())}
  return true;
 }
}
