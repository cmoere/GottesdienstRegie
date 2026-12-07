import path from 'node:path';
import JSZip from 'jszip';
import {A,P,R,children,descendants,relations,resolvePart,xmlTree,type Relation,type Xml} from './PowerPointImport';

/** Element of the editable copy on the 1920×1080 canvas, without id (the repository assigns ids). */
export type LayoutElement={type:'text'|'image'|'shape'|'video'|'audio';name:string;x:number;y:number;width:number;height:number;rotation:number;opacity:number;locked:false;visible:true;zIndex:number;properties:Record<string,string|number|boolean>;
 /** PowerPoint shape ids of the element and its groups, only used to resolve click builds; removed before saving. */
 shapeIds?:string[]};
/** A click build of the original: the shape appears ('in') or disappears ('out') at the given click (0 = when the slide starts). */
export type SlideBuild={shapeId:string;click:number;kind:'in'|'out';effect?:EntranceEffect;durationMs?:number;delayMs?:number};
export type EntranceEffect='appear'|'fade'|'fly-left'|'fly-right'|'fly-top'|'fly-bottom'|'float-up'|'zoom'|'wipe-left'|'wipe-right'|'wipe-top'|'wipe-bottom'|'split';
/** PowerPoint entrance preset → effect of the editable copy. Unknown presets fade in. */
export function entranceEffect(presetId:string|undefined,subtype:string|undefined):EntranceEffect{
 const dir=Number(subtype);const side=(prefix:'fly'|'wipe'):EntranceEffect=>(dir&8?`${prefix}-left`:dir&2?`${prefix}-right`:dir&1?`${prefix}-top`:`${prefix}-bottom`) as EntranceEffect;
 switch(presetId){case '1':return 'appear';case '2':case '3':case '26':case '52':return side('fly');case '22':return side('wipe');case '16':return 'split';case '42':case '47':return 'float-up';case '23':case '31':case '53':case '55':return 'zoom';default:return 'fade'}
}
export type SlideLayout={background:string;backgroundImage?:string;elements:LayoutElement[];builds?:SlideBuild[]};
export type ImageTranscoder=(bytes:Buffer,mime:string)=>Promise<{bytes:Buffer;mime:string}|null>;
/** Font embedded in the presentation, usable for display (installable, editable or preview & print licence). */
export type EmbeddedFont={family:string;bold:boolean;italic:boolean;data:string};
/** Video or audio embedded in the presentation; elements refer to it with src `pptx-media:<key>` until the app stores it. */
export type EmbeddedMedia={key:string;name:string;extension:string;kind:'video'|'audio';data:Buffer};
export type PowerPointLayouts={slides:SlideLayout[];warnings:string[];fonts?:EmbeddedFont[];media?:EmbeddedMedia[]};

export const LAYOUT_WARNINGS={
 images:'Einige Bilder liegen in einem Format vor, das nicht angezeigt werden kann, oder sind zu groß; sie wurden ausgelassen.',
 frames:'Einige Diagramme, SmartArt-Grafiken oder eingebettete Objekte konnten nicht nachgebaut werden und fehlen in der bearbeitbaren Kopie.',
 builds:'Klick-Animationen wurden als einzelne Folienschritte übernommen.',
 standalone:'Bei einigen Folien konnten Layout oder Master nicht gelesen werden; sie wurden ohne deren Vorgaben übernommen.',
 media:'Verknüpfte oder nicht abspielbare Videos und Audios konnten nicht übernommen werden.',
 fonts:'Einige eingebettete Schriften sind komprimiert oder dürfen nicht weitergegeben werden; dafür wird eine Ersatzschrift angezeigt.',
} as const;

const W=1920,H=1080,IMAGE_LIMIT=16*1024*1024,IMAGE_SOURCE_LIMIT=64*1024*1024,IMAGE_TOTAL=128*1024*1024,XML_LIMIT=32*1024*1024,TRANSCODE_FROM=4*1024*1024;
const IMAGE_TYPES:Record<string,string>={'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.bmp':'image/bmp','.webp':'image/webp','.svg':'image/svg+xml','.emf':'image/emf','.wmf':'image/wmf','.tif':'image/tiff','.tiff':'image/tiff'};
/** Shown by the renderer (EMF/WMF are drawn there as SVG); other formats such as TIFF need the transcoder of the app. */
const DIRECT=new Set(['image/png','image/jpeg','image/gif','image/bmp','image/webp','image/svg+xml','image/emf','image/wmf']);
const SHAPES:Record<string,string>={rect:'rectangle',roundRect:'rounded',ellipse:'ellipse',triangle:'triangle',diamond:'diamond',pentagon:'pentagon',hexagon:'hexagon',octagon:'octagon',star5:'star',rightArrow:'arrow',chevron:'chevron',parallelogram:'parallelogram',trapezoid:'trapezoid',heart:'heart',cloud:'cloud',wedgeRectCallout:'speech',plus:'cross',lightningBolt:'lightning'};
const TEXT_STYLE:Record<string,string>={title:'titleStyle',ctrTitle:'titleStyle',body:'bodyStyle',subTitle:'bodyStyle',obj:'bodyStyle'};

/** SmartArt drawings (dsp) use the same shape structure as slides, in their own namespace. */
const DSP='http://schemas.microsoft.com/office/drawing/2008/diagram',C='http://schemas.openxmlformats.org/drawingml/2006/chart';
const same=(uri:string,wanted:string)=>uri===wanted||(wanted===P&&uri===DSP);
const child=(node:Xml|undefined,name:string,uri=A)=>node?children(node).find(n=>n.name===name&&same(n.uri,uri)):undefined;
const kids=(node:Xml|undefined,name:string,uri=A)=>node?children(node).filter(n=>n.name===name&&same(n.uri,uri)):[];
const num=(value:string|undefined)=>{const n=Number(value);return value!==undefined&&Number.isFinite(n)?n:undefined};
const round=(n:number)=>Math.round(n*10)/10;
const parts0=(paragraphs:Xml[])=>paragraphs.flatMap(p=>children(p).filter(n=>n.name==='r'||n.name==='fld')).find(r=>descendants(r,'t',A).some(t=>t.text.trim()));
const roman=(n:number)=>[[1000,'m'],[900,'cm'],[500,'d'],[400,'cd'],[100,'c'],[90,'xc'],[50,'l'],[40,'xl'],[10,'x'],[9,'ix'],[5,'v'],[4,'iv'],[1,'i']].reduce((out,[v,s])=>{while(n>=(v as number)){out+=s;n-=v as number}return out},'');
const alpha=(n:number)=>{let out='';while(n>0){n--;out=String.fromCharCode(97+n%26)+out;n=Math.floor(n/26)}return out};
/** Number of an automatically numbered paragraph in the PowerPoint style (1. / a) / IV. …). */
export function autoNumber(type:string,n:number){
 const value=type.startsWith('roman')?roman(n):type.startsWith('alpha')?alpha(n):String(n),cased=/Uc/.test(type)?value.toUpperCase():value;
 return type.endsWith('ParenBoth')?`(${cased})`:type.endsWith('ParenR')?`${cased})`:type.endsWith('Plain')?cased:`${cased}.`;
}
const SVG_BLIP='http://schemas.microsoft.com/office/drawing/2016/SVG/main';
/** Office icons store an SVG next to their PNG fallback; the SVG stays sharp and keeps its colours at any size. */
const blipId=(blip:Xml|undefined)=>blip?(descendants(blip,'svgBlip',SVG_BLIP)[0]?.attrs[`{${R}}embed`]??blip.attrs[`{${R}}embed`]):undefined;

type Part={part:string;tree:Xml;rels:Relation[]};
type Theme={colors:Record<string,string>;major:string;minor:string;fills:Xml[];backgrounds:Xml[]};
type Box={x:number;y:number;cx:number;cy:number;rot:number;flipH:boolean;flipV:boolean};
type Fill={color:string;alpha?:number;gradient?:{end:string;angle:number};image?:Xml};
type Group={off:{x:number;y:number};scale:{x:number;y:number};ids?:string[]};

function hexToRgb(hex:string){const n=parseInt(hex,16);return[(n>>16)&255,(n>>8)&255,n&255]}
function rgbToHex([r,g,b]:number[]){return '#'+[r,g,b].map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('')}
function rgbToHsl([r,g,b]:number[]){r/=255;g/=255;b/=255;const max=Math.max(r,g,b),min=Math.min(r,g,b),l=(max+min)/2;if(max===min)return[0,0,l];const d=max-min,s=l>0.5?d/(2-max-min):d/(max+min);const h=max===r?(g-b)/d+(g<b?6:0):max===g?(b-r)/d+2:(r-g)/d+4;return[h/6,s,l]}
function hslToRgb([h,s,l]:number[]){if(!s)return[l*255,l*255,l*255];const q=l<0.5?l*(1+s):l+s-l*s,p=2*l-q,f=(t:number)=>{t=(t+1)%1;return t<1/6?p+(q-p)*6*t:t<1/2?q:t<2/3?p+(q-p)*(2/3-t)*6:p};return[f(h+1/3)*255,f(h)*255,f(h-1/3)*255]}

