import {expect,it} from 'vitest';
import {withEntrance} from './SlideRenderer';
const element=(properties:Record<string,string|number|boolean>)=>({id:'e',type:'image' as const,name:'Bild',x:0,y:0,width:10,height:10,rotation:15,opacity:1,locked:false,visible:true,zIndex:1,properties});
it('plays the imported entrance only on live outputs and leaves the end state to the element',()=>{
 const style=withEntrance({transform:'rotate(15deg)'},element({entranceEffect:'fly-left',entranceDurationMs:750,entranceDelayMs:250}),'live');
 expect(style.animation).toBe('gdr-entrance-fly-left 750ms cubic-bezier(.2,.7,.2,1) 250ms backwards');expect(style.transform).toBe('rotate(15deg)');
 expect(withEntrance({},element({entranceEffect:'fly-left'}),'editor').animation).toBeUndefined();expect(withEntrance({},element({entranceEffect:'fly-left'}),'thumbnail').animation).toBeUndefined();
 expect(withEntrance({},element({entranceEffect:'unbekannt'}),'live').animation).toBeUndefined();expect(withEntrance({},element({entranceEffect:'fade'}),'mirror').animation).toContain('gdr-entrance-fade 500ms');
});
import {cssDropShadow} from './SlideRenderer';
it('scales imported shadows with the output and ignores anything else',()=>{
 expect(cssDropShadow('0px 6px 8px rgba(0,0,0,0.4)')).toBe('drop-shadow(calc(0 * var(--output-layout-unit, 1cqw)) calc(0.3125 * var(--output-layout-unit, 1cqw)) calc(0.4166666666666667 * var(--output-layout-unit, 1cqw)) rgba(0,0,0,0.4))');
 expect(cssDropShadow('url(javascript:x)')).toBeUndefined();
});
import {render} from '@testing-library/react';
import {SlideRenderer} from './SlideRenderer';
it('shows only the cropped part of an imported picture, with its outline and round shape',()=>{
 const slide={id:'s',itemId:'i',order:0,enabled:true,title:'Bild',body:'',background:'#000',transition:'cut',transitionDuration:0,notes:'',elements:[{id:'p',type:'image' as const,name:'Bild',x:0,y:0,width:960,height:540,rotation:0,opacity:1,locked:false,visible:true,zIndex:1,properties:{src:'data:image/png;base64,iVBORw0KGgo=',cropLeft:10,cropRight:20,imageShape:'ellipse',stroke:'#ff0000',strokeWidth:4,entranceEffect:'zoom'}}]};
 const {container}=render(<SlideRenderer slide={slide as any} mode="live"/>);
 const frame=container.querySelector('.slide-renderer-element.media') as HTMLElement,image=frame.querySelector('img') as HTMLImageElement;
 expect(frame.style.borderRadius).toBe('50%');expect(frame.style.border).toContain('solid');expect(frame.style.animation).toContain('gdr-entrance-zoom');
 expect(image.style.width).toBe(`${10000/70}%`);expect(image.style.left).toBe(`${-1000/70}%`);
});
