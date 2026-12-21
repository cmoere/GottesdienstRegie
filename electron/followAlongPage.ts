/** Read-only "Mitlesen" page for visitors' phones (served in the church Wi-Fi). Self-contained, no external assets. */
export const FOLLOW_ALONG_PAGE=`<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="color-scheme" content="light dark"><title>Mitlesen</title>
<style>
:root{--bg:#f6f4ef;--fg:#16202a;--muted:#6b7480;--accent:#2f7f8c;--card:#fff;--size:1.18rem}
@media (prefers-color-scheme:dark){:root{--bg:#0f151b;--fg:#eef2f4;--muted:#9aa6b0;--accent:#6cc3cf;--card:#18222b}}
*{box-sizing:border-box}html,body{margin:0;background:var(--bg);color:var(--fg);font:400 var(--size)/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-text-size-adjust:100%}
header{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:.6rem;padding:calc(.7rem + env(safe-area-inset-top)) 1rem .7rem;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(10px);border-bottom:1px solid color-mix(in srgb,var(--muted) 25%,transparent)}
header b{flex:1;font-size:.95rem;letter-spacing:.02em}header small{color:var(--muted);font-size:.8rem}
header button{border:1px solid color-mix(in srgb,var(--muted) 45%,transparent);background:var(--card);color:var(--fg);border-radius:.6rem;width:2.4rem;height:2.2rem;font:600 .95rem system-ui}
main{max-width:42rem;margin:0 auto;padding:1.2rem 1.1rem 4rem}
.kicker{color:var(--accent);font-size:.78rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin:0 0 .3rem}
h1{font-size:1.45em;line-height:1.2;margin:0 0 1rem}
.text p{margin:0 0 .8rem;white-space:pre-line}
.part{background:var(--card);border-radius:1rem;padding:.9rem 1rem;margin:0 0 .8rem;opacity:.55;transition:opacity .3s,transform .3s;box-shadow:0 1px 3px rgba(0,0,0,.06)}
.part.current{opacity:1;transform:scale(1.01);outline:2px solid var(--accent)}
.part span{display:block;color:var(--accent);font-size:.72rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;margin-bottom:.3rem}
.part p{margin:0;white-space:pre-line}
.source{color:var(--muted);font-size:.85rem;margin-top:1rem}
.idle{text-align:center;color:var(--muted);margin-top:28vh}
.idle b{display:block;color:var(--fg);font-size:1.2em;margin-bottom:.4rem}
.offline{position:fixed;left:50%;bottom:1rem;transform:translateX(-50%);background:#b3261e;color:#fff;border-radius:2rem;padding:.4rem 1rem;font-size:.85rem;display:none}
</style></head><body>
<header><b>Mitlesen</b><small id="status"></small><button id="smaller" aria-label="Schrift kleiner">A−</button><button id="bigger" aria-label="Schrift größer">A+</button></header>
<main id="view" aria-live="polite"><div class="idle"><b>Gleich geht es los</b>Sobald der Gottesdienst läuft, erscheint hier der Text.</div></main>
<div class="offline" id="offline">Verbindung unterbrochen …</div>
<script>
(function(){
 var revision=-1,view=document.getElementById('view'),off=document.getElementById('offline'),size=parseFloat(localStorage.getItem('mitlesen-size')||'1.18');
 function setSize(v){size=Math.max(.95,Math.min(2,v));document.documentElement.style.setProperty('--size',size+'rem');try{localStorage.setItem('mitlesen-size',String(size))}catch(e){}}
 setSize(size);document.getElementById('smaller').onclick=function(){setSize(size-.1)};document.getElementById('bigger').onclick=function(){setSize(size+.1)};
 function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
 function render(s){
  view.textContent='';
  if(!s.onAir){var idle=el('div','idle');idle.appendChild(el('b',null,'Gleich geht es los'));idle.appendChild(document.createTextNode('Sobald der Gottesdienst läuft, erscheint hier der Text.'));view.appendChild(idle);return}
  if(s.itemTitle)view.appendChild(el('p','kicker',s.itemTitle));
  if(s.title&&s.title!==s.itemTitle)view.appendChild(el('h1',null,s.title));
  if(s.parts&&s.parts.length){var current=null;s.parts.forEach(function(part,i){var box=el('section','part'+(i===s.current?' current':''));if(part.label)box.appendChild(el('span',null,part.label));box.appendChild(el('p',null,part.lines.join('\\n')));view.appendChild(box);if(i===s.current)current=box});if(current)current.scrollIntoView({behavior:'smooth',block:'center'})}
  else{var wrap=el('div','text');(s.lines||[]).forEach(function(line){wrap.appendChild(el('p',null,line))});view.appendChild(wrap)}
  if(s.source)view.appendChild(el('p','source',s.source));
 }
 function poll(){
  fetch('/api/state?since='+revision,{cache:'no-store'}).then(function(r){return r.json()}).then(function(s){off.style.display='none';if(!s.unchanged){revision=s.revision;render(s)}}).catch(function(){off.style.display='block'}).then(function(){setTimeout(poll,1500)});
 }
 poll();
})();
</script></body></html>`;