class Converter{
 private images=new Map<string,string|null>();slideNumber=0;readonly media=new Map<string,EmbeddedMedia>();private autoplay=new Set<string>();private mediaTotal=0;private imageTotal=0;readonly warnings=new Set<string>();
 constructor(private zip:JSZip,private trees:Map<string,Xml>,private size:{cx:number;cy:number},private defaultText:Xml|undefined,private transcode?:ImageTranscoder){}
 get scale(){return Math.min(W/this.size.cx,H/this.size.cy)}
 get offset(){return{x:(W-this.size.cx*this.scale)/2,y:(H-this.size.cy*this.scale)/2}}
 async xml(part:string){const cached=this.trees.get(part);if(cached)return cached;const entry=this.zip.file(part);if(!entry)throw Error('Ein benötigter PowerPoint-Dateiteil fehlt.');const text=await entry.async('string');if(text.length>XML_LIMIT)throw Error('Entpackte PowerPoint-Datei ist zu groß.');const tree=xmlTree(text);this.trees.set(part,tree);return tree}
 async load(part:string):Promise<Part>{const relPart=path.posix.join(path.posix.dirname(part),'_rels',path.posix.basename(part)+'.rels');return{part,tree:await this.xml(part),rels:this.zip.file(relPart)?relations(await this.xml(relPart)):[]}}
 async related(from:Part,type:string){const rel=from.rels.find(r=>r.type===R+'/'+type&&!r.external);return rel?this.load(resolvePart(from.part,rel.target)):undefined}
 async image(from:Part,id:string|undefined){
  const rel=id?from.rels.find(r=>r.id===id&&!r.external):undefined;if(!rel)return undefined;
  const part=resolvePart(from.part,rel.target);if(this.images.has(part))return this.images.get(part)??undefined;
  const mime=IMAGE_TYPES[path.posix.extname(part).toLowerCase()],entry=this.zip.file(part);let value:string|null=null;
  if(mime&&entry){
   let bytes=await entry.async('nodebuffer'),type=mime;
   // Large photos and formats the renderer cannot show are recompressed by the app (Electron) when possible.
   if(this.transcode&&bytes.length<=IMAGE_SOURCE_LIMIT&&(!DIRECT.has(type)||(bytes.length>TRANSCODE_FROM&&!['image/svg+xml','image/emf','image/wmf','image/gif'].includes(type)))){const converted=await this.transcode(bytes,type).catch(()=>null);if(converted){bytes=converted.bytes;type=converted.mime}}
   if(DIRECT.has(type)&&bytes.length<=IMAGE_LIMIT&&this.imageTotal+bytes.length<=IMAGE_TOTAL){this.imageTotal+=bytes.length;value=`data:${type};base64,${bytes.toString('base64')}`}
  }
  if(!value)this.warnings.add(LAYOUT_WARNINGS.images);this.images.set(part,value);return value??undefined;
 }
 theme(tree:Xml|undefined):Theme{
  const colors:Record<string,string>={},scheme=tree?descendants(tree,'clrScheme',A)[0]:undefined;
  for(const entry of scheme?children(scheme):[]){const c=children(entry)[0];const hex=c?.name==='srgbClr'?c.attrs.val:c?.name==='sysClr'?c.attrs.lastClr:undefined;if(hex&&/^[0-9a-f]{6}$/i.test(hex))colors[entry.name]=hex}
  const font=(kind:string)=>{const node=tree?descendants(tree,kind,A)[0]:undefined;return child(node,'latin')?.attrs.typeface??''};
  const format=tree?descendants(tree,'fmtScheme',A)[0]:undefined;
  return{colors,major:font('majorFont'),minor:font('minorFont'),fills:children(child(format,'fillStyleLst')??{children:[]} as unknown as Xml),backgrounds:children(child(format,'bgFillStyleLst')??{children:[]} as unknown as Xml)};
 }
 /** Resolves a DrawingML colour (srgb/scheme/sys/preset) with lumMod/lumOff/shade/tint/alpha. */
 color(node:Xml|undefined,theme:Theme,map:Record<string,string>,placeholderHex?:string):{hex:string;alpha:number}|undefined{
  const c=node?children(node).find(n=>['srgbClr','schemeClr','sysClr','prstClr','scrgbClr','hslClr'].includes(n.name)):undefined;if(!c)return undefined;
  let hex:string|undefined;
  if(c.name==='srgbClr')hex=c.attrs.val;else if(c.name==='sysClr')hex=c.attrs.lastClr;else if(c.name==='prstClr')hex=({black:'000000',white:'ffffff',red:'ff0000',green:'008000',blue:'0000ff',yellow:'ffff00',gray:'808080'} as Record<string,string>)[c.attrs.val];
  else if(c.name==='schemeClr'){if(c.attrs.val==='phClr')hex=placeholderHex;else{const key=map[c.attrs.val]??c.attrs.val;hex=theme.colors[key]}}
  if(!hex||!/^[0-9a-f]{6}$/i.test(hex))return undefined;
  let rgb=hexToRgb(hex),alpha=1;
  for(const mod of children(c)){const v=(num(mod.attrs.val)??100000)/100000;
   if(mod.name==='alpha')alpha=v;else if(mod.name==='shade')rgb=rgb.map(x=>x*v);else if(mod.name==='tint')rgb=rgb.map(x=>x+(255-x)*(1-v));
   else if(mod.name==='lumMod'||mod.name==='lumOff'){const hsl=rgbToHsl(rgb);hsl[2]=mod.name==='lumMod'?hsl[2]*v:hsl[2]+v;hsl[2]=Math.max(0,Math.min(1,hsl[2]));rgb=hslToRgb(hsl)}}
  return{hex:rgbToHex(rgb),alpha};
 }
 box(xfrm:Xml|undefined):Box|undefined{
  const off=child(xfrm,'off'),ext=child(xfrm,'ext');if(!off||!ext)return undefined;
  const x=num(off.attrs.x),y=num(off.attrs.y),cx=num(ext.attrs.cx),cy=num(ext.attrs.cy);if(x===undefined||y===undefined||cx===undefined||cy===undefined)return undefined;
  return{x,y,cx,cy,rot:(num(xfrm!.attrs.rot)??0)/60000,flipH:xfrm!.attrs.flipH==='1',flipV:xfrm!.attrs.flipV==='1'};
 }
 place(box:Box,group:Group){
  const s=this.scale,o=this.offset,x=group.off.x+box.x*group.scale.x,y=group.off.y+box.y*group.scale.y;
  return{x:round(o.x+x*s),y:round(o.y+y*s),width:round(Math.max(1,box.cx*group.scale.x*s)),height:round(Math.max(1,box.cy*group.scale.y*s)),rotation:round(box.rot)};
 }
 /** Slide background, inherited from layout and master. */
 background(chain:Part[],theme:Theme,map:Record<string,string>){
  for(const {tree} of chain){
   const bg=descendants(tree,'bg',P)[0];if(!bg)continue;
   const pr=child(bg,'bgPr',P),ref=child(bg,'bgRef',P);
   if(pr){const fill=this.fill(pr,theme,map);if(fill)return fill}
   if(ref){const idx=num(ref.attrs.idx)??0,style=idx>=1001?theme.backgrounds[idx-1001]:theme.fills[idx-1],override=this.color(ref,theme,map);
    const fromStyle=style?this.fill({name:'owner',uri:A,attrs:{},namespaces:{},text:'',children:[style]},theme,map,override?.hex.slice(1)):undefined;if(fromStyle&&!fromStyle.image)return fromStyle;if(override)return{color:override.hex};}
  }
  return{color:'#'+(theme.colors[map.bg1??'lt1']??'ffffff')};
 }
 fill(owner:Xml,theme:Theme,map:Record<string,string>,placeholderHex?:string):Fill|undefined{
  for(const node of children(owner)){
   if(node.name==='noFill')return{color:'transparent'};
   if(node.name==='solidFill'){const c=this.color(node,theme,map,placeholderHex);if(c)return{color:c.hex,alpha:c.alpha}}
   if(node.name==='gradFill'){const stops=descendants(node,'gs',A).map(gs=>this.color(gs,theme,map,placeholderHex)).filter(Boolean) as Array<{hex:string;alpha:number}>;if(stops.length){const ang=(num(child(node,'lin')?.attrs.ang)??0)/60000;return{color:stops[0].hex,alpha:stops[0].alpha,gradient:{end:stops.at(-1)!.hex,angle:round((ang+90)%360)}}}}
   if(node.name==='blipFill')return{color:'transparent',image:node};
  }
  return undefined;
 }
 async slide(slidePart:string,standalone=false):Promise<SlideLayout>{
  const slide=await this.load(slidePart);this.autoplay=this.mediaAutoplay(slide.tree);const layout=standalone?undefined:await this.related(slide,'slideLayout'),master=layout?await this.related(layout,'slideMaster'):undefined,themePart=master?await this.related(master,'theme'):undefined;
  const theme=this.theme(themePart?.tree),chain=[slide,layout,master].filter(Boolean) as Part[];
  const map:Record<string,string>={bg1:'lt1',tx1:'dk1',bg2:'lt2',tx2:'dk2',...Object.fromEntries(Object.entries(master?descendants(master.tree,'clrMap',P)[0]?.attrs??{}:{}))};
  const override=descendants(slide.tree,'overrideClrMapping',A)[0];if(override)Object.assign(map,override.attrs);
  const bg=this.background(chain,theme,map);
  let backgroundImage:string|undefined;
  if(bg.image){const owner=chain.find(p=>descendants(p.tree,'bg',P)[0]&&descendants(descendants(p.tree,'bg',P)[0],'blipFill',A).length)??slide;backgroundImage=await this.image(owner,blipId(descendants(bg.image,'blip',A)[0]))}
  const placeholders=(part:Part|undefined)=>part?descendants(part.tree,'sp',P).filter(sp=>descendants(sp,'ph',P).length):[];
  const layoutPh=placeholders(layout),masterPh=placeholders(master);
  const match=(list:Xml[],ph:Xml|undefined,master=false)=>{if(!ph)return undefined;const idx=ph.attrs.idx,raw=ph.attrs.type??'body',type=master?({ctrTitle:'title',subTitle:'body',obj:'body'} as Record<string,string>)[raw]??raw:raw;const phOf=(sp:Xml)=>descendants(sp,'ph',P)[0];return(idx!==undefined&&!master?list.find(sp=>phOf(sp).attrs.idx===idx):undefined)??list.find(sp=>(phOf(sp).attrs.type??'body')===type)??(['body','obj'].includes(type)?list.find(sp=>(phOf(sp).attrs.type??'body')==='body'):undefined)};
  const elements:LayoutElement[]=[];let z=1;
  const ctx={theme,map,master,layoutPh,masterPh,match,standalone};
  const showMaster=(part:Part)=>part.tree.attrs.showMasterSp!=='0';
  if(master&&layout&&showMaster(slide)&&showMaster(layout))for(const node of this.tree(master))z=await this.shape(node,master,ctx,elements,z,{off:{x:0,y:0},scale:{x:1,y:1}},true);
  if(layout&&showMaster(slide))for(const node of this.tree(layout))z=await this.shape(node,layout,ctx,elements,z,{off:{x:0,y:0},scale:{x:1,y:1}},true);
  for(const node of this.tree(slide))z=await this.shape(node,slide,ctx,elements,z,{off:{x:0,y:0},scale:{x:1,y:1}},false);
  const builds=this.builds(slide.tree);
  return{background:bg.color==='transparent'?'#000000':bg.color,...(backgroundImage?{backgroundImage}:{}),elements,...(builds.length?{builds}:{})};
 }
 /** Shapes whose media start by themselves (play command at slide start, or "play automatically"). */
 private mediaAutoplay(tree:Xml){
  const result=new Set<string>(),main=descendants(tree,'cTn',P).find(n=>n.attrs.nodeType==='mainSeq');
  const groups=main?children(child(main,'childTnLst',P)??main).filter(n=>n.name==='par'&&n.uri===P):[];let click=0;
  for(const group of groups){const trigger=descendants(group,'cTn',P).find(n=>n.attrs.nodeType)?.attrs.nodeType;if(trigger==='clickEffect')click++;if(click>0)break;
   for(const effect of descendants(group,'cTn',P).filter(n=>n.attrs.presetClass==='mediacall')){const id=descendants(effect,'spTgt',P)[0]?.attrs.spid;if(id)result.add(id)}}
  return result;
 }
 /** Entrance and exit effects of the main sequence, by click. Emphasis and motion effects are not rebuilt. */
 private builds(tree:Xml):SlideBuild[]{
  const main=descendants(tree,'cTn',P).find(n=>n.attrs.nodeType==='mainSeq');if(!main)return[];
  const groups=children(child(main,'childTnLst',P)??main).filter(n=>n.name==='par'&&n.uri===P);let click=0;const result:SlideBuild[]=[];
  for(const group of groups){
   const effects=descendants(group,'cTn',P).filter(n=>n.attrs.presetClass==='entr'||n.attrs.presetClass==='exit');if(!effects.length)continue;
   const trigger=descendants(group,'cTn',P).find(n=>n.attrs.nodeType)?.attrs.nodeType;if(trigger==='clickEffect')click++;
   for(const effect of effects){
    const id=descendants(effect,'spTgt',P)[0]?.attrs.spid;if(!id||!/^\d+$/.test(id))continue;
    // Start time inside the click = sum of the delays from the click group down to the effect ("after previous" is stored as delay).
    let delay=0;const path=(node:Xml):boolean=>{if(node===effect)return true;for(const c of children(node))if(path(c)){const d=Number(node.attrs.delay);if(node.name==='cTn'&&Number.isFinite(d))delay+=d;return true}return false};path(group);delay+=Number(effect.attrs.delay)||0;
    const durations=descendants(effect,'cTn',P).map(n=>Number(n.attrs.dur)).filter(n=>Number.isFinite(n)&&n>0);
    const build:SlideBuild={shapeId:id,click,kind:effect.attrs.presetClass==='entr'?'in':'out'};
    if(build.kind==='in'){build.effect=entranceEffect(effect.attrs.presetID,effect.attrs.presetSubtype);build.durationMs=Math.min(10000,durations.length?Math.max(...durations):500);build.delayMs=Math.min(60000,Math.max(0,delay))}
    result.push(build);
   }
  }
  return result;
 }
 /** Outer shadow of a shape or picture as CSS drop-shadow arguments (canvas px). */
 private shadow(spPr:Xml|undefined,ctx:any):string|undefined{
  const shadow=descendants(child(spPr,'effectLst')??{children:[]} as unknown as Xml,'outerShdw',A)[0];if(!shadow)return undefined;
  const dist=(num(shadow.attrs.dist)??38100)*this.scale,dir=((num(shadow.attrs.dir)??2700000)/60000)*Math.PI/180,blur=(num(shadow.attrs.blurRad)??38100)*this.scale,c=this.color(shadow,ctx.theme,ctx.map);
  if(!c)return undefined;const [r,g,b]=hexToRgb(c.hex.slice(1));
  return `${round(Math.cos(dir)*dist)}px ${round(Math.sin(dir)*dist)}px ${round(blur)}px rgba(${r},${g},${b},${round(c.alpha*100)/100})`;
 }
 /** Lines and connectors with arrow heads as SVG; the box gets a little room so thin and horizontal lines stay visible. */
 private lineSvg(spPr:Xml|undefined,style:Xml|undefined,box:Box,ctx:any){
  const ln=child(spPr,'ln'),fill=ln?this.fill(ln,ctx.theme,ctx.map):undefined,ref=child(style,'lnRef');
  const color=fill&&fill.color!=='transparent'?fill.color:(fill?.color==='transparent'?undefined:this.color(ref,ctx.theme,ctx.map)?.hex);if(!color)return undefined;
  const width=Math.max(1,(num(ln?.attrs.w)??12700)*this.scale),pad=width*3+4,w=Math.max(1,box.cx*this.scale),h=Math.max(1,box.cy*this.scale);
  let [x1,y1,x2,y2]=[0,0,w,h];if(box.flipH)[x1,x2]=[x2,x1];if(box.flipV)[y1,y2]=[y2,y1];
  const geometry=child(spPr,'prstGeom')?.attrs.prst??'line',dash=child(ln,'prstDash')?.attrs.val;
  const d=/^bentConnector/.test(geometry)?`M${x1+pad},${y1+pad} H${(x1+x2)/2+pad} V${y2+pad} H${x2+pad}`:/^curvedConnector/.test(geometry)?`M${x1+pad},${y1+pad} C${(x1+x2)/2+pad},${y1+pad} ${(x1+x2)/2+pad},${y2+pad} ${x2+pad},${y2+pad}`:`M${x1+pad},${y1+pad} L${x2+pad},${y2+pad}`;
  const head=(end:Xml|undefined,id:string)=>end&&end.attrs.type&&end.attrs.type!=='none'?`<marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="${end.attrs.w==='lg'?5:end.attrs.w==='sm'?2.5:3.5}" markerHeight="${end.attrs.len==='lg'?5:end.attrs.len==='sm'?2.5:3.5}" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${color}"/></marker>`:'';
  const start=head(child(ln,'headEnd'),'s'),end=head(child(ln,'tailEnd'),'e');
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${round(w+pad*2)}" height="${round(h+pad*2)}" viewBox="0 0 ${round(w+pad*2)} ${round(h+pad*2)}"><defs>${start}${end}</defs><path d="${d}" fill="none" stroke="${color}" stroke-width="${round(width)}"${dash&&dash!=='solid'?` stroke-dasharray="${round(width*3)},${round(width*2)}"`:''}${start?' marker-start="url(#s)"':''}${end?' marker-end="url(#e)"':''}/></svg>`;
  return{src:'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'),placed:(p:{x:number;y:number;width:number;height:number;rotation:number})=>({...p,x:round(p.x-pad),y:round(p.y-pad),width:round(p.width+pad*2),height:round(p.height+pad*2)})};
 }
 /** Text shadow, glow and outline as CSS values in output units, so they scale with the screen. */
 private textEffects(effects:Xml|undefined,outline:Xml|undefined,ctx:any){
  const unit=(px:number)=>`calc(${round(px/19.2*1000)/1000} * var(--output-layout-unit, 1cqw))`,rgba=(c:{hex:string;alpha:number})=>{const [r,g,b]=hexToRgb(c.hex.slice(1));return `rgba(${r},${g},${b},${round(c.alpha*100)/100})`};
  const result:Record<string,string>={};const shadow=effects?child(effects,'outerShdw'):undefined,glow=effects?child(effects,'glow'):undefined;
  if(shadow){const c=this.color(shadow,ctx.theme,ctx.map);if(c){const dist=(num(shadow.attrs.dist)??38100)*this.scale,dir=((num(shadow.attrs.dir)??2700000)/60000)*Math.PI/180,blur=(num(shadow.attrs.blurRad)??38100)*this.scale;result.textShadow=`${unit(Math.cos(dir)*dist)} ${unit(Math.sin(dir)*dist)} ${unit(blur)} ${rgba(c)}`}}
  if(glow){const c=this.color(glow,ctx.theme,ctx.map);if(c)result.textGlow=`0 0 ${unit((num(glow.attrs.rad)??63500)*this.scale)} ${rgba(c)}`}
  const outlineFill=outline?this.fill(outline,ctx.theme,ctx.map):undefined;if(outlineFill&&outlineFill.color!=='transparent')result.textOutline=`${unit(Math.max(0.5,(num(outline!.attrs.w)??9525)*this.scale))} ${outlineFill.color}`;
  return result;
 }
 /** Embedded video/audio of a picture frame (p14:media or a:videoFile/a:audioFile). Linked files are not followed. */
 private async embeddedMedia(node:Xml,part:Part):Promise<EmbeddedMedia|undefined>{
  const nvPr=descendants(node,'nvPr',P)[0];if(!nvPr)return undefined;
  const reference=descendants(nvPr,'media','http://schemas.microsoft.com/office/powerpoint/2010/main')[0]?.attrs[`{${R}}embed`]??[...descendants(nvPr,'videoFile',A),...descendants(nvPr,'audioFile',A)][0]?.attrs[`{${R}}link`];
  const kind:EmbeddedMedia['kind']|undefined=descendants(nvPr,'audioFile',A).length?'audio':descendants(nvPr,'videoFile',A).length?'video':undefined;
  if(!reference||!kind)return undefined;
  const rel=part.rels.find(r=>r.id===reference);if(!rel||rel.external){this.warnings.add(LAYOUT_WARNINGS.media);return undefined}
  const target=resolvePart(part.part,rel.target),extension=path.posix.extname(target).slice(1).toLowerCase(),playable=kind==='video'?['mp4','m4v','mov','webm']:['mp3','m4a','aac','wav','ogg','flac'];
  if(!playable.includes(extension)){this.warnings.add(LAYOUT_WARNINGS.media);return undefined}
  const known=this.media.get(target);if(known)return known;
  const entry=this.zip.file(target);if(!entry){this.warnings.add(LAYOUT_WARNINGS.media);return undefined}
  const data=await entry.async('nodebuffer');if(this.mediaTotal+data.length>512*1024*1024){this.warnings.add(LAYOUT_WARNINGS.media);return undefined}this.mediaTotal+=data.length;
  const media:EmbeddedMedia={key:target,name:(child(descendants(node,'nvPicPr',P)[0],'cNvPr',P)?.attrs.name||path.posix.basename(target)).slice(0,200),extension,kind,data};this.media.set(target,media);return media;
 }
 /** Usual PowerPoint placeholder areas, for slides whose layout cannot be read. */
 private defaultBox(type:string):Box|undefined{
  const {cx,cy}=this.size,area=(x:number,y:number,w:number,h:number):Box=>({x:x*cx,y:y*cy,cx:w*cx,cy:h*cy,rot:0,flipH:false,flipV:false});
  return type==='title'||type==='ctrTitle'?area(0.06,0.05,0.88,0.18):['body','obj','subTitle'].includes(type)?area(0.06,0.27,0.88,0.64):undefined;
 }
 private async diagramDrawing(part:Part,data:Xml){
  const relIds=descendants(data,'relIds','http://schemas.openxmlformats.org/drawingml/2006/diagram')[0],dataRel=part.rels.find(r=>r.id===relIds?.attrs[`{${R}}dm`]&&!r.external);if(!dataRel)return undefined;
  const model=await this.xml(resolvePart(part.part,dataRel.target)),ext=descendants(model,'dataModelExt',DSP)[0]??descendants(model,'dataModelExt','http://schemas.microsoft.com/office/drawing/2008/diagram')[0];
  const rel=part.rels.find(r=>r.id===ext?.attrs.relId&&!r.external)??part.rels.find(r=>r.type.endsWith('/diagramDrawing')&&!r.external);if(!rel)return undefined;
  return this.load(resolvePart(part.part,rel.target));
 }
 private tree(part:Part){const spTree=descendants(part.tree,'spTree',P)[0];return spTree?children(spTree):[]}
 private async shape(node:Xml,part:Part,ctx:any,out:LayoutElement[],z:number,group:Group,inherited:boolean):Promise<number>{
  if(node.uri!==P&&node.uri!==DSP)return z;
  const nv=children(node).find(n=>n.name.startsWith('nv')),cNvPr=nv?child(nv,'cNvPr',P):undefined;if(cNvPr?.attrs.hidden==='1'||cNvPr?.attrs.hidden==='true')return z;
  const name=(cNvPr?.attrs.name||'PowerPoint').slice(0,120),ids=[...(cNvPr?.attrs.id&&!inherited?[cNvPr.attrs.id]:[]),...(group.ids??[])],tag=ids.length?{shapeIds:ids}:{};const start=out.length;
  try{return await this.shapeBody(node,part,ctx,out,z,{...group,ids},inherited,name,nv)}finally{for(const element of out.slice(start))Object.assign(element,tag.shapeIds?{shapeIds:[...new Set([...(element.shapeIds??[]),...tag.shapeIds])]}:{})}
 }
 private async shapeBody(node:Xml,part:Part,ctx:any,out:LayoutElement[],z:number,group:Group,inherited:boolean,name:string,nv:Xml|undefined):Promise<number>{
  if(node.name==='grpSp'){
   const x=child(child(node,'grpSpPr',P),'xfrm'),box=this.box(x),chOff=child(x,'chOff'),chExt=child(x,'chExt');
   let inner=group;if(box&&chOff&&chExt){const cx=num(chExt.attrs.cx)||1,cy=num(chExt.attrs.cy)||1,sx=box.cx/cx,sy=box.cy/cy;inner={ids:group.ids,off:{x:group.off.x+(box.x-(num(chOff.attrs.x)??0)*sx)*group.scale.x,y:group.off.y+(box.y-(num(chOff.attrs.y)??0)*sy)*group.scale.y},scale:{x:group.scale.x*sx,y:group.scale.y*sy}}}
   for(const c of children(node))z=await this.shape(c,part,ctx,out,z,inner,inherited);return z;
  }
  if(node.name==='pic'){
   const media=await this.embeddedMedia(node,part);
   if(media){const spPr=child(node,'spPr',P),box=this.box(child(spPr,'xfrm'));if(!box)return z;const id=child(nv??node,'cNvPr',P)?.attrs.id;
    out.push({type:media.kind,name,...this.place(box,group),opacity:1,locked:false,visible:true,zIndex:z,properties:{src:`pptx-media:${media.key}`,autoplay:Boolean(id&&this.autoplay.has(id)),loop:false,fit:'contain'}});return z+1}
   const spPr=child(node,'spPr',P),box=this.box(child(spPr,'xfrm'));const blip=descendants(node,'blip',A)[0];if(!box||!blip)return z;
   const src=await this.image(part,blipId(blip));if(!src)return z;
   const placed=this.place(box,group),crop=child(child(node,'blipFill',P),'srcRect'),pct=(key:string)=>Math.max(0,Math.min(95,(num(crop?.attrs[key])??0)/1000));
   const geometry=child(spPr,'prstGeom')?.attrs.prst,ln=child(spPr,'ln'),lnFill=ln?this.fill(ln,ctx.theme,ctx.map):undefined,alpha=num(child(blip,'alphaModFix')?.attrs.amt);
   const properties:Record<string,string|number|boolean>={src,fit:'cover',...(box.flipH?{flipX:true}:{}),...(box.flipV?{flipY:true}:{})};
   for(const [key,attr] of [['cropLeft','l'],['cropTop','t'],['cropRight','r'],['cropBottom','b']] as const)if(pct(attr)>0)properties[key]=round(pct(attr));
   if(geometry==='ellipse')properties.imageShape='ellipse';else if(geometry==='roundRect')properties.radius=round(Math.min(placed.width,placed.height)*0.16667);
   if(lnFill&&lnFill.color!=='transparent'){properties.stroke=lnFill.color;properties.strokeWidth=round(Math.max(1,(num(ln?.attrs.w)??12700)*this.scale))}
   const shadow=this.shadow(spPr,ctx);if(shadow)properties.shadow=shadow;
   out.push({type:'image',name,...placed,opacity:alpha!==undefined?round(Math.max(0,Math.min(1,alpha/100000))*100)/100:1,locked:false,visible:true,zIndex:z,properties});return z+1;
  }
  if(node.name==='cxnSp'){
   const spPr=child(node,'spPr',P),box=this.box(child(spPr,'xfrm'));if(!box)return z;
   const svg=this.lineSvg(spPr,child(node,'style',P),box,ctx);if(!svg)return z;
   out.push({type:'image',name,...svg.placed(this.place(box,group)),opacity:1,locked:false,visible:true,zIndex:z,properties:{src:svg.src,fit:'contain'}});return z+1;
  }
  if(node.name==='graphicFrame'){
   const box=this.box(child(node,'xfrm',P)),data=descendants(node,'graphicData',A)[0];if(!box||!data)return z;
   const placed=this.place(box,group),kind=data.attrs.uri??'',base={name,...placed,opacity:1,locked:false as const,visible:true as const,zIndex:z};
   const table=descendants(data,'tbl',A)[0];
   if(table){
    const rows=descendants(table,'tr',A).map(tr=>descendants(tr,'tc',A).map(tc=>descendants(tc,'t',A).map(t=>t.text).join('').trim()).join('   ')).filter(Boolean);
    if(!rows.length)return z;const color=ctx.theme.colors[ctx.map.tx1??'dk1']??'000000';
    out.push({type:'text',...base,properties:{text:rows.join('\n'),fontFamily:ctx.theme.minor||'Cera Pro',fontSize:round(18*12700*this.scale),fontWeight:400,color:'#'+color,align:'left',verticalAlign:'top',lineHeight:1.3,padding:8}});return z+1;
   }
   if(kind.endsWith('/chart')){
    const id=descendants(data,'chart',C)[0]?.attrs[`{${R}}id`],rel=part.rels.find(r=>r.id===id&&!r.external);
    const svg=rel?chartSvg(await this.xml(resolvePart(part.part,rel.target)).catch(()=>undefined),placed.width,placed.height,ctx.theme,fill=>this.color(fill,ctx.theme,ctx.map)?.hex):undefined;
    if(svg){out.push({type:'image',...base,properties:{src:'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'),fit:'contain'}});return z+1}
    this.warnings.add(LAYOUT_WARNINGS.frames);return z;
   }
   if(kind.endsWith('/diagram')){
    // SmartArt: PowerPoint stores a ready drawing of the diagram next to its data; its shapes are placed relative to the frame.
    const drawing=await this.diagramDrawing(part,data).catch(()=>undefined);
    if(drawing){const spTree=descendants(drawing.tree,'spTree',DSP)[0];let next=z;const inner={ids:group.ids,off:{x:group.off.x+box.x*group.scale.x,y:group.off.y+box.y*group.scale.y},scale:group.scale};for(const c of spTree?children(spTree):[])next=await this.shape(c,drawing,ctx,out,next,inner,inherited);if(next>z)return next}
    this.warnings.add(LAYOUT_WARNINGS.frames);return z;
   }
   // Embedded objects (OLE) carry a preview picture.
   const blip=descendants(data,'blip',A)[0];
   if(blip){const src=await this.image(part,blipId(blip));if(src){out.push({type:'image',...base,properties:{src,fit:'contain'}});return z+1}}
   this.warnings.add(LAYOUT_WARNINGS.frames);return z;
  }
  if(node.name!=='sp')return z;
  const ph=descendants(nv??node,'ph',P)[0];
  if(inherited&&ph)return z;// layout/master placeholders are prompts, never shown on the slide
  const layoutSp=ph&&!inherited?ctx.match(ctx.layoutPh,ph):undefined,masterSp=ph?ctx.match(ctx.masterPh,descendants(layoutSp??node,'ph',P)[0]??ph,true):undefined;
  const sources=[node,layoutSp,masterSp].filter(Boolean) as Xml[];
  const xfrm=sources.map(s=>child(child(s,'spPr',P),'xfrm')).find(Boolean),box=this.box(xfrm)??(ctx.standalone&&ph?this.defaultBox(ph.attrs.type??'body'):undefined);if(!box)return z;
  const placed=this.place(box,group),spPr=child(node,'spPr',P),style=child(node,'style',P);
  const fill:Fill|undefined=(spPr?this.fill(spPr,ctx.theme,ctx.map):undefined)??((): Fill|undefined=>{const ref=child(style,'fillRef');const idx=num(ref?.attrs.idx)??0;const c=idx>0?this.color(ref,ctx.theme,ctx.map):undefined;return c?{color:c.hex,alpha:c.alpha}:undefined})();
  const ln=child(spPr,'ln'),lnFill=ln?this.fill(ln,ctx.theme,ctx.map):undefined,lnRef=child(style,'lnRef'),lnRefColor=!ln&&(num(lnRef?.attrs.idx)??0)>0?this.color(lnRef,ctx.theme,ctx.map):undefined;
  const strokeColor=lnFill&&lnFill.color!=='transparent'?lnFill.color:lnRefColor?.hex,strokeWidth=strokeColor?round(Math.max(1,(num(ln?.attrs.w)??12700)*this.scale)):0;
  const geometry=child(spPr,'prstGeom')?.attrs.prst??'rect',shapeKind=SHAPES[geometry]??'rectangle';
  const visibleFill=fill&&fill.color!=='transparent';
  if(/^(line|straightConnector1|bentConnector\d|curvedConnector\d)$/.test(geometry)){
   const svg=this.lineSvg(spPr,style,box,ctx);if(svg){out.push({type:'image',name,...svg.placed(placed),opacity:1,locked:false,visible:true,zIndex:z,properties:{src:svg.src,fit:'contain'}});z++}
  }else if(child(spPr,'custGeom')&&(visibleFill||strokeColor)){
   // Freeform shapes: drawn from their path as SVG in the shape's own size.
   const svg=customGeometrySvg(child(spPr,'custGeom')!,placed.width,placed.height,visibleFill?fill!.color:'none',visibleFill?fill!.alpha??1:1,strokeColor,strokeWidth);
   if(svg){out.push({type:'image',name,...placed,opacity:1,locked:false,visible:true,zIndex:z,properties:{src:'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'),fit:'fill',...(this.shadow(spPr,ctx)?{shadow:this.shadow(spPr,ctx)!}:{})}});z++}
  }else if(visibleFill||strokeColor){
   const properties:Record<string,string|number|boolean>={shapeKind,fill:visibleFill?fill!.color:'#ffffff',fillEnabled:Boolean(visibleFill),...(visibleFill&&fill!.alpha!==undefined&&fill!.alpha<1?{fillOpacity:round(fill!.alpha*100)}:{}),...(fill?.gradient?{fillMode:'linear',fillGradientEnd:fill.gradient.end,fillGradientAngle:fill.gradient.angle}:{}),strokeWidth,...(strokeColor?{stroke:strokeColor}:{}),...(shapeKind==='rounded'?{radius:round(Math.min(placed.width,placed.height)*0.16667)}:{}),...(this.shadow(spPr,ctx)?{shadow:this.shadow(spPr,ctx)!}:{})};
   if(fill?.image){const src=await this.image(part,blipId(descendants(fill.image,'blip',A)[0]));if(src){out.push({type:'image',name,...placed,opacity:1,locked:false,visible:true,zIndex:z,properties:{src,fit:'cover'}});z++}}
   else{out.push({type:'shape',name,...placed,opacity:1,locked:false,visible:true,zIndex:z,properties});z++}
  }
  const textBox=this.box(child(node,'txXfrm',P)),textPlaced=textBox?this.place(textBox,group):placed,text=this.text(node,sources,ph,ctx,textPlaced);
  if(text){
   // Vertical text: PowerPoint rotates the text inside the box; the element turns instead and keeps its centre.
   const vert=sources.map(src=>child(child(src,'txBody',P),'bodyPr')?.attrs.vert).find(Boolean),turn=vert==='vert'||vert==='eaVert'?90:vert==='vert270'?270:0;
   const area=turn?{...textPlaced,x:round(textPlaced.x+(textPlaced.width-textPlaced.height)/2),y:round(textPlaced.y+(textPlaced.height-textPlaced.width)/2),width:textPlaced.height,height:textPlaced.width,rotation:round((textPlaced.rotation+turn)%360)}:textPlaced;
   out.push({type:'text',name,...area,opacity:1,locked:false,visible:true,zIndex:z,properties:{...text,...(box.flipH?{flipX:true}:{})}});z++;
  }
  return z;
 }
 /** One text element per shape. The first run sets the element's style; runs that differ (bold word, colour, size, font) are kept as text runs. */
 private text(node:Xml,sources:Xml[],ph:Xml|undefined,ctx:any,placed:{width:number;height:number}){
  const body=child(node,'txBody',P);if(!body)return undefined;
  const paragraphs=kids(body,'p');if(!paragraphs.some(p=>descendants(p,'t',A).some(t=>t.text.trim())))return undefined;
  const type=ph?.attrs.type??(ph?'body':undefined),styleName=type?TEXT_STYLE[type]??'otherStyle':'otherStyle';
  const master=ctx.master as Part|undefined,txStyles=master?descendants(master.tree,'txStyles',P)[0]:undefined;
  const levelChain=(level:number)=>{const tag=`lvl${level+1}pPr`;return[...sources.map(s=>child(child(child(s,'txBody',P),'lstStyle'),tag)),child(child(txStyles,styleName,P),tag),child(this.defaultText,tag)].filter(Boolean) as Xml[]};
  const bodyPr=sources.map(s=>child(child(s,'txBody',P),'bodyPr'));
  const pick=(key:string)=>bodyPr.map(b=>b?.attrs[key]).find(v=>v!==undefined);
  const autofit=bodyPr.map(b=>child(b,'normAutofit')).find(Boolean),fontScale=(num(autofit?.attrs.fontScale)??100000)/100000;
  const fontRef=child(child(node,'style',P),'fontRef'),fallbackColor=(fontRef?this.color(fontRef,ctx.theme,ctx.map):undefined)??this.color({children:[{name:'schemeClr',uri:A,attrs:{val:'tx1'},namespaces:{},children:[],text:''}]} as unknown as Xml,ctx.theme,ctx.map);
  const defaultFont=(type==='title'||type==='ctrTitle'?ctx.theme.major:ctx.theme.minor)||'Cera Pro';
  type Style={size:number;bold:boolean;italic:boolean;underline:boolean;color:string;font:string};
  const styleOf=(rPr:Xml|undefined,chain:Xml[]):Style=>{
   const all=[rPr,...chain.map(n=>child(n,'defRPr'))].filter(Boolean) as Xml[],attr=(key:string)=>all.map(n=>n.attrs[key]).find(v=>v!==undefined);
   const colorNode=all.find(n=>child(n,'solidFill')),latin=all.map(n=>child(n,'latin')?.attrs.typeface).find(Boolean);
   return{size:round(Math.max(6,(num(attr('sz'))??1800)/100*12700*this.scale*fontScale)),bold:['1','true'].includes(attr('b')??''),italic:['1','true'].includes(attr('i')??''),underline:!!attr('u')&&attr('u')!=='none',color:(colorNode?this.color(child(colorNode,'solidFill'),ctx.theme,ctx.map):undefined)?.hex??fallbackColor?.hex??'#000000',font:(latin==='+mj-lt'?ctx.theme.major:latin==='+mn-lt'?ctx.theme.minor:latin)||defaultFont};
  };
  type Paragraph={before?:number;after?:number;indent?:number;firstLine?:number;align?:string};
  const runs:Array<{text:string;style:Style;paragraph?:Paragraph}>=[];let first:Style|undefined,align:string|undefined,lineHeight:number|undefined,firstChain:Xml[]=[];
  const counters:number[]=[];
  const spacing=(chain:Xml[],tag:string,size:number)=>{const node=chain.map(n=>child(n,tag)).find(Boolean);const pts=num(child(node,'spcPts')?.attrs.val),pct=num(child(node,'spcPct')?.attrs.val);return pts!==undefined?round(pts/100*12700*this.scale):pct!==undefined?round(pct/100000*size*1.2):undefined};
  const slideNumber=this.slideNumber;
  paragraphs.forEach((p,index)=>{
   const pPr=child(p,'pPr'),level=Math.min(8,num(pPr?.attrs.lvl)??0),chain=[pPr,...levelChain(level)].filter(Boolean) as Xml[];
   const parts=children(p).filter(n=>n.name==='r'||n.name==='br'||n.name==='fld');
   const paragraphStyle=styleOf(parts.map(r=>child(r,'rPr')).find(Boolean),chain);
   const before=spacing(chain,'spcBef',paragraphStyle.size),after=spacing(chain,'spcAft',paragraphStyle.size),marL=num(chain.map(n=>n.attrs.marL).find(v=>v!==undefined)),firstLine=num(chain.map(n=>n.attrs.indent).find(v=>v!==undefined)),pAlign=chain.map(n=>n.attrs.algn).find(Boolean);
   const paragraph:Paragraph={...(before?{before}:{}),...(after?{after}:{}),...(marL?{indent:round(marL*this.scale)}:{}),...(firstLine?{firstLine:round(firstLine*this.scale)}:{}),...(pAlign?{align:({ctr:'center',r:'right',just:'justify',dist:'justify',l:'left'} as Record<string,string>)[pAlign]??'left'}:{})};
   runs.push({text:index>0?'\n':'',style:runs.at(-1)?.style??paragraphStyle,paragraph});
   const plain=parts.map(r=>r.name==='br'?'\n':descendants(r,'t',A).map(t=>t.text).join('')).join('');if(!plain.trim()){counters.length=level;return}
   if(!first){first=paragraphStyle;firstChain=chain;align=pAlign;const pct=chain.map(n=>child(child(n,'lnSpc'),'spcPct')?.attrs.val).find(Boolean),pts=chain.map(n=>child(child(n,'lnSpc'),'spcPts')?.attrs.val).find(Boolean);lineHeight=pct?Number(pct)/100000:pts?(Number(pts)/100*12700*this.scale)/(paragraphStyle.size*1.2):undefined}
   const bullet=chain.find(n=>child(n,'buNone')||child(n,'buChar')||child(n,'buAutoNum'));
   let char='';
   if(bullet&&child(bullet,'buAutoNum')){const auto=child(bullet,'buAutoNum')!;counters.length=level+1;counters[level]=(counters[level]??((num(auto.attrs.startAt)??1)-1))+1;char=autoNumber(auto.attrs.type??'arabicPeriod',counters[level])}
   else{counters.length=level;if(bullet&&child(bullet,'buChar'))char=child(bullet,'buChar')!.attrs.char??'•'}
   if(char)runs.push({text:`${char} `,style:paragraphStyle});
   for(const r of parts){
    const field=r.name==='fld'?r.attrs.type:undefined,value=field==='slidenum'&&slideNumber?String(slideNumber):r.name==='br'?'\n':descendants(r,'t',A).map(t=>t.text).join('');
    runs.push({text:value,style:r.name==='br'?paragraphStyle:styleOf(child(r,'rPr'),chain)});
   }
  });
  if(!first)return undefined;
  // Trim empty paragraphs at both ends, like the plain text.
  const firstText=runs.findIndex(r=>r.text.trim());if(firstText<0)return undefined;
  const startParagraph=runs.slice(0,firstText+1).reverse().find(r=>r.paragraph)?.paragraph;runs.splice(0,firstText);if(startParagraph)runs[0]={...runs[0],paragraph:startParagraph};
  while(runs.length&&!runs.at(-1)!.text.trim())runs.pop();
  const text=runs.map(r=>r.text).join('');if(!text)return undefined;
  const base=first,keys:Array<keyof Style>=['size','bold','italic','underline','color','font'];

  const elementAlign=({ctr:'center',r:'right',just:'justify',dist:'justify'} as Record<string,string>)[align??'']??'left';
  // Paragraph details only where they differ from the element; a paragraph break always keeps its marker.
  const paragraphOf=(r:{text:string;paragraph?:Paragraph})=>{if(!r.paragraph)return{};const {align:own,...rest}=r.paragraph,value={...rest,...(own&&own!==elementAlign?{align:own}:{})};return Object.keys(value).length||r.text==='\n'?{paragraph:value}:{}};
  // PowerPoint ignores the space before the first and after the last paragraph.
  if(runs[0].paragraph){const {before:_b,...rest}=runs[0].paragraph;runs[0]={...runs[0],paragraph:rest}}
  const lastMark=runs.map(r=>Boolean(r.paragraph)).lastIndexOf(true);if(lastMark>=0){const {after:_a,...rest}=runs[lastMark].paragraph!;runs[lastMark]={...runs[lastMark],paragraph:rest}}
  const rich=runs.some(r=>Object.keys(paragraphOf({text:'',paragraph:r.paragraph}).paragraph??{}).length>0)||runs.some(r=>r.text.trim()&&keys.some(k=>r.style[k]!==base[k]));
  const textRuns=rich?JSON.stringify(runs.filter(r=>r.text||r.paragraph).map(r=>({text:r.text,...Object.fromEntries(keys.filter(k=>r.style[k]!==base[k]).map(k=>[k,r.style[k]])),...paragraphOf(r)}))):undefined;
  const anchor=pick('anchor'),inset=(num(pick('lIns'))??91440)*this.scale,effects=this.textEffects([child(child(parts0(paragraphs),'rPr')??{children:[]} as unknown as Xml,'effectLst'),...firstChain.map(n=>child(child(n,'defRPr'),'effectLst'))].find(Boolean),[child(parts0(paragraphs),'rPr'),...firstChain.map(n=>child(n,'defRPr'))].map(n=>child(n,'ln')).find(Boolean),ctx);
  return{text,...effects,fontFamily:base.font,fontSize:base.size,fontWeight:base.bold?700:400,...(base.italic?{fontStyle:'italic'}:{}),...(base.underline?{textDecoration:'underline'}:{}),color:base.color,align:({ctr:'center',r:'right',just:'justify',dist:'justify'} as Record<string,string>)[align??'']??'left',verticalAlign:anchor==='ctr'?'center':anchor==='b'?'bottom':'top',lineHeight:round((lineHeight??1)*1.2*100)/100,padding:round(Math.min(inset,placed.width/4)),...(textRuns?{textRuns}:{})};
 }
}

