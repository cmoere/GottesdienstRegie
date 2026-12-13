import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,within} from '@testing-library/react';
import {ShapeGallery} from './ShapeGallery';
import {elementStyle} from './SlideRenderer';
afterEach(cleanup);
it('inserts "NEU!" and emojis as editable text objects',()=>{
 const insert=vi.fn();
 render(<ShapeGallery onSelect={()=>{}} onInsertText={insert}/>);
 fireEvent.click(document.querySelector('.shape-gallery>button') as HTMLElement);
 fireEvent.click(within(document.querySelector('.notice-object-grid') as HTMLElement).getByRole('button',{name:'NEU!'}));
 expect(insert).toHaveBeenCalledWith(expect.objectContaining({text:'NEU!',properties:expect.objectContaining({textBackground:'#d40000'})}));
 fireEvent.click(document.querySelector('.shape-gallery>button') as HTMLElement);
 fireEvent.click(within(document.querySelector('.emoji-object-grid') as HTMLElement).getByRole('button',{name:'Emoji 🙏'}));
 expect(insert).toHaveBeenLastCalledWith(expect.objectContaining({text:'🙏'}));
});
it('draws the coloured background only for notice objects',()=>{
 const base={id:'t',type:'text' as const,name:'T',x:0,y:0,width:100,height:100,rotation:0,opacity:1,locked:false,visible:true,zIndex:1};
 expect(elementStyle({...base,properties:{text:'A'}}).background).toBeUndefined();
 expect(elementStyle({...base,properties:{text:'NEU!',textBackground:'#d40000',cornerRadius:28}}).background).toBe('#d40000');
});
