// Run after npm run build. Uses a private profile and never plays audio.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.resolve('work/bilingual-announcements-review/native-smoke');fs.mkdirSync(root,{recursive:true});
if(!process.versions.electron){
 const {execFileSync}=require('node:child_process'),electron=require('electron');
 const worker=fs.readdirSync('dist/assets').find(name=>/^translation\.worker-.*\.js$/.test(name));if(!worker)throw Error('Build the production worker first.');
 fs.writeFileSync(path.join(root,'index.html'),`<!doctype html><meta charset="utf-8"><script type="module">const worker=new Worker(${JSON.stringify(pathToFileURL(path.resolve('dist/assets',worker)).href)},{type:'module'});worker.onmessage=e=>console.log('RESULT:'+JSON.stringify(e.data));worker.onerror=e=>console.log('RESULT:'+JSON.stringify({error:e.message}));worker.postMessage({id:1,text:'Bitte halten Sie alle Flucht- und Rettungswege frei.'});</script>`);
 for(const mode of ['online','offline']){const output=execFileSync(electron,[__filename,'--'+mode],{encoding:'utf8',windowsHide:true,timeout:240000});console.log(output.trim())}
}else{
 const {app,BrowserWindow,session}=require('electron'),offline=process.argv.includes('--offline'),blocked=[];app.setPath('userData',path.join(root,'profile'));
 app.whenReady().then(async()=>{
  if(offline)session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(details,done)=>{blocked.push(details.url);done({cancel:true})});
  const win=new BrowserWindow({show:false,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}}),timer=setTimeout(()=>app.exit(1),180000);
  win.webContents.on('console-message',event=>{if(!event.message.startsWith('RESULT:'))return;clearTimeout(timer);const result={offline,blocked,...JSON.parse(event.message.slice(7))};fs.writeFileSync(path.join(root,offline?'offline.json':'online.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));app.exit(result.text&&/escape|rescue/i.test(result.text)?0:1)});
  await win.loadFile(path.join(root,'index.html'));
 }).catch(error=>{console.error(error);app.exit(1)});
}
