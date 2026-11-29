import {EventEmitter} from 'node:events';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {openRadioMetadataStream} from './RadioMetadataRequest';

type GetRequest=NonNullable<Parameters<typeof openRadioMetadataStream>[2]>;
const get=vi.fn();

function response(statusCode:number,headers:Record<string,string>={}){const value=new EventEmitter() as EventEmitter&{statusCode:number;headers:Record<string,string>;resume:()=>void;destroy:()=>void};value.statusCode=statusCode;value.headers=headers;value.resume=vi.fn();value.destroy=vi.fn();return value}
function request(){const value=new EventEmitter() as EventEmitter&{destroy:()=>void};value.destroy=vi.fn();return value}

describe('RadioMetadataService redirects',()=>{
  afterEach(()=>vi.useRealTimers());
  beforeEach(()=>get.mockReset());
  it('uses the HTTP client for the actual ffn HTTPS-to-HTTP redirect without a protocol exception',()=>{
    let onResponse!:(value:ReturnType<typeof response>)=>void;
    const urls:string[]=[];
    const httpsOnly:GetRequest=(url,_options,callback)=>{
      urls.push(url);
      if(new URL(url).protocol!=='https:')throw new TypeError('ERR_INVALID_PROTOCOL');
      onResponse=callback as unknown as typeof onResponse;
      return request() as unknown as ReturnType<GetRequest>;
    };
    const opened=vi.fn();
    const httpGet=vi.fn((_url,_options,callback)=>{callback(response(200,{'icy-metaint':'16000'}));return request()});
    openRadioMetadataStream('https://radio.example.test/live',opened,httpsOnly,5,httpGet as any);
    const redirect=response(302,{location:'http://radio.example.test/live'});
    expect(()=>onResponse(redirect)).not.toThrow();
    expect(redirect.resume).toHaveBeenCalledOnce();
    expect(urls).toEqual(['https://radio.example.test/live']);
    expect(httpGet).toHaveBeenCalledWith('http://radio.example.test/live',expect.any(Object),expect.any(Function));
    expect(opened).toHaveBeenCalledOnce();
  });
  it('reconnects a broken metadata stream and cancels pending reconnects on stop',()=>{
    vi.useFakeTimers();
    const first=response(200,{'icy-metaint':'16000'}),second=response(200,{'icy-metaint':'16000'});
    get.mockImplementationOnce((_url,_options,callback)=>{callback(first);return request()}).mockImplementationOnce((_url,_options,callback)=>{callback(second);return request()});
    const opened=vi.fn(),connection=openRadioMetadataStream('https://radio.example.test/live',opened,get as any);
    first.emit('end');first.emit('close');
    vi.advanceTimersByTime(5000);
    expect(get).toHaveBeenCalledTimes(2);expect(opened).toHaveBeenCalledTimes(2);
    second.emit('close');connection.destroy();vi.advanceTimersByTime(60000);
    expect(get).toHaveBeenCalledTimes(2);
  });
  it('ignores malformed redirect targets and invalid initial URLs',()=>{
    const opened=vi.fn();
    openRadioMetadataStream('not a URL',opened,get as any);
    expect(get).not.toHaveBeenCalled();

    const redirect=response(302,{location:'https://['});
    get.mockImplementationOnce((_url,_options,callback)=>{callback(redirect);return request()});
    openRadioMetadataStream('https://radio.example.test/live',opened,get as any);
    expect(redirect.resume).toHaveBeenCalledOnce();
    expect(get).toHaveBeenCalledOnce();
    expect(opened).not.toHaveBeenCalled();
  });
  it('follows an HTTPS redirect and emits the redirected stream title',()=>{
    const first=response(302,{location:'https://cdn.example.test/live'}),second=response(200,{'icy-metaint':'1'}),requests=[request(),request()];
    get.mockImplementationOnce((...args:any[])=>{args.at(-1)(first);return requests[0]}).mockImplementationOnce((...args:any[])=>{args.at(-1)(second);return requests[1]});
    let opened:unknown;
    openRadioMetadataStream('https://radio.example.test/stream',value=>{opened=value},get as any);
    expect(get).toHaveBeenNthCalledWith(2,'https://cdn.example.test/live',expect.any(Object),expect.any(Function));
    expect(opened).toBe(second);
  });
});

it('bounds redirect cycles and rejects protocols that are not audio-stream HTTP transports',()=>{
 const get=vi.fn((_url:string,_options:unknown,callback:(value:any)=>void)=>{callback(response(302,{location:'https://radio.example.test/cycle'}));return request()}),http=vi.fn(),opened=vi.fn();
 const connection=openRadioMetadataStream('https://radio.example.test/cycle',opened,get as any,2,http as any);
 expect(get).toHaveBeenCalledTimes(3);expect(opened).not.toHaveBeenCalled();connection.destroy();get.mockClear();
 for(const url of ['file:///local','ftp://radio.example.test/live','data:text/plain,radio'])openRadioMetadataStream(url,opened,get as any,2,http as any).destroy();
 expect(get).not.toHaveBeenCalled();expect(http).not.toHaveBeenCalled();
});
