import type {AnnouncementPlacement, AnnouncementPriority, AnnouncementCategory} from '../loopData';
import {announcementRuns,announcementRunsText} from '../announcementRichText';
import {selectEnglishSpeechText,selectSpeechText,speechPlainText} from '../announcements/textSelection';
import type {SpokenAnnouncement} from '../announcements/types';

export type RawAnnouncement={messageId:string;[key:string]:unknown};
export interface PublicAnnouncement {
  id:string; title:string; text:string; category:AnnouncementCategory; priority:AnnouncementPriority;
  validFrom?:string; validUntil?:string; durationMs:number; qrCode:boolean; qrReference?:string;
}
export interface PublicBannerAnnouncement {id:string;text:string;priority:AnnouncementPriority;validFrom?:string;validUntil?:string}

const truthy=(value:unknown)=>value===true||value===1||['true','1','ja','yes','on','öffentlich','oeffentlich','public'].includes(String(value??'').trim().toLowerCase());
const clean=(value:unknown)=>String(value??'').replace(/<\s*(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\/\s*\1\s*>/gi,'').replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi,'').replace(/javascript\s*:/gi,'').trim();
const date=(value:unknown)=>{if(!value||String(value).trim().toLowerCase()==='bis auf weiteres')return undefined;const result=new Date(String(value));return Number.isNaN(result.getTime())?undefined:result;};
const publicStatus=(value:unknown)=>['öffentlich','oeffentlich','public','published','aktiv','active','freigegeben','released'].includes(String(value??'').trim().toLowerCase());
const priorities=new Set(['urgent','important','normal']);
const categories=new Set(['general','event','traffic','service','community','info','technical','internal']);

