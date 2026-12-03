'use strict';
const fs=require('node:fs'),fsp=fs.promises,path=require('node:path'),os=require('node:os'),http=require('node:http'),assert=require('node:assert/strict');
const {execFile}=require('node:child_process'),{promisify}=require('node:util'),exec=promisify(execFile);
const {chromium,webkit}=require('playwright');
const [engine,archive,kit,output]=process.argv.slice(2);
if(!['chromium','chrome','webkit','msedge'].includes(engine)||!output)throw Error('engine ZIP package-parent results.json');
const prefix='/adr029-private-qa/',root=path.resolve(kit,'adr029-private-qa');
const allowed=new Set([...Object.keys(JSON.parse(fs.readFileSync(path.join(root,'SHA256.json'))))]);
const ephemeral=process.env.QA_EPHEMERAL==='1';
const serve=process.env.QA_PFX?cb=>require('node:https').createServer({pfx:fs.readFileSync(process.env.QA_PFX),passphrase:process.env.QA_PFX_PASS||''},cb):cb=>http.createServer(cb);
const server=serve((req,res)=>{const url=new URL(req.url,'http://localhost'),f=url.pathname.slice(prefix.length)||'index.html';
 if(!url.pathname.startsWith(prefix)||!allowed.has(f)){res.writeHead(404).end();return}
 const mime=f.endsWith('.html')?'text/html; charset=utf-8':f.endsWith('.js')?'application/javascript':f.endsWith('.png')?'image/png':f.endsWith('.svg')?'image/svg+xml':'application/json';
 res.writeHead(200,{'Content-Type':mime,'Cache-Control':'no-store'}).end(fs.readFileSync(path.join(root,f)))});
