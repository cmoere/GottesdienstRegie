import {cleanup,render} from '@testing-library/react';import {afterEach,expect,it} from 'vitest';
import {createServiceItem,usePresentation} from './store';
import {renderClozeText,slideClozeCount,withClozeReveal} from './cloze';
afterEach(cleanup);
it('counts blanks in reading order and reveals them across text objects',()=>{
 const item=createServiceItem('content',{title:'Predigt'});const base=item.slides[0];
 const text=(id:string,y:number,value:string)=>({id,type:'text' as const,name:'Text',x:100,y,width:800,height:100,rotation:0,opacity:1,locked:false,visible:true,zIndex:1,properties:{text:value}});
 const slide={...base,elements:[text('b',500,'Gott ist [[treu]].'),text('a',100,'Er ist [[Liebe]] und [[Licht]].')]};
 expect(slideClozeCount(slide)).toBe(3);
 const step2=withClozeReveal(slide,2);
 expect(step2.elements.find(e=>e.id==='a')!.properties.clozeRevealed).toBe(2);expect(step2.elements.find(e=>e.id==='b')!.properties.clozeRevealed).toBe(0);
 const view=render(<p>{renderClozeText('Er ist [[Liebe]] und [[Licht]].',1)}</p>);
 const blanks=view.container.querySelectorAll('.cloze-blank');expect(blanks).toHaveLength(2);expect(blanks[0]).toHaveClass('revealed');expect(blanks[1]).not.toHaveClass('revealed');
});
it('reveals one blank per "next" before moving on to the next slide, and steps back',()=>{
 const item=createServiceItem('content',{title:'Predigt',sectionId:'service'});
 item.slides=[{...item.slides[0],id:'s1',body:'Gott ist [[treu]] und [[gnädig]].',elements:[]},{...item.slides[0],id:'s2',body:'Amen'}];
 usePresentation.setState({items:[item],onAir:true,liveItemId:item.id,liveSlideId:'s1',liveRevealStep:0} as any);
 const state=()=>usePresentation.getState();
 state().nextLive();expect(state().liveRevealStep).toBe(1);expect(state().liveSlideId).toBe('s1');
 state().nextLive();expect(state().liveRevealStep).toBe(2);
 state().previousLive();expect(state().liveRevealStep).toBe(1);
 state().nextLive();state().nextLive();expect(state().liveSlideId).toBe('s2');expect(state().liveRevealStep).toBe(0);
 usePresentation.setState({onAir:false} as any);
});
