import {expect,it} from 'vitest';
import {ExternalAudioDucking,externalDuckingScript} from './ExternalAudioDucking';
it('never starts a helper outside Windows',async()=>{
 const ducking=new ExternalAudioDucking('linux');
 await expect(ducking.set(20)).resolves.toBeUndefined();await expect(ducking.set(null)).resolves.toBeUndefined();ducking.dispose();
});
it('excludes GottesdienstRegie itself and escapes process names for PowerShell',()=>{
 const script=externalDuckingScript(["gottesdienstregie","o'brien"]);
 expect(script).toContain("$own=@('gottesdienstregie','o''brien')");
 expect(script).toContain('if(own.Contains(name))continue;');
 expect(script).toContain('[GdrDucking]::Restore($own)');
});
