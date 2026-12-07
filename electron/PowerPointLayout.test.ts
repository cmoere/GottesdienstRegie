import {afterEach,describe,expect,it,vi} from 'vitest';
import JSZip from 'jszip';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {inspectPowerPoint} from './PowerPointImport';
import {LAYOUT_WARNINGS,autoNumber,readPowerPointLayouts,unpackEmbeddedFont} from './PowerPointLayout';
import {PresentationRepository} from './PresentationRepository';

const fixture=path.join(__dirname,'..','tests','fixtures','powerpoint','layout-sample.pptx');
const dirs:string[]=[];afterEach(async()=>{for(const dir of dirs.splice(0))await fs.rm(dir,{recursive:true,force:true})});
async function layouts(bytes:Buffer){const inspection=await inspectPowerPoint(bytes);return readPowerPointLayouts(bytes,inspection.slides.map(slide=>slide.part))}
const texts=(slide:{elements:any[]})=>slide.elements.filter(e=>e.type==='text').map(e=>e.properties.text);

describe('PowerPoint layout for the editable copy',()=>{
 it('places placeholders from layout and master on the 1920×1080 canvas with theme fonts and colours (4:3 letterboxed)',async()=>{
  const [title]=(await layouts(await fs.readFile(fixture))).slides;
  const heading=title.elements.find(e=>e.properties.text==='Willkommen zum Gottesdienst')!,subtitle=title.elements.find(e=>e.properties.text==='Philippus Gemeinde')!;
  // 4:3 slide: scale 1080/6858000, 240 px margin left and right.
  expect(heading).toMatchObject({type:'text',x:348,y:335.5,width:1224,height:231.5});
  expect(heading.properties).toMatchObject({fontFamily:'Calibri',fontSize:88,color:'#000000',align:'center',verticalAlign:'center'});
  expect(subtitle.properties).toMatchObject({fontSize:64,color:'#404040',align:'center'});expect(title.background).toBe('#ffffff');
 });
 it('keeps bullets from the master, slide backgrounds, pictures, filled shapes with their text, tables and italic text boxes',async()=>{
  const result=await layouts(await fs.readFile(fixture)),[,agenda,media]=result.slides;
  expect(texts(agenda)).toContain('• Lobpreis\n• Predigt');expect(agenda.background).toBe('#263640');
  const picture=media.elements.find(e=>e.type==='image')!;expect(picture).toMatchObject({x:384,y:144,width:576,height:288});expect(String(picture.properties.src)).toMatch(/^data:image\/png;base64,/);
  const shape=media.elements.find(e=>e.type==='shape')!;expect(shape.properties).toMatchObject({shapeKind:'rounded',fill:'#608f9a',fillEnabled:true});
  const label=media.elements.find(e=>e.properties.text==='Kollekte')!;expect(label.properties).toMatchObject({fontSize:80,fontWeight:700,color:'#ffffff',align:'center'});expect(label.zIndex).toBeGreaterThan(shape.zIndex);
  expect(texts(media)).toContain('Lied   Nr.\nGroßer Gott   331');expect(media.elements.find(e=>e.properties.text==='Hinweis')!.properties.fontStyle).toBe('italic');
  expect(result.warnings).not.toContain(LAYOUT_WARNINGS.frames);
 });
 async function withMedia(extension:string){
  const zip=await JSZip.loadAsync(await fs.readFile(fixture)),rels='ppt/slides/_rels/slide3.xml.rels';
  const media=Object.keys(zip.files).find(name=>/^ppt\/media\/.+\.png$/.test(name))!,renamed=media.replace(/\.png$/,extension);zip.file(renamed,await zip.file(media)!.async('nodebuffer'));zip.remove(media);
  zip.file(rels,(await zip.file(rels)!.async('string')).replace(path.posix.basename(media),path.posix.basename(renamed)));return zip.generateAsync({type:'nodebuffer'});
 }
 it('keeps EMF/WMF pictures for the SVG drawing in the app and leaves out TIFF without a converter',async()=>{
  const emf=await layouts(await withMedia('.emf'));expect(String(emf.slides[2].elements.find(e=>e.type==='image')!.properties.src)).toMatch(/^data:image\/emf;base64,/);
  const tiff=await layouts(await withMedia('.tiff'));expect(tiff.slides[2].elements.some(e=>e.type==='image')).toBe(false);expect(tiff.warnings).toContain(LAYOUT_WARNINGS.images);
 });
 it('converts formats and large pictures through the app converter when one is available',async()=>{
  const bytes=await withMedia('.tiff'),inspection=await inspectPowerPoint(bytes);const transcode=vi.fn(async()=>({bytes:Buffer.from('jpeg'),mime:'image/jpeg'}));
  const result=await readPowerPointLayouts(bytes,inspection.slides.map(s=>s.part),transcode);
  expect(transcode).toHaveBeenCalledWith(expect.any(Buffer),'image/tiff');expect(result.slides[2].elements.find(e=>e.type==='image')!.properties.src).toBe('data:image/jpeg;base64,'+Buffer.from('jpeg').toString('base64'));expect(result.warnings).not.toContain(LAYOUT_WARNINGS.images);
 });
 it('maps grouped shapes through the group transform',async()=>{
  const zip=await JSZip.loadAsync(await fs.readFile(fixture)),slide='ppt/slides/slide3.xml',xml=await zip.file(slide)!.async('string');
  const group='<p:grpSp><p:nvGrpSpPr><p:cNvPr id="90" name="Gruppe"/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="914400" y="914400"/><a:ext cx="1828800" cy="914400"/><a:chOff x="0" y="0"/><a:chExt cx="914400" cy="457200"/></a:xfrm></p:grpSpPr>'
   +'<p:sp><p:nvSpPr><p:cNvPr id="91" name="Kind"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="457200" y="0"/><a:ext cx="457200" cy="457200"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="de-DE" sz="2000"/><a:t>In der Gruppe</a:t></a:r></a:p></p:txBody></p:sp></p:grpSp>';
  zip.file(slide,xml.replace('</p:spTree>',group+'</p:spTree>'));
  const child=(await layouts(await zip.generateAsync({type:'nodebuffer'}))).slides[2].elements.find(e=>e.properties.text==='In der Gruppe')!;
  // Group doubles the size; child starts halfway into the group: x = 1in + 0.5in*2 = 2in → 240 + 2*144.
  expect(child).toMatchObject({x:528,y:144,width:144,height:144});expect(child.properties.fontSize).toBe(40);
 });
 it('imports the editable copy with layout through the repository and says so in the report',async()=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'regie-pptx-layout-'));dirs.push(root);const source=path.join(root,'Gottesdienst.pptx');await fs.copyFile(fixture,source);
  const doc=await new PresentationRepository(path.join(root,'data')).importDocument(source),slides=doc.items[0].slides;
  expect(slides).toHaveLength(5);expect(slides[1].background).toBe('#263640');expect(slides[2].elements.some((e:any)=>e.type==='image')).toBe(true);
  expect(new Set(slides.flatMap((s:any)=>s.elements.map((e:any)=>e.id))).size).toBe(slides.flatMap((s:any)=>s.elements).length);
  expect(slides[0].title).toBe('Willkommen zum Gottesdienst');expect(doc.importReport.warnings[0]).toMatch(/^Bearbeitbare Kopie mit Layout/);
 });

 it('keeps single bold or coloured words as text runs that spell the element text exactly',async()=>{
  const slide=(await layouts(await fs.readFile(fixture))).slides[3],element=slide.elements.find(e=>e.type==='text')!;
  expect(element.properties.text).toBe('Gott ist treu und gut');expect(element.properties.fontWeight).toBe(400);
  const runs=JSON.parse(String(element.properties.textRuns));expect(runs.map((r:any)=>r.text).join('')).toBe('Gott ist treu und gut');
  expect(runs.find((r:any)=>r.text==='treu')).toEqual({text:'treu',bold:true,color:'#c00000'});expect(runs[0]).toEqual({text:'Gott ist '});
  expect((await layouts(await fs.readFile(fixture))).slides[0].elements.every(e=>e.properties.textRuns===undefined)).toBe(true);
 });
 it('draws charts from the values cached in the file',async()=>{
  const chart=(await layouts(await fs.readFile(fixture))).slides[4].elements.find(e=>e.type==='image')!;
  const svg=Buffer.from(String(chart.properties.src).split(',')[1],'base64').toString();
  expect(chart).toMatchObject({x:384,y:144,width:1152,height:720});expect(svg).toContain('<svg');expect(svg.match(/<rect /g)!.length).toBeGreaterThanOrEqual(3);expect(svg).toContain('Mär');
 });
 async function patchSlide(edit:(zip:JSZip)=>Promise<void>){const zip=await JSZip.loadAsync(await fs.readFile(fixture));await edit(zip);return layouts(await zip.generateAsync({type:'nodebuffer'}))}
 const NS='xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
 it('rebuilds SmartArt from the drawing PowerPoint stores with the diagram, relative to its frame',async()=>{
  const result=await patchSlide(async zip=>{
   const slide='ppt/slides/slide4.xml',rels='ppt/slides/_rels/slide4.xml.rels';
   zip.file(slide,(await zip.file(slide)!.async('string')).replace('</p:spTree>','<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="50" name="SmartArt"/><p:cNvGraphicFramePr/><p:nvPr/></p:nvGraphicFramePr><p:xfrm><a:off x="914400" y="3657600"/><a:ext cx="3657600" cy="1828800"/></p:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/diagram"><dgm:relIds xmlns:dgm="http://schemas.openxmlformats.org/drawingml/2006/diagram" r:dm="rDm"/></a:graphicData></a:graphic></p:graphicFrame></p:spTree>'));
   zip.file(rels,(await zip.file(rels)!.async('string')).replace('</Relationships>','<Relationship Id="rDm" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/diagramData" Target="../diagrams/data1.xml"/><Relationship Id="rDr" Type="http://schemas.microsoft.com/office/2007/relationships/diagramDrawing" Target="../diagrams/drawing1.xml"/></Relationships>'));
   zip.file('ppt/diagrams/data1.xml',`<dgm:dataModel xmlns:dgm="http://schemas.openxmlformats.org/drawingml/2006/diagram" ${NS}><dgm:extLst><a:ext uri="x"><dsp:dataModelExt xmlns:dsp="http://schemas.microsoft.com/office/drawing/2008/diagram" relId="rDr"/></a:ext></dgm:extLst></dgm:dataModel>`);
   zip.file('ppt/diagrams/drawing1.xml',`<dsp:drawing xmlns:dsp="http://schemas.microsoft.com/office/drawing/2008/diagram" ${NS}><dsp:spTree><dsp:nvGrpSpPr><dsp:cNvPr id="0" name=""/><dsp:cNvGrpSpPr/></dsp:nvGrpSpPr><dsp:grpSpPr/><dsp:sp modelId="{1}"><dsp:nvSpPr><dsp:cNvPr id="0" name=""/><dsp:cNvSpPr/></dsp:nvSpPr><dsp:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="1828800" cy="914400"/></a:xfrm><a:prstGeom prst="roundRect"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="699F3E"/></a:solidFill></dsp:spPr><dsp:txBody><a:bodyPr anchor="ctr"/><a:lstStyle/><a:p><a:pPr algn="ctr"/><a:r><a:rPr lang="de-DE" sz="2400"/><a:t>Lobpreis</a:t></a:r></a:p></dsp:txBody><dsp:txXfrm><a:off x="0" y="0"/><a:ext cx="1828800" cy="914400"/></dsp:txXfrm></dsp:sp></dsp:spTree></dsp:drawing>`);
  });
  const shape=result.slides[3].elements.find(e=>e.type==='shape')!,label=result.slides[3].elements.find(e=>e.properties.text==='Lobpreis')!;
  expect(shape).toMatchObject({x:384,y:576,width:288,height:144});expect(shape.properties).toMatchObject({shapeKind:'rounded',fill:'#699f3e'});
  expect(label.properties).toMatchObject({align:'center',verticalAlign:'center',fontSize:48});expect(result.warnings).not.toContain(LAYOUT_WARNINGS.frames);
 });
 it('shows the preview picture of embedded objects and reports objects without one',async()=>{
  const result=await patchSlide(async zip=>{
   const slide='ppt/slides/slide3.xml',rels=await zip.file('ppt/slides/_rels/slide3.xml.rels')!.async('string'),imageId=/Id="(rId\d+)"[^>]*media/.exec(rels)?.[1]??/Id="([^"]+)"[^>]*Target="..\/media/.exec(rels)![1];
   zip.file(slide,(await zip.file(slide)!.async('string')).replace('</p:spTree>',`<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="60" name="Objekt"/><p:cNvGraphicFramePr/><p:nvPr/></p:nvGraphicFramePr><p:xfrm><a:off x="0" y="0"/><a:ext cx="914400" cy="914400"/></p:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/presentationml/2006/ole"><p:oleObj r:id="x"><p:embed/><p:pic><p:nvPicPr><p:cNvPr id="0" name=""/><p:cNvPicPr/><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="${imageId}"/></p:blipFill><p:spPr/></p:pic></p:oleObj></a:graphicData></a:graphic></p:graphicFrame><p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="61" name="Unbekannt"/><p:cNvGraphicFramePr/><p:nvPr/></p:nvGraphicFramePr><p:xfrm><a:off x="0" y="0"/><a:ext cx="914400" cy="914400"/></p:xfrm><a:graphic><a:graphicData uri="urn:unbekannt"/></a:graphic></p:graphicFrame></p:spTree>`));
  });
  expect(result.slides[2].elements.find(e=>e.name==='Objekt')).toMatchObject({type:'image',x:240,y:0,width:144,height:144});expect(result.warnings).toContain(LAYOUT_WARNINGS.frames);
 });
 it('reads click builds of the main sequence and takes a slide without its broken layout instead of losing it',async()=>{
  const result=await patchSlide(async zip=>{
   const slide='ppt/slides/slide2.xml',xml=await zip.file(slide)!.async('string'),ids=[...xml.matchAll(/<p:cNvPr id="(\d+)" name="(?:Title|Content)/g)].map(m=>m[1]);
   const effect=(id:string,node:string,cls='entr')=>`<p:par><p:cTn fill="hold"><p:childTnLst><p:par><p:cTn fill="hold"><p:childTnLst><p:par><p:cTn presetID="10" presetClass="${cls}" nodeType="${node}" fill="hold"><p:childTnLst><p:set><p:cBhvr><p:cTn dur="1"/><p:tgtEl><p:spTgt spid="${id}"/></p:tgtEl></p:cBhvr></p:set></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>`;
   zip.file(slide,xml.replace('</p:sld>',`<p:timing><p:tnLst><p:par><p:cTn nodeType="tmRoot"><p:childTnLst><p:seq><p:cTn nodeType="mainSeq"><p:childTnLst>${effect(ids[1],'clickEffect')}${effect(ids[0],'clickEffect','exit')}</p:childTnLst></p:cTn></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst></p:timing></p:sld>`));
   const rels='ppt/slides/_rels/slide1.xml.rels';zip.file(rels,(await zip.file(rels)!.async('string')).replace(/Target="..\/slideLayouts\/slideLayout\d+\.xml"/,'Target="../slideLayouts/fehlt.xml"'));
  });
  expect(result.slides[1].builds).toEqual([{shapeId:expect.any(String),click:1,kind:'in',effect:'fade',durationMs:1,delayMs:0},{shapeId:expect.any(String),click:2,kind:'out'}]);
  expect(result.slides[0].elements.length).toBeGreaterThan(0);expect(result.warnings).toContain(LAYOUT_WARNINGS.standalone);
 });
 it('turns click builds into slide steps when importing through the repository',async()=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'regie-pptx-builds-'));dirs.push(root);const zip=await JSZip.loadAsync(await fs.readFile(fixture)),slide='ppt/slides/slide2.xml',xml=await zip.file(slide)!.async('string');
  const id=[...xml.matchAll(/<p:cNvPr id="(\d+)" name="Content/g)][0][1];
  zip.file(slide,xml.replace('</p:sld>',`<p:timing><p:tnLst><p:par><p:cTn nodeType="tmRoot"><p:childTnLst><p:seq><p:cTn nodeType="mainSeq"><p:childTnLst><p:par><p:cTn><p:childTnLst><p:par><p:cTn presetClass="entr" nodeType="clickEffect"><p:childTnLst><p:set><p:cBhvr><p:cTn dur="1"/><p:tgtEl><p:spTgt spid="${id}"/></p:tgtEl></p:cBhvr></p:set></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst></p:timing></p:sld>`));
  const source=path.join(root,'Ablauf.pptx');await fs.writeFile(source,await zip.generateAsync({type:'nodebuffer'}));
  const doc=await new PresentationRepository(path.join(root,'data')).importDocument(source),slides=doc.items[0].slides;
  expect(slides.map((s:any)=>s.title).slice(1,3)).toEqual(['Ablauf (1/2)','Ablauf (2/2)']);expect(slides[1].elements.length+1).toBe(slides[2].elements.length);
  expect(slides.map((s:any)=>s.order)).toEqual(slides.map((_:any,i:number)=>i));expect(doc.importReport.generatedSlides).toBe(6);expect(doc.importReport.warnings).toContain(LAYOUT_WARNINGS.builds);
  expect(JSON.stringify(slides)).not.toContain('shapeIds');
 });

 it('uses the SVG of Office icons and keeps crop, round shape, outline, transparency and shadow of pictures',async()=>{
  const result=await patchSlide(async zip=>{
   const slide='ppt/slides/slide3.xml',relsPart='ppt/slides/_rels/slide3.xml.rels';let xml=await zip.file(slide)!.async('string');
   zip.file('ppt/media/icon.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill="#699f3e"/></svg>');
   zip.file(relsPart,(await zip.file(relsPart)!.async('string')).replace('</Relationships>','<Relationship Id="rSvg" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/icon.svg"/></Relationships>'));
   xml=xml.replace(/<a:blip r:embed="([^"]+)"\/>/,'<a:blip r:embed="$1"><a:alphaModFix amt="50000"/><a:extLst><a:ext uri="{96DAC541-7B7A-43D3-8B79-37D633B846F1}"><asvg:svgBlip xmlns:asvg="http://schemas.microsoft.com/office/drawing/2016/SVG/main" r:embed="rSvg"/></a:ext></a:extLst></a:blip><a:srcRect l="10000" r="20000"/>');
   xml=xml.replace(/(<p:pic>[\s\S]*?<a:prstGeom prst=")rect(")/,'$1ellipse$2').replace(/(<p:pic>[\s\S]*?<\/a:prstGeom>)/,'$1<a:ln w="25400"><a:solidFill><a:srgbClr val="FF0000"/></a:solidFill></a:ln><a:effectLst><a:outerShdw blurRad="50800" dist="38100" dir="5400000"><a:srgbClr val="000000"><a:alpha val="40000"/></a:srgbClr></a:outerShdw></a:effectLst>');
   zip.file(slide,xml);
  });
  const picture=result.slides[2].elements.find(e=>e.type==='image'&&e.name.startsWith('Picture'))!;
  expect(String(picture.properties.src)).toMatch(/^data:image\/svg\+xml;base64,/);expect(picture.opacity).toBe(0.5);
  expect(picture.properties).toMatchObject({cropLeft:10,cropRight:20,imageShape:'ellipse',stroke:'#ff0000',strokeWidth:4,shadow:'0px 6px 8px rgba(0,0,0,0.4)'});
 });
 it('draws connectors with arrow heads and freeform shapes as SVG',async()=>{
  const result=await patchSlide(async zip=>{
   const slide='ppt/slides/slide4.xml';
   zip.file(slide,(await zip.file(slide)!.async('string')).replace('</p:spTree>','<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="70" name="Pfeil"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr><p:spPr><a:xfrm><a:off x="914400" y="914400"/><a:ext cx="1828800" cy="0"/></a:xfrm><a:prstGeom prst="straightConnector1"><a:avLst/></a:prstGeom><a:ln w="25400"><a:solidFill><a:srgbClr val="608F9A"/></a:solidFill><a:tailEnd type="triangle"/></a:ln></p:spPr></p:cxnSp>'
    +'<p:sp><p:nvSpPr><p:cNvPr id="71" name="Freihand"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="914400" cy="914400"/></a:xfrm><a:custGeom><a:pathLst><a:path w="100" h="100"><a:moveTo><a:pt x="0" y="100"/></a:moveTo><a:lnTo><a:pt x="50" y="0"/></a:lnTo><a:cubicBezTo><a:pt x="60" y="10"/><a:pt x="90" y="50"/><a:pt x="100" y="100"/></a:cubicBezTo><a:close/></a:path></a:pathLst></a:custGeom><a:solidFill><a:srgbClr val="699F3E"/></a:solidFill></p:spPr></p:sp></p:spTree>'));
  });
  const arrow=result.slides[3].elements.find(e=>e.name==='Pfeil')!,svg=Buffer.from(String(arrow.properties.src).split(',')[1],'base64').toString();
  expect(arrow.type).toBe('image');expect(svg).toContain('marker-end="url(#e)"');expect(svg).toContain('stroke="#608f9a"');expect(arrow.height).toBeGreaterThan(4);
  const free=result.slides[3].elements.find(e=>e.name==='Freihand')!,path=Buffer.from(String(free.properties.src).split(',')[1],'base64').toString();
  expect(free).toMatchObject({type:'image',width:144,height:144});expect(path).toContain('M0,144 L72,0 C86.4,14.4 129.6,72 144,144 Z');expect(path).toContain('fill="#699f3e"');
 });
 it('reads entrance effects with duration and start delay',async()=>{
  const result=await patchSlide(async zip=>{
   const slide='ppt/slides/slide2.xml',xml=await zip.file(slide)!.async('string'),id=[...xml.matchAll(/<p:cNvPr id="(\d+)" name="Title/g)][0][1];
   zip.file(slide,xml.replace('</p:sld>',`<p:timing><p:tnLst><p:par><p:cTn nodeType="tmRoot"><p:childTnLst><p:seq><p:cTn nodeType="mainSeq"><p:childTnLst><p:par><p:cTn fill="hold" delay="indefinite"><p:childTnLst><p:par><p:cTn fill="hold" delay="500"><p:childTnLst><p:par><p:cTn presetID="2" presetClass="entr" presetSubtype="8" nodeType="afterEffect" fill="hold"><p:childTnLst><p:anim><p:cBhvr><p:cTn dur="750"/><p:tgtEl><p:spTgt spid="${id}"/></p:tgtEl></p:cBhvr></p:anim></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst></p:timing></p:sld>`));
  });
  expect(result.slides[1].builds).toEqual([{shapeId:expect.any(String),click:0,kind:'in',effect:'fly-left',durationMs:750,delayMs:500}]);
 });
 it('maps PowerPoint 2010 transitions to transitions of the editable copy',async()=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'regie-pptx-transition-'));dirs.push(root);const zip=await JSZip.loadAsync(await fs.readFile(fixture)),slide='ppt/slides/slide2.xml';
  zip.file(slide,(await zip.file(slide)!.async('string')).replace('</p:sld>','<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main"><mc:Choice Requires="p14"><p:transition spd="slow" p14:dur="1600"><p14:vortex dir="r"/></p:transition></mc:Choice><mc:Fallback><p:transition spd="slow"><p:fade/></p:transition></mc:Fallback></mc:AlternateContent></p:sld>'));
  const source=path.join(root,'Uebergang.pptx');await fs.writeFile(source,await zip.generateAsync({type:'nodebuffer'}));
  const doc=await new PresentationRepository(path.join(root,'data')).importDocument(source);
  expect(doc.items[0].slides[1].transitionOverride).toMatchObject({type:'zoom',durationMs:1600,direction:'right'});expect(doc.importReport.warnings.join(' ')).not.toMatch(/Originalübergang/);
 });

 it('keeps paragraph spacing, indents, numbering, text effects, vertical text and the slide number',async()=>{
  const result=await patchSlide(async zip=>{
   const slide='ppt/slides/slide4.xml';
   const p=(text:string,pPr:string)=>`<a:p>${pPr}<a:r><a:rPr lang="de-DE" sz="2400"/><a:t>${text}</a:t></a:r></a:p>`;
   zip.file(slide,(await zip.file(slide)!.async('string')).replace('</p:spTree>',`<p:sp><p:nvSpPr><p:cNvPr id="80" name="Liste"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="4572000" cy="2743200"/></a:xfrm></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/>${p('Eins','<a:pPr marL="342900" indent="-342900"><a:spcBef><a:spcPts val="1200"/></a:spcBef><a:buAutoNum type="arabicPeriod"/></a:pPr>')}${p('Zwei','<a:pPr marL="342900" indent="-342900"><a:spcBef><a:spcPts val="1200"/></a:spcBef><a:buAutoNum type="arabicPeriod"/></a:pPr>')}${p('Drei','<a:pPr lvl="1" marL="742950" indent="-285750"><a:buAutoNum type="alphaLcParenR"/></a:pPr>')}</p:txBody></p:sp>`
    +`<p:sp><p:nvSpPr><p:cNvPr id="81" name="Effekt"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="0" y="3657600"/><a:ext cx="1828800" cy="457200"/></a:xfrm></p:spPr><p:txBody><a:bodyPr vert="vert270"/><a:lstStyle/><a:p><a:r><a:rPr lang="de-DE" sz="2000"><a:ln w="12700"><a:solidFill><a:srgbClr val="000000"/></a:solidFill></a:ln><a:effectLst><a:outerShdw blurRad="38100" dist="38100" dir="2700000"><a:srgbClr val="000000"><a:alpha val="50000"/></a:srgbClr></a:outerShdw><a:glow rad="63500"><a:srgbClr val="FFFF00"/></a:glow></a:effectLst></a:rPr><a:t>Folie </a:t></a:r><a:fld id="{1}" type="slidenum"><a:rPr lang="de-DE" sz="2000"/><a:t>‹#›</a:t></a:fld></a:p></p:txBody></p:sp></p:spTree>`));
  });
  const list=result.slides[3].elements.find(e=>e.name==='Liste')!;expect(list.properties.text).toBe('1. Eins\n2. Zwei\na) Drei');
  const runs=JSON.parse(String(list.properties.textRuns));const marks=runs.filter((r:any)=>r.paragraph);
  expect(marks[0].paragraph).toEqual({indent:54,firstLine:-54});expect(marks[1].paragraph).toEqual({before:24,indent:54,firstLine:-54});expect(marks[2].paragraph).toMatchObject({indent:117,firstLine:-45});
  const effect=result.slides[3].elements.find(e=>e.name==='Effekt')!;expect(effect.properties.text).toBe('Folie 4');expect(effect.rotation).toBe(270);expect(effect).toMatchObject({width:72,height:288});
  expect(String(effect.properties.textShadow)).toContain('rgba(0,0,0,0.5)');expect(String(effect.properties.textGlow)).toContain('rgba(255,255,0,1)');expect(String(effect.properties.textOutline)).toContain('#000000');
  expect(autoNumber('romanUcPeriod',4)).toBe('IV.');expect(autoNumber('alphaUcParenBoth',28)).toBe('(AB)');
 });
 function font(fsType:number){const bytes=Buffer.alloc(28+16);bytes.writeUInt32BE(0x00010000,0);bytes.writeUInt16BE(1,4);bytes.write('OS/2',12,'latin1');bytes.writeUInt32BE(28,20);bytes.writeUInt32BE(16,24);bytes.writeUInt16BE(fsType,36);return bytes}
 function eot(data:Buffer,flags:number){const header=Buffer.alloc(82);header.writeUInt32LE(82+data.length,0);header.writeUInt32LE(data.length,4);header.writeUInt32LE(0x00020001,8);header.writeUInt32LE(flags,12);header.writeUInt16LE(0x504c,34);return Buffer.concat([header,flags&0x10000000?Buffer.from(data.map(b=>b^0x50)):data])}
 it('unpacks embedded fonts and respects their licence',()=>{
  expect(unpackEmbeddedFont(font(0))).toEqual(font(0));expect(unpackEmbeddedFont(font(8))).toEqual(font(8));expect(unpackEmbeddedFont(font(2))).toBeUndefined();
  expect(unpackEmbeddedFont(eot(font(0),0x10000000))).toEqual(font(0));expect(unpackEmbeddedFont(eot(font(0),0x4))).toBeUndefined();expect(unpackEmbeddedFont(Buffer.from('kein font'))).toBeUndefined();
 });
 it('passes embedded fonts to the app once and reports fonts it may not use',async()=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'regie-pptx-fonts-'));dirs.push(root);const zip=await JSZip.loadAsync(await fs.readFile(fixture));
  zip.file('ppt/fonts/font1.fntdata',font(0));zip.file('ppt/fonts/font2.fntdata',eot(font(0),0x4));
  zip.file('ppt/_rels/presentation.xml.rels',(await zip.file('ppt/_rels/presentation.xml.rels')!.async('string')).replace('</Relationships>','<Relationship Id="rF1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/font" Target="fonts/font1.fntdata"/><Relationship Id="rF2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/font" Target="fonts/font2.fntdata"/></Relationships>'));
  zip.file('ppt/presentation.xml',(await zip.file('ppt/presentation.xml')!.async('string')).replace(/(<p:notesSz[^>]*\/>)/,'$1<p:embeddedFontLst><p:embeddedFont><p:font typeface="Gemeinde Sans"/><p:regular r:id="rF1"/><p:bold r:id="rF2"/></p:embeddedFont></p:embeddedFontLst>'));
  const source=path.join(root,'Schriften.pptx');await fs.writeFile(source,await zip.generateAsync({type:'nodebuffer'}));
  const doc:any=await new PresentationRepository(path.join(root,'data')).importDocument(source);
  expect(doc.embeddedFonts).toEqual([{family:'Gemeinde Sans',bold:false,italic:false,data:font(0).toString('base64')}]);expect(doc.importReport.warnings).toContain(LAYOUT_WARNINGS.fonts);
  const stored=JSON.parse(await fs.readFile(path.join(root,'data','presentations',(await fs.readdir(path.join(root,'data','presentations'))).find(f=>f.endsWith('.json'))!),'utf8'));expect(stored.embeddedFonts).toBeUndefined();
 });
 it('takes embedded videos into the media library, keeps autoplay and leaves out linked media',async()=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'regie-pptx-media-'));dirs.push(root);const zip=await JSZip.loadAsync(await fs.readFile(fixture)),slide='ppt/slides/slide4.xml',rels='ppt/slides/_rels/slide4.xml.rels';
  zip.file('ppt/media/media1.mp4',Buffer.from('video-bytes'));
  zip.file(rels,(await zip.file(rels)!.async('string')).replace('</Relationships>','<Relationship Id="rV" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/video" Target="../media/media1.mp4"/><Relationship Id="rM" Type="http://schemas.microsoft.com/office/2007/relationships/media" Target="../media/media1.mp4"/><Relationship Id="rL" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/video" Target="https://example.org/film.mp4" TargetMode="External"/></Relationships>'));
  const video=(id:string,name:string,link:string,embed:string)=>`<p:pic><p:nvPicPr><p:cNvPr id="${id}" name="${name}"/><p:cNvPicPr/><p:nvPr><a:videoFile r:link="${link}"/>${embed?`<p:extLst><p:ext uri="{DAA4B4D4-6D71-4841-9C94-3DE7FCFB9230}"><p14:media xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" r:embed="${embed}"/></p:ext></p:extLst>`:''}</p:nvPr></p:nvPicPr><p:blipFill><a:blip/></p:blipFill><p:spPr><a:xfrm><a:off x="914400" y="914400"/><a:ext cx="3657600" cy="2057400"/></a:xfrm></p:spPr></p:pic>`;
  const timing='<p:timing><p:tnLst><p:par><p:cTn nodeType="tmRoot"><p:childTnLst><p:seq><p:cTn nodeType="mainSeq"><p:childTnLst><p:par><p:cTn><p:childTnLst><p:par><p:cTn presetID="1" presetClass="mediacall" nodeType="afterEffect"><p:childTnLst><p:cmd type="call" cmd="playFrom(0.0)"><p:cBhvr><p:cTn dur="1"/><p:tgtEl><p:spTgt spid="90"/></p:tgtEl></p:cBhvr></p:cmd></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>';
  zip.file(slide,(await zip.file(slide)!.async('string')).replace('</p:spTree>',video('90','Film','rV','rM')+video('91','Verlinkt','rL','')+'</p:spTree>').replace('</p:sld>',timing+'</p:sld>'));
  const source=path.join(root,'Film.pptx');await fs.writeFile(source,await zip.generateAsync({type:'nodebuffer'}));
  const stored:any[]=[];const repo=new PresentationRepository(path.join(root,'data'),undefined,undefined,async media=>{stored.push(media);return 'gottesdienst-media://media/film.mp4'});
  const doc=await repo.importDocument(source),elements=doc.items[0].slides[3].elements;
  expect(stored).toHaveLength(1);expect(stored[0]).toMatchObject({name:'Film',extension:'mp4',kind:'video'});expect(stored[0].data.toString()).toBe('video-bytes');
  expect(elements.find((e:any)=>e.name==='Film')).toMatchObject({type:'video',x:384,y:144,properties:{src:'gottesdienst-media://media/film.mp4',autoplay:true,loop:false}});
  expect(elements.some((e:any)=>e.name==='Verlinkt')).toBe(false);expect(doc.importReport.warnings).toContain(LAYOUT_WARNINGS.media);
  const withoutLibrary=await new PresentationRepository(path.join(root,'data2')).importDocument(source);expect(withoutLibrary.items[0].slides[3].elements.some((e:any)=>e.type==='video')).toBe(false);
 });
});
