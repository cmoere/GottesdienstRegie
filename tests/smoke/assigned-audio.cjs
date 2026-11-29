const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const {createServer}=await import('vite'),server=await createServer({cacheDir:'node_modules/.vite-assigned-audio',optimizeDeps:{entries:['tests/smoke/assigned-audio.html'],noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide','zustand','zustand/middleware','qrcode','jszip']},server:{host:'127.0.0.1',port:0,watch:null},logLevel:'error'});await server.listen();
 const browser=await chromium.launch({headless:true});try{
  const folder=path.resolve('work/assigned-audio-review');await fs.mkdir(folder,{recursive:true});const results=[];
  for(const width of [320,768,1920])for(const theme of ['dark','light']){
   const page=await browser.newPage({viewport:{width,height:width===320?480:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/tests/smoke/assigned-audio.html?theme='+theme+(width===768?'&many':''));
   const dialog=page.getByRole('dialog',{name:'Hintergrund-Audio'});await dialog.waitFor();await page.evaluate(()=>document.fonts.ready);
   const bounds=await dialog.boundingBox();assert(bounds.x>=7&&bounds.y>=7);assert(bounds.x+bounds.width<=width-7);assert(bounds.y+bounds.height<=(width===320?480:900)-7);
   const icon=await dialog.locator('.assigned-audio-list .ui-icon').first().boundingBox();assert(icon.width<=26,'Audio icon must not claim a text column');
   const names=await dialog.locator('.assigned-audio-list b').evaluateAll(nodes=>nodes.map(el=>({width:el.clientWidth,scrollWidth:el.scrollWidth,whiteSpace:getComputedStyle(el).whiteSpace,text:el.textContent})));
   assert(names.every(n=>n.scrollWidth<=n.width+1&&n.whiteSpace==='normal'&&n.text.includes('langen Sendernamen')));
   await dialog.screenshot({path:path.join(folder,`${width}-${theme}.png`)});assert.deepEqual(errors,[]);results.push({width,theme,bounds,names,errors});await page.close();
  }
  await fs.writeFile(path.join(folder,'report.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results.map(({width,theme,bounds})=>({width,theme,bounds}))));
 }finally{await browser.close();await server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