export class AnnouncementService {
  getSpoken(records:RawAnnouncement[],now:Date):SpokenAnnouncement[]{
    const rank={urgent:0,important:1,normal:2};
    return records.flatMap(raw=>{
      const targets=raw.durchsageTargets;
      const hall=targets&&typeof targets==='object'&&!Array.isArray(targets)
        ?(targets as Record<string,unknown>).saalscreen:undefined;
      if(!this.isPublicAndCurrent(raw,now)||!truthy(raw.showDurchsage)
        ||!(truthy(raw.durchsageSaalscreen)||truthy(hall)))return [];
      const selected=selectSpeechText(raw);
      if('reason'in selected)return [];
      const priority=typeof raw.priority==='string'&&priorities.has(raw.priority)
        ?raw.priority as AnnouncementPriority:'normal';
      const englishText=selectEnglishSpeechText(raw);
      return [{id:raw.messageId,title:speechPlainText(raw.titel),text:selected.text,...(englishText?{englishText}:{}),
        revision:JSON.stringify([raw.messageId,selected.text,englishText??'']),priority}];
    }).sort((a,b)=>rank[a.priority]-rank[b.priority]||(a.id<b.id?-1:a.id>b.id?1:0));
  }
  /** Manual special announcements: every public, current message that is released for any announcement target
   *  (not only the hall screen); the text falls back to the plain title and message when no announcement text exists. */
  getSpecialSpoken(records:RawAnnouncement[],now:Date):SpokenAnnouncement[]{
    const rank={urgent:0,important:1,normal:2},hall=new Set(this.getSpoken(records,now).map(row=>row.id));
    const regular=this.getSpoken(records,now);
    const extra=records.flatMap(raw=>{
      if(hall.has(raw.messageId)||!this.isPublicAndCurrent(raw,now))return [];
      const targets=raw.durchsageTargets,anyTarget=targets&&typeof targets==='object'&&!Array.isArray(targets)&&Object.values(targets as Record<string,unknown>).some(truthy);
      if(!truthy(raw.showDurchsage)&&!anyTarget)return [];
      const selected=selectSpeechText(raw),title=speechPlainText(raw.titel),body=speechPlainText(raw.textMeldung)||speechPlainText(raw.beschreibung);
      const text='text'in selected?selected.text:[title.replace(/[:：.]\s*$/u,''),body].filter(Boolean).join('. ');
      if(!text||[...text].length>10_000)return [];
      const priority=typeof raw.priority==='string'&&priorities.has(raw.priority)?raw.priority as AnnouncementPriority:'normal';
      const englishText=selectEnglishSpeechText(raw);
      return [{id:raw.messageId,title,text,...(englishText?{englishText}:{}),revision:JSON.stringify([raw.messageId,text,englishText??'']),priority}];
    });
    return [...regular,...extra].sort((a,b)=>rank[a.priority]-rank[b.priority]||(a.id<b.id?-1:a.id>b.id?1:0));
  }
  private readonly bannerTextCache=new WeakMap<RawAnnouncement,{values:unknown[];text:string|undefined}>();
  private bannerText(raw:RawAnnouncement):string|undefined{
    const values=[raw.textBanner,raw.textLaufbanner,raw.textMeldung,raw.beschreibung,raw.titel,raw.bannerTextMode,raw.textBannerManual],cached=this.bannerTextCache.get(raw);
    if(cached&&values.every((value,index)=>value===cached.values[index]))return cached.text;
    let text:string|undefined;
    const plain=(value:unknown)=>typeof value==='string'?announcementRunsText(announcementRuns(value)).replace(/\s+/g,' ').trim():'';
    for(const value of values.slice(0,2)){const candidate=plain(value);if(candidate){text=candidate;break}}
    const legacyCombined=!raw.bannerTextMode&&typeof raw.textBanner==='string'&&typeof raw.titel==='string'&&raw.textBanner.startsWith(raw.titel.trim()+'\n');
    if(text&&(raw.bannerTextMode==='title_description'||legacyCombined)&&!plain(raw.textBannerManual)){
      // The administrator materializes this mode as "title\nbody".
      // Preserve the selected body, replacing only the boundary after the title.
      const title=plain(raw.titel).replace(/[:：]\s*$/u,'');
      if(title&&(text.startsWith(title+' ')||text.startsWith(title+':')||text.startsWith(title+'：'))){
        const body=text.slice(title.length).replace(/^[:：]?\s*/u,'');
        text=body?title+': '+body:title;
      }
    }
    if(!text){const title=plain(raw.titel),body=raw.bannerTextMode==='title'?'':plain(raw.textMeldung)||plain(raw.beschreibung);text=title&&body&&title!==body?title.replace(/[:：]\s*$/u,'')+': '+body:title||body||undefined;}
    this.bannerTextCache.set(raw,{values,text});return text;
  }
  private isPublicAndCurrent(raw:RawAnnouncement,now:Date):boolean{
    if(!raw.messageId||truthy(raw.trash)||!publicStatus(raw.status))return false;
    const config=raw.gottesdienstRegie as {enabled?:unknown}|undefined;
    if(config?.enabled!==undefined&&!truthy(config.enabled))return false;
    const from=date(truthy(raw.saalscreenUseShowFrom)&&raw.showFrom?raw.showFrom:raw.giltAb),until=date(raw.giltBis);
    return !((from&&until&&from>until)||(from&&now<from)||(until&&now>until));
  }
  getBanners(records:RawAnnouncement[],now:Date):PublicBannerAnnouncement[]{
    const rank={urgent:0,important:1,normal:2};
    return records.filter(raw=>truthy(raw.showMeldungBanner)&&this.isPublicAndCurrent(raw,now)).flatMap(raw=>{
      const text=this.bannerText(raw);
      if(!text)return [];
      const priority=String(raw.priority??'normal') as AnnouncementPriority;
      return [{id:raw.messageId,text,priority:priorities.has(priority)?priority:'normal' as AnnouncementPriority,validFrom:date(truthy(raw.saalscreenUseShowFrom)&&raw.showFrom?raw.showFrom:raw.giltAb)?.toISOString(),validUntil:date(raw.giltBis)?.toISOString()}];
    }).sort((a,b)=>rank[a.priority]-rank[b.priority]||(a.id<b.id?-1:a.id>b.id?1:0));
  }
  /** Two message lines: bannerExtraLine:true goes only into the extra line above the regular banner, in the order
   *  of bannerExtraLineQueuedAt (new ones at the end); everything else stays in the regular line. */
  getBannerLines(records:RawAnnouncement[],now:Date):{regular:PublicBannerAnnouncement[];extra:PublicBannerAnnouncement[]}{
    const all=this.getBanners(records,now),byId=new Map(records.map(raw=>[raw.messageId,raw]));
    const queuedAt=(raw:RawAnnouncement|undefined)=>{const value=raw?.bannerExtraLineQueuedAt;const time=typeof value==='number'?value:Date.parse(String(value??''));return Number.isFinite(time)?time:Number.MAX_SAFE_INTEGER};
    const isExtra=(item:PublicBannerAnnouncement)=>truthy(byId.get(item.id)?.bannerExtraLine);
    const extra=all.filter(isExtra).map((item,index)=>({item,index})).sort((a,b)=>queuedAt(byId.get(a.item.id))-queuedAt(byId.get(b.item.id))||a.index-b.index).map(entry=>entry.item);
    return{regular:all.filter(item=>!isExtra(item)),extra};
  }
  getForPlacement(records:RawAnnouncement[],now=new Date(),placement:AnnouncementPlacement):PublicAnnouncement[]{
    return records.filter(raw=>this.isEligible(raw,now,placement)).map(raw=>this.toPublic(raw)).sort((a,b)=>{
      const rank={urgent:0,important:1,normal:2}; return rank[a.priority]-rank[b.priority]||a.title.localeCompare(b.title,'de');
    });
  }

