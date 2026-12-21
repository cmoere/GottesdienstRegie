import {createBoundedFetcher} from './externalLoop/http';
/** Finds a song in the Apple Music catalogue (free iTunes Search API, no key). Shazam's song pages use the same
 *  catalogue ids, so a hit means Shazam knows the song; without a hit no QR code is shown. */
export type ShazamLink={url:string;trackId:number};
const normalize=(value:string)=>value.toLocaleLowerCase('de').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/\(.*?\)|\[.*?\]|feat\..*$/g,'').replace(/[^a-z0-9]+/g,' ').trim();
/** Shazam song pages use the Apple Music track id (checked: shazam.com/song/1488408568/blinding-lights is iTunes id 1488408568). The slug lets the page render without JavaScript. */
export function shazamSlug(title:string){return title.toLocaleLowerCase('de').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'song'}
export function bestShazamMatch(results:unknown,title:string,artist:string):ShazamLink|null{
 const list=results&&typeof results==='object'&&Array.isArray((results as {results?:unknown}).results)?(results as {results:Record<string,unknown>[]}).results:[];
 const wantTitle=normalize(title),wantArtist=normalize(artist);
 for(const row of list){
  if(row.wrapperType!=='track'||row.kind!=='song'||!Number.isSafeInteger(row.trackId))continue;
  const gotTitle=normalize(String(row.trackName??'')),gotArtist=normalize(String(row.artistName??''));
  const titleOk=Boolean(gotTitle)&&(gotTitle===wantTitle||gotTitle.startsWith(wantTitle)||wantTitle.startsWith(gotTitle));
  const artistOk=!wantArtist||Boolean(gotArtist)&&(gotArtist.includes(wantArtist)||wantArtist.includes(gotArtist));
  if(titleOk&&artistOk)return{trackId:row.trackId as number,url:`https://www.shazam.com/song/${row.trackId}/${shazamSlug(String(row.trackName??title))}`};
 }
 return null;
}
export class ShazamLookup{
 private cache=new Map<string,{at:number;value:ShazamLink|null}>();
 constructor(private fetchText:(url:string,signal:AbortSignal)=>Promise<string>=createBoundedFetcher(),private now=()=>Date.now()){}
 async find(title:unknown,artist:unknown):Promise<ShazamLink|null>{
  if(typeof title!=='string'||!title.trim()||title.length>300||(artist!==undefined&&typeof artist!=='string')||String(artist??'').length>300)return null;
  const key=normalize(title)+'\u0000'+normalize(String(artist??'')),cached=this.cache.get(key);
  if(cached&&this.now()-cached.at<(cached.value?86400000:3600000))return cached.value;
  try{
   const term=encodeURIComponent(`${artist??''} ${title}`.trim());
   const text=await this.fetchText(`https://itunes.apple.com/search?term=${term}&entity=song&limit=10&country=DE`,AbortSignal.timeout(8000));
   const value=bestShazamMatch(JSON.parse(text),title,String(artist??''));
   this.cache.set(key,{at:this.now(),value});if(this.cache.size>500)this.cache.delete(this.cache.keys().next().value!);
   return value;
  }catch{return null}
 }
}
