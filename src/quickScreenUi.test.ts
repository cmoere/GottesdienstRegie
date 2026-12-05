import {quickScreenTypeForEvent} from './quickScreenUi';
import {defaultKeyboardShortcuts} from './shortcuts';
import {operatorQuickScreenName} from './quickScreenUi';
import {describe,expect,it,vi} from 'vitest';
import {applyQuickScreen} from './quickScreenUi';
import {quickOverridesRoomNotice} from './quickScreenUi';
import type {QuickScreenConfig} from './preferences';
import {normalizeBibleDisplayText,quickScreenShortcut,quickScreenTypeForKey,shouldRenderOperatorQuick} from './quickScreenUi';

describe('quick-screen UI rules',()=>{
  it('stamps one shared technical activation time and preserves it across restored dispatch',async()=>{
    const quick:QuickScreenConfig={id:'technical-issue',type:'custom',name:'Technische Störung',enabled:true,targets:['main'],order:0};
    const setQuick=vi.fn(),sendQuick=vi.fn().mockResolvedValue(true),actions={setQuick,sendQuick,openBible:vi.fn(),onAir:true,now:()=>1000};
    await applyQuickScreen(quick,actions);
    expect(setQuick).toHaveBeenLastCalledWith(expect.objectContaining({activatedAtMs:1000}));
    await applyQuickScreen({...quick,activatedAtMs:1000} as QuickScreenConfig,{...actions,now:()=>9000});
    expect(sendQuick).toHaveBeenLastCalledWith(['main'],expect.objectContaining({activatedAtMs:1000}));
  });
  it('shows stable keys for every built-in quick screen',()=>{
    expect(quickScreenShortcut('logo')).toBe('F2');
    expect(quickScreenShortcut('bible')).toBe('F9');
    expect(quickScreenTypeForKey('f9')).toBe('bible');
  });
  it('preserves correct German Bible capitalization',()=>{
    expect(normalizeBibleDisplayText('Denn also hat GOtt die Welt geliebt.')).toBe('Denn also hat Gott die Welt geliebt.');
    expect(normalizeBibleDisplayText('GOTT ist gut.')).toBe('GOTT ist gut.');
  });
  it('never renders a Bible quick screen over the editor',()=>{
    expect(shouldRenderOperatorQuick('edit','bible')).toBe(false);
    expect(shouldRenderOperatorQuick('preview','bible')).toBe(true);
  });
});

it('sends Bible page changes without reopening F9, while an empty Bible tile opens the dialog',async()=>{
  const base:QuickScreenConfig={id:'bible',type:'bible',name:'Bibel',enabled:true,targets:['main'],order:0};
  const openBible=vi.fn(),setQuick=vi.fn(),sendQuick=vi.fn().mockResolvedValue(true);
  const actions={openBible,setQuick,sendQuick,onAir:true};
  await applyQuickScreen(base,actions);
  expect(openBible).toHaveBeenCalledTimes(1);expect(sendQuick).not.toHaveBeenCalled();
  const page={...base,id:'passage',pages:[['Vers eins'],['Vers zwei']],pageIndex:1,reference:'Johannes 3,16–17'};
  await applyQuickScreen(page,actions);
  expect(openBible).toHaveBeenCalledTimes(1);expect(setQuick).toHaveBeenLastCalledWith(page);
  expect(sendQuick).toHaveBeenLastCalledWith(['main'],page);
  await applyQuickScreen({...page,pageIndex:0},actions);
  expect(sendQuick).toHaveBeenLastCalledWith(['main'],expect.objectContaining({pageIndex:0}));
  await applyQuickScreen(null,actions);expect(sendQuick).toHaveBeenLastCalledWith(['main'],null);
});

it('prepares a populated Bible off air without opening the dialog or sending it live',async()=>{
  const actions={openBible:vi.fn(),setQuick:vi.fn(),sendQuick:vi.fn(),onAir:false};
  const quick:QuickScreenConfig={id:'passage',type:'bible',name:'Bibel',text:'Ein Vers',enabled:true,targets:['main'],order:0};
  await applyQuickScreen(quick,actions);
  expect(actions.openBible).not.toHaveBeenCalled();expect(actions.setQuick).toHaveBeenCalledWith(quick);expect(actions.sendQuick).not.toHaveBeenCalled();
});
it('limits the new room-notice override to Bildschirmtest and Technische Störung',()=>{
 const base:QuickScreenConfig={id:'normal',type:'custom',name:'Hinweis',enabled:true,targets:['main'],order:0};
 expect(quickOverridesRoomNotice({...base,type:'screenTest'})).toBe(true);
 expect(quickOverridesRoomNotice({...base,id:'technical-issue'})).toBe(true);
 expect(quickOverridesRoomNotice({...base,type:'noText'})).toBe(false);
 expect(quickOverridesRoomNotice(base)).toBe(false);expect(quickOverridesRoomNotice(null)).toBe(false);
});

it('localizes built-in control names while retaining custom and saved output data',()=>{
 const copy=vi.fn((text:string)=>'regional:'+text);
 const original={id:'black',name:'Schwarz'};
 expect(operatorQuickScreenName(original,copy)).toBe('regional:Schwarz');
 expect(original).toEqual({id:'black',name:'Schwarz'});
 expect(operatorQuickScreenName({id:'black',name:'Meine Pause'},copy)).toBe('Meine Pause');
 expect(operatorQuickScreenName({id:'custom',name:'Schwarz'},copy)).toBe('Schwarz');
 expect(copy).toHaveBeenCalledTimes(1);
});

it('never treats modified/repeated keys or keys inside a popup/editor as MAIN countdown commands',()=>{
 expect(quickScreenTypeForEvent(new KeyboardEvent('keydown',{key:'F7'}))).toBe('countdown');for(const opts of [{ctrlKey:true},{shiftKey:true},{altKey:true},{metaKey:true},{repeat:true}])expect(quickScreenTypeForEvent(new KeyboardEvent('keydown',{key:'F7',...opts}))).toBeUndefined();
 const modal=document.createElement('section'),button=document.createElement('button');modal.setAttribute('role','dialog');modal.append(button);document.body.append(modal);const event=new KeyboardEvent('keydown',{key:'F7',bubbles:true});button.dispatchEvent(event);expect(quickScreenTypeForEvent(event)).toBeUndefined();modal.remove();
});
it('gives a configured presenter shortcut precedence over the built-in F7 countdown',()=>{expect(quickScreenTypeForEvent(new KeyboardEvent('keydown',{key:'F7'}),{...defaultKeyboardShortcuts,nextLive:'F7'})).toBeUndefined()});
