import {expect,it} from 'vitest';
import {RegieMessages} from './RegieMessages';
it('keeps one visible message, falls back to all devices for unknown targets and rejects empty text',()=>{
 let now=1000;const messages=new RegieMessages(()=>{},()=>now),people=[{id:'a',name:'Kanzel'},{id:'b',name:'Bühne'}];
 expect(()=>messages.send('   ','all',people)).toThrow('REGIE_MESSAGE_EMPTY');
 const first=messages.send('Noch 5 Minuten','gibt-es-nicht',people);expect(first.target).toBe('all');
 now=2000;const second=messages.send('x'.repeat(400),'b',people);expect(second.text).toHaveLength(160);
 expect(messages.snapshot().active?.id).toBe(second.id);expect(messages.forDevice('a')).toBeUndefined();expect(messages.forDevice('b')?.acknowledged).toBe(false);
 expect(messages.acknowledge(first.id,people[0])).toBe(false);expect(messages.acknowledge(second.id,people[1])).toBe(true);expect(messages.acknowledge(second.id,people[1])).toBe(true);
 expect(messages.snapshot().active?.acks).toHaveLength(1);expect(messages.snapshot().history).toHaveLength(2);
});
