import {expect,it} from 'vitest';
import {AuthTransitionGate} from './AuthTransitionGate';
it('rejects a late SSO finalization after a newer local login without touching its session',async()=>{
 const gate=new AuthTransitionGate(),old=gate.begin(),current=gate.begin(),events:string[]=[];
 await gate.commit(current,async()=>{events.push('local-admin')});await expect(gate.commit(old,async()=>{events.push('old-sso')})).rejects.toThrow('TWO_FACTOR_EXPIRED');expect(events).toEqual(['local-admin']);
});
it('serializes native session writes and never returns an old session after a newer request',async()=>{
 const gate=new AuthTransitionGate(),old=gate.begin();let release!:()=>void;const wait=new Promise<void>(resolve=>{release=resolve}),events:string[]=[];
 const pending=gate.commit(old,async()=>{events.push('old-write');await wait;return 'old'}),failure=expect(pending).rejects.toThrow('TWO_FACTOR_EXPIRED');await Promise.resolve();
 const current=gate.begin(),latest=gate.commit(current,async()=>{events.push('new-write');return 'local-admin'});release();await failure;await expect(latest).resolves.toBe('local-admin');expect(events.at(-1)).toBe('new-write');
});
it('allows the current authentication and rejects a cancelled challenge',async()=>{
 const gate=new AuthTransitionGate(),current=gate.begin();await expect(gate.commit(current,async check=>{check();return 'session'})).resolves.toBe('session');const next=gate.begin();expect(()=>gate.assert(current)).toThrow('TWO_FACTOR_EXPIRED');gate.assert(next);
});
it('removes a session saved by a cancelled commit before any restore can see it',async()=>{
 const gate=new AuthTransitionGate(),ticket=gate.begin();let stored:string|null=null,release!:()=>void,entered!:()=>void;const wait=new Promise<void>(resolve=>{release=resolve}),started=new Promise<void>(resolve=>{entered=resolve});
 const pending=gate.commit(ticket,async()=>{stored='cancelled-session';entered();await wait;return stored},async()=>{stored=null}),failure=expect(pending).rejects.toThrow('TWO_FACTOR_EXPIRED');await started;gate.cancel(ticket);
 release();await failure;expect(stored).toBeNull();
});
it('does not roll back a newer session when an obsolete commit never started',async()=>{
 const gate=new AuthTransitionGate(),old=gate.begin(),current=gate.begin();let stored='';await gate.commit(current,async()=>{stored='local-admin'});
 await expect(gate.commit(old,async()=>{stored='old'},async()=>{stored=''})).rejects.toThrow('TWO_FACTOR_EXPIRED');expect(stored).toBe('local-admin');
});

it('serializes reads after a native commit finishes',async()=>{
 const gate=new AuthTransitionGate(),ticket=gate.begin();let stored='old',release!:()=>void;const wait=new Promise<void>(resolve=>{release=resolve});const commit=gate.commit(ticket,async()=>{await wait;stored='new'});const read=gate.inspect(async()=>stored);release();await commit;expect(await read).toBe('new');
});