  /** Messages that may be shown as one fixed announcement slide inside the service: every public, current
   *  hall-screen message, independent of the pre/post loop targets. */
  getForService(records:RawAnnouncement[],now=new Date()):PublicAnnouncement[]{
    return records.filter(raw=>this.isPublicAndCurrent(raw,now)&&truthy(raw.messageScreen)&&Boolean(clean(raw.titel)||clean(raw.textMeldung)||clean(raw.beschreibung))).map(raw=>this.toPublic(raw)).sort((a,b)=>a.title.localeCompare(b.title,'de'));
  }

  isEligible(raw:RawAnnouncement,now:Date,placement:AnnouncementPlacement):boolean{
    if(!this.isPublicAndCurrent(raw,now)||!truthy(raw.messageScreen))return false;
    const config=raw.gottesdienstRegie as {enabled?:unknown;loopTargets?:Record<string,unknown>}|undefined;
    if(config?.loopTargets!==undefined&&!truthy(config.loopTargets?.[placement]))return false;
    return Boolean(clean(raw.titel)||clean(raw.textMeldung)||clean(raw.beschreibung));
  }

  toPublic(raw:RawAnnouncement):PublicAnnouncement{
    const title=clean(raw.titel),text=clean(raw.textMeldung)||clean(raw.beschreibung);
    const priority=String(raw.priority??'normal') as AnnouncementPriority;
    const category=String(raw.kategorie??raw.category??'general') as AnnouncementCategory;
    const explicit=Number(raw.displayDurationMs),calculated=Math.min(Math.max((title.length+text.replace(/<[^>]*>/g,'').length)*80+4_000,12_000),180_000);
    const qrCode=truthy(raw.qrCode);
    return {id:raw.messageId,title,text,priority:priorities.has(priority)?priority:'normal',category:categories.has(category)?category:'general',validFrom:String(raw.giltAb??'')||undefined,validUntil:String(raw.giltBis??'')||undefined,durationMs:Number.isFinite(explicit)&&explicit>0?explicit:calculated,qrCode,qrReference:qrCode?`https://pgbielefeld.neocities.org/meldungen#${encodeURIComponent(raw.messageId)}`:undefined};
  }
}