/** Reads the visual layout of every slide for the editable copy. Errors in one slide never break the import. */
export async function readPowerPointLayouts(bytes:Buffer,slideParts:string[],transcode?:ImageTranscoder):Promise<PowerPointLayouts>{
 const zip=await JSZip.loadAsync(bytes),trees=new Map<string,Xml>();
 const presentationText=await zip.file('ppt/presentation.xml')?.async('string');if(!presentationText)throw Error('Ungültige PowerPoint-Präsentation.');
 const presentation=xmlTree(presentationText),size=descendants(presentation,'sldSz',P)[0];
 const converter=new Converter(zip,trees,{cx:Number(size?.attrs.cx)||12192000,cy:Number(size?.attrs.cy)||6858000},descendants(presentation,'defaultTextStyle',P)[0],transcode);
 const slides:SlideLayout[]=[],warnings=new Set<string>();
 for(const [index,part] of slideParts.entries()){
  converter.slideNumber=index+1;
  try{slides.push(await converter.slide(part));continue}catch{}
  // Second try without layout and master (a broken layout must not cost the whole slide), then the plain text copy.
  try{slides.push(await converter.slide(part,true));warnings.add(LAYOUT_WARNINGS.standalone)}catch{slides.push({background:'#263640',elements:[]});warnings.add('Eine Folie konnte nicht vollständig gelesen werden.')}
 }
 for(const warning of converter.warnings)warnings.add(warning);
 const fonts=await readEmbeddedFonts(zip,presentation).catch(()=>({fonts:[],skipped:true}));if(fonts.skipped)warnings.add(LAYOUT_WARNINGS.fonts);
 return{slides,warnings:[...warnings],...(fonts.fonts.length?{fonts:fonts.fonts}:{}),...(converter.media.size?{media:[...converter.media.values()]}:{})};
}

