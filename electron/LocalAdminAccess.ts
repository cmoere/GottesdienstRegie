import {compare} from 'bcryptjs';
import type {AuthSession} from '../shared/authSession';
import configured from './localAdminVerifier.json';
export const isLocalAdminIdentifier=(value:unknown)=>typeof value==='string'&&value.trim().toLowerCase()===configured.username;
export const verifyLocalAdminPassword=(value:string)=>compare(value,configured.passwordVerifier);
type StoredSession={version:1;username:string;startedAt:number;expiresAt:number};
type Options={permissions:readonly string[];io:{secure:()=>boolean;read:()=>Promise<unknown>;write:(value:unknown)=>Promise<void>;clear:()=>Promise<void>};verify?:(value:string)=>Promise<boolean>;now?:()=>number};
const SESSION_MS=12*3600_000,REMEMBER_MS=30*86400_000,ATTEMPT_MS=5*60_000;
/** Native-only account. No Firebase identity, server session or reusable password is returned to the renderer. */
export class LocalAdminAccess{
 private storage:Promise<unknown>=Promise.resolve();private session:StoredSession|null=null;private loaded=false;private loading?:Promise<void>;private epoch=0;private attempts:number[]=[];
 constructor(private readonly options:Options){}
 private persist<T>(operation:()=>Promise<T>):Promise<T>{const next=this.storage.then(operation);this.storage=next.catch(()=>{});return next}
 private now(){return (this.options.now??Date.now)()}
 private snapshot():AuthSession|null{
  const stored=this.session;if(!stored||this.now()>=stored.expiresAt)return null;
  const permissions=[...this.options.permissions];
  return{user:{uid:'local-admin',email:'',firstname:configured.username,settings:{username:configured.username},role:'admin',appAccess:{gottesdienstRegie:{enabled:true,authMode:'local',role:'admin',permissions:Object.fromEntries(permissions.map(key=>[key,true]))}}},permissions,expiresAt:stored.expiresAt,localAdmin:true};
 }
 async login(password:string,remember:boolean):Promise<AuthSession>{
  const now=this.now();this.attempts=this.attempts.filter(at=>now-at<ATTEMPT_MS);
  if(this.attempts.length>=5)throw Error('ACCOUNT_LOCKED');
  if(typeof password!=='string'||!password||password.length>1024)throw Error('INVALID_CREDENTIALS');
  this.attempts.push(now);const epoch=this.epoch;
  if(!await (this.options.verify??verifyLocalAdminPassword)(password)||epoch!==this.epoch)throw Error('INVALID_CREDENTIALS');
  if(remember&&!this.options.io.secure())throw Error('SECURE_STORAGE_UNAVAILABLE');
  const next:StoredSession={version:1,username:configured.username,startedAt:now,expiresAt:now+(remember?REMEMBER_MS:SESSION_MS)};
  return this.persist(async()=>{
   if(epoch!==this.epoch)throw Error('INVALID_CREDENTIALS');
   if(remember)await this.options.io.write(next);else await this.options.io.clear();
   if(epoch!==this.epoch){await this.options.io.clear();throw Error('INVALID_CREDENTIALS')}
   this.epoch++;this.loaded=true;this.session=next;this.attempts=[];return this.snapshot()!;
  });
 }
 async restore(activeSession=false,sharedDevice=false):Promise<AuthSession|null>{
  if(sharedDevice&&!activeSession){await this.logout();return null}
  if(!this.loaded){
   if(!this.loading){const epoch=this.epoch;
    this.loading=this.persist(async()=>{
     if(!this.options.io.secure())return;
     try{const value=await this.options.io.read() as StoredSession|null,now=this.now();if(epoch!==this.epoch)return;
      if(value?.version===1&&value.username===configured.username&&Number.isSafeInteger(value.startedAt)&&Number.isSafeInteger(value.expiresAt)&&value.startedAt>=0&&value.startedAt<=now+60_000&&value.expiresAt>now&&value.expiresAt>value.startedAt&&value.expiresAt-value.startedAt<=REMEMBER_MS)this.session={version:1,username:configured.username,startedAt:value.startedAt,expiresAt:value.expiresAt};
     }catch{/* A missing or damaged protected session requires signing in again. */}
    }).finally(()=>{if(epoch===this.epoch)this.loaded=true;this.loading=undefined});
   }
   await this.loading;
  }
  const session=this.snapshot();if(!session&&this.session)await this.logout();return session;
 }
 async logout(){this.epoch++;this.session=null;this.loaded=true;await this.persist(()=>this.options.io.clear())}
}
