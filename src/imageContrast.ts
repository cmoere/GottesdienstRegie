/** Readability of text on a background picture (WCAG contrast). The picture is sampled where the text sits. */
const channel=(value:number)=>{const c=value/255;return c<=0.03928?c/12.92:((c+0.055)/1.055)**2.4};
export function relativeLuminance(r:number,g:number,b:number){return 0.2126*channel(r)+0.7152*channel(g)+0.0722*channel(b)}
export function contrastRatio(a:number,b:number){const light=Math.max(a,b),dark=Math.min(a,b);return (light+0.05)/(dark+0.05)}
export function parseColor(value:string):[number,number,number]{const hex=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim());if(!hex)return[255,255,255];const raw=hex[1].length===3?hex[1].split('').map(c=>c+c).join(''):hex[1];return[parseInt(raw.slice(0,2),16),parseInt(raw.slice(2,4),16),parseInt(raw.slice(4,6),16)]}
/** Contrast after darkening the picture by `darken` (0…0.85), and the least darkening that reaches `target`. */
export function contrastWithDarken(textLuminance:number,backgroundLuminance:number,darken:number){
 // Darkening mixes black over the picture; in linear light the luminance scales with (1 − darken).
 return contrastRatio(textLuminance,backgroundLuminance*(1-darken));
}
export function suggestedDarken(textLuminance:number,backgroundLuminance:number,target=4.5){
 if(contrastWithDarken(textLuminance,backgroundLuminance,0)>=target)return 0;
 for(let step=1;step<=17;step++){const darken=step*0.05;if(contrastWithDarken(textLuminance,backgroundLuminance,darken)>=target)return Math.round(darken*100)/100}
 return 0.85;
}
/** Average luminance of the picture inside a box given in 1920×1080 slide coordinates (picture drawn to cover). */
export async function sampleImageLuminance(url:string,box:{x:number;y:number;width:number;height:number}):Promise<number|null>{
 try{
  const image=new Image();image.crossOrigin='anonymous';image.decoding='async';image.src=url;await image.decode();
  const canvas=document.createElement('canvas');canvas.width=192;canvas.height=108;const context=canvas.getContext('2d',{willReadFrequently:true});if(!context)return null;
  const scale=Math.max(192/image.naturalWidth,108/image.naturalHeight),w=image.naturalWidth*scale,h=image.naturalHeight*scale;
  context.drawImage(image,(192-w)/2,(108-h)/2,w,h);
  const x=Math.max(0,Math.floor(box.x/10)),y=Math.max(0,Math.floor(box.y/10)),width=Math.max(1,Math.min(192-x,Math.ceil(box.width/10))),height=Math.max(1,Math.min(108-y,Math.ceil(box.height/10)));
  const data=context.getImageData(x,y,width,height).data;let sum=0,count=0;
  for(let i=0;i<data.length;i+=4){sum+=relativeLuminance(data[i],data[i+1],data[i+2]);count++}
  return count?sum/count:null;
 }catch{return null}
}
