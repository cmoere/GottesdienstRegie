import {createRequire} from 'node:module';
import {it,expect} from 'vitest';
const {assertRecoveryDelta,assertCompletedPlatforms}=createRequire(import.meta.url)('../scripts/check-reusable-release.cjs');
it('allows recovery-only changes but rejects any production, packaging or renamed source change',()=>{
 const allowed=['.github/workflows/release.yml','scripts/check-reusable-release.cjs','src/releaseRecovery.test.ts','docs/superpowers/reviews/recovery.md'];
 expect(()=>assertRecoveryDelta({status:'ahead',files:allowed.map(filename=>({filename}))})).not.toThrow();
 for(const filename of ['src/App.tsx','package.json','shared/losung.ts','build/after-pack-speech.cjs','scripts/prepare-image-ai.cjs'])expect(()=>assertRecoveryDelta({status:'ahead',files:[{filename}]})).toThrow();
 expect(()=>assertRecoveryDelta({status:'ahead',files:[{filename:allowed[3],previous_filename:'src/App.tsx'}]})).toThrow();
 expect(()=>assertRecoveryDelta({status:'diverged',files:[]})).toThrow();
});
it('requires successful original verification and both platform builds plus unambiguous unexpired artifacts',()=>{
 const run={status:'completed',name:'Cross-platform release',head_sha:'a'.repeat(40)},jobs=['verify','macos','linux'].map((name,id)=>({id,name,status:'completed',conclusion:'success'})),artifacts=['release-macos','release-linux'].map(name=>({name,expired:false,size_in_bytes:100}));
 expect(()=>assertCompletedPlatforms(run,jobs,artifacts)).not.toThrow();
 expect(()=>assertCompletedPlatforms({...run,status:'in_progress'},jobs,artifacts)).toThrow();
 expect(()=>assertCompletedPlatforms(run,jobs.filter(x=>x.name!=='macos'),artifacts)).toThrow();
 expect(()=>assertCompletedPlatforms(run,[...jobs,{id:20,name:'linux',status:'completed',conclusion:'failure'}],artifacts)).toThrow();
 expect(()=>assertCompletedPlatforms(run,jobs,[...artifacts,artifacts[0]])).toThrow();
 expect(()=>assertCompletedPlatforms(run,jobs,artifacts.map(x=>({...x,expired:true})))).toThrow();
});
