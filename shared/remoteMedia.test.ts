import {expect,it} from 'vitest';
import {readRemoteMedia} from './remoteMedia';
it('accepts only known media kinds with sane durations',()=>{
 expect(readRemoteMedia({kind:'video',durationSeconds:204.4,startedAtMs:5})).toEqual({kind:'video',durationSeconds:204,startedAtMs:5});
 expect(readRemoteMedia({kind:'announcement',durationSeconds:null,startedAtMs:5})?.durationSeconds).toBeNull();
 expect(readRemoteMedia({kind:'script',startedAtMs:5})).toBeUndefined();
});