const esc=(value:string)=>value.replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'} as Record<string,string>)[ch]);
const niceMax=(value:number)=>{if(value<=0)return 1;const power=10**Math.floor(Math.log10(value)),step=[1,2,2.5,5,10].find(f=>f*power>=value)!;return step*power};
/** Draws a chart from the values cached in the file (bar/column, line, area, pie, doughnut) as SVG in the frame's size. */
export function chartSvg(tree:Xml|undefined,width:number,height:number,theme:{colors:Record<string,string>},color:(node:Xml)=>string|undefined=()=>undefined):string|undefined{
 if(!tree)return undefined;
 const plot=descendants(tree,'plotArea',C)[0],chart=plot?children(plot).find(n=>n.uri===C&&/^(bar|bar3D|line|line3D|area|area3D|pie|pie3D|doughnut)Chart$/.test(n.name)):undefined;if(!chart)return undefined;
 const points=(node:Xml|undefined)=>{const list:string[]=[];for(const pt of node?descendants(node,'pt',C):[]){const idx=Number(pt.attrs.idx);if(Number.isSafeInteger(idx)&&idx>=0&&idx<500)list[idx]=descendants(pt,'v',C)[0]?.text??''}return list};
 const palette=['accent1','accent2','accent3','accent4','accent5','accent6'].map(key=>'#'+(theme.colors[key]??'608f9a'));
 const textColor='#'+(theme.colors.dk1??'000000');
 const series=kids(chart,'ser',C).slice(0,12).map((ser,index)=>{const fill=child(child(ser,'spPr',C),'solidFill');return{name:descendants(child(ser,'tx',C)??ser,'v',C)[0]?.text??`Reihe ${index+1}`,categories:points(child(ser,'cat',C)),values:points(child(ser,'val',C)).map(v=>Number(v)),color:(fill?color(fill):undefined)??palette[index%palette.length]}}).filter(s=>s.values.some(v=>Number.isFinite(v)));
 if(!series.length)return undefined;
 const w=Math.max(80,Math.round(width)),h=Math.max(60,Math.round(height)),font=Math.max(10,Math.round(Math.min(w,h)/22));
 const title=descendants(child(tree.name==='chartSpace'?descendants(tree,'chart',C)[0]??tree:tree,'title',C)??{children:[]} as unknown as Xml,'t',A).map(t=>t.text).join('').trim();
 const parts:string[]=[];let top=font*0.6;
 if(title){parts.push(`<text x="${w/2}" y="${top+font*1.2}" font-size="${font*1.3}" text-anchor="middle" font-weight="600">${esc(title)}</text>`);top+=font*2}
 const categories=series[0].categories.length?series[0].categories:series[0].values.map((_,i)=>String(i+1)),count=Math.max(categories.length,...series.map(s=>s.values.length));
 const pie=/^(pie|pie3D|doughnut)Chart$/.test(chart.name);
 const legendItems=pie?categories.slice(0,count).map((c,i)=>({label:c,color:palette[i%palette.length]})):series.map(s=>({label:s.name,color:s.color}));
 const legendHeight=legendItems.length>1||pie?font*1.8:0,bottom=h-legendHeight-font*0.4;
 if(legendHeight){let x=font;for(const item of legendItems.slice(0,12)){parts.push(`<rect x="${x}" y="${h-font*1.5}" width="${font*0.8}" height="${font*0.8}" fill="${item.color}"/><text x="${x+font}" y="${h-font*0.8}" font-size="${font*0.9}">${esc(item.label.slice(0,40))}</text>`);x+=font*2+Math.min(40,item.label.length)*font*0.55}}
 if(pie){
  const values=series[0].values.map(v=>Number.isFinite(v)&&v>0?v:0),total=values.reduce((a,b)=>a+b,0);if(!total)return undefined;
  const cx=w/2,cy=(top+bottom)/2,r=Math.max(10,Math.min(w,bottom-top)/2-font*0.5),hole=chart.name==='doughnutChart'?r*(Number(child(chart,'holeSize',C)?.attrs.val??50)/100):0;let angle=-Math.PI/2;
  values.forEach((v,i)=>{if(!v)return;const next=angle+v/total*Math.PI*2,large=next-angle>Math.PI?1:0,p=(a:number,rad:number)=>`${cx+rad*Math.cos(a)},${cy+rad*Math.sin(a)}`;
   parts.push(v===total?`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${palette[i%palette.length]}"/>`:`<path d="M${p(angle,r)} A${r},${r} 0 ${large} 1 ${p(next,r)} L${hole?p(next,hole)+` A${hole},${hole} 0 ${large} 0 ${p(angle,hole)}`:`${cx},${cy}`} Z" fill="${palette[i%palette.length]}" stroke="#fff" stroke-width="1"/>`);angle=next});
  if(hole&&values.filter(Boolean).length===1)parts.push(`<circle cx="${cx}" cy="${cy}" r="${hole}" fill="#fff"/>`);
 }else{
  const horizontal=child(chart,'barDir',C)?.attrs.val==='bar',grouping=child(chart,'grouping',C)?.attrs.val??'clustered',stacked=grouping==='stacked'||grouping==='percentStacked';
  const totals=Array.from({length:count},(_,i)=>series.reduce((sum,s)=>sum+Math.max(0,s.values[i]||0),0));
  const max=niceMax(grouping==='percentStacked'?100:stacked?Math.max(...totals):Math.max(...series.flatMap(s=>s.values.filter(Number.isFinite)),0));
  const left=font*3.2,right=w-font,plotTop=top+font*0.5,plotBottom=bottom-font*1.6,plotW=Math.max(10,right-left),plotH=Math.max(10,plotBottom-plotTop);
  for(let g=0;g<=4;g++){const value=max*g/4,label=Number.isInteger(value)?String(value):value.toFixed(1);
   if(horizontal){const x=left+plotW*g/4;parts.push(`<line x1="${x}" y1="${plotTop}" x2="${x}" y2="${plotBottom}" stroke="${textColor}" stroke-opacity="0.15"/><text x="${x}" y="${plotBottom+font*1.2}" font-size="${font*0.8}" text-anchor="middle">${label}</text>`)}
   else{const y=plotBottom-plotH*g/4;parts.push(`<line x1="${left}" y1="${y}" x2="${right}" y2="${y}" stroke="${textColor}" stroke-opacity="0.15"/><text x="${left-font*0.4}" y="${y+font*0.3}" font-size="${font*0.8}" text-anchor="end">${label}</text>`)}}
  const band=(horizontal?plotH:plotW)/count;
  categories.slice(0,count).forEach((c,i)=>{const center=(i+0.5)*band;parts.push(horizontal?`<text x="${left-font*0.4}" y="${plotTop+center+font*0.3}" font-size="${font*0.8}" text-anchor="end">${esc(c.slice(0,24))}</text>`:`<text x="${left+center}" y="${plotBottom+font*1.2}" font-size="${font*0.8}" text-anchor="middle">${esc(c.slice(0,24))}</text>`)});
  const scale=(v:number,i:number)=>(grouping==='percentStacked'&&totals[i]?v/totals[i]*100:v)/max;
  if(/^(bar|bar3D)Chart$/.test(chart.name)){
   const offsets=new Array(count).fill(0);
   series.forEach((s,k)=>{s.values.slice(0,count).forEach((v,i)=>{if(!Number.isFinite(v)||v<=0)return;const size=scale(v,i);
    const thickness=stacked?band*0.6:band*0.8/series.length,start=i*band+(stacked?band*0.2:band*0.1+thickness*k),length=(horizontal?plotW:plotH)*size,base=(horizontal?plotW:plotH)*offsets[i];if(stacked)offsets[i]+=size;
    parts.push(horizontal?`<rect x="${left+base}" y="${plotTop+start}" width="${length}" height="${thickness}" fill="${s.color}"/>`:`<rect x="${left+start}" y="${plotBottom-base-length}" width="${thickness}" height="${length}" fill="${s.color}"/>`)})});
  }else{
   series.forEach(s=>{const pts=s.values.slice(0,count).map((v,i)=>Number.isFinite(v)?`${left+(i+0.5)*band},${plotBottom-plotH*scale(v,i)}`:'').filter(Boolean);if(!pts.length)return;
    parts.push(/^area/.test(chart.name)?`<polygon points="${left+0.5*band},${plotBottom} ${pts.join(' ')} ${left+(pts.length-0.5)*band},${plotBottom}" fill="${s.color}" fill-opacity="0.6"/>`:`<polyline points="${pts.join(' ')}" fill="none" stroke="${s.color}" stroke-width="${Math.max(2,font/6)}"/>`)});
  }
  parts.push(`<line x1="${left}" y1="${plotBottom}" x2="${right}" y2="${plotBottom}" stroke="${textColor}" stroke-opacity="0.5"/>`);
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Segoe UI, Arial, sans-serif" fill="${textColor}">${parts.join('')}</svg>`;
}

/** Freeform path (a:custGeom) as SVG; path coordinates are scaled from their own extent to the shape size. */
export function customGeometrySvg(geometry:Xml,width:number,height:number,fill:string,fillOpacity:number,stroke:string|undefined,strokeWidth:number):string|undefined{
 const paths=descendants(geometry,'path',A).slice(0,64);if(!paths.length)return undefined;const parts:string[]=[];
 for(const p of paths){
  const pw=Number(p.attrs.w)||width,ph=Number(p.attrs.h)||height,sx=width/pw,sy=height/ph,pt=(n:Xml)=>`${round((Number(n.attrs.x)||0)*sx)},${round((Number(n.attrs.y)||0)*sy)}`;let d='',cx=0,cy=0;
  for(const cmd of children(p).slice(0,5000)){
   const pts=kids(cmd,'pt');
   if(cmd.name==='moveTo'&&pts[0]){d+=`M${pt(pts[0])} `;cx=(Number(pts[0].attrs.x)||0)*sx;cy=(Number(pts[0].attrs.y)||0)*sy}
   else if(cmd.name==='lnTo'&&pts[0]){d+=`L${pt(pts[0])} `;cx=(Number(pts[0].attrs.x)||0)*sx;cy=(Number(pts[0].attrs.y)||0)*sy}
   else if(cmd.name==='cubicBezTo'&&pts.length===3){d+=`C${pts.map(pt).join(' ')} `;cx=(Number(pts[2].attrs.x)||0)*sx;cy=(Number(pts[2].attrs.y)||0)*sy}
   else if(cmd.name==='quadBezTo'&&pts.length===2){d+=`Q${pts.map(pt).join(' ')} `;cx=(Number(pts[1].attrs.x)||0)*sx;cy=(Number(pts[1].attrs.y)||0)*sy}
   else if(cmd.name==='arcTo'){
    const wr=(Number(cmd.attrs.wR)||0)*sx,hr=(Number(cmd.attrs.hR)||0)*sy,st=(Number(cmd.attrs.stAng)||0)/60000*Math.PI/180,sw=(Number(cmd.attrs.swAng)||0)/60000*Math.PI/180;
    const ox=cx-wr*Math.cos(st),oy=cy-hr*Math.sin(st),ex=ox+wr*Math.cos(st+sw),ey=oy+hr*Math.sin(st+sw);d+=`A${round(wr)},${round(hr)} 0 ${Math.abs(sw)>Math.PI?1:0} ${sw>0?1:0} ${round(ex)},${round(ey)} `;cx=ex;cy=ey;
   }else if(cmd.name==='close')d+='Z ';
  }
  if(d)parts.push(`<path d="${d.trim()}"${p.attrs.fill==='none'?' fill="none"':''}/>`);
 }
 if(!parts.length)return undefined;const pad=stroke?strokeWidth/2:0;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${round(width)}" height="${round(height)}" viewBox="${-pad} ${-pad} ${round(width+pad*2)} ${round(height+pad*2)}" preserveAspectRatio="none"><g fill="${fill}" fill-opacity="${fillOpacity}" stroke="${stroke??'none'}" stroke-width="${strokeWidth}">${parts.join('')}</g></svg>`;
}

const FONT_LIMIT=10*1024*1024,FONT_TOTAL=30*1024*1024;
const isFont=(bytes:Buffer)=>bytes.length>12&&['00010000','4f54544f','74727565','74746366'].includes(bytes.subarray(0,4).toString('hex'));
/**
 * Embedded fonts (p:embeddedFontLst). Plain TrueType/OpenType data is used as is; Embedded OpenType is unpacked unless it is MTX-compressed.
 * The licence bits of the font decide: restricted fonts are never passed on.
 */
export function unpackEmbeddedFont(bytes:Buffer):Buffer|undefined{
 const allowed=(font:Buffer)=>{const tables=font.readUInt16BE(4);for(let i=0;i<Math.min(tables,64);i++){const at=12+i*16;if(at+16>font.length)break;if(font.toString('latin1',at,at+4)==='OS/2'){const offset=font.readUInt32BE(at+8);return offset+10>font.length||(font.readUInt16BE(offset+8)&0x000f)!==0x0002}}return true};
 if(isFont(bytes))return allowed(bytes)?bytes:undefined;
 if(bytes.length<82||bytes.readUInt16LE(34)!==0x504c)return undefined;
 const total=bytes.readUInt32LE(0),size=bytes.readUInt32LE(4),flags=bytes.readUInt32LE(12),fsType=bytes.readUInt16LE(32);
 if((fsType&0x000f)===0x0002||flags&0x4||total>bytes.length||size>total)return undefined;
 let font=Buffer.from(bytes.subarray(total-size,total));if(flags&0x10000000)font=Buffer.from(font.map(byte=>byte^0x50));
 return isFont(font)&&allowed(font)?font:undefined;
}
async function readEmbeddedFonts(zip:JSZip,presentation:Xml){
 const list=descendants(presentation,'embeddedFont',P);if(!list.length)return{fonts:[] as EmbeddedFont[],skipped:false};
 const relsText=await zip.file('ppt/_rels/presentation.xml.rels')?.async('string'),rels=relsText?relations(xmlTree(relsText)):[];
 const fonts:EmbeddedFont[]=[];let skipped=false,total=0;
 for(const item of list.slice(0,40)){
  const family=child(item,'font',P)?.attrs.typeface?.slice(0,120);if(!family)continue;
  for(const [tag,bold,italic] of [['regular',false,false],['bold',true,false],['italic',false,true],['boldItalic',true,true]] as const){
   const id=child(item,tag,P)?.attrs[`{${R}}id`];if(!id)continue;const rel=rels.find(r=>r.id===id&&!r.external);const entry=rel?zip.file(resolvePart('ppt/presentation.xml',rel.target)):null;if(!entry){skipped=true;continue}
   const bytes=await entry.async('nodebuffer');const font=bytes.length<=FONT_LIMIT?unpackEmbeddedFont(bytes):undefined;
   if(!font||total+font.length>FONT_TOTAL){skipped=true;continue}total+=font.length;fonts.push({family,bold,italic,data:font.toString('base64')});
  }
 }
 return{fonts,skipped};
}
