/* Candidate startup/UI tests on isolated loopback, SW disabled for page fault isolation. */
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http');
const {chromium,webkit}=require('playwright'),A=require('../data-safety.js');
const legacy=JSON.stringify({goal:10,target:990,exam:'2027-03-01',r:{0:{state:'known',due:null}},days:{},session:null,introDone:true,visuals:true});
const routes={'/vocab990/':['index.html','text/html'],'/vocab990/data-safety.js':['data-safety.js','application/javascript'],'/vocab990/sw.js':['sw.js','application/javascript'],'/vocab990/manifest.webmanifest':['manifest.webmanifest','application/manifest+json'],'/vocab990/icon.svg':['icon.svg','image/svg+xml']};
async function fixture(engine,fn,options={}){
 const server=http.createServer((req,res)=>{const f=routes[new URL(req.url,'http://localhost').pathname];if(!f){res.writeHead(404).end();return}res.writeHead(200,{'Content-Type':f[1]+'; charset=utf-8','Cache-Control':'no-store'}).end(fs.readFileSync(f[0]))});
 await new Promise((r,j)=>{server.once('error',j);server.listen(0,'127.0.0.1',r)});let browser;
 try{browser=await engine.launch({headless:true});const context=await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:844},reducedMotion:'reduce',...options});
 await context.addInitScript(({key,raw})=>{if(location.pathname.startsWith('/vocab990/')&&localStorage.getItem(key)===null)localStorage.setItem(key,raw)},{key:A.LEGACY,raw:legacy});
 const p=await context.newPage();p.setDefaultTimeout(15000);p.on('dialog',d=>d.accept());await fn(p,'http://127.0.0.1:'+server.address().port+'/vocab990/');await context.close();
 }finally{if(browser)await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r))}
}
const raw=(p,k)=>p.evaluate(k=>localStorage.getItem(k),k);
const ready=p=>p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&!busy&&!store.blocked());
const visible=p=>p.locator('#bootStatus').isVisible();
for(const [name,engine] of Object.entries({chromium,webkit})){
 test(name+' static status before delayed module, then normal startup',{timeout:45000},()=>fixture(engine,async(p,url)=>{
  let release,requested;const held=new Promise(r=>release=r),seen=new Promise(r=>requested=r);
  await p.route('**/data-safety.js?*',async r=>{requested();await held;await r.continue()});
  try{await p.goto(url,{waitUntil:'commit'});await seen;await p.locator('#bootStatus').waitFor();assert.equal(await visible(p),true);assert.equal(await raw(p,A.KEY),null)}finally{release()}
  await ready(p);assert.equal(await visible(p),false);assert.equal(await raw(p,A.LEGACY),legacy)
 }));
 test(name+' missing module and initialization exception visible, no writes',{timeout:45000},()=>fixture(engine,async(p,url)=>{
  await p.route('**/data-safety.js?*',r=>r.abort());await p.goto(url);await p.getByText(/데이터 보호 모듈을 불러오지 못했습니다/).waitFor();assert.equal(await raw(p,A.KEY),null);assert.equal(await visible(p),true);
  await p.unroute('**/data-safety.js?*');await p.addInitScript(()=>Object.defineProperty(navigator,'locks',{configurable:true,get(){throw Error('injected locks getter failure')}}));await p.reload();await p.getByText(/추가 저장을 중지했습니다/).waitFor();assert.equal(await raw(p,A.KEY),null);assert.equal(await raw(p,A.LEGACY),legacy)
 }));
 test(name+' no JavaScript retains static guidance',{timeout:30000},()=>fixture(engine,async(p,url)=>{await p.goto(url);assert.equal(await visible(p),true);assert.equal(await p.getByText(/JavaScript가 필요합니다/).isVisible(),true)},{javaScriptEnabled:false}));
 test(name+' timeout cancels late migration and explicit retry stays read-only',{timeout:60000},()=>fixture(engine,async(p,url)=>{
  // Real watchdog interval (18 s); release digest after timeout, not before.
  await p.addInitScript(()=>{const original=SubtleCrypto.prototype.digest;SubtleCrypto.prototype.digest=function(...args){window.__digestPending=true;return new Promise((resolve,reject)=>{window.__releaseDigest=()=>{SubtleCrypto.prototype.digest=original;original.apply(this,args).then(resolve,reject)}})}});
  await p.goto(url);await p.waitForFunction(()=>window.__digestPending===true);await p.getByText(/확인 시간이 길어지고 있습니다/).waitFor({timeout:10000});
  await p.getByText(/추가 저장을 중지했습니다/).waitFor({timeout:25000});assert.equal(await p.locator('#bootRetry').isDisabled(),true);assert.equal(await raw(p,A.KEY),null);
  await p.evaluate(()=>window.__releaseDigest());await p.waitForFunction(()=>!busy&&!store.pending());assert.equal(await raw(p,A.KEY),null);assert.equal(await visible(p),true);assert.equal(await p.locator('#bootRetry').isEnabled(),true);
  await p.locator('#bootRetry').click();await p.getByText(/읽기 전용 확인/).waitFor();assert.equal(await raw(p,A.KEY),null);assert.equal(await raw(p,A.LEGACY),legacy)
 }));
 test(name+' settings date boundaries, persistence, real confirmation newlines',{timeout:45000},()=>fixture(engine,async(p,url)=>{
  await p.goto(url);await ready(p);await p.getByRole('button',{name:'설정',exact:true}).click();
  for(const width of [320,375,390,430]){await p.setViewportSize({width,height:844});const bounds=await p.locator('.settingsExamInput').evaluate(e=>{const r=e.getBoundingClientRect(),c=e.closest('.card').getBoundingClientRect();return {left:r.left,right:r.right,cl:c.left,cr:c.right,scroll:document.documentElement.scrollWidth,width:innerWidth}});assert.ok(bounds.left>=bounds.cl&&bounds.right<=bounds.cr+1,JSON.stringify(bounds));assert.ok(bounds.scroll<=bounds.width+1)}
  await p.locator('.settingsExamInput').fill('2027-04-01');await ready(p);assert.equal(A.state(await raw(p,A.KEY)).data.settings.exam,'2027-04-01');
  const backup=A.backup(A.state(await raw(p,A.KEY)).data,new Date().toISOString()),before=await raw(p,A.KEY);let msg='';
  p.removeAllListeners('dialog');p.on('dialog',d=>{msg=d.message();return d.dismiss()});
  await p.locator('input[type=file]').setInputFiles({name:'qa.json',mimeType:'application/json',buffer:Buffer.from(backup)});await p.waitForFunction(()=>!busy);assert.match(msg,/\n백업:/);assert.match(msg,/\n자동 병합/);assert.ok(!msg.includes('\\n'));assert.equal(await raw(p,A.KEY),before)
 }));
}
