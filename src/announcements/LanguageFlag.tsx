import type {ReactElement} from 'react';
/** Small flags for the announcement languages (decorative; the language name stays the label). */
const h3=(a:string,b:string,c:string)=><><rect width="30" height="7" fill={a}/><rect y="7" width="30" height="6" fill={b}/><rect y="13" width="30" height="7" fill={c}/></>;
const v3=(a:string,b:string,c:string)=><><rect width="10" height="20" fill={a}/><rect x="10" width="10" height="20" fill={b}/><rect x="20" width="10" height="20" fill={c}/></>;
const flags:Record<string,ReactElement>={
 de:h3('#000000','#dd0000','#ffce00'),
 en:<><rect width="30" height="20" fill="#012169"/><path d="M0 0l30 20M30 0L0 20" stroke="#fff" strokeWidth="4"/><path d="M0 0l30 20M30 0L0 20" stroke="#c8102e" strokeWidth="1.6"/><path d="M15 0v20M0 10h30" stroke="#fff" strokeWidth="6"/><path d="M15 0v20M0 10h30" stroke="#c8102e" strokeWidth="3.4"/></>,
 nl:h3('#ae1c28','#ffffff','#21468b'),
 da:<><rect width="30" height="20" fill="#c8102e"/><rect x="9" width="4" height="20" fill="#fff"/><rect y="8" width="30" height="4" fill="#fff"/></>,
 es:<><rect width="30" height="20" fill="#aa151b"/><rect y="5" width="30" height="10" fill="#f1bf00"/></>,
 ru:h3('#ffffff','#0039a6','#d52b1e'),
 fr:v3('#002654','#ffffff','#ce1126'),
 tr:<><rect width="30" height="20" fill="#e30a17"/><circle cx="11" cy="10" r="5" fill="#fff"/><circle cx="12.3" cy="10" r="4" fill="#e30a17"/><path d="M17.2 10l-3.3 1.1 2-2.8v3.4l-2-2.8z" fill="#fff"/></>,
 ar:<><rect width="30" height="20" fill="#007a3d"/><rect width="30" height="6.7" fill="#000"/><rect y="6.7" width="30" height="6.6" fill="#fff"/><path d="M0 0l14 10L0 20z" fill="#ce1126"/></>,
 it:v3('#009246','#ffffff','#ce2b37'),
 pl:<><rect width="30" height="10" fill="#ffffff"/><rect y="10" width="30" height="10" fill="#dc143c"/></>,
 uk:<><rect width="30" height="10" fill="#0057b7"/><rect y="10" width="30" height="10" fill="#ffd700"/></>,
 gsw:<><rect width="30" height="20" fill="#da291c"/><rect x="13" y="4" width="4" height="12" fill="#fff"/><rect x="9" y="8" width="12" height="4" fill="#fff"/></>,
};
export function LanguageFlag({code}:{code:string}){const flag=flags[code];if(!flag)return null;return <svg className="announcement-language-flag" viewBox="0 0 30 20" width="20" height="14" aria-hidden="true" focusable="false">{flag}</svg>}
