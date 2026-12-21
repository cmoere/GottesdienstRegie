import {afterEach,expect,it} from 'vitest';
import {FollowAlongServer} from './FollowAlongServer';
let server:FollowAlongServer|undefined;
afterEach(async()=>{await server?.stop()});
it('serves the read-only page and the current reading text, nothing else',async()=>{
 server=new FollowAlongServer(0);const status=await server.setEnabled(true);
 expect(status.active).toBe(true);const port=new URL(status.url!).port,base=`http://127.0.0.1:${port}`;
 const page=await fetch(base+'/');expect(page.status).toBe(200);expect(await page.text()).toContain('Mitlesen');expect(page.headers.get('content-security-policy')).toContain("default-src 'none'");
 expect((await (await fetch(base+'/api/state')).json()).onAir).toBe(false);
 server.update({onAir:true,kind:'song',itemTitle:'Großer Gott',parts:[{label:'Vers 1',lines:['Großer Gott, wir loben dich']},{label:'Vers 2',lines:['Alles, was dich preisen kann']}],current:1,token:'secret'});
 const state=await (await fetch(base+'/api/state')).json();
 expect(state).toMatchObject({onAir:true,kind:'song',current:1});expect(state.token).toBeUndefined();
 expect(await (await fetch(base+'/api/state?since='+state.revision)).json()).toEqual({revision:state.revision,unchanged:true});
 expect((await fetch(base+'/api/command',{method:'POST'})).status).toBe(405);expect((await fetch(base+'/remote/x')).status).toBe(404);
 const stopped=await server.setEnabled(false);expect(stopped.active).toBe(false);
});
