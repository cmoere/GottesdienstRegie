/** YouTube and Vimeo links (watch, short, embed, shorts) as their player address for a web element; null for any other link. */
export function webVideoEmbed(link:string):{provider:'youtube'|'vimeo';src:string}|null{
 const raw=link.trim();
 const youtube=raw.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/))([\w-]{6,})/)?.[1];
 if(youtube)return{provider:'youtube',src:`https://www.youtube-nocookie.com/embed/${youtube}?autoplay=1&controls=0&rel=0&playsinline=1`};
 const vimeo=raw.match(/vimeo\.com\/(?:video\/|channels\/[\w-]+\/)?(\d+)/)?.[1];
 if(vimeo)return{provider:'vimeo',src:`https://player.vimeo.com/video/${vimeo}?autoplay=1&controls=0`};
 return null;
}
/** What the operator typed when adding a video: "Datei", a link, or the old keyword answers. */
export function readVideoSource(answer:string):{kind:'file'}|{kind:'link';url:string}|{kind:'ask'}{
 const text=answer.trim();if(/^datei$/i.test(text))return{kind:'file'};
 if(/^https?:\/\//i.test(text)||/^(www\.)?(youtube\.com|youtu\.be|vimeo\.com)\//i.test(text))return{kind:'link',url:/^https?:\/\//i.test(text)?text:'https://'+text};
 return{kind:'ask'};
}
