import type {ServiceItem,SlideElement} from '../store';
export const socialPlatforms=[{id:'instagram',name:'Instagram'},{id:'facebook',name:'Facebook'},{id:'youtube',name:'YouTube'},{id:'tiktok',name:'TikTok'},{id:'whatsapp',name:'WhatsApp'},{id:'telegram',name:'Telegram'},{id:'website',name:'Webseite'}] as const;
export type SocialPlatform=typeof socialPlatforms[number]['id'];
export type SocialLink={id:string;platform:SocialPlatform;url:string;label:string};
export function publicSocialUrl(value:string):string{try{const u=new URL(value.trim());return u.protocol==='https:'&&!u.username&&!u.password&&u.href.length<=1000?u.href:''}catch{return ''}}
export function socialLinks(properties:Record<string,unknown>):SocialLink[]{
 try{const rows=JSON.parse(String(properties.socialLinks??'[]'));if(!Array.isArray(rows))return [];return rows.slice(0,12).flatMap((row,index)=>row&&typeof row==='object'?[{id:String(row.id??index),platform:socialPlatforms.some(p=>p.id===row.platform)?row.platform:'website',url:String(row.url??'').slice(0,1000),label:String(row.label??'').slice(0,80)} as SocialLink]:[])}catch{return []}
}
export function visibleSocialLinks(properties:Record<string,unknown>):SocialLink[]{return socialLinks(properties).flatMap(row=>{const url=publicSocialUrl(row.url);return url?[{...row,url}]:[]})}
export function socialLabel(row:SocialLink):string{if(row.label.trim())return row.label.trim();try{const u=new URL(row.url);const label=u.pathname.replace(/^\/+|\/+$/g,'')||u.hostname;return label.length<=80?label:u.hostname.length<=80?u.hostname:''}catch{return ''}}
/** Metadata is the persisted source; all slide copies receive the same safe renderer settings. */
export function synchronizeSocialItem(item:ServiceItem):ServiceItem{
 if(item.type!=='socialNetworks')return item;
 const metadata={...item.metadata,socialHeading:String(item.metadata.socialHeading==='Folgen Sie uns'?'Folge uns':item.metadata.socialHeading??'Folge uns').slice(0,120),socialShowIcons:item.metadata.socialShowIcons!==false,socialLinks:JSON.stringify(socialLinks(item.metadata))};
 return{...item,metadata,slides:item.slides.map(slide=>{const core=slide.elements.find(e=>e.type==='loop'&&e.properties.loopType==='socialNetworks'),element:SlideElement=core?{...core,properties:{...core.properties,...metadata,loopType:'socialNetworks',systemLayer:true}}:{id:slide.id+'-social',type:'loop',name:'Soziale Netzwerke',x:0,y:0,width:1920,height:1080,rotation:0,opacity:1,visible:true,locked:true,zIndex:0,properties:{...metadata,loopType:'socialNetworks',systemLayer:true}};return{...slide,body:'',elements:[element,...slide.elements.filter(e=>e.id!==core?.id&&!(!core&&e===slide.elements[0]&&e.type==='text'&&!String(e.properties.text??'').trim())&&!(e.type==='loop'&&e.properties.loopType==='socialNetworks'))]}})};
}
