import path from 'node:path';
import JSZip from 'jszip';
import {A,P,R,children,descendants,relations,resolvePart,xmlTree,type Relation,type Xml} from './PowerPointImport';

/** Element of the editable copy on the 1920×1080 canvas, without id (the repository assigns ids). */
export type LayoutElement={type:'text'|'image'|'shape';name:string;x:number;y:number;width:number;height:number;rotation:number;opacity:number;locked:false;visible:true;zIndex:number;properties:Record<string,string|number|boolean>;
 /** PowerPoint shape ids of the element and its groups, only used to resolve click builds; removed before saving. */
 shapeIds?:string[]};
/** A click build of the original: the shape appears ('in') or disappears ('out') at the given click (0 = when the slide starts). */
export type SlideBuild={shapeId:string;click:number;kind:'in'|'out'};
export type SlideLayout={background:string;backgroundImage?:string;elements:LayoutElement[];builds?:SlideBuild[]};
export type ImageTranscoder=(bytes:Buffer,mime:string)=>Promise<{bytes:Buffer;mime:string}|null>;
export type PowerPointLayouts={slides:SlideLayout[];warnings:string[]};

export const LAYOUT_WARNINGS={
 images:'Einige Bilder liegen in einem Format vor, das nicht angezeigt werden kann, oder sind zu groß; sie wurden ausgelassen.',
 frames:'Einige Diagramme, SmartArt-Grafiken oder eingebettete Objekte konnten nicht nachgebaut werden und fehlen in der bearbeitbaren Kopie.',
 builds:'Klick-Animationen wurden als einzelne Folienschritte übernommen.',
 standalone:'Bei einigen Folien konnten Layout oder Master nicht gelesen werden; sie wurden ohne deren Vorgaben übernommen.',
} as const;

const W=1920,H=1080,IMAGE_LIMIT=16*1024*1024,IMAGE_SOURCE_LIMIT=64*1024*1024,IMAGE_TOTAL=128*1024*1024,XML_LIMIT=32*1024*1024,TRANSCODE_FROM=4*1024*1024;
const IMAGE_TYPES:Record<string,string>={'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.bmp':'image/bmp','.webp':'image/webp','.svg':'image/svg+xml','.emf':'image/emf','.wmf':'image/wmf','.tif':'image/tiff','.tiff':'image/tiff'};
/** Shown directly by the renderer; other formats (EMF/WMF, TIFF) need the transcoder of the app. */
const DIRECT=new Set(['image/png','image/jpeg','image/gif','image/bmp','image/webp','image/svg+xml']);
const SHAPES:Record<string,string>={rect:'rectangle',roundRect:'rounded',ellipse:'ellipse',triangle:'triangle',diamond:'diamond',pentagon:'pentagon',hexagon:'hexagon',octagon:'octagon',star5:'star',rightArrow:'arrow',chevron:'chevron',parallelogram:'parallelogram',trapezoid:'trapezoid',heart:'heart',cloud:'cloud',wedgeRectCallout:'speech',plus:'cross',lightningBolt:'lightning'};
const TEXT_STYLE:Record<string,string>={title:'titleStyle',ctrTitle:'titleStyle',body:'bodyStyle',subTitle:'bodyStyle',obj:'bodyStyle'};

