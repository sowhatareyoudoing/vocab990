/* ADR-007: browser failure injection against immutable baseline. No user data. */
const {test}=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http');
const {chromium,webkit}=require('playwright');
const A=require('../data-safety.js');
const legacy=JSON.stringify({goal:10,target:990,exam:'',r:{0:{state:'known',due:null}},days:{},session:null,introDone:true,visuals:true});
const files={'/vocab990/':['index.html','text/html'],'/vocab990/data-safety.js':['data-safety.js','application/javascript'],'/vocab990/sw.js':['sw.js','application/javascript'],'/vocab990/manifest.webmanifest':['manifest.webmanifest','application/manifest+json'],'/vocab990/icon.svg':['icon.svg','image/svg+xml']};
async function fixture(engine,fn){
 const server=http.createServer((req,res)=>{const f=files[new URL(req.url,'http://localhost').pathname];if(!f){res.writeHead(404).end();return}res.writeHead(200,{'Content-Type':f[1]+'; charset=utf-8','Cache-Control':'no-store'}).end(fs.readFileSync(f[0]))});
 await new Promise((r,j)=>{server.once('error',j);server.listen(0,'127.0.0.1',r)});let browser;
 try{browser=await engine.launch({headless:true});const context=await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:844},reducedMotion:'reduce'});
 await context.addInitScript(({key,raw})=>{if(location.pathname.startsWith('/vocab990/')&&localStorage.getItem(key)===null)localStorage.setItem(key,raw)},{key:A.LEGACY,raw:legacy});
 const p=await context.newPage();p.setDefaultTimeout(15000);p.on('dialog',d=>d.accept());
 await fn(p,'http://127.0.0.1:'+server.address().port+'/vocab990/');await context.close();
 }finally{if(browser)await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r))}
}
const raw=(p,k)=>p.evaluate(k=>localStorage.getItem(k),k);
const ready=p=>p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&!busy&&!store.blocked());
for(const [name,engine] of Object.entries({chromium,webkit})){
 test(name+' REPRO: external script pending leaves main empty',{timeout:45000},()=>fixture(engine,async(p,url)=>{
  let release,requested;const held=new Promise(r=>release=r),seen=new Promise(r=>requested=r);
  await p.route('**/data-safety.js?*',async route=>{requested();await held;await route.continue()});
  try{await p.goto(url,{waitUntil:'commit'});await seen;assert.equal(await p.locator('#app').textContent(),'');assert.equal(await raw(p,A.KEY),null);console.log('[observed] module pending, main empty, no V2 writes')}finally{release()}
  await ready(p);assert.ok(await raw(p,A.KEY));assert.equal(await raw(p,A.LEGACY),legacy)
 }));
 test(name+' REPRO: startup exception before retryOpen leaves main empty',{timeout:45000},()=>fixture(engine,async(p,url)=>{
  await p.addInitScript(()=>Object.defineProperty(navigator,'locks',{configurable:true,get(){throw Error('injected locks getter failure')}}));
  const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.waitForFunction(()=>document.readyState==='complete');
  assert.equal(await p.locator('#app').textContent(),'');assert.ok(errors.some(x=>x.includes('injected locks getter failure')));assert.equal(await raw(p,A.KEY),null);assert.equal(await raw(p,A.LEGACY),legacy)
 }));
 test(name+' REPRO: initial migration digest pending leaves main empty',{timeout:45000},()=>fixture(engine,async(p,url)=>{
  await p.addInitScript(()=>{const original=SubtleCrypto.prototype.digest;SubtleCrypto.prototype.digest=function(...args){window.__digestPending=true;return new Promise((resolve,reject)=>{window.__releaseDigest=()=>original.apply(this,args).then(resolve,reject)})}});
  await p.goto(url);await p.waitForFunction(()=>window.__digestPending===true);assert.equal(await p.locator('#app').textContent(),'');assert.equal(await raw(p,A.KEY),null);
  await p.evaluate(()=>window.__releaseDigest());await ready(p);assert.ok(await raw(p,A.KEY));assert.equal(await raw(p,A.LEGACY),legacy)
 }));
}
