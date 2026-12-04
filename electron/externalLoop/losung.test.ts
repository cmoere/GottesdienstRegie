import {afterEach,it,expect,vi} from 'vitest';
import {LosungAdapter} from './losung';
import {readExternalRequest,externalRequestKey} from '../../shared/externalLoopRequest';
import {readExternalSnapshot} from '../../shared/externalLoopValidation';
const now=Date.parse('2026-11-30T12:00:00Z'),request={kind:'losung' as const,mode:'tag' as const,year:null,excludeTag:false};
const day={success:true,typ:'tag',datum:'2026-11-30',text:'Gott ist unsere Zuversicht.',bibelstelle:'Psalm 46,2'};
afterEach(()=>vi.restoreAllMocks());
it('allows only strict losung request fields and validates a public snapshot',async()=>{
 expect(readExternalRequest(request)).toEqual(request);expect(readExternalRequest({...request,url:'https://example.org'})).toBeNull();
 expect(readExternalRequest({...request,year:2027})).toBeNull();expect(readExternalRequest({...request,mode:'bad'})).toBeNull();
 const fetchText=vi.fn(async(_url:string,_signal:AbortSignal)=>JSON.stringify(day)),adapter=new LosungAdapter({fetchText,now:()=>now});
 const reply=await adapter.load(request);expect(reply.status).toBe('ready');expect(fetchText.mock.calls[0][0]).toBe('https://jahreslosung-pg.social-1a3.workers.dev/api/tag');
 expect(readExternalSnapshot(reply.snapshot,externalRequestKey(request),now)?.payload.kind).toBe('losung');adapter.dispose();
});
it('shares requests and never restores yesterday on a failed refresh',async()=>{
 vi.spyOn(console,'warn').mockImplementation(()=>{});let time=now;const fetchText=vi.fn(async(_url:string,_signal:AbortSignal)=>JSON.stringify(day)),adapter=new LosungAdapter({fetchText,now:()=>time});
 await Promise.all([adapter.load(request),adapter.load(request)]);expect(fetchText).toHaveBeenCalledTimes(1);
 time=Date.parse('2026-12-01T00:00:00+01:00');expect((await adapter.load(request)).snapshot).toBeNull();
 fetchText.mockRejectedValue(Error('offline'));time+=60000;expect(await adapter.load(request)).toEqual({snapshot:null,status:'unavailable'});adapter.dispose();
});
it('uses random exclusion/manual years and cancels pending work on disposal',async()=>{
 let signal:AbortSignal|undefined;const fetchText=vi.fn((_url:string,s:AbortSignal)=>{signal=s;return new Promise<string>(resolve=>s.addEventListener('abort',()=>resolve('{}')))}),adapter=new LosungAdapter({fetchText,now:()=>now});
 const pending=adapter.load({kind:'losung',mode:'random',year:null,excludeTag:true});
 expect(fetchText.mock.calls[0][0]).toMatch(/\/api\/random\?exclude=tag$/);adapter.dispose();expect(signal?.aborted).toBe(true);expect((await pending).snapshot).toBeNull();
});
