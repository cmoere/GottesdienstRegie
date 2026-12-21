/** Music streaming services that can be linked from the audio browser. Playback stays in the provider's own app. */
export const musicServices=[
 {id:'spotify',name:'Spotify',hosts:/^open\.spotify\.com$/},
 {id:'applemusic',name:'Apple Music',hosts:/^(music|itunes)\.apple\.com$/},
 {id:'soundcloud',name:'SoundCloud',hosts:/^((www|m|on)\.)?soundcloud\.com$/},
 {id:'deezer',name:'Deezer',hosts:/^((www|link)\.)?deezer\.com$|^deezer\.page\.link$/},
 {id:'youtubemusic',name:'YouTube Music',hosts:/^music\.youtube\.com$/},
 {id:'tidal',name:'Tidal',hosts:/^((www|listen)\.)?tidal\.com$/},
 {id:'amazonmusic',name:'Amazon Music',hosts:/^music\.amazon\.(de|com|at|ch|co\.uk)$/},
 {id:'bandcamp',name:'Bandcamp',hosts:/^([a-z0-9-]+\.)?bandcamp\.com$/},
] as const;
export type MusicServiceId=typeof musicServices[number]['id'];
export type MusicServiceLink={id:string;provider:MusicServiceId;url:string;title:string};
/** Accepts only public HTTPS links of a known service; returns the normalized link. */
export function normalizeMusicServiceUrl(value:unknown):{provider:MusicServiceId;url:string}{
 if(typeof value!=='string'||value.length>2000)throw Error('INVALID_MUSIC_LINK');
 let url:URL;try{url=new URL(value.trim())}catch{throw Error('INVALID_MUSIC_LINK')}
 if(url.protocol!=='https:'||url.username||url.password||url.port)throw Error('INVALID_MUSIC_LINK');
 const host=url.hostname.toLowerCase(),service=musicServices.find(entry=>entry.hosts.test(host));
 if(!service)throw Error('INVALID_MUSIC_LINK');
 url.hash='';return {provider:service.id,url:url.href};
}
export function readMusicServiceLinks(value:unknown):MusicServiceLink[]{
 if(!Array.isArray(value))return [];
 return value.slice(0,200).flatMap(row=>{try{const {provider,url}=normalizeMusicServiceUrl(row?.url);return [{id:String(row.id??url).slice(0,120),provider,url,title:String(row.title??'').trim().slice(0,200)}]}catch{return []}});
}
