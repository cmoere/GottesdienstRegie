import {BrowserWindow} from 'electron';
export type OnAirReminderCopy={title:string;body:string;dismiss:string;onAir:string};
export type OnAirReminderAction='dismiss'|'on-air'|'stale';
const escape=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
/** A modal OS window with explicit choices, no titlebar close control and no renderer privileges. */
export class OnAirReminderDialog{
 private finish?: (action:OnAirReminderAction)=>void;
 close(){this.finish?.('stale')}
 show(parent:BrowserWindow,copy:OnAirReminderCopy):Promise<OnAirReminderAction>{
  this.close();if(parent.isDestroyed())return Promise.resolve('stale');
  return new Promise(resolve=>{
   const window=new BrowserWindow({parent,modal:true,width:590,height:260,show:false,frame:false,closable:false,minimizable:false,maximizable:false,resizable:false,skipTaskbar:true,backgroundColor:'#1d252c',webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,devTools:false}});
   let done=false;const finish=(action:OnAirReminderAction)=>{if(done)return;done=true;parent.removeListener('closed',cancel);if(this.finish===finish)this.finish=undefined;if(!window.isDestroyed())window.destroy();resolve(action)},cancel=()=>finish('stale');this.finish=finish;
   parent.once('closed',cancel);window.on('closed',cancel);
   window.on('close',event=>event.preventDefault());
   window.webContents.on('before-input-event',(event,input)=>{if(input.key==='Escape'||input.key==='F4'&&input.alt)event.preventDefault()});
   window.webContents.setWindowOpenHandler(()=>({action:'deny'}));
   window.webContents.on('will-navigate',(event,url)=>{event.preventDefault();try{const target=new URL(url);if(target.origin!=='https://regie-reminder.invalid'||target.search||target.hash)return;if(target.pathname==='/dismiss')finish('dismiss');if(target.pathname==='/on-air')finish('on-air')}catch{}});
   const html=`<!doctype html><html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; form-action https://regie-reminder.invalid"><title>${escape(copy.title)}</title><style>body{margin:0;padding:28px;font:16px system-ui,sans-serif;background:#1d252c;color:#f4f6f7}h1{font-size:21px;margin:0 0 16px}p{line-height:1.55}footer{display:flex;justify-content:flex-end;gap:12px;margin-top:24px}button{font:inherit;padding:10px 14px;border:1px solid #87969e;border-radius:8px;color:inherit;background:#34434b;cursor:pointer}form:last-child button{background:#608f9a;color:#fff}button:focus-visible{outline:3px solid #b6bec3;outline-offset:3px}</style><h1>${escape(copy.title)}</h1><p>${escape(copy.body)}</p><footer><form action="https://regie-reminder.invalid/dismiss"><button autofocus>${escape(copy.dismiss)}</button></form><form action="https://regie-reminder.invalid/on-air"><button>${escape(copy.onAir)}</button></form></footer></html>`;
   void window.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent(html)).then(()=>{if(!done){window.show();window.focus()}}).catch(cancel);
  });
 }
}
