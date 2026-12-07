/** Referrer sent for embedded YouTube/Vimeo players: the congregation's website, only where the app itself sends none. */
export const EMBED_REFERRER='https://www.pg-bielefeld.de/';
export function withEmbedReferrer(headers:Record<string,string>){
 const has=Object.keys(headers).some(key=>key.toLowerCase()==='referer'&&headers[key]);
 return has?headers:{...headers,Referer:EMBED_REFERRER};
}
