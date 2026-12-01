const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const https=require('node:https');
const {execFileSync}=require('node:child_process');
const {chromium,webkit}=require('playwright');
const A=require('../data-safety.js');
const SHA='c78e5ab793cd662f53f86f695c99f23fd3e4c7fe',CACHE='vocab990-release-'+A.RELEASE;
const legacy=JSON.stringify({goal:10,target:990,exam:'',r:{0:{state:'learn',due:Date.UTC(2026,10,30),interval:2,correct:3},9:{star:true}},days:{'2026-11-30':4},session:{mode:'review',ids:[0],i:0,picked:[],goal:10},introDone:true,visuals:true});
const routes={'/':['index.html','text/html'],'/index.html':['index.html','text/html'],'/data-safety.js':['data-safety.js','application/javascript'],'/manifest.webmanifest':['manifest.webmanifest','application/manifest+json'],'/sw.js':['sw.js','application/javascript'],'/icon.svg':['icon.svg','image/svg+xml']};
async function fixture(engine,name,fn){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vocab990-https-'));let browser,server,mode='old',badHits=0,outageHits=0;
 try{
  const key=path.join(dir,'key.pem'),cert=path.join(dir,'cert.pem');
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',key,'-out',cert,'-days','1','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost,IP:127.0.0.1'],{stdio:'ignore'});
  const old=Object.fromEntries(['index.html','sw.js','manifest.webmanifest','icon.svg'].map(p=>[p,execFileSync('git',['show',SHA+':'+p])]));
  server=https.createServer({key:fs.readFileSync(key),cert:fs.readFileSync(cert)},(req,res)=>{if(mode==='outage'){outageHits++;req.socket.destroy();return}console.log('[origin '+name+'] '+mode+' '+req.method+' '+req.url);const route=routes[new URL(req.url,'https://localhost').pathname];if(!route||mode==='old'&&!old[route[0]]){res.writeHead(404).end();return}let body=mode==='old'?old[route[0]]:fs.readFileSync(route[0]);if(mode==='bad'&&route[0]==='sw.js'){badHits++;body=Buffer.from(body.toString().replaceAll(A.RELEASE,A.RELEASE+'-invalid'))}res.writeHead(200,{'Content-Type':route[1]+'; charset=utf-8','Cache-Control':'no-store'}).end(body)});
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
  browser=await engine.launch({headless:true,...(name==='chromium'?{args:['--ignore-certificate-errors']}: {})});
  const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:390,height:844},reducedMotion:'reduce',timezoneId:'Asia/Seoul'});
  await context.addInitScript(({k,raw})=>{if(localStorage.getItem(k)===null)localStorage.setItem(k,raw)},{k:A.LEGACY,raw:legacy});
  await fn({context,url:'https://127.0.0.1:'+server.address().port,mode:m=>mode=m,badHits:()=>badHits,outageHits:()=>outageHits});
  await context.close();
 }finally{if(browser)await browser.close();if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}fs.rmSync(dir,{recursive:true,force:true})}
}
const ready=p=>p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&!busy&&!store.blocked(),null,{timeout:20000});
const raw=(p,key)=>p.evaluate(k=>localStorage.getItem(k),key);
const keys=p=>p.evaluate(()=>caches.keys());
for(const [name,engine] of Object.entries({chromium,webkit})){
 test(name+' isolated HTTPS: V3.3.9 to V3.4.0, consent, origin outage and failed update',{timeout:150000},()=>fixture(engine,name,async f=>{
  const {context,url}=f,p=await context.newPage();const stage=m=>console.log('[PWA '+name+'] '+m);p.setDefaultTimeout(20000);p.setDefaultNavigationTimeout(20000);p.on('dialog',d=>d.accept());p.on('console',m=>console.log('[console '+name+'] '+m.type()+' '+m.text().slice(0,300)));p.on('pageerror',e=>console.log('[pageerror '+name+'] '+e.message));p.on('requestfailed',r=>console.log('[requestfailed '+name+'] '+r.url()+' '+r.failure()?.errorText));
  stage('legacy online');await p.goto(url);await p.getByText('V3.3.9',{exact:true}).first().waitFor();
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  assert.equal(await raw(p,A.LEGACY),legacy);
  stage('new online and migration');f.mode('new');await p.reload({waitUntil:'domcontentloaded'});await ready(p);
  const migrated=await raw(p,A.KEY),v=A.state(migrated);assert.equal(v.data.r.v000001.interval,2);assert.equal(v.data.r.v000010.star,true);assert.deepEqual(v.data.session.ids,['v000001']);assert.equal(await raw(p,A.LEGACY),legacy);
  stage('wait for complete candidate');await p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();if(!r.waiting&&!r.installing)await Promise.race([r.update(),new Promise((_,reject)=>setTimeout(()=>reject(Error('update request timeout')),15000))])});
  const deadline=Date.now()+20000;let waiting=false;while(Date.now()<deadline){waiting=await p.evaluate(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting);if(waiting)break;await new Promise(resolve=>setTimeout(resolve,200))}
  console.log('[verified waiting '+name+'] '+waiting);
  const inspect=()=>p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration(),w=x=>x?{state:x.state,url:x.scriptURL}:null,n=document.getElementById('updateNotice'),b=document.getElementById('updateApply'),style=x=>x?{display:getComputedStyle(x).display,visibility:getComputedStyle(x).visibility,rect:x.getBoundingClientRect().toJSON(),hidden:x.hidden}:null;return {t:performance.now(),visibility:document.visibilityState,scope:r?.scope,controller:w(navigator.serviceWorker.controller),active:w(r?.active),installing:w(r?.installing),waiting:w(r?.waiting),localScope:updateRegistration?.scope,localWaiting:w(updateRegistration?.waiting),ready,busy,study,intro,blocked:store.blocked(),updateRequested,updateMessage,notice:style(n),button:style(b),buttonText:b?.textContent,noticeText:n?.textContent}});
  console.log('[state waiting '+name+'] '+JSON.stringify(await inspect()));
  const timer=setInterval(()=>inspect().then(v=>console.log('[timeline '+name+'] '+JSON.stringify(v))).catch(()=>{}),2000);
  for(const w of context.serviceWorkers()){const phase=await Promise.race([w.evaluate(()=>globalThis.__installPhase||'legacy').catch(e=>String(e)),new Promise(r=>setTimeout(()=>r('worker eval timeout'),1500))]);console.log('[worker phase '+name+'] '+phase)}
  try{assert.equal(waiting,true,'actual waiting worker after 20s');await p.getByRole('button',{name:'업데이트 적용',exact:true}).waitFor()}finally{clearInterval(timer);console.log('[state end '+name+'] '+JSON.stringify(await inspect()))}
  // Other controlled clients must prevent immediate activation.
  stage('second tab blocks activation');const q=await context.newPage();q.setDefaultTimeout(20000);q.setDefaultNavigationTimeout(20000);q.on('dialog',d=>d.accept());await q.goto(url);await ready(q);
  await p.getByRole('button',{name:'업데이트 적용',exact:true}).click();
  await p.getByText(/다른 VOCAB 990 탭 또는 앱을 닫고/).waitFor();
  assert.equal(await raw(p,A.KEY),migrated);
  stage('sole tab consents');await q.close();
  await Promise.all([p.waitForNavigation({waitUntil:'load'}),p.getByRole('button',{name:'업데이트 적용',exact:true}).click()]);
  await ready(p);assert.equal(await raw(p,A.KEY),migrated);assert.equal(await raw(p,A.LEGACY),legacy);
  await p.waitForFunction(async c=>(await caches.keys()).includes(c)&&!(await caches.keys()).includes('vocab990-v3-1'),CACHE);
  stage('origin network disconnected; cached navigation');f.mode('outage');await p.goto(url+'?outage=1',{waitUntil:'domcontentloaded'});await ready(p);
  assert.equal(await raw(p,A.KEY),migrated);assert.equal(await raw(p,A.LEGACY),legacy);
  await p.getByRole('button',{name:'이어서 학습',exact:true}).click();await p.getByText('confirm',{exact:true}).waitFor();await ready(p);
  await p.getByRole('button',{name:'정답 확인',exact:true}).click();await p.getByRole('button',{name:'기억했어요',exact:true}).click();await ready(p);
  const learned=await raw(p,A.KEY),after=A.state(learned);assert.equal(after.data.session,null);assert.equal(after.data.r.v000001.interval,4);assert.equal(after.data.r.v000001.correct,4);assert.equal(await raw(p,A.LEGACY),legacy);assert.equal(await raw(p,A.PREV),migrated);
  // A candidate with mismatched release markers cannot replace the complete active shell.
  stage('network restored; invalid candidate');f.mode('bad');await p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();try{await Promise.race([r.update(),new Promise((_,reject)=>setTimeout(()=>reject(Error('update request timeout')),15000))])}catch(e){console.warn(String(e))}});
  await p.waitForFunction(async()=>{const r=await navigator.serviceWorker.getRegistration();return !!r.active&&!r.installing&&!r.waiting});
  assert.ok(f.badHits()>0);assert.ok((await keys(p)).includes(CACHE));assert.ok(!(await keys(p)).includes(CACHE+'-invalid'));
  stage('origin disconnected again after failed candidate');f.mode('outage');await p.goto(url+'?outage=2',{waitUntil:'domcontentloaded'});await ready(p);assert.equal(await raw(p,A.KEY),learned);assert.equal(await raw(p,A.LEGACY),legacy);
 }));
}