/** SmartArt drawings (dsp) use the same shape structure as slides, in their own namespace. */
const DSP='http://schemas.microsoft.com/office/drawing/2008/diagram',C='http://schemas.openxmlformats.org/drawingml/2006/chart';
const same=(uri:string,wanted:string)=>uri===wanted||(wanted===P&&uri===DSP);
const child=(node:Xml|undefined,name:string,uri=A)=>node?children(node).find(n=>n.name===name&&same(n.uri,uri)):undefined;
const kids=(node:Xml|undefined,name:string,uri=A)=>node?children(node).filter(n=>n.name===name&&same(n.uri,uri)):[];
const num=(value:string|undefined)=>{const n=Number(value);return value!==undefined&&Number.isFinite(n)?n:undefined};
const round=(n:number)=>Math.round(n*10)/10;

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
 private images=new Map<string,string|null>();private imageTotal=0;readonly warnings=new Set<string>();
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
  const slide=await this.load(slidePart),layout=standalone?undefined:await this.related(slide,'slideLayout'),master=layout?await this.related(layout,'slideMaster'):undefined,themePart=master?await this.related(master,'theme'):undefined;
  const theme=this.theme(themePart?.tree),chain=[slide,layout,master].filter(Boolean) as Part[];
  const map:Record<string,string>={bg1:'lt1',tx1:'dk1',bg2:'lt2',tx2:'dk2',...Object.fromEntries(Object.entries(master?descendants(master.tree,'clrMap',P)[0]?.attrs??{}:{}))};
  const override=descendants(slide.tree,'overrideClrMapping',A)[0];if(override)Object.assign(map,override.attrs);
  const bg=this.background(chain,theme,map);
  let backgroundImage:string|undefined;
  if(bg.image){const owner=chain.find(p=>descendants(p.tree,'bg',P)[0]&&descendants(descendants(p.tree,'bg',P)[0],'blipFill',A).length)??slide;backgroundImage=await this.image(owner,descendants(bg.image,'blip',A)[0]?.attrs[`{${R}}embed`])}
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
 /** Entrance and exit effects of the main sequence, by click. Emphasis and motion effects are not rebuilt. */
 private builds(tree:Xml):SlideBuild[]{
  const main=descendants(tree,'cTn',P).find(n=>n.attrs.nodeType==='mainSeq');if(!main)return[];
  const groups=children(child(main,'childTnLst',P)??main).filter(n=>n.name==='par'&&n.uri===P);let click=0;const result:SlideBuild[]=[];
  for(const group of groups){
   const effects=descendants(group,'cTn',P).filter(n=>n.attrs.presetClass==='entr'||n.attrs.presetClass==='exit');if(!effects.length)continue;
   const trigger=descendants(group,'cTn',P).find(n=>n.attrs.nodeType)?.attrs.nodeType;if(trigger==='clickEffect')click++;
   for(const effect of effects){const id=descendants(effect,'spTgt',P)[0]?.attrs.spid;if(id&&/^\d+$/.test(id))result.push({shapeId:id,click,kind:effect.attrs.presetClass==='entr'?'in':'out'})}
  }
  return result;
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
   const box=this.box(child(child(node,'spPr',P),'xfrm'));const blip=descendants(node,'blip',A)[0];if(!box||!blip)return z;
   const src=await this.image(part,blip.attrs[`{${R}}embed`]);if(!src)return z;
   out.push({type:'image',name,...this.place(box,group),opacity:1,locked:false,visible:true,zIndex:z,properties:{src,fit:'cover',...(box.flipH?{flipX:true}:{}),...(box.flipV?{flipY:true}:{})}});return z+1;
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
   if(blip){const src=await this.image(part,blip.attrs[`{${R}}embed`]);if(src){out.push({type:'image',...base,properties:{src,fit:'contain'}});return z+1}}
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
  if(visibleFill||strokeColor){
   const properties:Record<string,string|number|boolean>={shapeKind,fill:visibleFill?fill!.color:'#ffffff',fillEnabled:Boolean(visibleFill),...(visibleFill&&fill!.alpha!==undefined&&fill!.alpha<1?{fillOpacity:round(fill!.alpha*100)}:{}),...(fill?.gradient?{fillMode:'linear',fillGradientEnd:fill.gradient.end,fillGradientAngle:fill.gradient.angle}:{}),strokeWidth,...(strokeColor?{stroke:strokeColor}:{}),...(shapeKind==='rounded'?{radius:round(Math.min(placed.width,placed.height)*0.16667)}:{})};
   if(fill?.image){const src=await this.image(part,descendants(fill.image,'blip',A)[0]?.attrs[`{${R}}embed`]);if(src){out.push({type:'image',name,...placed,opacity:1,locked:false,visible:true,zIndex:z,properties:{src,fit:'cover'}});z++}}
   else{out.push({type:'shape',name,...placed,opacity:1,locked:false,visible:true,zIndex:z,properties});z++}
  }
  const textBox=this.box(child(node,'txXfrm',P)),textPlaced=textBox?this.place(textBox,group):placed,text=this.text(node,sources,ph,ctx,textPlaced);
  if(text){out.push({type:'text',name,...textPlaced,opacity:1,locked:false,visible:true,zIndex:z,properties:{...text,...(box.flipH?{flipX:true}:{})}});z++}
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
  const runs:Array<{text:string;style:Style}>=[];let first:Style|undefined,align:string|undefined,lineHeight:number|undefined;
  paragraphs.forEach((p,index)=>{
   const pPr=child(p,'pPr'),level=Math.min(8,num(pPr?.attrs.lvl)??0),chain=[pPr,...levelChain(level)].filter(Boolean) as Xml[];
   const parts=children(p).filter(n=>n.name==='r'||n.name==='br'||n.name==='fld');
   const paragraphStyle=styleOf(parts.map(r=>child(r,'rPr')).find(Boolean),chain);
   if(index>0)runs.push({text:'\n',style:runs.at(-1)?.style??paragraphStyle});
   const plain=parts.map(r=>r.name==='br'?'\n':descendants(r,'t',A).map(t=>t.text).join('')).join('');if(!plain.trim())return;
   if(!first){first=paragraphStyle;align=chain.map(n=>n.attrs.algn).find(Boolean);const spacing=chain.map(n=>child(child(n,'lnSpc'),'spcPct')?.attrs.val).find(Boolean);lineHeight=spacing?Number(spacing)/100000:undefined}
   const bullet=chain.find(n=>child(n,'buNone')||child(n,'buChar')||child(n,'buAutoNum'));const char=bullet&&!child(bullet,'buNone')?(child(bullet,'buChar')?.attrs.char??'•'):'';
   if(char)runs.push({text:`${char} `,style:paragraphStyle});
   for(const r of parts)runs.push({text:r.name==='br'?'\n':descendants(r,'t',A).map(t=>t.text).join(''),style:r.name==='br'?paragraphStyle:styleOf(child(r,'rPr'),chain)});
  });
  if(!first)return undefined;
  // Trim empty paragraphs at both ends, like the plain text.
  while(runs.length&&!runs[0].text.trim())runs.shift();while(runs.length&&!runs.at(-1)!.text.trim())runs.pop();
  const text=runs.map(r=>r.text).join('');if(!text)return undefined;
  const base=first,keys:Array<keyof Style>=['size','bold','italic','underline','color','font'];
  const rich=runs.some(r=>r.text.trim()&&keys.some(k=>r.style[k]!==base[k]));
  const textRuns=rich?JSON.stringify(runs.filter(r=>r.text).map(r=>({text:r.text,...Object.fromEntries(keys.filter(k=>r.style[k]!==base[k]).map(k=>[k,r.style[k]]))}))):undefined;
  const anchor=pick('anchor'),inset=(num(pick('lIns'))??91440)*this.scale;
  return{text,fontFamily:base.font,fontSize:base.size,fontWeight:base.bold?700:400,...(base.italic?{fontStyle:'italic'}:{}),...(base.underline?{textDecoration:'underline'}:{}),color:base.color,align:({ctr:'center',r:'right',just:'justify',dist:'justify'} as Record<string,string>)[align??'']??'left',verticalAlign:anchor==='ctr'?'center':anchor==='b'?'bottom':'top',lineHeight:round((lineHeight??1)*1.2*100)/100,padding:round(Math.min(inset,placed.width/4)),...(textRuns?{textRuns}:{})};
 }
}

