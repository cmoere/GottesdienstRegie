import {beforeEach,describe,expect,it,vi} from 'vitest';

const sends:unknown[][]=[],windows:any[]=[];
vi.mock('electron',()=>({
  screen:{getAllDisplays:()=>[{id:1,bounds:{x:0,y:0,width:1920,height:1080},label:'Regie'},{id:2,bounds:{x:1920,y:0,width:1920,height:1080},label:'Beamer'},{id:3,bounds:{x:-1280,y:0,width:1280,height:720},label:'Ersatz'}],getPrimaryDisplay:()=>({id:1})},
  BrowserWindow:class{
    destroyed=false;webContents={id:windows.length+1,send:(...args:unknown[])=>sends.push(args),insertCSS:vi.fn()};
    shown=false;constructor(public options:any){windows.push(this)}setMenu(){}on(){}showInactive(){this.shown=true}setFullScreen(){}close(){this.destroyed=true}isDestroyed(){return this.destroyed}loadURL(){return Promise.resolve()}
  },
}));
import {OutputWindowManager} from './OutputWindowManager';

describe('OutputWindowManager app mode',()=>{
  it('compares preview and MAIN only for the same current take',async()=>{
    const manager=new OutputWindowManager('preload',async()=>{},()=>{});
    await manager.start({'1':'main'} as any,{id:'one',_outputRevision:51});
    const delivery=manager.getStateForSender(1)!.delivery!,time=delivery.sentAtMs;
    expect(manager.acceptPreviewReceipt({revision:50,receivedAtMs:time,paintedAtMs:time})).toBe(false);
    expect(manager.acceptPreviewReceipt({revision:51,receivedAtMs:time,paintedAtMs:time})).toBe(true);
    expect(manager.acceptPaintReceipt(1,{revision:delivery.revision,receivedAtMs:time,paintedAtMs:time+5})).toBe(true);
    expect(manager.getTimings()[0].previewDeltaMs).toBe(5);
    manager.send({id:'two',_outputRevision:52});expect(manager.getTimings()[0].previewDeltaMs).toBeUndefined();
  });
  it('does not reuse an old preview measurement when unchanged content is redelivered',async()=>{
    const manager=new OutputWindowManager('preload',async()=>{},()=>{});
    const slide={id:'one',_outputRevision:51};await manager.start({'1':'main'} as any,slide);
    let delivery=manager.getStateForSender(1)!.delivery!;
    manager.acceptPreviewReceipt({revision:51,receivedAtMs:delivery.sentAtMs,paintedAtMs:delivery.sentAtMs});
    manager.acceptPaintReceipt(1,{revision:delivery.revision,receivedAtMs:delivery.sentAtMs,paintedAtMs:delivery.sentAtMs});
    manager.send(slide);delivery=manager.getStateForSender(1)!.delivery!;
    manager.acceptPaintReceipt(1,{revision:delivery.revision,receivedAtMs:delivery.sentAtMs,paintedAtMs:delivery.sentAtMs});
    expect(manager.getTimings()[0].previewDeltaMs).toBeUndefined();
    expect(manager.acceptPreviewReceipt({revision:51,receivedAtMs:delivery.sentAtMs,paintedAtMs:delivery.sentAtMs})).toBe(true);
    expect(manager.getTimings()[0].previewDeltaMs).toBe(0);
  });
  it('accepts paint only from the current owned output and rejects stale/duplicate receipts',async()=>{
    const manager=new OutputWindowManager('preload',async()=>{},()=>{});
    await manager.start({'1':'main'} as any,{id:'one'});
    const state=manager.getStateForSender(1)!;
    const delivery=state.delivery!;
    const receipt={revision:delivery.revision,receivedAtMs:delivery.sentAtMs,paintedAtMs:delivery.sentAtMs};
    expect(manager.acceptPaintReceipt(999,receipt)).toBe(false);
    expect(manager.acceptPaintReceipt(1,{...receipt,paintedAtMs:Date.now()+5000})).toBe(false);
    expect(manager.acceptPaintReceipt(1,receipt)).toBe(true);
    expect(manager.acceptPaintReceipt(1,receipt)).toBe(false);
    expect(manager.getTimings()[0]).toMatchObject({role:'main',status:'confirmed',samples:1});
    manager.send({id:'two'});
    expect(manager.acceptPaintReceipt(1,receipt)).toBe(false);
    expect(manager.getTimings()[0].status).toBe('pending');
    await manager.stop();expect(manager.getTimings()).toEqual([]);
  });
  beforeEach(()=>{sends.length=0;windows.length=0});
  it('recovers MAIN on an available display after removal and delivers the latest live snapshot',async()=>{
    let finishReplacement!:()=>void;
    const manager=new OutputWindowManager('preload',async window=>{
      if(window===windows[1])await new Promise<void>(resolve=>{finishReplacement=resolve});
    },()=>{});
    manager.setAppMode({mode:'test',onAir:true});
    await manager.start({'2':'main'} as any,{id:'first'});
    manager.handleRemoved(2);
    expect(await manager.switchMain(1)).toBe(false);
    const switching=manager.switchMain(3);
    expect(windows[1].shown).toBe(false);
    manager.send({id:'current'});
    manager.sendQuick(['main'],{type:'black'});
    finishReplacement();
    expect(await switching).toBe(true);
    // Created fully inside the new screen, then sized to it.
    expect(windows[1].options).toMatchObject({x:-960,width:640,fullscreen:false});
    expect(manager.getStateForSender(windows[1].webContents.id)).toMatchObject({
      slide:{id:'current'},quick:{type:'black'},appMode:{mode:'test',onAir:true},
    });
    expect(windows[1].shown).toBe(true);
  });
  it('keeps the original MAIN window when its replacement cannot load',async()=>{
    const manager=new OutputWindowManager('preload',async window=>{
      if(window===windows[1])throw Error('load failed');
    },()=>{});
    manager.setAppMode({mode:'normal',onAir:true});
    await manager.start({'2':'main'} as any,{id:'current'});
    expect(await manager.switchMain(3)).toBe(false);
    expect(windows[0].destroyed).toBe(false);
    expect(windows[1].destroyed).toBe(true);
    expect(manager.getNativeCompositionWindows()[0].window).toBe(windows[0]);
  });
  it('offers only live managed windows to the Main-only native composition controller',async()=>{
    const manager=new OutputWindowManager('preload',async()=>{},()=>{});
    await manager.start({'1':'main','2':'stage'} as any,{});
    expect(manager.getNativeCompositionWindows().map(entry=>entry.role)).toEqual(['main','stage']);
    windows[0].destroyed=true;
    expect(manager.getNativeCompositionWindows().map(entry=>entry.role)).toEqual(['stage']);
  });
  it('keeps live renderer scheduling enabled even when an output is covered or inactive',async()=>{
    const manager=new OutputWindowManager('preload',async()=>{},()=>{});
    await manager.start({'1':'main'} as any,{id:'slide'});
    expect(windows[0].options.webPreferences.backgroundThrottling).toBe(false);
  });
  it('keeps all outputs hidden until every assigned window has loaded',async()=>{
    let finish!:()=>void;const pending=new Promise<void>(resolve=>{finish=resolve});
    const manager=new OutputWindowManager('preload',async(_window,route)=>{if(route.includes('stage'))await pending},()=>{});
    const started=manager.start({'1':'main','2':'stage'} as any,{id:'slide'});
    for(let i=0;i<8&&windows.length<2;i++)await Promise.resolve();
    expect(windows).toHaveLength(2);expect(windows.every(window=>!window.shown)).toBe(true);
    finish();await started;expect(windows.every(window=>window.shown)).toBe(true);
  });
  it('sends current app mode to a newly opened output and broadcasts later changes',async()=>{
    const manager=new OutputWindowManager('preload',async()=>{},()=>{});
    manager.setAppMode({mode:'test',onAir:true});
    await manager.start({'1':'main'} as any,{id:'slide'});
    expect(sends).toContainEqual(['outputs:app-mode',{mode:'test',onAir:true}]);
    manager.setAppMode({mode:'normal',onAir:true});
    expect(sends.at(-1)).toEqual(['outputs:app-mode',{mode:'normal',onAir:true}]);
  });
  it('ignores destroyed output windows',async()=>{
    const manager=new OutputWindowManager('preload',async()=>{},()=>{});await manager.start({'1':'main'} as any,{});windows[0].destroyed=true;
    expect(()=>manager.setAppMode({mode:'test',onAir:false})).not.toThrow();
  });
  it('restores latest state after late subscription and rejects unknown senders',async()=>{
    const manager=new OutputWindowManager('preload',async()=>{},()=>{});
    await manager.start({'1':'main'} as any,{id:'first'});
    manager.send({id:'latest'});manager.sendQuick(['main'],{type:'black'});
    const state=manager.getStateForSender(1);
    expect(state?.slide).toEqual({id:'latest'});expect(state?.quick).toEqual({type:'black'});
    expect(manager.getStateForSender(999)).toBeNull();
    manager.sendQuick(['stage'],{type:'logo'});
    expect(manager.getStateForSender(1)?.quick).toEqual({type:'black'});
    manager.sendQuick(['main'],null);
    expect(manager.getStateForSender(1)?.quick).toBeNull();
    expect(manager.getStateForSender(1)!.revision).toBeGreaterThan(state!.revision);
    windows[0].destroyed=true;expect(manager.getStateForSender(1)).toBeNull();
  });
  it('anchors externally triggered quick countdowns once for every assigned output',async()=>{
    const manager=new OutputWindowManager('preload',async()=>{},()=>{});await manager.start({'1':'main','2':'stage'} as any,{});
    manager.sendQuick(['main','stage'],{type:'countdown',duration:60});
    const main=manager.getStateForSender(1)!.quick as any,stage=manager.getStateForSender(2)!.quick as any;
    expect(Number.isFinite(main.startedAtMs)).toBe(true);expect(stage.startedAtMs).toBe(main.startedAtMs);
    manager.sendQuick(['main'],{type:'countdown',duration:60,startedAtMs:1234});expect((manager.getStateForSender(1)!.quick as any).startedAtMs).toBe(1234);
  });
  it('accepts test results only from the current managed MAIN and its exact active run/pattern',async()=>{
    const manager=new OutputWindowManager('preload',async()=>{},()=>{});await manager.start({'1':'main','2':'stage'} as any,{});
    const runId='a'.repeat(32),result={runId,pattern:'bars',ok:true,width:1920,height:1080,frames:300,elapsedMs:5100};
    manager.sendQuick(['main'],{type:'screenTest',testRunId:runId,testPattern:'bars'});
    expect(manager.acceptScreenTestResult(1,result)).toEqual(result);
    expect(manager.acceptScreenTestResult(2,result)).toBeNull();expect(manager.acceptScreenTestResult(999,result)).toBeNull();
    expect(manager.acceptScreenTestResult(1,{...result,runId:'b'.repeat(32)})).toBeNull();
    expect(manager.acceptScreenTestResult(1,{...result,pattern:'white'})).toBeNull();
    expect(manager.acceptScreenTestResult(1,{...result,frames:1})).toBeNull();
    manager.sendQuick(['main'],{type:'black'});expect(manager.acceptScreenTestResult(1,result)).toBeNull();
    windows[0].destroyed=true;expect(manager.acceptScreenTestResult(1,result)).toBeNull();
  });
  it('atomically restores only its own active test, never a later remote emergency screen',async()=>{
    const manager=new OutputWindowManager('preload',async()=>{},()=>{});await manager.start({'1':'main','2':'stage'} as any,{});
    const runId='a'.repeat(32),previous={type:'custom',text:'Vorher'};
    manager.sendQuick(['main'],{type:'screenTest',testRunId:runId,testPattern:'bars'});
    expect(manager.restoreScreenTest('b'.repeat(32),previous)).toBe(false);
    manager.sendQuick(['main'],{type:'black'});
    expect(manager.restoreScreenTest(runId,previous)).toBe(false);expect(manager.getStateForSender(1)?.quick).toEqual({type:'black'});
    manager.sendQuick(['main'],{type:'screenTest',testRunId:runId,testPattern:'bars'});
    expect(manager.restoreScreenTest(runId,previous)).toBe(true);expect(manager.getStateForSender(1)?.quick).toEqual(previous);
    expect(manager.getStateForSender(2)?.quick).toBeNull();
    manager.sendQuick(['main'],{type:'screenTest',testRunId:runId,testPattern:'bars'});
    expect(manager.restoreScreenTest(runId,null)).toBe(true);expect(manager.getStateForSender(1)?.quick).toBeNull();
  });
});
it('shares captures between viewers while allowing fresh frames sooner than the old 200 ms limit',async()=>{
 vi.useFakeTimers();try{const manager=new OutputWindowManager('preload',async()=>{},()=>{});await manager.start({'1':'main'} as any,{});const entry=manager.getNativeCompositionWindows()[0].window as any;entry.id=100;const jpeg=Buffer.from('jpeg'),image={isEmpty:()=>false,getSize:()=>({width:1920}),resize:vi.fn(function(this:any){return this}),toJPEG:()=>jpeg};entry.webContents.capturePage=vi.fn(async()=>image);await Promise.all(Array.from({length:8},()=>manager.captureFrame('main')));expect(entry.webContents.capturePage).toHaveBeenCalledTimes(1);await vi.advanceTimersByTimeAsync(90);await manager.captureFrame('main');expect(entry.webContents.capturePage).toHaveBeenCalledTimes(2);await manager.stop()}finally{vi.useRealTimers()}
});
import {insideBounds} from './OutputWindowManager';
it('creates output windows well inside their screen so they never reach into the operator screen',()=>{
 const box=insideBounds({bounds:{x:1920,y:0,width:3840,height:2160}});
 expect(box.x).toBeGreaterThan(1920);expect(box.x+box.width).toBeLessThan(1920+3840);expect(box.y+box.height).toBeLessThan(2160);
});
