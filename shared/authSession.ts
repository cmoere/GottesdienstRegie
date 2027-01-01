export interface ServiceAccess {enabled:boolean;authMode:'sso'|'local';role:'viewer'|'presenter'|'editor'|'admin';teamId?:string;permissions:Record<string,boolean>}
export interface SafeUser {uid:string;email:string;firstname?:string;lastName?:string;phone?:string;role:string;profile?:Record<string,unknown>;settings?:Record<string,unknown>;darkmode?:boolean;verification?:unknown;appAccess:{gottesdienstRegie:ServiceAccess}}
export interface LocalEmergencySession {startedAt:number;grantExpiresAt:number}
export interface LocalEmergencyStatus {available:boolean;expiresAt?:number}
export interface AuthSession {user:SafeUser;permissions:string[];expiresAt:number;localEmergency?:LocalEmergencySession;localAdmin?:true}
export interface TwoFactorChallenge {twoFactorRequired:true;challengeId:string;method:'email'|'sms'|'totp'|string;destination:string;expiresAt:number}
export type LoginResult=AuthSession|TwoFactorChallenge;
