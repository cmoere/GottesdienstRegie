import path from 'node:path';
import JSZip from 'jszip';
import {A,P,R,children,descendants,relations,resolvePart,xmlTree,type Relation,type Xml} from './PowerPointImport';

/** Element of the editable copy on the 1920×1080 canvas, without id (the repository assigns ids). */
export type LayoutElement={type:'text'|'image'|'shape';name:string;x:number;y:number;width:number;height:number;rotation:number;opacity:number;locked:false;visible:true;zIndex:number;properties:Record<string,string|number|boolean>};
export type SlideLayout={background:string;backgroundImage?:string;elements:LayoutElement[]};
export type PowerPointLayouts={slides:SlideLayout[];warnings:string[]};

export const LAYOUT_WARNINGS={
 images:'Einige Bilder liegen in einem Format vor, das nicht angezeigt werden kann (zum Beispiel EMF/WMF), oder sind zu groß; sie wurden ausgelassen.',
 frames:'Tabellen wurden als Text übernommen; Diagramme, SmartArt und eingebettete Objekte fehlen in der bearbeitbaren Kopie.',
} as const;

const W=1920,H=1080,IMAGE_LIMIT=16*1024*1024,IMAGE_TOTAL=96*1024*1024,XML_LIMIT=32*1024*1024;
const IMAGE_TYPES:Record<string,string>={'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.bmp':'image/bmp','.webp':'image/webp','.svg':'image/svg+xml'};
const SHAPES:Record<string,string>={rect:'rectangle',roundRect:'rounded',ellipse:'ellipse',triangle:'triangle',diamond:'diamond',pentagon:'pentagon',hexagon:'hexagon',octagon:'octagon',star5:'star',rightArrow:'arrow',chevron:'chevron',parallelogram:'parallelogram',trapezoid:'trapezoid',heart:'heart',cloud:'cloud',wedgeRectCallout:'speech',plus:'cross',lightningBolt:'lightning'};
const TEXT_STYLE:Record<string,string>={title:'titleStyle',ctrTitle:'titleStyle',body:'bodyStyle',subTitle:'bodyStyle',obj:'bodyStyle'};

const child=(node:Xml|undefined,name:string,uri=A)=>node?children(node).find(n=>n.name===name&&n.uri===uri):undefined;
const kids=(node:Xml|undefined,name:string,uri=A)=>node?children(node).filter(n=>n.name===name&&n.uri===uri):[];
const num=(value:string|undefined)=>{const n=Number(value);return value!==undefined&&Number.isFinite(n)?n:undefined};
const round=(n:number)=>Math.round(n*10)/10;

type Part={part:string;tree:Xml;rels:Relation[]};
type Theme={colors:Record<string,string>;major:string;minor:string;fills:Xml[];backgrounds:Xml[]};
type Box={x:number;y:number;cx:number;cy:number;rot:number;flipH:boolean;flipV:boolean};
type Fill={color:string;alpha?:number;gradient?:{end:string;angle:number};image?:Xml};
type Group={off:{x:number;y:number};scale:{x:number;y:number}};

function hexToRgb(hex:string){const n=parseInt(hex,16);return[(n>>16)&255,(n>>8)&255,n&255]}
function rgbToHex([r,g,b]:number[]){return '#'+[r,g,b].map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('')}
function rgbToHsl([r,g,b]:number[]){r/=255;g/=255;b/=255;const max=Math.max(r,g,b),min=Math.min(r,g,b),l=(max+min)/2;if(max===min)return[0,0,l];const d=max-min,s=l>0.5?d/(2-max-min):d/(max+min);const h=max===r?(g-b)/d+(g<b?6:0):max===g?(b-r)/d+2:(r-g)/d+4;return[h/6,s,l]}
function hslToRgb([h,s,l]:number[]){if(!s)return[l*255,l*255,l*255];const q=l<0.5?l*(1+s):l+s-l*s,p=2*l-q,f=(t:number)=>{t=(t+1)%1;return t<1/6?p+(q-p)*6*t:t<1/2?q:t<2/3?p+(q-p)*(2/3-t)*6:p};return[f(h+1/3)*255,f(h)*255,f(h-1/3)*255]}

