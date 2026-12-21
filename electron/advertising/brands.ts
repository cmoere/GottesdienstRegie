import {SaxesParser} from 'saxes';
import {DEFAULT_BRAND_CHANNELS} from '../../shared/advertising';
export type BrandVideo={videoId:string;title:string;brand:string;published:string;short:boolean};
/** Reads the public YouTube channel feed (https://www.youtube.com/feeds/videos.xml?channel_id=…): newest uploads. */
export function parseYoutubeFeed(xml:string):BrandVideo[]{
 if(Buffer.byteLength(xml)>2*1024*1024||/<!\s*(DOCTYPE|ENTITY)/i.test(xml))throw Error('Ungültiger YouTube-Feed.');
 const parser=new SaxesParser({xmlns:true}),videos:BrandVideo[]=[],stack:string[]=[];let text='',channel='',entry:BrandVideo|null=null;
 parser.on('doctype',()=>{throw Error('Ungültiger YouTube-Feed.')});
 parser.on('opentag',tag=>{stack.push(tag.local);text='';if(tag.local==='entry')entry={videoId:'',title:'',brand:'',published:'',short:false};
  if(entry&&tag.local==='link'){const href=Object.values(tag.attributes).find(attr=>attr.local==='href')?.value??'';if(href.includes('/shorts/'))entry.short=true}});
 parser.on('text',value=>{text+=value});parser.on('cdata',value=>{text+=value});
 parser.on('closetag',tag=>{const value=text.trim(),parent=stack[stack.length-2];
  if(entry){if(tag.local==='videoId')entry.videoId=value;else if(tag.local==='title'&&parent==='entry')entry.title=value.slice(0,300);else if(tag.local==='name'&&parent==='author')entry.brand=value.slice(0,120);else if(tag.local==='published')entry.published=value;
   if(tag.local==='entry'){if(/^[\w-]{11}$/.test(entry.videoId)&&videos.length<50)videos.push({...entry,brand:entry.brand||channel});entry=null}}
  else if(tag.local==='name'&&parent==='author')channel=value.slice(0,120);
  stack.pop();text='';});
 parser.write(xml).close();return videos;
}
/** Channel id from a channel page (handle → UC…), as in the page's externalId / canonical channel link. */
export function channelIdFromPage(html:string){return html.match(/"externalId":"(UC[\w-]{22})"/)?.[1]??html.match(/youtube\.com\/channel\/(UC[\w-]{22})/)?.[1]??null}
export function knownChannelId(channel:string){if(/^UC[\w-]{22}$/.test(channel))return channel;return DEFAULT_BRAND_CHANNELS.find(entry=>entry.handle.toLowerCase()===channel.toLowerCase())?.id??null}
