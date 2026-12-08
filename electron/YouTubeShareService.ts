import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import sodium from 'libsodium-wrappers';

/**
 * Shares the one YouTube sign-in with every control PC without a password and without a second PC being online.
 *
 * - The PC that signs in seals the sign-in with a fresh random key (AES-256-GCM) and stores only the sealed copy in the
 *   private media repository. The key itself goes into a GitHub Actions secret, so it is never in the Git history.
 * - A new PC creates its own X25519 key pair (private part protected by the operating system) and places a request
 *   with its public key in the repository.
 * - A GitHub Actions job opens the sealed sign-in with the secret and encrypts it for exactly that PC's public key.
 *   The PC takes it over, checks it with Google and deletes the hand-over file again.
 */
export const YOUTUBE_SHARE_REPOSITORY='cmoere/GottesdienstRegie-Media';
export const YOUTUBE_SHARE_ROOT='einstellungen/youtube';
export const YOUTUBE_VAULT_PATH=`${YOUTUBE_SHARE_ROOT}/anmeldung.json`;
export const YOUTUBE_REQUESTS_DIR=`${YOUTUBE_SHARE_ROOT}/anfragen`;
export const YOUTUBE_GRANTS_DIR=`${YOUTUBE_SHARE_ROOT}/freigaben`;
export const YOUTUBE_SECRET_NAME='REGIE_YOUTUBE_SCHLUESSEL';
export const YOUTUBE_WORKFLOW_PATH='.github/workflows/regie-youtube-freigabe.yml';
export const YOUTUBE_GRANT_SCRIPT_PATH='.github/regie-youtube-freigabe.cjs';
const VAULT_AAD='gdr-youtube-vault',GRANT_INFO='gdr-youtube-grant:';

export type YouTubeVault={version:1;updatedAt:string;updatedBy:string;fingerprint:string;iv:string;tag:string;data:string};
export type YouTubeGrant={version:1;device:string;vaultUpdatedAt:string;ephemeralPublicKey:string;iv:string;tag:string;data:string};
export type YouTubeShareStatus={state:'shared'|'waiting'|'missing'|'no-access'|'login-required'|'offline'|'error';updatedAt?:string;updatedBy?:string;checkedAt?:string};

/** Fingerprint of a sign-in, so PCs can tell whether they already hold the shared one (reveals nothing usable). */
export function signInFingerprint(exported:string){return crypto.createHash('sha256').update(exported).digest('base64url')}

export function sealVault(exported:string,key:Buffer,meta:{updatedAt:string;updatedBy:string}):YouTubeVault{
 if(key.length!==32)throw Error('YOUTUBE_SHARE_KEY_INVALID');
 const iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',key,iv);cipher.setAAD(Buffer.from(VAULT_AAD));
 const data=Buffer.concat([cipher.update(exported,'utf8'),cipher.final()]);
 return {version:1,...meta,fingerprint:signInFingerprint(exported),iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),data:data.toString('base64')};
}

export function readVault(value:unknown):YouTubeVault|null{
 const vault=value as Partial<YouTubeVault>|null;
 return vault&&vault.version===1&&[vault.updatedAt,vault.updatedBy,vault.fingerprint,vault.iv,vault.tag,vault.data].every(item=>typeof item==='string'&&item.length>0)?vault as YouTubeVault:null;
}

export function createDeviceKeys(){
 const {publicKey,privateKey}=crypto.generateKeyPairSync('x25519');
 return {publicKey:publicKey.export({type:'spki',format:'der'}).toString('base64'),privateKey:privateKey.export({type:'pkcs8',format:'der'}).toString('base64')};
}

/** Opens a hand-over that the GitHub job encrypted for this PC. */
export function openGrant(grant:YouTubeGrant,device:string,privateKeyDer:string){
 if(grant.version!==1||grant.device!==device)throw Error('YOUTUBE_GRANT_INVALID');
 const privateKey=crypto.createPrivateKey({key:Buffer.from(privateKeyDer,'base64'),format:'der',type:'pkcs8'});
 const ephemeral=crypto.createPublicKey({key:Buffer.from(grant.ephemeralPublicKey,'base64'),format:'der',type:'spki'});
 const shared=crypto.diffieHellman({privateKey,publicKey:ephemeral});
 const key=Buffer.from(crypto.hkdfSync('sha256',shared,Buffer.alloc(0),GRANT_INFO+device,32));
 const decipher=crypto.createDecipheriv('aes-256-gcm',key,Buffer.from(grant.iv,'base64'));decipher.setAAD(Buffer.from(device));decipher.setAuthTag(Buffer.from(grant.tag,'base64'));
 return Buffer.concat([decipher.update(Buffer.from(grant.data,'base64')),decipher.final()]).toString('utf8');
}