const results={engine,trials:[],memoryUnit:'bytes; sum of browser process-tree working sets, shared pages may be counted twice'};
const record=()=>fs.writeFileSync(output,JSON.stringify(results,null,2));
async function memory(){
 if(process.platform!=='win32')return null;
 const script="$all=Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,Name,WorkingSetSize;$ids=@("+process.pid+");$sum=[long]0;while($ids.Count){$rows=@($all | Where-Object {$ids -contains $_.ParentProcessId -and $_.Name -notmatch 'powershell|conhost'});$ids=@($rows | ForEach-Object {$_.ProcessId});foreach($r in $rows){$sum+=[long]$r.WorkingSetSize}};$sum";
 try{const r=await exec('powershell.exe',['-NoProfile','-Command',script],{windowsHide:true,timeout:10000});return Number(r.stdout.trim())||null}catch{return null}
}
async function main(){
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const url=(process.env.QA_PFX?'https':'http')+'://127.0.0.1:'+server.address().port+prefix;
 const profile=await fsp.mkdtemp(path.join(os.tmpdir(),'adr029-owned-'));let ctx,page,browser;
 const launch=async()=>{
   if(ephemeral&&ctx){page=await ctx.newPage();return}
   const type=engine==='webkit'?webkit:chromium;
   const options={headless:true,...(engine==='msedge'?{channel:'msedge'}:{}),...(engine==='chrome'?(process.env.QA_CHROME?{executablePath:process.env.QA_CHROME}:{channel:'chrome'}):{}),...(engine!=='webkit'&&process.env.QA_PFX?{args:['--ignore-certificate-errors']}: {})};
   const context={ignoreHTTPSErrors:!!process.env.QA_PFX,viewport:{width:390,height:844}};
   if(ephemeral){browser=await type.launch(options);ctx=await browser.newContext(context)}else ctx=await type.launchPersistentContext(profile,{...options,...context});
   page=ctx.pages()[0]||await ctx.newPage();results.version=ctx.browser()?.version()||browser?.version()||null;
 };
 async function provision(mode){
   await page.goto(url+'supply.html');await page.locator('#archive').setInputFiles(archive);await page.locator('#mode').selectOption(mode);await page.locator('#install').click();await page.waitForFunction(()=>['ok','error'].includes(document.querySelector('#status').dataset.result));
   const status=await page.locator('#status').textContent();assert.equal(await page.locator('#status').getAttribute('data-result'),'ok',status);
 }
 async function trial(kind,action){
   const start=Date.now(),data={kind};try{
     const r=await action(data);data.phase=r.phase;data.asset=r.chosen;data.events=r.events;data.finish=r.events.at(-1);data.finishCount=r.finishCount;
     assert.equal(r.finishCount,1);if(data.finish.reason==='ended'){assert.equal(data.finish.nativeEnded,true);assert(data.finish.mediaTime>=4.89&&data.finish.elapsed<=5000)}
   }catch(e){data.error=String(e.message).slice(0,500)}data.wallMs=Date.now()-start;results.trials.push(data);record()
 }
 async function finished(){await page.waitForFunction(()=>window.VocabOpening?.report()?.phase==='done');return page.evaluate(()=>VocabOpening.report())}
 async function manual(data){
   const t=Date.now();const mark=await page.evaluate(()=>{intro=-1;const mark=performance.now();go('settings');return mark});
   await page.waitForFunction(()=>['ready','unavailable'].includes(VocabOpening.report()?.phase),null,{timeout:8000});
   data.prepMs=Date.now()-t;data.before=await page.evaluate(()=>VocabOpening.report());data.gatePrepMs=data.before.events.at(-1)?.at-mark;
   await page.getByRole('button',{name:'오프닝 다시 보기'}).click();const r=await finished();await page.waitForFunction(()=>!introBusy);return r;
 }
 try{
   await launch();await page.goto(url+'supply.html');
   await page.locator('#archive').setInputFiles({name:'invalid.zip',mimeType:'application/zip',buffer:Buffer.from('invalid')});await page.locator('#install').click();assert.equal(await page.locator('#status').getAttribute('data-result'),'error');results.invalidRejected=true;
   await trial('absent',async()=>{await page.goto(url);return finished()});await page.evaluate(()=>introFinish());await page.waitForFunction(()=>intro===-1&&!introBusy);
   const original=await page.evaluate(()=>localStorage.getItem(VocabSafety.KEY));
   await provision('both');results.provisioned=true;results.codecs=await page.evaluate(()=>{const v=document.createElement('video');return {h264:v.canPlayType('video/mp4; codecs="avc1.42E01E"'),aac:v.canPlayType('audio/mp4; codecs="mp4a.40.2"'),pair:v.canPlayType('video/mp4; codecs="avc1.42E01E, mp4a.40.2"')}});record();
   for(let i=0;i<3;i++){
     if(ephemeral)await page.close();else await ctx.close();await launch();
     await trial(ephemeral?'new-page':'natural-cold',async data=>{await page.goto(url);return finished()});
     await trial('manual-both',manual);
   }
   results.memoryPreparedProfile=await memory();
   await trial('manual-memory',async data=>{const samples=[];let sampling=true;const monitor=(async()=>{while(sampling){const n=await memory();if(n)samples.push(n);await new Promise(ok=>setTimeout(ok,250))}})();try{return await manual(data)}finally{sampling=false;await monitor;data.workingSetSamples=samples}});
   await provision('fhd');await page.goto(url);await finished();await trial('manual-fhd',manual);
   results.rawBeforeOffline=await page.evaluate(before=>localStorage.getItem(VocabSafety.KEY)===before,original);record();
   await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:20000});
   if(ephemeral)await page.close();else{await ctx.close();ctx=null}server.closeAllConnections();await new Promise(ok=>server.close(ok));await launch();
   await trial('server-stopped-cold',async()=>{await page.goto(url,{timeout:12000});return finished()});
   await trial('server-stopped-manual-fhd',manual);
   results.rawUnchanged=await page.evaluate(before=>localStorage.getItem(VocabSafety.KEY)===before,original);
   assert.equal(results.rawUnchanged,true);
 }finally{await ctx?.close();await browser?.close();if(server.listening){server.closeAllConnections();await new Promise(ok=>server.close(ok))}await fsp.rm(profile,{recursive:true,force:true,maxRetries:3});record()}
}
main().catch(e=>{results.error=e.message;record();process.exitCode=1});
