const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const fs=require('node:fs');
const http=require('node:http');
const {chromium,webkit}=require('playwright');
const A=require('../data-safety.js');
const legacy=JSON.stringify({goal:10,target:990,exam:'',r:{9:{star:true}},days:{'2026-11-30':4},session:null,introDone:true,visuals:true});
const routes={'/':['index.html','text/html'],'/index.html':['index.html','text/html'],'/data-safety.js':['data-safety.js','application/javascript'],'/manifest.webmanifest':['manifest.webmanifest','application/manifest+json'],'/sw.js':['sw.js','application/javascript'],'/icon.svg':['icon.svg','image/svg+xml']};
for(const file of ["engram-xv-icon-512.png","engram-xv-icon-192.png","engram-xv-apple-touch-icon-180.png","engram-xv-icon-maskable-512.png"])routes['/'+file]=[file,'image/png'];
async function setup(engine,fn){
 const server=http.createServer((req,res)=>{const f=routes[new URL(req.url,'http://localhost').pathname];if(!f){res.writeHead(404).end();return}res.writeHead(200,{'Content-Type':f[1]+'; charset=utf-8','Cache-Control':'no-store'}).end(fs.readFileSync(f[0]))});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 let browser;
 try{browser=await engine.launch({headless:true});const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',timezoneId:'Asia/Seoul'});await context.addInitScript(()=>{window.__qaErrors=[];window.addEventListener('error',e=>window.__qaErrors.push({message:e.message||'',filename:e.filename||'',target:e.target?.tagName||'',line:e.lineno||0}),true);window.addEventListener('unhandledrejection',e=>window.__qaErrors.push({message:String(e.reason)}))});const url='http://127.0.0.1:'+server.address().port;await fn(context,url);await context.close()}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
}
function dialogs(p){p.on('dialog',d=>d.accept())}
const wait=async p=>{try{await p.waitForFunction(()=>typeof busy!=='undefined'&&!busy&&ready&&!store.blocked())}catch(e){console.error('QA readiness diagnostic',JSON.stringify(await p.evaluate(()=>({url:location.href,boot:window.VocabBoot?.diagnostic(),ready:typeof ready==='undefined'?null:ready,busy:typeof busy==='undefined'?null:busy,blocked:typeof store==='undefined'?null:store.blocked(),pending:typeof store==='undefined'?null:store.pending(),message:document.getElementById('bootMessage')?.textContent,app:document.getElementById('app')?.innerText.slice(0,400),visibility:document.visibilityState,errors:window.__qaErrors||[]})).catch(e=>({diagnosticError:String(e)}))));throw e}};
const state=p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),A.KEY);
for(const [name,engine] of Object.entries({chromium,webkit})){
 test(name+' V3.4.0 migration, learning, undo, resume, settings, bookmark and restore',{timeout:90000},()=>setup(engine,async(ctx,url)=>{
  await ctx.addInitScript(({key,raw})=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,raw)},{key:A.LEGACY,raw:legacy});
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));dialogs(p);
  await p.goto(url);await wait(p);
  const v=await state(p);assert.equal(v.migration.sourceDigest,createHash('sha256').update(legacy,'utf8').digest('hex'));assert.equal(v.data.r.v000010.star,true);assert.equal(v.data.days['2026-11-30'],4);assert.equal(await p.evaluate(k=>localStorage.getItem(k),A.LEGACY),legacy);
  await p.getByRole('button',{name:'스키밍 시작',exact:true}).click();await p.getByText('confirm',{exact:true}).waitFor();await wait(p);
  await p.waitForTimeout(300);await p.getByRole('button',{name:'알고 있어요',exact:true}).click();await p.getByText('attend',{exact:true}).waitFor();await wait(p);
  await p.waitForTimeout(300);await p.getByRole('button',{name:'평가 취소',exact:true}).click();await p.getByText('confirm',{exact:true}).waitFor();await wait(p);
  await p.waitForTimeout(300);await p.getByRole('button',{name:'알고 있어요',exact:true}).click();await p.getByText('attend',{exact:true}).waitFor();await wait(p);
  await p.getByRole('button',{name:'학습 일시 정지',exact:true}).click();await p.reload();await wait(p);await p.getByRole('button',{name:'이어서 학습',exact:true}).click();await p.getByText('attend',{exact:true}).waitFor();await wait(p);
  assert.equal((await state(p)).data.r.v000001.state,'known');assert.equal((await state(p)).data.session.i,1);
  await p.getByRole('button',{name:'학습 일시 정지',exact:true}).click();await p.getByRole('button',{name:'설정',exact:true}).click();
  await p.evaluate(()=>introGoal(7));await wait(p);assert.equal((await state(p)).data.settings.goal,7);
  const before=await state(p);const invalid=JSON.parse(A.backup(before.data,new Date().toISOString()));invalid.schemaVersion=999;
  await p.evaluate(async raw=>{const file=new File([raw],'invalid.json',{type:'application/json'});await restore({files:[file],value:''})},JSON.stringify(invalid));assert.deepEqual(await state(p),before);
  const data=A.clone(before.data);data.settings.goal=4;await p.evaluate(async raw=>{const file=new File([raw],'valid.json',{type:'application/json'});await restore({files:[file],value:''})},A.backup(data,new Date().toISOString()));await wait(p);assert.equal((await state(p)).data.settings.goal,4);
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),A.LEGACY),legacy);assert.deepEqual(errors,[]);
 }));
 test(name+' cross-page collision and legacy writer protection',{timeout:60000},()=>setup(engine,async(ctx,url)=>{
  await ctx.addInitScript(({key,raw})=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,raw)},{key:A.LEGACY,raw:legacy});
  const p=await ctx.newPage(),q=await ctx.newPage();dialogs(p);dialogs(q);await p.goto(url);await wait(p);await q.goto(url);await wait(q);
  await p.evaluate(()=>mark('v000001'));await wait(p);await q.waitForFunction(()=>store.blocked());
  const before=await state(p);await q.evaluate(()=>mark('v000002'));assert.deepEqual(await state(p),before);
  await q.evaluate(k=>localStorage.setItem(k,'{"legacy":"changed"}'),A.LEGACY);await p.waitForFunction(()=>store.blocked());await p.evaluate(()=>mark('v000003'));assert.deepEqual(await state(p),before);
 }));
 test(name+' corrupted legacy and lock missing fail closed',{timeout:60000},()=>setup(engine,async(ctx,url)=>{
  await ctx.addInitScript(key=>localStorage.setItem(key,'{broken'),A.LEGACY);const p=await ctx.newPage();dialogs(p);await p.goto(url);await p.getByRole('heading',{name:'학습 기록 보호'}).waitFor();await p.waitForFunction(()=>!busy&&store.blocked());
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),A.KEY),null);assert.equal(await p.evaluate(k=>localStorage.getItem(k),A.LEGACY),'{broken');
 }));
 test(name+' unsupported Web Locks blocks new writes',{timeout:60000},()=>setup(engine,async(ctx,url)=>{
  await ctx.addInitScript(()=>Object.defineProperty(navigator,'locks',{configurable:true,value:undefined}));const p=await ctx.newPage();dialogs(p);await p.goto(url);await p.getByText(/Web Locks 미지원/).waitFor();assert.equal(await p.evaluate(k=>localStorage.getItem(k),A.KEY),null);
 }));
}
