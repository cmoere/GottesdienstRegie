export interface RadioArtwork{imageUrl:string;album:string}

const normalize=(value:string)=>value.normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu,' ').trim().toLocaleLowerCase();
const escapeQuery=(value:string)=>value.replace(/[+\-&|!(){}[\]^"~*?:\\/]/g,'\\$&');

const RETRY_MS=5*60_000;
/** "Song (feat. X) - Radio Edit [Live]" → "Song"; radio metadata often carries such additions. */
export const simplifyTitle=(value:string)=>value.replace(/\s*[([][^)\]]*(?:feat\.?|ft\.?|edit|mix|remix|version|live|remaster(?:ed)?|radio)[^)\]]*[)\]]/gi,'').replace(/\s+-\s+(?:radio|single|album)?\s*(?:edit|version|mix|remaster(?:ed)?(?:\s\d{4})?)\s*$/i,'').trim()||value.trim();
export const simplifyArtist=(value:string)=>value.split(/\s+(?:feat\.?|ft\.?|featuring|x|&|und|and|vs\.?)\s+|,\s*/i)[0]!.trim()||value.trim();
const sameText=(a:unknown,b:string)=>normalize(simplifyTitle(String(a??'')))===normalize(b);
const sameArtist=(a:unknown,b:string)=>{const left=normalize(String(a??'')),right=normalize(b);return Boolean(left&&right)&&(left===right||left.startsWith(right+' ')||right.startsWith(left+' '))};
export class RadioArtworkService{
  private cache=new Map<string,RadioArtwork|null>();
  private inFlight=new Map<string,Promise<RadioArtwork|null>>();
  private queue:Promise<void>=Promise.resolve();
  private lastRequestAt=0;
  constructor(private fetcher:typeof fetch=fetch,private minimumIntervalMs=1000){}
  private failedAt=new Map<string,number>();
  resolve(title:string,artist:string){
    const cleanTitle=simplifyTitle(title),cleanArtist=simplifyArtist(artist),key=`${normalize(cleanArtist)}|${normalize(cleanTitle)}`;
    if(!normalize(cleanTitle)||!normalize(cleanArtist))return Promise.resolve(null);
    if(this.cache.has(key))return Promise.resolve(this.cache.get(key)??null);
    // A miss or a network problem is retried after a few minutes instead of being remembered forever.
    if(Date.now()-(this.failedAt.get(key)??-Infinity)<RETRY_MS)return Promise.resolve(null);
    const existing=this.inFlight.get(key);if(existing)return existing;
    const task=this.queue.then(()=>this.lookup(cleanTitle,cleanArtist));
    this.queue=task.then(()=>undefined,()=>undefined);
    this.inFlight.set(key,task);
    void task.then(value=>{if(value){this.cache.set(key,value);this.failedAt.delete(key);if(this.cache.size>500)this.cache.delete(this.cache.keys().next().value!)}else this.failedAt.set(key,Date.now())},()=>this.failedAt.set(key,Date.now())).finally(()=>this.inFlight.delete(key));
    return task.catch(()=>null);
  }
  private async lookup(title:string,artist:string):Promise<RadioArtwork|null>{
    const wait=Math.max(0,this.minimumIntervalMs-(Date.now()-this.lastRequestAt));
    if(wait)await new Promise(resolve=>setTimeout(resolve,wait));
    this.lastRequestAt=Date.now();
    // 1. iTunes search finds covers for nearly all chart and radio songs (album artwork, 600 px).
    try{
      const response=await this.fetcher(`https://itunes.apple.com/search?${new URLSearchParams({term:`${artist} ${title}`,media:'music',entity:'song',limit:'10',country:'DE'})}`,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(10000)});
      if(response.ok){
        const data=await response.json() as any,match=(data.results??[]).find((entry:any)=>sameText(entry.trackName,title)&&sameArtist(entry.artistName,artist))??(data.results??[]).find((entry:any)=>sameArtist(entry.artistName,artist)&&normalize(String(entry.trackName??'')).startsWith(normalize(title)));
        const imageUrl=String(match?.artworkUrl100??'').replace(/\/\d+x\d+(bb)?\.(jpg|png)$/i,'/600x600bb.$2');
        if(/^https:\/\//i.test(imageUrl))return{imageUrl,album:String(match.collectionName??'')};
      }
    }catch{/* fall back to MusicBrainz */}
    // 2. MusicBrainz recordings (the song itself, on any release) with the Cover Art Archive.
    const query=`recording:"${escapeQuery(title)}" AND artist:"${escapeQuery(artist)}"`,url=`https://musicbrainz.org/ws/2/recording/?query=${encodeURIComponent(query)}&fmt=json&limit=5`;
    const response=await this.fetcher(url,{headers:{Accept:'application/json','User-Agent':'GottesdienstRegie/67 (cmoere@users.noreply.github.com)'},signal:AbortSignal.timeout(12000)});
    if(!response.ok)return null;
    const data=await response.json() as any;
    const credited=(entry:any)=>(entry['artist-credit']??[]).some((credit:any)=>sameArtist(credit.name??credit.artist?.name,artist));
    let releases=(data.recordings??[]).filter((entry:any)=>sameText(entry.title,title)&&credited(entry)).flatMap((entry:any)=>entry.releases??[]).slice(0,6);
    if(!releases.length){
      // 3. Singles are often catalogued as a release with the song title.
      const releaseQuery=`release:"${escapeQuery(title)}" AND artist:"${escapeQuery(artist)}"`;
      const releaseResponse=await this.fetcher(`https://musicbrainz.org/ws/2/release/?query=${encodeURIComponent(releaseQuery)}&fmt=json&limit=5`,{headers:{Accept:'application/json','User-Agent':'GottesdienstRegie/67 (cmoere@users.noreply.github.com)'},signal:AbortSignal.timeout(12000)});
      if(releaseResponse.ok){const releaseData=await releaseResponse.json() as any;releases=(releaseData.releases??[]).filter((entry:any)=>sameText(entry.title,title)&&credited(entry)).slice(0,6)}
    }
    for(const release of releases){
      const artworkResponse=await this.fetcher(`https://coverartarchive.org/release/${encodeURIComponent(String(release.id))}`,{headers:{Accept:'application/json','User-Agent':'GottesdienstRegie/67 (cmoere@users.noreply.github.com)'},signal:AbortSignal.timeout(12000)});
      if(!artworkResponse.ok)continue;
      const artwork=await artworkResponse.json() as any,image=(artwork.images??[]).find((entry:any)=>entry.front===true&&entry.approved!==false);let imageUrl=String(image?.thumbnails?.['500']??image?.thumbnails?.['250']??'');
      imageUrl=imageUrl.replace(/^http:\/\/coverartarchive\.org\//i,'https://coverartarchive.org/');
      if(/^https:\/\//i.test(imageUrl))return{imageUrl,album:String(release.title??'')};
    }
    return null;
  }
}
