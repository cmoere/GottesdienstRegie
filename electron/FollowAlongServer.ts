import http from 'node:http';
import {networkInterfaces} from 'node:os';
import {FOLLOW_ALONG_PAGE} from './followAlongPage';
import {readFollowAlongSnapshot,type FollowAlongSnapshot} from '../shared/followAlong';

/** "Mitlesen": visitors in the church Wi-Fi open a read-only page on their phone (QR code) and read along with the
 *  current slide, song lyrics or Bible text. Only public slide text is served; no tokens, no control, no media. */
export const FOLLOW_ALONG_PORT=43180;
const lanAddress=()=>{for(const group of Object.values(networkInterfaces()))for(const item of group??[])if(item.family==='IPv4'&&!item.internal)return item.address;return '127.0.0.1'};
const headers={'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','x-frame-options':'DENY'};
export class FollowAlongServer{
 private server?:http.Server;private snapshot:FollowAlongSnapshot={onAir:false,revision:0};private revision=0;
 constructor(private port=FOLLOW_ALONG_PORT){}
 status(){const bound=this.server?.address();const port=bound&&typeof bound==='object'?bound.port:this.port;return{active:Boolean(this.server?.listening),url:this.server?.listening?`http://${lanAddress()}:${port}/`:undefined}}
 async setEnabled(enabled:boolean){
  if(!enabled){await this.stop();return this.status()}
  if(this.server?.listening)return this.status();
  const server=http.createServer((req,res)=>this.handle(req,res));
  await new Promise<void>((resolve,reject)=>{server.once('error',reject);server.listen(this.port,'0.0.0.0',()=>{server.off('error',reject);resolve()})});
  this.server=server;return this.status();
 }
 async stop(){const server=this.server;this.server=undefined;if(!server)return;server.closeAllConnections?.();await new Promise<void>(resolve=>server.close(()=>resolve()))}
 update(value:unknown){const next=readFollowAlongSnapshot(value);if(JSON.stringify({...next,revision:0})===JSON.stringify({...this.snapshot,revision:0}))return;this.snapshot={...next,revision:++this.revision}}
 private handle(req:http.IncomingMessage,res:http.ServerResponse){
  const url=new URL(req.url??'/','http://localhost');
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,headers);res.end();return}
  if(url.pathname==='/'||url.pathname==='/mitlesen'){
   res.writeHead(200,{...headers,'content-type':'text/html; charset=utf-8','content-security-policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"});
   res.end(req.method==='HEAD'?undefined:FOLLOW_ALONG_PAGE);return;
  }
  if(url.pathname==='/api/state'){
   const raw=url.searchParams.get('since'),since=raw===null?NaN:Number(raw);
   res.writeHead(200,{...headers,'content-type':'application/json; charset=utf-8'});
   res.end(req.method==='HEAD'?undefined:JSON.stringify(Number.isFinite(since)&&since===this.snapshot.revision?{revision:this.snapshot.revision,unchanged:true}:this.snapshot));return;
  }
  res.writeHead(404,{...headers,'content-type':'text/plain; charset=utf-8'});res.end('Nicht gefunden');
 }
}
