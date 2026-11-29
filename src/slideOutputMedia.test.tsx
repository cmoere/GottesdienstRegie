import {cleanup,render} from '@testing-library/react';
import {afterEach,expect,it} from 'vitest';
import {SlideRenderer} from './SlideRenderer';
import {createServiceItem} from './store';
afterEach(cleanup);
it('preserves the requested image fit when a fluid announcement changes the logo frame',()=>{
 const slide=createServiceItem('content').slides[0];
 slide.elements=[{id:slide.id+'-community-logo',type:'image',name:'Logo',x:1695,y:12,width:210,height:75,rotation:0,opacity:1,locked:true,visible:true,zIndex:3,properties:{src:'logo.png',fit:'contain'}}];
 slide.elements.push({...slide.elements[0],id:slide.id+'-announcement-info-mark'});
 const {container}=render(<SlideRenderer slide={slide}/>);
 expect(container.querySelector('img')?.style.objectFit).toBe('contain');
 expect(container.querySelectorAll('img')[1].style.width).toContain('--output-layout-unit');
 expect(container.querySelector('[data-output-layout]')).toHaveAttribute('data-output-layout','fluid');
});