/** Encrypts a value for a GitHub Actions secret (libsodium sealed box with the repository's public key). */
export async function sealForGitHubSecret(value:string,repositoryPublicKey:string){
 await sodium.ready;
 return sodium.to_base64(sodium.crypto_box_seal(Uint8Array.from(Buffer.from(value,"utf8")),sodium.from_base64(repositoryPublicKey,sodium.base64_variants.ORIGINAL)),sodium.base64_variants.ORIGINAL);
}

/** The GitHub Actions job: plain Node.js without packages, so it runs on every hosted runner. */
export const youtubeGrantScript=`// Automatisch von GottesdienstRegie angelegt. Gibt die gemeinsame YouTube-Anmeldung an neue Regie-PCs weiter.
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const key=Buffer.from(process.env.${YOUTUBE_SECRET_NAME}||'','base64');
const root=${JSON.stringify(YOUTUBE_SHARE_ROOT)},vaultFile=path.join(root,'anmeldung.json'),requests=path.join(root,'anfragen'),grants=path.join(root,'freigaben');
if(key.length!==32){console.log('Kein gültiger Schlüssel hinterlegt.');process.exit(0)}
if(!fs.existsSync(vaultFile)){console.log('Keine gemeinsame Anmeldung vorhanden.');process.exit(0)}
const vault=JSON.parse(fs.readFileSync(vaultFile,'utf8'));
let secret;
try{const decipher=crypto.createDecipheriv('aes-256-gcm',key,Buffer.from(vault.iv,'base64'));decipher.setAAD(Buffer.from(${JSON.stringify(VAULT_AAD)}));decipher.setAuthTag(Buffer.from(vault.tag,'base64'));secret=Buffer.concat([decipher.update(Buffer.from(vault.data,'base64')),decipher.final()])}
catch{console.log('Anmeldung passt nicht zum Schlüssel; der anmeldende PC legt beide neu an.');process.exit(0)}
fs.mkdirSync(grants,{recursive:true});
for(const name of fs.existsSync(requests)?fs.readdirSync(requests):[]){
 const file=path.join(requests,name),device=name.replace(/\\.json$/,'');
 try{
  if(!/^[a-z0-9-]{8,64}$/.test(device))throw Error('Ungültiger PC-Name');
  const request=JSON.parse(fs.readFileSync(file,'utf8'));
  if(request.device!==device)throw Error('PC-Name passt nicht');
  const publicKey=crypto.createPublicKey({key:Buffer.from(String(request.publicKey),'base64'),format:'der',type:'spki'});
  if(publicKey.asymmetricKeyType!=='x25519')throw Error('Falscher Schlüsseltyp');
  const ephemeral=crypto.generateKeyPairSync('x25519'),shared=crypto.diffieHellman({privateKey:ephemeral.privateKey,publicKey});
  const grantKey=Buffer.from(crypto.hkdfSync('sha256',shared,Buffer.alloc(0),${JSON.stringify(GRANT_INFO)}+device,32)),iv=crypto.randomBytes(12);
  const cipher=crypto.createCipheriv('aes-256-gcm',grantKey,iv);cipher.setAAD(Buffer.from(device));
  const data=Buffer.concat([cipher.update(secret),cipher.final()]);
  fs.writeFileSync(path.join(grants,device+'.json'),JSON.stringify({version:1,device,vaultUpdatedAt:vault.updatedAt,ephemeralPublicKey:ephemeral.publicKey.export({type:'spki',format:'der'}).toString('base64'),iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),data:data.toString('base64')},null,2)+'\\n');
  console.log('Freigabe erstellt für '+device);
 }catch(error){console.log('Anfrage '+name+' übersprungen: '+error.message)}
 fs.rmSync(file,{force:true});
}
`;

export const youtubeGrantWorkflow=`# Automatisch von GottesdienstRegie angelegt.
name: Regie YouTube-Freigabe
on:
  push:
    paths: ['${YOUTUBE_REQUESTS_DIR}/**']
  workflow_dispatch:
permissions:
  contents: write
concurrency:
  group: regie-youtube-freigabe
  cancel-in-progress: false
jobs:
  freigeben:
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - uses: actions/checkout@v4
      - run: node ${YOUTUBE_GRANT_SCRIPT_PATH}
        env:
          ${YOUTUBE_SECRET_NAME}: \${{ secrets.${YOUTUBE_SECRET_NAME} }}
      - run: |
          git config user.name "GottesdienstRegie"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add -A ${YOUTUBE_SHARE_ROOT}
          if git diff --cached --quiet; then exit 0; fi
          git commit -m "YouTube-Anmeldung für neue Regie-PCs freigegeben"
          for attempt in 1 2 3; do git pull --rebase && git push && exit 0; sleep 3; done
          exit 1
`;

