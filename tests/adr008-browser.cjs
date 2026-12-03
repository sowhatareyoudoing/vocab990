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
async function makeState(){const map=new Map([[A.LEGACY,legacy]]),old={exports:{}};new Function('module',require('node:child_process').execFileSync('git',['show','2c8696b82f05e8f38ba540ffcfce0a44ec52019b:data-safety.js'],{encoding:'utf8'}))(old);const s=old.exports.store({storage:{getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)},locks:{request:(n,o,f)=>f({name:n})},digest:async v=>require('node:crypto').createHash('sha256').update(v).digest('hex')});await s.open();return map.get(A.KEY)}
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
  const examField=p.locator('.settingsExamInput');
  await examField.fill('2027-04-01');
  if(await examField.evaluate(field=>field===document.activeElement))await p.keyboard.press('Enter');
  await p.waitForFunction(key=>VocabSafety.state(localStorage.getItem(key)).data.settings.exam==='2027-04-01',A.KEY);
  await ready(p);assert.equal(A.state(await raw(p,A.KEY)).data.settings.exam,'2027-04-01');
  const backup=A.backup(A.state(await raw(p,A.KEY)).data,new Date().toISOString()),before=await raw(p,A.KEY);let msg='';
  p.removeAllListeners('dialog');p.on('dialog',d=>{msg=d.message();return d.dismiss()});
  await p.locator('input[type=file]').setInputFiles({name:'qa.json',mimeType:'application/json',buffer:Buffer.from(backup)});await p.waitForFunction(()=>!busy);assert.match(msg,/\n백업:/);assert.match(msg,/\n자동 병합/);assert.ok(!msg.includes('\\n'));assert.equal(await raw(p,A.KEY),before)
 }));
 test(name+' render exception and unhandled rejection block writes, retain original state',{timeout:45000},()=>fixture(engine,async(p,url)=>{
  const original=await makeState();
  await p.addInitScript(({key,value})=>{localStorage.setItem(key,value);const d=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');Object.defineProperty(Element.prototype,'innerHTML',{...d,set(v){if(this.id==='app')throw Error('injected render failure');return d.set.call(this,v)}})},{key:A.KEY,value:original});
  await p.goto(url);await p.getByText(/추가 저장을 중지했습니다/).waitFor();const diag=await p.evaluate(()=>VocabBoot.diagnostic());assert.equal(diag.code,'RENDER_ERROR');assert.equal(diag.failureStage,'RENDER');assert.equal(await raw(p,A.KEY),original);assert.equal(await raw(p,A.LEGACY),legacy);assert.equal(await p.evaluate(()=>allowed()),false)
 }));
 test(name+' late file read after rejection cannot restore, prompt, or write',{timeout:45000},()=>fixture(engine,async(p,url)=>{
  await p.goto(url);await ready(p);await p.getByRole('button',{name:'설정',exact:true}).click();const before=await raw(p,A.KEY),prev=await raw(p,A.PREV);
  await p.evaluate(()=>{const original=Blob.prototype.arrayBuffer;Blob.prototype.arrayBuffer=function(){return new Promise((resolve,reject)=>{window.__lateFile=()=>{Blob.prototype.arrayBuffer=original;original.call(this).then(resolve,reject)}})}});
  let prompts=0;p.removeAllListeners('dialog');p.on('dialog',d=>{prompts++;return d.dismiss()});
  const backup=A.backup(A.state(before).data,new Date().toISOString());
  await p.locator('input[type=file]').setInputFiles({name:'qa.json',mimeType:'application/json',buffer:Buffer.from(backup)});
  await p.waitForFunction(()=>typeof window.__lateFile==='function');
  await p.evaluate(()=>window.dispatchEvent(new Event('unhandledrejection')));await p.getByText(/추가 저장을 중지했습니다/).waitFor();assert.equal(await p.evaluate(()=>VocabBoot.diagnostic().failureStage),'RESTORE');
  await p.evaluate(()=>window.__lateFile());await p.waitForFunction(()=>!busy);assert.equal(prompts,0);assert.equal(await raw(p,A.KEY),before);assert.equal(await raw(p,A.PREV),prev);assert.equal(await p.evaluate(()=>allowed()),false)
 }));
 test(name+' snapshot recovery confirmation has real newline; cancellation leaves all raw bytes unchanged',{timeout:45000},()=>fixture(engine,async(p,url)=>{
  const snap=await makeState();await p.addInitScript(({key,prev,snap})=>{localStorage.setItem(key,'{broken');localStorage.setItem(prev,snap)},{key:A.KEY,prev:A.PREV,snap});
  await p.goto(url);await p.getByRole('heading',{name:'학습 기록 보호'}).waitFor();let msg='';p.removeAllListeners('dialog');p.on('dialog',d=>{msg=d.message();return d.dismiss()});
  await p.getByRole('button',{name:'직전 정상 스냅샷 복원 검토',exact:true}).click();await p.waitForFunction(()=>!busy);assert.match(msg,/\n현재 원본/);assert.ok(!msg.includes('\\n'));assert.equal(await raw(p,A.KEY),'{broken');assert.equal(await raw(p,A.PREV),snap);assert.equal(await raw(p,A.LEGACY),legacy)
 }));
 test(name+' legacy repair confirmation has real newline; cancellation leaves original unchanged',{timeout:45000},()=>fixture(engine,async(p,url)=>{
  const invalid=JSON.stringify({...JSON.parse(legacy),session:{mode:'review',ids:[0],i:1,picked:[],goal:10}});
  await p.addInitScript(({key,value})=>localStorage.setItem(key,value),{key:A.LEGACY,value:invalid});
  await p.goto(url);await p.getByRole('heading',{name:'학습 기록 보호'}).waitFor();let msg='';p.removeAllListeners('dialog');p.on('dialog',d=>{msg=d.message();return d.dismiss()});
  await p.getByRole('button',{name:'기존 V3 설정·세션 복구 검토',exact:true}).click();assert.match(msg,/\n진행 중 세션만 종료/);assert.ok(!msg.includes('\\n'));assert.equal(await raw(p,A.KEY),null);assert.equal(await raw(p,A.LEGACY),invalid)
 }));

}

for(const [name,engine] of Object.entries({chromium,webkit})){
 test(name+' BUG-UI-004 edit, confirm, cancel, clear and reload',{timeout:60000},()=>fixture(engine,async(p,url)=>{
  await p.goto(url);await ready(p);
  const settings=()=>p.getByRole('button',{name:'설정',exact:true}).click();
  await settings();
  const field=p.locator('.settingsExamInput');
  const storedDate=async()=>A.state(await raw(p,A.KEY)).data.settings.exam;
  const original=await raw(p,A.KEY);
  await field.focus();
  await field.press('Tab');await ready(p);
  assert.equal(await raw(p,A.KEY),original,'unchanged date causes no write');
  async function typeDate(year){
   await field.focus();
   if(name==='webkit'){
    await field.press('ControlOrMeta+a');
    if(process.platform==='win32'){
     await p.keyboard.type(year+'-03-01');
    }else{
     // GTK's native date widget does not accept the Windows port's ISO text sequence.
     // Exercise the same native field and confirmation boundary with date selections.
     await field.fill('2027-04-01');
     assert.equal(await field.inputValue(),'2027-04-01');
     assert.equal(await raw(p,A.KEY),original,'intermediate selection causes no write');
     await field.fill(year+'-03-01');
    }
    assert.equal(await field.inputValue(),year+'-03-01');
    assert.equal(await raw(p,A.KEY),original,'WebKit edit remains uncommitted');
   }
   else{
    // Discover the year segment using real keys (locale ordering varies).
    for(let n=0;n<3;n++)await p.keyboard.press('ArrowLeft');
    let found=false;
    for(let n=0;n<3;n++){
     await p.keyboard.press('ArrowUp');
     found=(await field.inputValue()).startsWith('2028-');
     await p.keyboard.press('ArrowDown');
     if(found)break;
     await p.keyboard.press('ArrowRight');
    }
    assert.ok(found,'editable year segment');
    const before=await field.elementHandle();
    for(const digit of year){
     await p.keyboard.press(digit);
     assert.equal(await before.evaluate(e=>e.isConnected && e===document.activeElement),true,'original input keeps focus');
     assert.equal(await storedDate(),'2027-03-01','no intermediate year persisted');
    }
    await before.dispose();
   }
  }
  await typeDate('2028');
  await field.press('Escape');await ready(p);
  assert.equal(await field.inputValue(),'2027-03-01');assert.equal(await raw(p,A.KEY),original);
  await typeDate('2028');assert.equal(await field.inputValue(),'2028-03-01');
  await field.press('Enter');await ready(p);assert.equal(await storedDate(),'2028-03-01');
  await p.reload();await ready(p);assert.equal(await storedDate(),'2028-03-01');
  await settings();await field.fill('');
  if(await field.evaluate(e=>e===document.activeElement))await field.press('Tab');
  await ready(p);assert.equal(await storedDate(),'');
  await p.reload();await ready(p);assert.equal(await storedDate(),'');
 }));
}
