import {describe,expect,it} from 'vitest';
import {itemMidiCue,midiBytes,normalizeMidiMessage,parseMidiBytes,sameTrigger} from './midiModel';
describe('MIDI light cues and input',()=>{
 it('builds note, control change and program change bytes on the right channel',()=>{
  expect(midiBytes({type:'note',channel:1,number:60,value:127})).toEqual([0x90,60,127]);
  expect(midiBytes({type:'cc',channel:10,number:7,value:64})).toEqual([0xb9,7,64]);
  expect(midiBytes({type:'program',channel:16,number:5,value:0})).toEqual([0xcf,5]);
 });
 it('parses input and ignores note off',()=>{
  expect(parseMidiBytes([0x92,36,100])).toEqual({type:'note',channel:3,number:36,value:100});
  expect(parseMidiBytes([0x92,36,0])).toBeNull();expect(parseMidiBytes([0x82,36,0])).toBeNull();
  expect(sameTrigger({type:'note',channel:3,number:36},{type:'note',channel:3,number:36})).toBe(true);
 });
 it('clamps stored cues and reads them from item metadata',()=>{
  expect(normalizeMidiMessage({type:'cc',channel:40,number:-3,value:999})).toEqual({type:'cc',channel:16,number:0,value:127});
  expect(itemMidiCue({midiCue:JSON.stringify({type:'note',channel:2,number:61,value:100})})).toEqual({type:'note',channel:2,number:61,value:100});
  expect(itemMidiCue({midiCue:''})).toBeNull();
 });
});