class Converter{
 private images=new Map<string,string|null>();private imageTotal=0;readonly warnings=new Set<string>();
 constructor(private zip:JSZip,private trees:Map<string,Xml>,private size:{cx:number;cy:number},private defaultText:Xml|undefined){}
 get scale(){return Math.min(W/this.size.cx,H/this.size.cy)}
 get offset(){return{x:(W-this.size.cx*this.scale)/2,y:(H-this.size.cy*this.scale)/2}}
 async xml(part:string){const cached=this.trees.get(part);if(cached)return cached;const entry=this.zip.file(part);if(!entry)throw Error('Ein benötigter PowerPoint-Dateiteil fehlt.');const text=await entry.async('string');if(text.length>XML_LIMIT)throw Error('Entpackte PowerPoint-Datei ist zu groß.');const tree=xmlTree(text);this.trees.set(part,tree);return tree}
 async load(part:string):Promise<Part>{const relPart=path.posix.join(path.posix.dirname(part),'_rels',path.posix.basename(part)+'.rels');return{part,tree:await this.xml(part),rels:this.zip.file(relPart)?relations(await this.xml(relPart)):[]}}
 async related(from:Part,type:string){const rel=from.rels.find(r=>r.type===R+'/'+type&&!r.external);return rel?this.load(resolvePart(from.part,rel.target)):undefined}
 async image(from:Part,id:string|undefined){
  const rel=id?from.rels.find(r=>r.id===id&&!r.external):undefined;if(!rel)return undefined;
  const part=resolvePart(from.part,rel.target);if(this.images.has(part))return this.images.get(part)??undefined;
  const mime=IMAGE_TYPES[path.posix.extname(part).toLowerCase()],entry=this.zip.file(part);let value:string|null=null;
  if(mime&&entry){const bytes=await entry.async('nodebuffer');if(bytes.length<=IMAGE_LIMIT&&this.imageTotal+bytes.length<=IMAGE_TOTAL){this.imageTotal+=bytes.length;value=`data:${mime};base64,${bytes.toString('base64')}`}}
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
 async slide(slidePart:string):Promise<SlideLayout>{
  const slide=await this.load(slidePart),layout=await this.related(slide,'slideLayout'),master=layout?await this.related(layout,'slideMaster'):undefined,themePart=master?await this.related(master,'theme'):undefined;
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
  const ctx={theme,map,master,layoutPh,masterPh,match};
  const showMaster=(part:Part)=>part.tree.attrs.showMasterSp!=='0';
  if(master&&layout&&showMaster(slide)&&showMaster(layout))for(const node of this.tree(master))z=await this.shape(node,master,ctx,elements,z,{off:{x:0,y:0},scale:{x:1,y:1}},true);
  if(layout&&showMaster(slide))for(const node of this.tree(layout))z=await this.shape(node,layout,ctx,elements,z,{off:{x:0,y:0},scale:{x:1,y:1}},true);
  for(const node of this.tree(slide))z=await this.shape(node,slide,ctx,elements,z,{off:{x:0,y:0},scale:{x:1,y:1}},false);
  return{background:bg.color==='transparent'?'#000000':bg.color,...(backgroundImage?{backgroundImage}:{}),elements};
 }
 private tree(part:Part){const spTree=descendants(part.tree,'spTree',P)[0];return spTree?children(spTree):[]}
 private async shape(node:Xml,part:Part,ctx:any,out:LayoutElement[],z:number,group:Group,inherited:boolean):Promise<number>{
  if(node.uri!==P)return z;
  const nv=children(node).find(n=>n.name.startsWith('nv')),cNvPr=nv?child(nv,'cNvPr',P):undefined;if(cNvPr?.attrs.hidden==='1'||cNvPr?.attrs.hidden==='true')return z;
  const name=(cNvPr?.attrs.name||'PowerPoint').slice(0,120);
  if(node.name==='grpSp'){
   const x=child(child(node,'grpSpPr',P),'xfrm'),box=this.box(x),chOff=child(x,'chOff'),chExt=child(x,'chExt');
   let inner=group;if(box&&chOff&&chExt){const cx=num(chExt.attrs.cx)||1,cy=num(chExt.attrs.cy)||1,sx=box.cx/cx,sy=box.cy/cy;inner={off:{x:group.off.x+(box.x-(num(chOff.attrs.x)??0)*sx)*group.scale.x,y:group.off.y+(box.y-(num(chOff.attrs.y)??0)*sy)*group.scale.y},scale:{x:group.scale.x*sx,y:group.scale.y*sy}}}
   for(const c of children(node))z=await this.shape(c,part,ctx,out,z,inner,inherited);return z;
  }
  if(node.name==='pic'){
   const box=this.box(child(child(node,'spPr',P),'xfrm'));const blip=descendants(node,'blip',A)[0];if(!box||!blip)return z;
   const src=await this.image(part,blip.attrs[`{${R}}embed`]);if(!src)return z;
   out.push({type:'image',name,...this.place(box,group),opacity:1,locked:false,visible:true,zIndex:z,properties:{src,fit:'cover',...(box.flipH?{flipX:true}:{}),...(box.flipV?{flipY:true}:{})}});return z+1;
  }
  if(node.name==='graphicFrame'){
   const box=this.box(child(node,'xfrm',P));const table=descendants(node,'tbl',A)[0];this.warnings.add(LAYOUT_WARNINGS.frames);
   if(!box||!table)return z;
   const rows=descendants(table,'tr',A).map(tr=>descendants(tr,'tc',A).map(tc=>descendants(tc,'t',A).map(t=>t.text).join('').trim()).join('   ')).filter(Boolean);
   if(!rows.length)return z;const color=ctx.theme.colors[ctx.map.tx1??'dk1']??'000000';
   out.push({type:'text',name,...this.place(box,group),opacity:1,locked:false,visible:true,zIndex:z,properties:{text:rows.join('\n'),fontFamily:ctx.theme.minor||'Cera Pro',fontSize:round(18*12700*this.scale),fontWeight:400,color:'#'+color,align:'left',verticalAlign:'top',lineHeight:1.3,padding:8}});return z+1;
  }
  if(node.name!=='sp')return z;
  const ph=descendants(nv??node,'ph',P)[0];
  if(inherited&&ph)return z;// layout/master placeholders are prompts, never shown on the slide
  const layoutSp=ph&&!inherited?ctx.match(ctx.layoutPh,ph):undefined,masterSp=ph?ctx.match(ctx.masterPh,descendants(layoutSp??node,'ph',P)[0]??ph,true):undefined;
  const sources=[node,layoutSp,masterSp].filter(Boolean) as Xml[];
  const xfrm=sources.map(s=>child(child(s,'spPr',P),'xfrm')).find(Boolean),box=this.box(xfrm);if(!box)return z;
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
  const text=this.text(node,sources,ph,ctx,placed);
  if(text){out.push({type:'text',name,...placed,opacity:1,locked:false,visible:true,zIndex:z,properties:{...text,...(box.flipH?{flipX:true}:{})}});z++}
  return z;
 }
 /** One text element per shape; formatting comes from the first run, inherited through layout, master and theme. */
 private text(node:Xml,sources:Xml[],ph:Xml|undefined,ctx:any,placed:{width:number;height:number}){
  const body=child(node,'txBody',P);if(!body)return undefined;
  const paragraphs=kids(body,'p');if(!paragraphs.some(p=>descendants(p,'t',A).some(t=>t.text.trim())))return undefined;
  const type=ph?.attrs.type??(ph?'body':undefined),styleName=type?TEXT_STYLE[type]??'otherStyle':'otherStyle';
  const master=ctx.master as Part|undefined,txStyles=master?descendants(master.tree,'txStyles',P)[0]:undefined;
  const levelChain=(level:number)=>{const tag=`lvl${level+1}pPr`;return[...sources.map(s=>child(child(child(s,'txBody',P),'lstStyle'),tag)),child(child(txStyles,styleName,P),tag),child(this.defaultText,tag)].filter(Boolean) as Xml[]};
  const bodyPr=sources.map(s=>child(child(s,'txBody',P),'bodyPr'));
  const pick=(key:string)=>bodyPr.map(b=>b?.attrs[key]).find(v=>v!==undefined);
  const autofit=bodyPr.map(b=>child(b,'normAutofit')).find(Boolean),fontScale=(num(autofit?.attrs.fontScale)??100000)/100000;
  let first:{size?:number;bold?:boolean;italic?:boolean;color?:{hex:string;alpha:number};font?:string;align?:string;lineHeight?:number}|undefined;const lines:string[]=[];
  for(const p of paragraphs){
   const pPr=child(p,'pPr'),level=Math.min(8,num(pPr?.attrs.lvl)??0),chain=[pPr,...levelChain(level)].filter(Boolean) as Xml[];
   const runs=children(p).filter(n=>n.name==='r'||n.name==='br'||n.name==='fld');let line='';for(const r of runs)line+=r.name==='br'?'\n':descendants(r,'t',A).map(t=>t.text).join('');
   if(!line.trim()){lines.push('');continue}
   const bullet=chain.find(n=>child(n,'buNone')||child(n,'buChar')||child(n,'buAutoNum'));
   const char=bullet&&!child(bullet,'buNone')?(child(bullet,'buChar')?.attrs.char??'•'):'';
   lines.push((char?`${char} `:'')+line);
   if(!first){
    const rPr=runs.map(r=>child(r,'rPr')).find(Boolean),defs=chain.map(n=>child(n,'defRPr')),all=[rPr,...defs].filter(Boolean) as Xml[];
    const attr=(key:string)=>all.map(n=>n.attrs[key]).find(v=>v!==undefined);
    const colorNode=all.find(n=>child(n,'solidFill')),latin=all.map(n=>child(n,'latin')?.attrs.typeface).find(Boolean);
    const spacing=chain.map(n=>child(child(n,'lnSpc'),'spcPct')?.attrs.val).find(Boolean);
    first={size:num(attr('sz')),bold:['1','true'].includes(attr('b')??''),italic:['1','true'].includes(attr('i')??''),color:colorNode?this.color(child(colorNode,'solidFill'),ctx.theme,ctx.map):undefined,font:latin==='+mj-lt'?ctx.theme.major:latin==='+mn-lt'?ctx.theme.minor:latin,align:chain.map(n=>n.attrs.algn).find(Boolean),lineHeight:spacing?Number(spacing)/100000:undefined};
   }
  }
  const text=lines.join('\n').replace(/^\n+|\n+$/g,'');if(!text||!first)return undefined;
  const size=(first.size??1800)/100*12700*this.scale*fontScale,fontRef=child(child(node,'style',P),'fontRef'),color=first.color??(fontRef?this.color(fontRef,ctx.theme,ctx.map):undefined)??this.color({children:[{name:'schemeClr',uri:A,attrs:{val:'tx1'},namespaces:{},children:[],text:''}]} as unknown as Xml,ctx.theme,ctx.map);
  const anchor=pick('anchor'),inset=(num(pick('lIns'))??91440)*this.scale;
  return{text,fontFamily:first.font||(type==='title'||type==='ctrTitle'?ctx.theme.major:ctx.theme.minor)||'Cera Pro',fontSize:round(Math.max(6,size)),fontWeight:first.bold?700:400,...(first.italic?{fontStyle:'italic'}:{}),color:color?.hex??'#000000',align:({ctr:'center',r:'right',just:'justify',dist:'justify'} as Record<string,string>)[first.align??'']??'left',verticalAlign:anchor==='ctr'?'center':anchor==='b'?'bottom':'top',lineHeight:round((first.lineHeight??1)*1.2*100)/100,padding:round(Math.min(inset,placed.width/4))};
 }
}

/** Reads the visual layout of every slide for the editable copy. Errors in one slide never break the import. */
export async function readPowerPointLayouts(bytes:Buffer,slideParts:string[]):Promise<PowerPointLayouts>{
 const zip=await JSZip.loadAsync(bytes),trees=new Map<string,Xml>();
 const presentationText=await zip.file('ppt/presentation.xml')?.async('string');if(!presentationText)throw Error('Ungültige PowerPoint-Präsentation.');
 const presentation=xmlTree(presentationText),size=descendants(presentation,'sldSz',P)[0];
 const converter=new Converter(zip,trees,{cx:Number(size?.attrs.cx)||12192000,cy:Number(size?.attrs.cy)||6858000},descendants(presentation,'defaultTextStyle',P)[0]);
 const slides:SlideLayout[]=[],warnings=new Set<string>();
 for(const part of slideParts){try{slides.push(await converter.slide(part))}catch{slides.push({background:'#263640',elements:[]});warnings.add('Eine Folie konnte nicht vollständig gelesen werden.')}}
 for(const warning of converter.warnings)warnings.add(warning);
 return{slides,warnings:[...warnings]};
}
