import React,{useState} from 'react';import {createRoot} from 'react-dom/client';
import '../../src/cera-pro.css';
import {LocalEmergencyEntry,LocalEmergencyBanner} from '../../src/localEmergency/LocalEmergencyControls';
import {usePreferences} from '../../src/preferences';import type {AuthSession} from '../../src/auth';
import {Login} from '../../src/App';import {PlatformProvider} from '../../src/platform/PlatformContext';import {createWebServices} from '../../src/platform/web/createWebServices';
import './local-emergency-production.css';
usePreferences.setState({language:'de',germanRegion:null,showLoginBackgrounds:false});document.documentElement.dataset.theme='dark';
const auth={localStatus:async()=>({available:true,expiresAt:Date.now()+7*86400_000}),startLocal:async()=>({user:{uid:'local-emergency'},permissions:['presentationView','presentationLive','presentationEdit'],expiresAt:Date.now()+4*3600_000,localEmergency:{startedAt:Date.now(),grantExpiresAt:Date.now()+7*86400_000}} as AuthSession)};
function Demo(){const[session,setSession]=useState<AuthSession|null>(null),[saved,setSaved]=useState(0),[stopped,setStopped]=useState(false);
 if(!session)return <main style={{maxWidth:460,padding:24,margin:'60px auto',background:'var(--panel)'}}><h1>GottesdienstRegie</h1><p>Lokaler Zugang auf einem zuvor freigeschalteten Regie-PC</p><LocalEmergencyEntry auth={auth} accepted onEntered={setSession}/></main>;
 return <main className="app production-app local-emergency-mode" style={{gridTemplateRows:'32px 48px minmax(0,1fr) 120px 26px'}}><header className="menubar">GottesdienstRegie</header><nav className="toolbar">Einzelvorschau</nav><div id="preview" style={{margin:16,background:'linear-gradient(130deg,#263a4b,#608f9a)',display:'grid',placeItems:'center',fontSize:32,color:'white'}}>Lokale Präsentation</div><div>Lokale Ablaufsteuerung</div><footer>Gespeichert: <output>{saved}</output> · Ausgabe: <span>{stopped?'beendet':'aktiv'}</span></footer><LocalEmergencyBanner session={session} onSave={()=>setSaved(n=>n+1)} onStop={()=>setStopped(true)} onLeave={()=>setSession(null)}/></main>;
}
function LoginDemo(){const[session,setSession]=useState<AuthSession|null>(null);localStorage.setItem('gottesdienstregie.terms-accepted','1');
 const services={...createWebServices(),auth:{...createWebServices().auth,...auth,login:async()=>({twoFactorRequired:true as const,challengeId:'fixture',method:'email',destination:'test@example.invalid',expiresAt:Date.now()+300000})}};
 window.desktop={auth:{connection:async()=>false}} as any;
 return session?<div id="entered-local">{session.user.uid}</div>:<PlatformProvider services={services}><Login device={{id:'fixture',name:'Regie-PC',type:'shared',organizationName:'Testgemeinde'} as any} authenticated={setSession}/></PlatformProvider>;
}createRoot(document.getElementById('root')!).render(new URLSearchParams(location.search).has('login')?<LoginDemo/>:<Demo/>);