type Fetch=(url:string,init?:RequestInit)=>Promise<Response>;
type Account={exportShared():string|null;importShared(value:string):Promise<void>};
type DeviceState={device:string;publicKey:string;privateKey:string;importedVaultAt?:string};
export type YouTubeShareOptions={token:(owner:string)=>Promise<string|null>;account:Account;stateFile:string;deviceName:string;protect:{available():boolean;encrypt(value:string):Buffer;decrypt(value:Buffer):string};onStatus?:(status:YouTubeShareStatus)=>void;fetcher?:Fetch;repository?:string;intervalMs?:number;now?:()=>Date};

class GitHubError extends Error{constructor(readonly status:number){super(`GITHUB_${status}`)}}

/** Keeps the YouTube sign-in identical on every control PC through the private media repository. */
export class YouTubeShareService{
 private timer?:ReturnType<typeof setInterval>;private running?:Promise<void>;private status:YouTubeShareStatus={state:'missing'};
 constructor(private readonly options:YouTubeShareOptions){}
 private get repository(){return this.options.repository??YOUTUBE_SHARE_REPOSITORY}
 private get fetcher(){return this.options.fetcher??fetch}
 private now(){return (this.options.now?.()??new Date())}
 current(){return {...this.status}}
 private setStatus(next:YouTubeShareStatus){this.status={...next,checkedAt:this.now().toISOString()};this.options.onStatus?.(this.current())}
 private async headers(){const token=await this.options.token(this.repository.split('/')[0]!);if(!token)throw new GitHubError(401);return {accept:'application/vnd.github+json',authorization:`Bearer ${token}`,'user-agent':'GottesdienstRegie','x-github-api-version':'2022-11-28'}}
 private async api(route:string,init:RequestInit={}){
  const response=await this.fetcher(`https://api.github.com/repos/${this.repository}${route}`,{...init,headers:{...await this.headers(),...(init.body?{'content-type':'application/json'}:{})},signal:AbortSignal.timeout(15000)});
  if(response.status===404&&(!init.method||init.method==='GET'))return null;
  if(!response.ok)throw new GitHubError(response.status);
  const text=await response.text();return text?JSON.parse(text) as any:{};
 }
 private async readFile(file:string){const found=await this.api(`/contents/${file}?t=${Date.now()}`);return found?{sha:String(found.sha),text:Buffer.from(String(found.content??''),'base64').toString('utf8')}:null}
 private async writeFile(file:string,text:string,message:string){const existing=await this.readFile(file);if(existing?.text===text)return;await this.api(`/contents/${file}`,{method:'PUT',body:JSON.stringify({message,content:Buffer.from(text).toString('base64'),...(existing?{sha:existing.sha}:{})})})}
 private async deleteFile(file:string,message:string){const existing=await this.readFile(file);if(existing)await this.api(`/contents/${file}`,{method:'DELETE',body:JSON.stringify({message,sha:existing.sha})})}
 private async device():Promise<DeviceState>{
  try{const stored=JSON.parse(this.options.protect.decrypt(await fs.readFile(this.options.stateFile))) as DeviceState;if(stored.device&&stored.publicKey&&stored.privateKey)return stored}catch{/* first start */}
  if(!this.options.protect.available())throw Error('YOUTUBE_SHARE_PROTECTION_UNAVAILABLE');
  const host=this.options.deviceName.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'regie';
  const created={device:`${host}-${crypto.randomBytes(4).toString('hex')}`,...createDeviceKeys()};await this.saveDevice(created);return created;
 }
 private async saveDevice(state:DeviceState){await fs.writeFile(this.options.stateFile,this.options.protect.encrypt(JSON.stringify(state)))}
 private failure(error:unknown){
  const status=error instanceof GitHubError?error.status:0;
  this.setStatus({...this.status,state:status===401?'login-required':status===403||status===404?'no-access':status===0&&error instanceof TypeError?'offline':'error'});
 }
 start(){void this.check();this.timer=setInterval(()=>void this.check(),this.options.intervalMs??120_000);this.timer.unref?.()}
 stop(){if(this.timer)clearInterval(this.timer)}
 /** Serializes all repository work of this PC. */
 private queue(task:()=>Promise<void>){const next=(this.running??Promise.resolve()).then(task,task);this.running=next.catch(()=>{});return next}

