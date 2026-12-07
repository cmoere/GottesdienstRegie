import {expect,it} from 'vitest';
import {slideOutputLayout} from './slideOutputLayout';
import {createServiceItem} from './store';
const slide=()=>createServiceItem('content').slides[0];
it('reflows plain text, information and explicit cover backgrounds',()=>{
 const s=slide();expect(slideOutputLayout(s)).toBe('fluid');
 expect(slideOutputLayout({...s,backgroundImage:'photo.jpg',backgroundFit:'cover'})).toBe('fluid');
 expect(slideOutputLayout({...s,backgroundImage:'photo.jpg',backgroundFit:'contain'})).toBe('fixed');
});
it('preserves media, original documents, source quiz and aspect-sensitive graphics',()=>{
 const s=slide(),base={id:'x',name:'x',x:0,y:0,width:1920,height:1080,rotation:0,opacity:1,locked:false,visible:true,zIndex:0};
 for(const type of ['image','video','videoInput','web'] as const)expect(slideOutputLayout({...s,elements:[{...base,type,properties:{src:'file:///source'}}]})).toBe('fixed');
 expect(slideOutputLayout({...s,sourceSlideId:'ppt-original'})).toBe('fixed');
 expect(slideOutputLayout({...s,elements:[{...base,type:'loop',properties:{loopType:'screenQuiz'}}]})).toBe('fluid');expect(slideOutputLayout({...s,elements:[{...base,type:'loop',properties:{loopType:'siteMap'}}]})).toBe('fixed');
 expect(slideOutputLayout({...s,elements:[{...base,type:'shape',properties:{shapeKind:'ellipse'}}]})).toBe('fixed');
 expect(slideOutputLayout({...s,elements:[{...base,type:'image',visible:false,properties:{src:'unused'}}]})).toBe('fluid');
});
it('allows system announcement logos and header art without losing their own image aspect ratios',()=>{
 const s=slide();expect(slideOutputLayout({...s,elements:[{id:s.id+'-community-logo',type:'image',name:'Logo',x:1695,y:12,width:210,height:75,rotation:0,opacity:1,locked:true,visible:true,zIndex:3,properties:{src:'logo.png',fit:'contain'}}]})).toBe('fluid');
});
