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
const pngs=["engram-xv-icon-512.png","engram-xv-icon-192.png","engram-xv-apple-touch-icon-180.png","engram-xv-icon-maskable-512.png"];for(const file of pngs)routes['/'+file]=[file,'image/png'];
async function fixture(engine,name,base,fn){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vocab990-https-'));let browser,server,mode='old',badHits=0,outageHits=0,requests=[];
 try{
  const key=path.join(dir,'key.pem'),cert=path.join(dir,'cert.pem');
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',key,'-out',cert,'-days','1','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost,IP:127.0.0.1'],{stdio:'ignore'});
  const old340=Object.fromEntries(['index.html','data-safety.js','sw.js','manifest.webmanifest','icon.svg'].map(p=>[p,execFileSync('git',['show','2c8696b82f05e8f38ba540ffcfce0a44ec52019b:'+p])]));
  const old341=Object.fromEntries(['index.html','data-safety.js','sw.js','manifest.webmanifest','icon.svg'].map(p=>[p,execFileSync('git',['show','9fbe2a2f51086868a487c9c2c51f43db53cfbd63:'+p])]));
  const oldUi3=Object.fromEntries(['index.html','data-safety.js','sw.js','manifest.webmanifest','icon.svg',...pngs].map(p=>[p,execFileSync('git',['show','a298f336196328dc30a14e0ac9ff28c3ab5c07b4:'+p])]));
  const oldUi2=Object.fromEntries(['index.html','data-safety.js','sw.js','manifest.webmanifest','icon.svg',...pngs].map(p=>[p,execFileSync('git',['show','aa6060ea15cc0463f999a91a8c3105be97defed9:'+p])]));
  const old350=Object.fromEntries(['index.html','data-safety.js','sw.js','manifest.webmanifest','icon.svg',...pngs].map(p=>[p,execFileSync('git',['show','a9bf0865b172b632311f279cf8fcd8acda973233:'+p])]));
  const old=Object.fromEntries(['index.html','sw.js','manifest.webmanifest','icon.svg'].map(p=>[p,execFileSync('git',['show',SHA+':'+p])]));
  server=https.createServer({key:fs.readFileSync(key),cert:fs.readFileSync(cert)},(req,res)=>{if(mode==='outage'){outageHits++;req.socket.destroy();return}console.log('[origin '+name+'] '+mode+' '+req.method+' '+req.url);requests.push({mode,path:req.url});const pathname=new URL(req.url,'https://localhost').pathname;if(base!=='/'&&pathname==='/outside/'){res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'}).end('<!doctype html><title>Outside scope</title><h1>Outside scope</h1>');return}if(base!=='/'&&pathname===base.slice(0,-1)){res.writeHead(308,{Location:base,'Cache-Control':'no-store'}).end();return}if(pathname===base+'index.html'){res.writeHead(308,{Location:base,'Cache-Control':'no-store'}).end();return}const route=pathname.startsWith(base)?routes['/'+pathname.slice(base.length)]:null;if(!route||mode==='old'&&!old[route[0]]||mode==='v340'&&!old340[route[0]]||mode==='v341'&&!old341[route[0]]||mode==='v350ui1'&&!old350[route[0]]||mode==='v350ui2'&&!oldUi2[route[0]]||mode==='v350ui3'&&!oldUi3[route[0]]){res.writeHead(404).end();return}let body=mode==='v350ui3'?oldUi3[route[0]]:mode==='v350ui2'?oldUi2[route[0]]:mode==='v350ui1'?old350[route[0]]:mode==='v341'?old341[route[0]]:mode==='v340'?old340[route[0]]:mode==='old'||mode==='mixed'&&route[0]==='sw.js'?old[route[0]]:fs.readFileSync(route[0]);if(['mixed','wrong-asset'].includes(mode)&&route[0]==='data-safety.js')body=Buffer.from(body.toString().replaceAll(A.RELEASE,A.RELEASE+'-mismatch'));if(mode==='bad'&&route[0]==='sw.js'){badHits++;body=Buffer.from(body.toString().replaceAll(A.RELEASE,A.RELEASE+'-invalid'))}if(mode==='bad-png'&&route[0].endsWith('.png'))body=Buffer.from('invalid png');res.writeHead(200,{'Content-Type':mode==='wrong-png-mime'&&route[0].endsWith('.png')?'text/plain':route[1]+(route[1]==='image/png'?'':'; charset=utf-8'),'Cache-Control':'no-store'}).end(body)});
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
  browser=await engine.launch({headless:true,...(name==='chromium'?{args:['--ignore-certificate-errors']}: {})});
  const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:390,height:844},reducedMotion:'reduce',timezoneId:'Asia/Seoul'});
  await context.addInitScript(({k,raw})=>{if(localStorage.getItem(k)===null)localStorage.setItem(k,raw)},{k:A.LEGACY,raw:legacy});
  await context.tracing.start({screenshots:true,snapshots:true,sources:true});
  try{await fn({context,url:'https://127.0.0.1:'+server.address().port+base,mode:m=>mode=m,badHits:()=>badHits,outageHits:()=>outageHits,requests:()=>requests.slice()})}
  catch(e){fs.mkdirSync('test-results',{recursive:true});await context.tracing.stop({path:path.join('test-results','pwa-'+name+'-'+Date.now()+'.zip')});throw e}
  finally{await context.close()}
 }finally{if(browser)await browser.close();if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}fs.rmSync(dir,{recursive:true,force:true})}
}
const ready=async p=>{try{return await (p=>p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&!busy&&!store.blocked(),null,{timeout:20000}))(p)}catch(e){console.error('PWA readiness diagnostic',JSON.stringify(await p.evaluate(()=>({boot:window.VocabBoot?.diagnostic(),ready:typeof ready==='undefined'?null:ready,busy:typeof busy==='undefined'?null:busy,blocked:typeof store==='undefined'?null:store.blocked(),message:document.getElementById('bootMessage')?.textContent})).catch(err=>({error:String(err)}))));throw e}};
const raw=(p,key)=>p.evaluate(k=>localStorage.getItem(k),key);
const keys=p=>p.evaluate(()=>caches.keys());
// Await the resolved boolean; waitForFunction(async ...) may stop on Promise truthiness.
async function eventually(p,fn,arg,label){const until=Date.now()+20000;do{if(await p.evaluate(fn,arg))return;await new Promise(r=>setTimeout(r,200))}while(Date.now()<until);assert.fail('20s condition not met: '+label)}
const waiting=p=>eventually(p,async()=>{const r=await navigator.serviceWorker.getRegistration();return r?.waiting?.state==='installed'},null,'installed waiting worker');
const activeCache=p=>eventually(p,async c=>(await caches.keys()).includes(c)&&!(await caches.keys()).includes('vocab990-v3-1'),CACHE,'active release cache');
for(const [name,engine] of Object.entries({chromium,webkit})) for(const base of ['/','/vocab990/']){
 const label=name+' '+base;
 test(label+' isolated HTTPS: V3.3.9 to V3.5.0, consent, origin outage and failed update',{timeout:150000},()=>fixture(engine,name,base,async f=>{
  const {context,url}=f,p=await context.newPage();const stage=m=>console.log('[PWA '+name+'] '+m);p.setDefaultTimeout(20000);p.setDefaultNavigationTimeout(20000);let declineMigration=false,declineUpdate=false;const prompts=[];p.on('dialog',d=>{const message=d.message();prompts.push(message);if(declineMigration&&message.includes('기존 V3 학습 기록을 이관합니다')){declineMigration=false;return d.dismiss()}if(declineUpdate&&message.includes('학습 기록 저장 상태를 확인한 뒤 업데이트합니다')){declineUpdate=false;return d.dismiss()}return d.accept()});p.on('console',m=>console.log('[console '+name+'] '+m.type()+' '+m.text().slice(0,300)));p.on('pageerror',e=>console.log('[pageerror '+name+'] '+e.message));p.on('requestfailed',r=>console.log('[requestfailed '+name+'] '+r.url()+' '+r.failure()?.errorText));
  stage('legacy online');if(base!=='/'){await p.goto(url.slice(0,-1));assert.equal(p.url(),url)}else await p.goto(url);await p.getByText('V3.3.9',{exact:true}).first().waitFor();
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  assert.equal(await p.evaluate(async()=> (await navigator.serviceWorker.getRegistration()).scope),url);
  assert.equal(await p.evaluate(()=>navigator.serviceWorker.controller.scriptURL),new URL('sw.js',url).href);
  assert.equal(await raw(p,A.LEGACY),legacy);
  if(base!=='/'){const alias=await p.goto(new URL('index.html',url).href);assert.equal(alias.status(),200);assert.equal(p.url(),url);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);await p.evaluate(async()=>{const c=await caches.open('qa-unrelated-cache');await c.put(new URL('/outside/',location.href),new Response('sentinel'))})}
  stage('mixed legacy/new shell rejected before any migration');f.mode('mixed');await p.reload({waitUntil:'domcontentloaded'});await p.getByText(/데이터 보호 모듈을 불러오지 못했습니다/).waitFor();assert.equal(await raw(p,A.KEY),null);assert.equal(await raw(p,A.LEGACY),legacy);
  stage('new online and migration consent separate from worker activation');f.mode('new');declineMigration=true;await p.reload({waitUntil:'domcontentloaded'});await p.getByRole('button',{name:'저장 상태 다시 확인',exact:true}).waitFor();assert.equal(await raw(p,A.KEY),null);assert.equal(await raw(p,A.LEGACY),legacy);
  await p.getByRole('button',{name:'저장 상태 다시 확인',exact:true}).click();await p.getByText(/읽기 전용 확인/).waitFor();assert.equal(await raw(p,A.KEY),null);await p.getByRole('button',{name:'기존 기록 이관 또는 신규 상태 생성 검토',exact:true}).click();await ready(p);assert.ok(prompts.some(x=>x.includes('데이터 이관용')));

  const migrated=await raw(p,A.KEY),v=A.state(migrated);assert.equal(v.data.r.v000001.interval,2);assert.equal(v.data.r.v000010.star,true);assert.deepEqual(v.data.session.ids,['v000001']);assert.equal(await raw(p,A.LEGACY),legacy);
  stage('wait for complete candidate');await p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();if(!r.waiting&&!r.installing)await Promise.race([r.update(),new Promise((_,reject)=>setTimeout(()=>reject(Error('update request timeout')),15000))])});
  await waiting(p);
  const inspect=()=>p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration(),w=x=>x?{state:x.state,url:x.scriptURL}:null,n=document.getElementById('updateNotice'),b=document.getElementById('updateApply'),style=x=>x?{display:getComputedStyle(x).display,visibility:getComputedStyle(x).visibility,rect:x.getBoundingClientRect().toJSON(),hidden:x.hidden}:null;return {t:performance.now(),visibility:document.visibilityState,scope:r?.scope,controller:w(navigator.serviceWorker.controller),active:w(r?.active),installing:w(r?.installing),waiting:w(r?.waiting),localScope:updateRegistration?.scope,localWaiting:w(updateRegistration?.waiting),ready,busy,study,intro,blocked:store.blocked(),updateRequested,notice:style(n),button:style(b),buttonText:b?.textContent}});
  console.log('[state waiting '+name+'] '+JSON.stringify(await inspect()));
  try{await p.getByRole('button',{name:'업데이트 적용',exact:true}).waitFor()}finally{console.log('[state end '+name+'] '+JSON.stringify(await inspect()))}
  const state=await inspect();assert.equal(state.scope,url);assert.equal(state.waiting?.url,new URL('sw.js',url).href);assert.equal(state.waiting?.state,'installed');assert.equal(state.notice.hidden,false);assert.equal(state.notice.display,'block');assert.equal(state.blocked,false);assert.equal(state.study,false);
  stage('study defers activation notice; pause restores it');
  await p.getByRole('button',{name:'이어서 학습',exact:true}).click();await ready(p);await p.getByText('confirm',{exact:true}).waitFor();
  await p.getByRole('button',{name:'업데이트 적용',exact:true}).waitFor({state:'hidden'});assert.equal((await inspect()).study,true);
  await p.evaluate(()=>requestUpdate());assert.equal((await inspect()).updateRequested,false);await waiting(p);
  await p.getByRole('button',{name:'학습 일시 정지',exact:true}).click();await p.getByRole('button',{name:'업데이트 적용',exact:true}).waitFor();assert.equal(await raw(p,A.KEY),migrated);
  stage('declined worker consent leaves data and waiting worker unchanged');declineUpdate=true;await p.getByRole('button',{name:'업데이트 적용',exact:true}).click();await waiting(p);assert.equal(await raw(p,A.KEY),migrated);assert.equal((await inspect()).updateRequested,false);
  // Other controlled clients must prevent immediate activation.
  stage('second tab blocks activation');const q=await context.newPage();q.setDefaultTimeout(20000);q.setDefaultNavigationTimeout(20000);q.on('dialog',d=>d.accept());await q.goto(url);await ready(q);await q.bringToFront();const background=await p.evaluate(()=>document.visibilityState);await p.bringToFront();await eventually(p,()=>document.visibilityState==='visible',null,'foreground visibility');console.log('[foreground '+name+'] background='+background+' foreground=visible');await p.getByRole('button',{name:'업데이트 적용',exact:true}).waitFor();
  await p.getByRole('button',{name:'업데이트 적용',exact:true}).click();
  await p.getByText(/다른 VOCAB 990 탭 또는 앱을 닫고/).waitFor();
  assert.equal(await raw(p,A.KEY),migrated);
  stage('sole tab consents');await q.close();
  await Promise.all([p.waitForNavigation({waitUntil:'load'}),p.getByRole('button',{name:'업데이트 적용',exact:true}).click()]);
  await ready(p);assert.equal(await raw(p,A.KEY),migrated);assert.equal(await raw(p,A.LEGACY),legacy);
  await activeCache(p);
  const expectedAssets=['./','data-safety.js?release='+A.RELEASE,'manifest.webmanifest','icon.svg',...pngs.map(x=>x+'?v=1')].map(x=>new URL(x,url).href).sort();
  assert.deepEqual(await p.evaluate(async c=>(await (await caches.open(c)).keys()).map(r=>r.url).sort(),CACHE),expectedAssets);
  assert.equal(await p.evaluate(async()=> (await navigator.serviceWorker.getRegistration()).scope),url);
  assert.equal(await p.evaluate(()=>navigator.serviceWorker.controller.scriptURL),new URL('sw.js',url).href);
  const manifest=await p.evaluate(async()=>{const u=new URL(document.querySelector('link[rel=manifest]').href),r=await fetch(u),m=await r.json();return {url:u.href,start:new URL(m.start_url,u).href,scope:new URL(m.scope,u).href,icons:m.icons.map(i=>new URL(i.src,u).href)}});
  assert.deepEqual(manifest,{url:new URL('manifest.webmanifest',url).href,start:url,scope:url,icons:['engram-xv-icon-192.png','engram-xv-icon-512.png','engram-xv-icon-maskable-512.png'].map(x=>new URL(x+'?v=1',url).href)});
  if(base!=='/'){const outside=await context.newPage();await outside.goto(new URL('/outside/',url).href);assert.equal(await outside.evaluate(()=>navigator.serviceWorker.controller),null);assert.equal(await outside.evaluate(async()=>!!await navigator.serviceWorker.getRegistration()),false);assert.equal(await raw(outside,A.KEY),migrated,'localStorage is origin-wide, not scope-wide');assert.equal(await outside.evaluate(async()=>await (await (await caches.open('qa-unrelated-cache')).match(new URL('/outside/',location.href))).text()),'sentinel');await outside.close();const alias=await p.goto(new URL('index.html',url).href,{waitUntil:'domcontentloaded'});assert.equal(alias.status(),200);await ready(p);assert.equal(await raw(p,A.KEY),migrated);assert.equal(await p.evaluate(()=>navigator.serviceWorker.controller.scriptURL),new URL('sw.js',url).href);assert.ok(f.requests().every(x=>new URL(x.path,url).pathname.startsWith(base)||['/outside/',base.slice(0,-1)].includes(new URL(x.path,url).pathname)),'no app assets requested at origin root');console.log('[subpath '+name+'] manifest, scope, canonical assets, index alias, outside-scope controller and shared origin storage verified')}
  stage('origin network disconnected; cached navigation');f.mode('outage');await p.goto(url+'?outage=1',{waitUntil:'domcontentloaded'});await ready(p);
  assert.equal(await raw(p,A.KEY),migrated);assert.equal(await raw(p,A.LEGACY),legacy);
  await p.getByRole('button',{name:'이어서 학습',exact:true}).click();await p.getByText('confirm',{exact:true}).waitFor();await ready(p);
  await p.waitForTimeout(300);await p.getByRole('button',{name:'정답 확인',exact:true}).click();await p.waitForTimeout(300);await p.getByRole('button',{name:'기억했어요',exact:true}).click();await ready(p);
  const learned=await raw(p,A.KEY),after=A.state(learned);assert.equal(after.data.session,null);assert.equal(after.data.r.v000001.interval,4);assert.equal(after.data.r.v000001.correct,4);assert.equal(await raw(p,A.LEGACY),legacy);assert.equal(await raw(p,A.PREV),migrated);
  stage('each missing required asset repairs online from exact release');
  f.mode('new');const required=['./','data-safety.js?release='+A.RELEASE,'manifest.webmanifest','icon.svg',...pngs.map(x=>x+'?v=1')];
  for(const asset of required){
   const u=new URL(asset,url).href;assert.equal(await p.evaluate(async ({c,u})=>(await caches.open(c)).delete(u),{c:CACHE,u}),true);
   const count=f.requests().length;await p.goto(url+'?repair='+encodeURIComponent(asset),{waitUntil:'domcontentloaded'});await ready(p);
   assert.equal(await p.evaluate(async ({c,u})=>!!await (await caches.open(c)).match(u),{c:CACHE,u}),true);
   assert.ok(f.requests().slice(count).some(x=>x.mode==='new'&&new URL(x.path,url).href===u),'repair actually fetched '+asset);
   assert.equal(await raw(p,A.KEY),learned);assert.equal(await raw(p,A.LEGACY),legacy)
  }
  stage('corrupt cached bytes are repaired from exact release without state write');
  const corrupted=new URL('icon.svg',url).href;await p.evaluate(async ({c,u})=>(await caches.open(c)).put(u,new Response('corrupt cached icon')),{c:CACHE,u:corrupted});
  const repairCount=f.requests().length;await p.goto(url+'?corrupt-cache=1',{waitUntil:'domcontentloaded'});await ready(p);
  assert.ok(f.requests().slice(repairCount).some(x=>x.mode==='new'&&new URL(x.path,url).href===corrupted));assert.equal(await raw(p,A.KEY),learned);
  stage('binary icon missing, wrong bytes and wrong MIME fail closed');
  const pngURL=new URL(pngs[0]+'?v=1',url).href;await p.evaluate(async ({c,u})=>(await caches.open(c)).delete(u),{c:CACHE,u:pngURL});
  for(const mode of ['outage','bad-png','wrong-png-mime']){f.mode(mode);const badIcon=await p.goto(url+'?icon='+mode,{waitUntil:'domcontentloaded'});assert.equal(badIcon.status(),503);assert.equal(await raw(p,A.KEY),learned);assert.equal(await p.evaluate(async ({c,u})=>!!await (await caches.open(c)).match(u),{c:CACHE,u:pngURL}),false)}
  f.mode('new');await p.goto(url+'?icon=repair',{waitUntil:'domcontentloaded'});await ready(p);const image=await p.evaluate(async u=>{const r=await fetch(u);return [r.headers.get('content-type'),(await r.arrayBuffer()).byteLength]},pngURL);assert.equal(image[0],'image/png');assert.ok(image[1]>33);
  stage('missing module + outage fails closed; mismatched online bytes also rejected');
  const moduleURL=new URL(required[1],url).href;await p.evaluate(async ({c,u})=>(await caches.open(c)).delete(u),{c:CACHE,u:moduleURL});
  f.mode('outage');let recovery=await p.goto(url+'?missing-offline=1',{waitUntil:'domcontentloaded'});assert.equal(recovery.status(),503);await p.getByRole('heading',{name:'VOCAB 990 리소스 복구 필요'}).waitFor();assert.equal(await raw(p,A.KEY),learned);
  f.mode('wrong-asset');recovery=await p.goto(url+'?wrong-repair=1',{waitUntil:'domcontentloaded'});assert.equal(recovery.status(),503);assert.equal(await raw(p,A.KEY),learned);assert.equal(await p.evaluate(async ({c,u})=>!!await (await caches.open(c)).match(u),{c:CACHE,u:moduleURL}),false);
  f.mode('new');await p.getByRole('button',{name:'다시 시도',exact:true}).click();await ready(p);assert.equal(await raw(p,A.KEY),learned);assert.equal(await raw(p,A.LEGACY),legacy);
  stage('whole release cache lost; reconstruct exact shell online without migration');
  await p.evaluate(c=>caches.delete(c),CACHE);await p.goto(url+'?whole-cache=1',{waitUntil:'domcontentloaded'});await ready(p);assert.equal(await raw(p,A.KEY),learned);assert.equal(await p.evaluate(async c=>(await (await caches.open(c)).keys()).length,CACHE),8);
  // A candidate with mismatched release markers cannot replace the complete active shell.
  stage('network restored; invalid candidate');f.mode('bad');await p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();window.qaBadState='none';const track=()=>{const w=r.installing;if(w){window.qaBadState=w.state;w.addEventListener('statechange',()=>{window.qaBadState=w.state})}};r.addEventListener('updatefound',track);try{await Promise.race([r.update(),new Promise((_,reject)=>setTimeout(()=>reject(Error('update request timeout')),15000))]);track()}catch(e){window.qaBadState='update-error';console.warn(String(e))}});
  await eventually(p,()=>['redundant','update-error'].includes(window.qaBadState),null,'invalid worker rejected');
  await eventually(p,async()=>{const r=await navigator.serviceWorker.getRegistration();return !!r.active&&!r.installing&&!r.waiting},null,'invalid candidate not waiting');
  assert.ok(f.badHits()>0);assert.ok((await keys(p)).includes(CACHE));assert.ok(!(await keys(p)).includes(CACHE+'-invalid'));
  stage('origin disconnected again after failed candidate');f.mode('outage');await p.goto(url+'?outage=2',{waitUntil:'domcontentloaded'});await ready(p);assert.equal(await raw(p,A.KEY),learned);assert.equal(await raw(p,A.LEGACY),legacy);
  if(base!=='/')assert.ok(f.requests().every(x=>new URL(x.path,url).pathname.startsWith(base)||['/outside/',base.slice(0,-1)].includes(new URL(x.path,url).pathname)),'no root asset requests throughout subpath test');
 }));
 test(label+' actual V3.3.9 tab writes after v2 migration; v2 fails closed',{timeout:90000},()=>fixture(engine,name,base,async f=>{
  const {context,url}=f,p=await context.newPage(),q=await context.newPage();
  for(const page of [p,q]){page.setDefaultTimeout(20000);page.setDefaultNavigationTimeout(20000);page.on('dialog',d=>d.accept())}
  await p.goto(url);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);await q.goto(url);await q.getByText('V3.3.9',{exact:true}).first().waitFor();
  f.mode('new');await p.reload({waitUntil:'domcontentloaded'});await ready(p);const before=await raw(p,A.KEY);assert.equal(await raw(q,A.LEGACY),legacy);await q.evaluate(()=>mark(0));
  await eventually(p,()=>store.blocked(),null,'legacy writer detected');assert.notEqual(await raw(q,A.LEGACY),legacy);assert.equal(await raw(p,A.KEY),before);
  await q.close();await p.reload({waitUntil:'domcontentloaded'});await p.getByRole('heading',{name:'학습 기록 보호'}).waitFor();assert.equal(await raw(p,A.KEY),before);assert.equal(await p.evaluate(()=>store.blocked()),true);
 }));
 test(label+' V3.4.0 to V3.5.0 normal explicit activation and offline learning',{timeout:150000},()=>fixture(engine,name,base,async f=>{
  const {context,url}=f,p=await context.newPage();p.on('dialog',d=>d.accept());f.mode('v340');await p.goto(url);await ready(p);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const before=await raw(p,A.KEY),legacyBefore=await raw(p,A.LEGACY);assert.equal(JSON.parse(before).appVersion,'3.4.0');
  f.mode('new');await p.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update()});await waiting(p);
  await p.getByRole('button',{name:'업데이트 적용',exact:true}).waitFor();await Promise.all([p.waitForNavigation({waitUntil:'load'}),p.getByRole('button',{name:'업데이트 적용',exact:true}).click()]);
  await ready(p);await p.getByText('V3.5.0',{exact:true}).first().waitFor();assert.equal(await raw(p,A.KEY),before);assert.equal(await raw(p,A.LEGACY),legacyBefore);
  f.mode('outage');await p.goto(url+'?patch-offline=1',{waitUntil:'domcontentloaded'});await ready(p);
  await p.getByRole('button',{name:'이어서 학습',exact:true}).click();await ready(p);await p.waitForTimeout(300);await p.getByRole('button',{name:'정답 확인',exact:true}).click();await p.waitForTimeout(300);await p.getByRole('button',{name:'기억했어요',exact:true}).click();await ready(p);
  const after=await raw(p,A.KEY);assert.equal(A.state(after).appVersion,'3.5.0');assert.equal(await raw(p,A.PREV),before);assert.equal(await raw(p,A.LEGACY),legacyBefore)
 }));
 test(label+' V3.4.1 to V3.5.0 normal explicit activation and offline learning',{timeout:150000},()=>fixture(engine,name,base,async f=>{
  const {context,url}=f,p=await context.newPage();p.on('dialog',d=>d.accept());f.mode('v341');await p.goto(url);await ready(p);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const before=await raw(p,A.KEY),legacyBefore=await raw(p,A.LEGACY);assert.equal(JSON.parse(before).appVersion,'3.4.1');
  f.mode('new');await p.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update()});await waiting(p);
  await p.getByRole('button',{name:'업데이트 적용',exact:true}).waitFor();await Promise.all([p.waitForNavigation({waitUntil:'load'}),p.getByRole('button',{name:'업데이트 적용',exact:true}).click()]);
  await ready(p);await p.getByText('V3.5.0',{exact:true}).first().waitFor();assert.equal(await raw(p,A.KEY),before);assert.equal(await raw(p,A.LEGACY),legacyBefore);
  f.mode('outage');await p.goto(url+'?patch-offline=1',{waitUntil:'domcontentloaded'});await ready(p);
  await p.getByRole('button',{name:'이어서 학습',exact:true}).click();await ready(p);await p.waitForTimeout(300);await p.getByRole('button',{name:'정답 확인',exact:true}).click();await p.waitForTimeout(300);await p.getByRole('button',{name:'기억했어요',exact:true}).click();await ready(p);
  const after=await raw(p,A.KEY);assert.equal(A.state(after).appVersion,'3.5.0');assert.equal(await raw(p,A.PREV),before);assert.equal(await raw(p,A.LEGACY),legacyBefore)
 }));
 test(label+' exact V3.5.0 ui-1 to current candidate: consent, preserved bytes, offline write and reload',{timeout:150000},()=>fixture(engine,name,base,async f=>{
  const {context,url}=f,p=await context.newPage();p.on('dialog',d=>d.accept());f.mode('v350ui1');await p.goto(url);await ready(p);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  assert.equal(await p.evaluate(()=>VocabSafety.RELEASE),'v3.5.0-ui-1');
  const before=await raw(p,A.KEY),legacyBefore=await raw(p,A.LEGACY),prevBefore=await raw(p,A.PREV);
  assert.equal(JSON.parse(before).appVersion,'3.5.0');assert.equal(A.state(before).data.r.v000010.star,true);
  f.mode('new');await p.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update()});await waiting(p);
  await p.getByRole('button',{name:'업데이트 적용',exact:true}).waitFor();await Promise.all([p.waitForNavigation({waitUntil:'load'}),p.getByRole('button',{name:'업데이트 적용',exact:true}).click()]);
  await ready(p);assert.equal(await p.evaluate(()=>VocabSafety.RELEASE),A.RELEASE);assert.equal(await raw(p,A.KEY),before);assert.equal(await raw(p,A.LEGACY),legacyBefore);assert.equal(await raw(p,A.PREV),prevBefore);
  await activeCache(p);assert.ok(!(await keys(p)).includes('vocab990-release-v3.5.0-ui-1'));
  f.mode('outage');await p.goto(url+'?ui2-offline=1',{waitUntil:'domcontentloaded'});await ready(p);
  await p.getByRole('button',{name:'이어서 학습',exact:true}).click();await ready(p);await p.waitForTimeout(300);await p.getByRole('button',{name:'정답 확인',exact:true}).click();await p.waitForTimeout(300);await p.getByRole('button',{name:'기억했어요',exact:true}).click();await ready(p);
  const after=await raw(p,A.KEY);assert.equal(A.state(after).revision,A.state(before).revision+1);assert.equal(A.state(after).data.session,null);assert.equal(A.state(after).data.r.v000010.star,true);assert.equal(await raw(p,A.PREV),before);
  await p.reload({waitUntil:'domcontentloaded'});await ready(p);assert.equal(await raw(p,A.KEY),after);assert.equal(await raw(p,A.LEGACY),legacyBefore)
 }));
 test(label+' exact V3.5.0 ui-2 to current candidate: consent, preserved bytes, offline write and reload',{timeout:150000},()=>fixture(engine,name,base,async f=>{
  const {context,url}=f,p=await context.newPage();p.on('dialog',d=>d.accept());f.mode('v350ui2');await p.goto(url);await ready(p);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  assert.equal(await p.evaluate(()=>VocabSafety.RELEASE),'v3.5.0-ui-2');
  const before=await raw(p,A.KEY),legacyBefore=await raw(p,A.LEGACY),prevBefore=await raw(p,A.PREV);
  assert.equal(JSON.parse(before).appVersion,'3.5.0');assert.equal(A.state(before).data.r.v000010.star,true);
  f.mode('new');await p.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update()});await waiting(p);
  await p.getByRole('button',{name:'업데이트 적용',exact:true}).waitFor();await Promise.all([p.waitForNavigation({waitUntil:'load'}),p.getByRole('button',{name:'업데이트 적용',exact:true}).click()]);
  await ready(p);assert.equal(await p.evaluate(()=>VocabSafety.RELEASE),A.RELEASE);assert.equal(await raw(p,A.KEY),before);assert.equal(await raw(p,A.LEGACY),legacyBefore);assert.equal(await raw(p,A.PREV),prevBefore);
  const cacheBefore=await keys(p),reqBefore=f.requests().length;
  const diag=await p.evaluate(()=>VocabDiagnostics.capture());assert.equal(diag.htmlRelease,A.RELEASE);assert.equal(diag.moduleRelease,A.RELEASE);assert.equal(diag.controller.release,A.RELEASE);assert.equal(diag.consistency,'MATCH');assert.equal(diag.controller.status,'confirmed');assert.equal(await raw(p,A.KEY),before);assert.deepEqual(await keys(p),cacheBefore);assert.equal(f.requests().length,reqBefore);
  await activeCache(p);assert.ok(!(await keys(p)).includes('vocab990-release-v3.5.0-ui-2'));
  f.mode('outage');await p.goto(url+'?ui3-offline=1',{waitUntil:'domcontentloaded'});await ready(p);assert.equal((await p.evaluate(()=>VocabDiagnostics.capture())).consistency,'MATCH');assert.equal(await raw(p,A.KEY),before);
  await p.getByRole('button',{name:'이어서 학습',exact:true}).click();await ready(p);await p.waitForTimeout(300);await p.getByRole('button',{name:'정답 확인',exact:true}).click();await p.waitForTimeout(300);await p.getByRole('button',{name:'기억했어요',exact:true}).click();await ready(p);
  const after=await raw(p,A.KEY);assert.equal(A.state(after).revision,A.state(before).revision+1);assert.equal(A.state(after).data.session,null);assert.equal(A.state(after).data.r.v000010.star,true);assert.equal(await raw(p,A.PREV),before);
  await p.reload({waitUntil:'domcontentloaded'});await ready(p);assert.equal(await raw(p,A.KEY),after);assert.equal(await raw(p,A.LEGACY),legacyBefore)
 }));
 test(label+' exact V3.5.0 ui-3 to ui-4: consent, preserved bytes, offline write and reload',{timeout:150000},()=>fixture(engine,name,base,async f=>{
  const {context,url}=f,p=await context.newPage();p.on('dialog',d=>d.accept());f.mode('v350ui3');await p.goto(url);await ready(p);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  assert.equal(await p.evaluate(()=>VocabSafety.RELEASE),'v3.5.0-ui-3');
  const initial=await p.evaluate(()=>VocabDiagnostics.capture());assert.equal(initial.consistency,'MATCH');assert.equal(initial.controller.release,'v3.5.0-ui-3');assert.equal(initial.layout.meta.statusBar,'black-translucent');
  const before=await raw(p,A.KEY),legacyBefore=await raw(p,A.LEGACY),prevBefore=await raw(p,A.PREV);
  assert.equal(JSON.parse(before).appVersion,'3.5.0');assert.equal(A.state(before).data.r.v000010.star,true);
  f.mode('new');await p.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update()});await waiting(p);
  await p.getByRole('button',{name:'업데이트 적용',exact:true}).waitFor();await Promise.all([p.waitForNavigation({waitUntil:'load'}),p.getByRole('button',{name:'업데이트 적용',exact:true}).click()]);
  await ready(p);assert.equal(await p.evaluate(()=>VocabSafety.RELEASE),A.RELEASE);assert.equal(await raw(p,A.KEY),before);assert.equal(await raw(p,A.LEGACY),legacyBefore);assert.equal(await raw(p,A.PREV),prevBefore);
  const cacheBefore=await keys(p),reqBefore=f.requests().length;
  const diag=await p.evaluate(()=>VocabDiagnostics.capture());assert.equal(diag.htmlRelease,A.RELEASE);assert.equal(diag.moduleRelease,A.RELEASE);assert.equal(diag.controller.release,A.RELEASE);assert.equal(diag.consistency,'MATCH');assert.equal(diag.controller.status,'confirmed');assert.equal(diag.layout.meta.statusBar,'omitted');assert.equal(diag.layout.meta.viewportFit,'cover');assert.equal(await raw(p,A.KEY),before);assert.deepEqual(await keys(p),cacheBefore);assert.equal(f.requests().length,reqBefore);
  await activeCache(p);assert.ok(!(await keys(p)).includes('vocab990-release-v3.5.0-ui-3'));
  f.mode('outage');await p.goto(url+'?ui4-offline=1',{waitUntil:'domcontentloaded'});await ready(p);const offlineDiag=await p.evaluate(()=>VocabDiagnostics.capture());assert.equal(offlineDiag.consistency,'MATCH');assert.equal(offlineDiag.layout.meta.statusBar,'omitted');assert.equal(await raw(p,A.KEY),before);
  await p.getByRole('button',{name:'이어서 학습',exact:true}).click();await ready(p);await p.waitForTimeout(300);await p.getByRole('button',{name:'정답 확인',exact:true}).click();await p.waitForTimeout(300);await p.getByRole('button',{name:'기억했어요',exact:true}).click();await ready(p);
  const after=await raw(p,A.KEY);assert.equal(A.state(after).revision,A.state(before).revision+1);assert.equal(A.state(after).data.session,null);assert.equal(A.state(after).data.r.v000010.star,true);assert.equal(await raw(p,A.PREV),before);
  await p.reload({waitUntil:'domcontentloaded'});await ready(p);assert.equal(await raw(p,A.KEY),after);assert.equal(await raw(p,A.LEGACY),legacyBefore)
 }));
 test(label+' V3.4.0 missing cached old shell with waiting patch: no mixed bytes, close all clients for natural activation',{timeout:150000},()=>fixture(engine,name,base,async f=>{
  const {context,url}=f,p=await context.newPage();p.on('dialog',d=>d.accept());f.mode('v340');await p.goto(url);await ready(p);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const before=await raw(p,A.KEY),original=await raw(p,A.LEGACY);
  f.mode('new');await p.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update()});await waiting(p);
  const oldCache='vocab990-release-v3.4.0-data-safety-5';
  assert.equal(await p.evaluate(async ({c,u})=>(await caches.open(c)).delete(u),{c:oldCache,u:url}),true);
  const recovery=await p.goto(url+'?old-missing=1',{waitUntil:'domcontentloaded'});assert.equal(recovery.status(),503);await p.getByRole('heading',{name:'VOCAB 990 리소스 복구 필요'}).waitFor();assert.equal(await raw(p,A.KEY),before);
  await p.close();const q=await context.newPage();q.on('dialog',d=>d.accept());await q.goto(url,{waitUntil:'domcontentloaded'});
  await eventually(q,async c=>{const r=await navigator.serviceWorker.getRegistration();const keys=await caches.keys();return !!r?.active&&!r.waiting&&!r.installing&&keys.includes(c)&&!keys.includes('vocab990-release-v3.4.0-data-safety-5')},CACHE,'natural patch activation after all prior clients closed');
  if(await q.getByRole('heading',{name:'VOCAB 990 리소스 복구 필요'}).isVisible())await q.getByRole('button',{name:'다시 시도',exact:true}).click();
  await ready(q);await q.getByText('V3.5.0',{exact:true}).first().waitFor();assert.equal(await raw(q,A.KEY),before);assert.equal(await raw(q,A.LEGACY),original)
 }));

}