 /** Called after a sign-in on this PC: makes it the shared one for all control PCs. */
 publish(){return this.queue(async()=>{
  try{
   const exported=this.options.account.exportShared();if(!exported)return;
   const key=crypto.randomBytes(32),publicKey=await this.api('/actions/secrets/public-key');
   if(!publicKey?.key||!publicKey?.key_id)throw new GitHubError(403);
   await this.api(`/actions/secrets/${YOUTUBE_SECRET_NAME}`,{method:'PUT',body:JSON.stringify({encrypted_value:await sealForGitHubSecret(key.toString('base64'),String(publicKey.key)),key_id:String(publicKey.key_id)})});
   await this.writeFile(YOUTUBE_GRANT_SCRIPT_PATH,youtubeGrantScript,'GottesdienstRegie: YouTube-Freigabe einrichten');
   await this.writeFile(YOUTUBE_WORKFLOW_PATH,youtubeGrantWorkflow,'GottesdienstRegie: YouTube-Freigabe einrichten');
   const updatedAt=this.now().toISOString(),vault=sealVault(exported,key,{updatedAt,updatedBy:this.options.deviceName});key.fill(0);
   await this.writeFile(YOUTUBE_VAULT_PATH,JSON.stringify(vault,null,2)+'\n','GottesdienstRegie: gemeinsame YouTube-Anmeldung aktualisiert');
   const state=await this.device();await this.saveDevice({...state,importedVaultAt:updatedAt});
   this.setStatus({state:'shared',updatedAt,updatedBy:this.options.deviceName});
  }catch(error){this.failure(error);throw error}
 })}

 /** Takes over a shared sign-in that is newer than this PC's, asking GitHub for a hand-over when needed. */
 check(){return this.queue(async()=>{
  try{
   const vaultFile=await this.readFile(YOUTUBE_VAULT_PATH),vault=vaultFile?readVault(JSON.parse(vaultFile.text)):null;
   if(!vault){this.setStatus({state:'missing'});return}
   const meta={updatedAt:vault.updatedAt,updatedBy:vault.updatedBy},local=this.options.account.exportShared(),state=await this.device();
   const requestFile=`${YOUTUBE_REQUESTS_DIR}/${state.device}.json`,grantFile=`${YOUTUBE_GRANTS_DIR}/${state.device}.json`;
   if(local&&signInFingerprint(local)===vault.fingerprint){
    if(state.importedVaultAt!==vault.updatedAt)await this.saveDevice({...state,importedVaultAt:vault.updatedAt});
    this.setStatus({state:'shared',...meta});return;
   }
   // This PC signed in itself after the shared sign-in was stored: its own sign-in stays until it publishes again.
   if(local&&state.importedVaultAt===vault.updatedAt){this.setStatus({state:'shared',...meta});return}
   const grant=await this.readFile(grantFile);
   if(grant){
    const parsed=JSON.parse(grant.text) as YouTubeGrant;
    if(parsed.vaultUpdatedAt===vault.updatedAt){
     await this.options.account.importShared(openGrant(parsed,state.device,state.privateKey));
     await this.saveDevice({...state,importedVaultAt:vault.updatedAt});
     await this.deleteFile(grantFile,'GottesdienstRegie: YouTube-Freigabe übernommen');
     this.setStatus({state:'shared',...meta});return;
    }
   }
   await this.writeFile(requestFile,JSON.stringify({version:1,device:state.device,publicKey:state.publicKey,vaultUpdatedAt:vault.updatedAt},null,2)+'\n',`GottesdienstRegie: YouTube-Anmeldung für ${state.device} anfragen`);
   this.setStatus({state:'waiting',...meta});
  }catch(error){this.failure(error)}
 })}

 /** Removes the shared sign-in; every PC keeps the sign-in it already has. */
 unshare(){return this.queue(async()=>{
  try{await this.deleteFile(YOUTUBE_VAULT_PATH,'GottesdienstRegie: gemeinsame YouTube-Anmeldung entfernt');await this.api(`/actions/secrets/${YOUTUBE_SECRET_NAME}`,{method:'DELETE'}).catch(()=>{});this.setStatus({state:'missing'})}
  catch(error){this.failure(error);throw error}
 })}
}
