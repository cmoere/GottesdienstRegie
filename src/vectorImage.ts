import {useEffect,useState} from 'react';

/** EMF/WMF pictures (often logos in older presentations) are drawn as SVG; browsers cannot show them directly. */
const cache=new Map<string,Promise<string>>();
const VECTOR=/^data:image\/(emf|wmf|x-emf|x-wmf);base64,/;
function bytesOf(src:string){const binary=atob(src.slice(src.indexOf(',')+1));const bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);return bytes}
const svgUrl=(svg:SVGElement)=>{svg.setAttribute('xmlns','http://www.w3.org/2000/svg');return 'data:image/svg+xml;base64,'+btoa(unescape(encodeURIComponent(new XMLSerializer().serializeToString(svg))))};

export async function vectorToSvg(src:string):Promise<string>{
 const bytes=bytesOf(src),view=new DataView(bytes.buffer);
 if(/^data:image\/(x-)?emf/.test(src)){
  if(bytes.length<88||view.getUint32(0,true)!==1)throw Error('EMF_INVALID');
  const left=view.getInt32(8,true),top=view.getInt32(12,true),right=view.getInt32(16,true),bottom=view.getInt32(20,true),w=Math.max(1,right-left),h=Math.max(1,bottom-top);
  const {Renderer,loggingEnabled}=await import('rtf.js/dist/EMFJS.bundle.min.js');loggingEnabled?.(false);
  return svgUrl(new Renderer(bytes.buffer).render({width:`${w}px`,height:`${h}px`,wExt:w,hExt:h,xExt:w,yExt:h,mapMode:8}));
 }
 // Placeable WMF header: key, handle, bounding box (left, top, right, bottom) in logical units.
 const placeable=bytes.length>22&&view.getUint32(0,true)===0x9ac6cdd7,w=placeable?Math.max(1,view.getInt16(10,true)-view.getInt16(6,true)):1000,h=placeable?Math.max(1,view.getInt16(12,true)-view.getInt16(8,true)):1000;
 const {Renderer,loggingEnabled}=await import('rtf.js/dist/WMFJS.bundle.min.js');loggingEnabled?.(false);
 return svgUrl(new Renderer(bytes.buffer).render({width:`${w}px`,height:`${h}px`,xExt:w,yExt:h,mapMode:8}));
}
/** Returns the picture unchanged, or its SVG drawing for EMF/WMF (empty while drawing or when the file cannot be read). */
export function useVectorImage(src:string){
 const vector=VECTOR.test(src),[value,setValue]=useState(()=>vector?'':src);
 useEffect(()=>{
  if(!vector){setValue(src);return}
  let active=true;let pending=cache.get(src);if(!pending){pending=vectorToSvg(src);cache.set(src,pending)}
  pending.then(url=>{if(active)setValue(url)},()=>{if(active)setValue('')});
  return()=>{active=false};
 },[src,vector]);
 return value;
}
