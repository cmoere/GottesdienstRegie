import type {AuthSession,LocalEmergencyStatus} from '../shared/authSession';
export const GRANT_MS=7*24*60*60*1000,SESSION_MS=4*60*60*1000;
export const localPermissions=['presentationView','presentationCreate','presentationEdit','presentationLive','previewUse','quickScreensUse','bibleUse','outputSettings','appSettings'] as const;
type Grant={version:1;deviceId:string;sourceUserId:string;issuedAt:number;expiresAt:number;lastSeenAt:number;permissions:string[]};
type IO={read():Promise<unknown>;write(value:unknown):Promise<void>;clear():Promise<void>;secure():boolean;device():string;now():number;checkAccount(uid:string):Promise<{allowed:boolean;permissions:string[]}|undefined>};
const allowed=(permissions:string[])=>localPermissions.filter(permission=>permissions.includes(permission));
export class LocalEmergencyAccess{
 restricted=false;
 private session:AuthSession|null=null;
 private highWater=0;
 private epoch=0;
 constructor(private io:IO){}
 private clock(){const now=this.io.now();if(!Number.isSafeInteger(now)||now<this.highWater-60_000)throw Error('LOCAL_MODE_UNAVAILABLE');this.highWater=Math.max(now,this.highWater);return now}
 private async grant():Promise<Grant|null>{
  if(!this.io.secure()||!this.io.device())return null;
  try{
   const g=await this.io.read() as Grant,now=this.clock();
   if(!g||g.version!==1||g.deviceId!==this.io.device()||typeof g.sourceUserId!=='string'||!g.sourceUserId||g.sourceUserId.length>200
    ||![g.issuedAt,g.expiresAt,g.lastSeenAt].every(Number.isSafeInteger)||g.issuedAt<=0||g.expiresAt!==g.issuedAt+GRANT_MS||g.lastSeenAt<g.issuedAt||now<g.lastSeenAt-60_000||g.issuedAt>now+60_000||now>=g.expiresAt
    ||!Array.isArray(g.permissions)||g.permissions.length>localPermissions.length||g.permissions.some(p=>!localPermissions.includes(p as typeof localPermissions[number]))||!g.permissions.includes('presentationView'))return null;
   this.highWater=Math.max(this.highWater,g.lastSeenAt);return g;
  }catch{return null}
 }
 /** Called only by native code after server-verified 2FA and session creation. */
 async rememberVerified(session:{user:{uid:string};permissions:string[]}){
  this.epoch++;
  if(!this.io.secure()||!this.io.device())throw Error('LOCAL_MODE_STORAGE');
  const permissions=allowed(session.permissions);if(!permissions.includes('presentationView')){await this.io.clear();return}
  const now=this.clock();try{await this.io.write({version:1,deviceId:this.io.device(),sourceUserId:session.user.uid,issuedAt:now,expiresAt:now+GRANT_MS,lastSeenAt:now,permissions} satisfies Grant)}catch(error){await this.io.clear().catch(()=>{});throw error}
 }
 async status():Promise<LocalEmergencyStatus>{const g=await this.grant();return g?{available:true,expiresAt:g.expiresAt}:{available:false}}
 async enter():Promise<AuthSession>{
  const epoch=this.epoch;
  const g=await this.grant();if(!g)throw Error('LOCAL_MODE_UNAVAILABLE');
  const account=await this.io.checkAccount(g.sourceUserId);
  if(epoch!==this.epoch)throw Error('LOCAL_MODE_UNAVAILABLE');
  if(account?.allowed===false){await this.io.clear();throw Error('LOCAL_MODE_REVOKED')}
  const permissions=account?g.permissions.filter(p=>account.permissions.includes(p)):g.permissions;
  if(!permissions.includes('presentationView')){await this.io.clear();throw Error('LOCAL_MODE_REVOKED')}
  const now=this.clock();if(now>=g.expiresAt)throw Error('LOCAL_MODE_UNAVAILABLE');
  await this.io.write({...g,lastSeenAt:now,permissions});
  if(epoch!==this.epoch)throw Error('LOCAL_MODE_UNAVAILABLE');
  const role=permissions.includes('presentationEdit')?'editor':permissions.includes('presentationLive')?'presenter':'viewer';
  this.session={user:{uid:'local-emergency',email:'',firstname:'Lokaler Notbetrieb',role:'local',appAccess:{gottesdienstRegie:{enabled:true,authMode:'sso',role,permissions:Object.fromEntries(localPermissions.map(p=>[p,permissions.includes(p)]))}}},permissions:[...permissions],expiresAt:Math.min(now+SESSION_MS,g.expiresAt),localEmergency:{startedAt:now,grantExpiresAt:g.expiresAt}};
  this.restricted=true;return structuredClone(this.session);
 }
 current(){return this.session?structuredClone(this.session):null}
 expired(){try{return !this.session||this.clock()>=this.session.expiresAt}catch{return true}}
 assertPermission(permission:string){if(this.restricted&&(!this.session||this.expired()||!this.session.permissions.includes(permission)))throw Error('LOCAL_MODE_EXPIRED_OR_DENIED')}
 assertCloud(){if(this.restricted)throw Error('LOCAL_MODE_CLOUD_BLOCKED')}
 leave(){this.epoch++;this.session=null}
 authenticated(){this.epoch++;this.session=null;this.restricted=false}
 async revokeUser(uid:string){const g=await this.grant();if(g?.sourceUserId===uid)await this.io.clear()}
}
