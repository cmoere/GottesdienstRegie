import {afterEach,describe,expect,it,vi} from 'vitest';
import JSZip from 'jszip';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {inspectPowerPoint} from './PowerPointImport';
import {LAYOUT_WARNINGS,readPowerPointLayouts} from './PowerPointLayout';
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
 it('leaves out EMF/WMF and TIFF pictures when no converter can decode them',async()=>{
  const emf=await layouts(await withMedia('.emf'));expect(emf.slides[2].elements.some(e=>e.type==='image')).toBe(false);expect(emf.warnings).toContain(LAYOUT_WARNINGS.images);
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
  expect(result.slides[1].builds).toEqual([{shapeId:expect.any(String),click:1,kind:'in'},{shapeId:expect.any(String),click:2,kind:'out'}]);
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
});
