import crypto from 'node:crypto';
/** Passphrase-protected sealing (scrypt + AES-256-GCM) for a sign-in that is shared between the control PCs. */
export type SealedSecret={v:1;salt:string;iv:string;tag:string;data:string};
const key=(passphrase:string,salt:Buffer)=>crypto.scryptSync(passphrase.normalize('NFC'),salt,32,{N:1<<15,r:8,p:1,maxmem:64*1024*1024});
export function sealSecret(value:string,passphrase:string):SealedSecret{
 if(passphrase.length<8)throw Error('SHARE_PASSPHRASE_TOO_SHORT');
 const salt=crypto.randomBytes(16),iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',key(passphrase,salt),iv),data=Buffer.concat([cipher.update(value,'utf8'),cipher.final()]);
 return {v:1,salt:salt.toString('base64'),iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),data:data.toString('base64')};
}
export function isSealedSecret(value:unknown):value is SealedSecret{const entry=value as Record<string,unknown>|null;return Boolean(entry&&entry.v===1&&['salt','iv','tag','data'].every(name=>typeof entry[name]==='string'))}
export function openSecret(sealed:SealedSecret,passphrase:string):string{
 try{const decipher=crypto.createDecipheriv('aes-256-gcm',key(passphrase,Buffer.from(sealed.salt,'base64')),Buffer.from(sealed.iv,'base64'));decipher.setAuthTag(Buffer.from(sealed.tag,'base64'));return Buffer.concat([decipher.update(Buffer.from(sealed.data,'base64')),decipher.final()]).toString('utf8')}
 catch{throw Error('SHARE_PASSPHRASE_WRONG')}
}