/** Reads the visual layout of every slide for the editable copy. Errors in one slide never break the import. */
export async function readPowerPointLayouts(bytes:Buffer,slideParts:string[],transcode?:ImageTranscoder):Promise<PowerPointLayouts>{
 const zip=await JSZip.loadAsync(bytes),trees=new Map<string,Xml>();
 const presentationText=await zip.file('ppt/presentation.xml')?.async('string');if(!presentationText)throw Error('Ungültige PowerPoint-Präsentation.');
 const presentation=xmlTree(presentationText),size=descendants(presentation,'sldSz',P)[0];
 const converter=new Converter(zip,trees,{cx:Number(size?.attrs.cx)||12192000,cy:Number(size?.attrs.cy)||6858000},descendants(presentation,'defaultTextStyle',P)[0],transcode);
 const slides:SlideLayout[]=[],warnings=new Set<string>();
 for(const part of slideParts){
  try{slides.push(await converter.slide(part));continue}catch{}
  // Second try without layout and master (a broken layout must not cost the whole slide), then the plain text copy.
  try{slides.push(await converter.slide(part,true));warnings.add(LAYOUT_WARNINGS.standalone)}catch{slides.push({background:'#263640',elements:[]});warnings.add('Eine Folie konnte nicht vollständig gelesen werden.')}
 }
 for(const warning of converter.warnings)warnings.add(warning);
 return{slides,warnings:[...warnings]};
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
