/** Sermon transcription (local Whisper): pure helpers shared by the renderer, main process and worker. */
export const TRANSCRIPT_SAMPLE_RATE=16000;
/** Whisper hears 30 s at a time; chunks end a little earlier, at the quietest moment, so words are rarely cut. */
export const TRANSCRIPT_CHUNK_SECONDS=30;
const SEARCH_SECONDS=4;
/** Longest recording that is transcribed in one go (about three hours). */
export const TRANSCRIPT_MAX_SECONDS=3*60*60;
export type TranscriptSegment={start:number;end:number;text:string};
export type TranscriptProgress={stage:'loading'|'transcribing';done:number;total:number};

/** Averages all channels into one. */
export function mixToMono(channels:Float32Array[]):Float32Array{
 if(channels.length===1)return channels[0];
 const length=Math.min(...channels.map(channel=>channel.length)),out=new Float32Array(length);
 for(const channel of channels)for(let index=0;index<length;index++)out[index]+=channel[index]/channels.length;
 return out;
}

/** Chunk boundaries (sample indices, ascending, last = length): each chunk ≤ 30 s, cut at the quietest 50 ms in the last 4 s. */
export function chunkBoundaries(samples:Float32Array,rate=TRANSCRIPT_SAMPLE_RATE):number[]{
 const max=TRANSCRIPT_CHUNK_SECONDS*rate,search=SEARCH_SECONDS*rate,window=Math.max(1,Math.round(rate/20)),cuts:number[]=[];
 let start=0;
 while(samples.length-start>max){
  const from=start+max-search,to=start+max;let best=to,bestEnergy=Infinity;
  for(let position=from;position+window<=to;position+=window){
   let energy=0;for(let index=position;index<position+window;index++)energy+=samples[index]*samples[index];
   if(energy<bestEnergy){bestEnergy=energy;best=position+Math.floor(window/2)}
  }
  cuts.push(best);start=best;
 }
 cuts.push(samples.length);
 return cuts;
}

/** True when the chunk is practically silent; Whisper tends to invent text for silence, so such chunks are skipped. */
export function isSilent(samples:Float32Array,threshold=0.004){
 if(!samples.length)return true;let sum=0;for(const value of samples)sum+=value*value;
 return Math.sqrt(sum/samples.length)<threshold;
}

const HALLUCINATIONS=/^(?:\[.*\]|\(.*\)|untertitel(?:ung)? (?:im auftrag des zdf|der amara\.org-community|von stephanie geiges).*|vielen dank(?: fürs zuschauen)?\.?|copyright.*|♪+)$/i;
/** Cleans the text of one segment; returns '' for typical Whisper filler (credits, music marks, empty brackets). */
export function cleanSegmentText(text:string){
 const value=text.replace(/\s+/g,' ').trim();
 return HALLUCINATIONS.test(value)?'':value;
}

/** Validates segments coming back from the worker. */
export function readTranscriptSegments(value:unknown):TranscriptSegment[]|null{
 if(!Array.isArray(value)||value.length>20000)return null;
 const segments:TranscriptSegment[]=[];
 for(const entry of value){
  if(!entry||typeof entry!=='object')return null;const {start,end,text}=entry as Record<string,unknown>;
  if(typeof start!=='number'||typeof end!=='number'||typeof text!=='string'||!Number.isFinite(start)||!Number.isFinite(end)||start<0||end<start||text.length>4000)return null;
  segments.push({start,end,text});
 }
 return segments;
}

/** Plain text: segments joined into paragraphs (a new paragraph after a pause of 2 s or more). */
export function transcriptText(segments:TranscriptSegment[]){
 const paragraphs:string[][]=[];let previous=-Infinity;
 for(const segment of segments){const text=segment.text.trim();if(!text)continue;if(!paragraphs.length||segment.start-previous>=2)paragraphs.push([]);paragraphs[paragraphs.length-1].push(text);previous=segment.end}
 return paragraphs.map(words=>words.join(' ')).join('\n\n');
}

const pad=(value:number,length=2)=>String(value).padStart(length,'0');
/** SRT timestamp, e.g. 00:01:02,500. */
export function srtTime(seconds:number){
 const total=Math.max(0,Math.round(seconds*1000)),ms=total%1000,s=Math.floor(total/1000)%60,m=Math.floor(total/60000)%60,h=Math.floor(total/3600000);
 return `${pad(h)}:${pad(m)}:${pad(s)},${pad(ms,3)}`;
}
/** Subtitle file (SRT) for video platforms. */
export function transcriptSrt(segments:TranscriptSegment[]){
 return segments.filter(segment=>segment.text.trim()).map((segment,index)=>`${index+1}\n${srtTime(segment.start)} --> ${srtTime(Math.max(segment.end,segment.start+0.5))}\n${segment.text.trim()}\n`).join('\n');
}
