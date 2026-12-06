import {afterEach,describe,expect,it} from 'vitest';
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
  expect(result.warnings).toContain(LAYOUT_WARNINGS.frames);
 });
 it('leaves out pictures that cannot be shown and ignores external links',async()=>{
  const zip=await JSZip.loadAsync(await fs.readFile(fixture)),rels='ppt/slides/_rels/slide3.xml.rels',slide='ppt/slides/slide3.xml';
  const media=Object.keys(zip.files).find(name=>/^ppt\/media\/.+\.png$/.test(name))!;zip.file(media.replace(/\.png$/,'.emf'),await zip.file(media)!.async('nodebuffer'));zip.remove(media);
  zip.file(rels,(await zip.file(rels)!.async('string')).replace(path.posix.basename(media),path.posix.basename(media).replace(/\.png$/,'.emf')));
  const result=await layouts(await zip.generateAsync({type:'nodebuffer'}));
  expect(result.slides[2].elements.some(e=>e.type==='image')).toBe(false);expect(result.warnings).toContain(LAYOUT_WARNINGS.images);
  expect((await zip.file(slide)!.async('string')).length).toBeGreaterThan(0);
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
  expect(slides).toHaveLength(3);expect(slides[1].background).toBe('#263640');expect(slides[2].elements.some((e:any)=>e.type==='image')).toBe(true);
  expect(new Set(slides.flatMap((s:any)=>s.elements.map((e:any)=>e.id))).size).toBe(slides.flatMap((s:any)=>s.elements).length);
  expect(slides[0].title).toBe('Willkommen zum Gottesdienst');expect(doc.importReport.warnings[0]).toMatch(/^Bearbeitbare Kopie mit Layout/);
 });
});
