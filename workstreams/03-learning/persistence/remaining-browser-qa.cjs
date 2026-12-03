'use strict';
// ADR-017 follow-up only: isolated synthetic browser profiles. No application/runtime changes.
const assert=require('node:assert/strict'),fs=require('node:fs'),fsp=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),http=require('node:http');
const {createHash}=require('node:crypto');
const {fork,execFileSync}=require('node:child_process'),{chromium,webkit}=require('playwright'),{source}=require('./browser-server.cjs');
const engine=process.argv[2],types={chromium,webkit};
const digest=s=>createHash('sha256').update(s,'utf8').digest('hex');
assert(Object.hasOwn(types,engine),'engine');
const error=e=>({name:String(e?.name??'Error'),message:String(e?.message??e)});
const bounded=(p,ms,label)=>{let t;return Promise.race([p,new Promise((_,bad)=>{t=setTimeout(()=>bad(Error(label+' timeout')),ms)})]).finally(()=>clearTimeout(t))};
const skip=(reason,details={})=>({status:'NOT_RUN',reason,...details});
const pass=details=>({status:'PASS',...details});
const sw=`const KEY='adr017-remaining-shell-v1';
const urls=['/','/bundle.js'].map(p=>new URL(p,self.location.origin).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(KEY);await c.addAll(urls);await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method==='GET'&&u.origin===self.location.origin&&['/','/bundle.js'].includes(u.pathname))e.respondWith((async()=>{const c=await caches.open(KEY);const r=await c.match(e.request);return r||Response.error()})())});
self.addEventListener('message',e=>{if(e.data!=='cache-probe'||!e.ports[0])return;e.waitUntil((async()=>{try{const names=await caches.keys(),exists=names.includes(KEY),c=exists?await caches.open(KEY):null,keys=c?(await c.keys()).map(r=>r.url):[],entries=[];for(const url of urls){const r=c?await c.match(url):null;entries.push({url,status:r?.status??null,hash:r?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer())),x=>x.toString(16).padStart(2,'0')).join(''):null})}e.ports[0].postMessage({names,keys,entries})}catch(err){e.ports[0].postMessage({error:String(err)})}})())});`;
async function server(){
 const bundle=source(),html='<!doctype html><meta charset="utf-8"><title>ADR017 synthetic recovery QA</title><script src="/bundle.js"></script>';
 const s=http.createServer((req,res)=>{const body={'/':html,'/bundle.js':bundle,'/sw.js':sw}[req.url];if(typeof body!=='string'){res.writeHead(404);res.end();return}res.writeHead(200,{'Content-Type':req.url==='/'?'text/html; charset=utf-8':'application/javascript; charset=utf-8','Cache-Control':'no-store'});res.end(body)});
 await new Promise((ok,bad)=>{s.once('error',bad);s.listen(0,'127.0.0.1',ok)});
 let closed=false;return {url:'http://127.0.0.1:'+s.address().port+'/',assetHashes:[digest(html),digest(bundle)],close:async()=>{if(closed)return;closed=true;await new Promise((ok,bad)=>{s.close(e=>e?bad(e):ok());s.closeAllConnections()})}};
}
async function launch(dir){return types[engine].launchPersistentContext(dir,{headless:true,serviceWorkers:'allow',timeout:60000})}
async function page(ctx,url){const p=await ctx.newPage();await p.goto(url,{timeout:30000});await p.waitForFunction(()=>!!window.fixture,{},{timeout:30000});return p}
async function seed(p,n,existing=false){return p.evaluate(async ({n,existing})=>{const f=fixture;if(existing){await f.open(n);const m=await f.h(n).status();if(m.revision!==2||m.seq!==0)throw Error('settled seed mismatch')}else await f.create(n);let m=(await f.apply(n,2,f.start('start','s',f.T,[f.card(0),f.card(1)]))).meta;m=(await f.apply(n,m.revision,f.recall('first','s',f.T+1,f.card(0)))).meta;return {meta:m,hash:await f.sha(await f.h(n).exportBackup()),stats:await f.stats(n)}},{n,existing})}
async function recover(p,n,before){const r=await p.evaluate(async n=>{const f=fixture;await f.open(n);const m=await f.h(n).status(),prior=await f.sha(await f.h(n).exportBackup());const dup=await f.apply(n,m.revision,f.recall('first','s',f.T+1,f.card(0)));return {meta:m,prior,duplicate:dup.duplicate,after:await f.sha(await f.h(n).exportBackup()),stats:await f.stats(n)}},n);assert.deepEqual(r.meta,before.meta);assert.equal(r.prior,before.hash);assert.equal(r.after,before.hash);assert.equal(r.duplicate,true);assert.deepEqual(r.stats,before.stats);return r}
async function append(p,n){return p.evaluate(async n=>{const f=fixture;const m=await f.h(n).status(),r=await f.apply(n,m.revision,f.recall('second','s',f.T+2,f.card(1)));return {revision:r.meta.revision,stats:await f.stats(n),hash:await f.sha(await f.h(n).exportBackup())}},n)}
async function capability(p){return p.evaluate(async()=>({secureContext:isSecureContext,userAgent:navigator.userAgent,storagePresent:typeof navigator.storage!=='undefined',estimate:typeof navigator.storage?.estimate,persisted:typeof navigator.storage?.persisted,persist:typeof navigator.storage?.persist,serviceWorker:typeof navigator.serviceWorker,cache:typeof caches,measurement:await fixture.storageTelemetry()}))}
async function quota(dir,host){
 let ctx,cdp;const origin=new URL(host.url).origin,n='quota',cap=1024*1024;let override=false,overrideError=null;
 try{
  ctx=await launch(dir);const p=await page(ctx,host.url),before=await seed(p,n);
  if(engine==='chromium'){try{cdp=await ctx.newCDPSession(p);await cdp.send('Storage.overrideQuotaForOrigin',{origin,quotaSize:cap});override=true}catch(e){overrideError=error(e)}}
  // Bounded actual IDB requests, never fill host disk. Override is a simulated quota limit, not an injected JS exception.
  const fill=await p.evaluate(async()=>{const db=await new Promise((ok,bad)=>{const q=indexedDB.open('adr017-quota-filler',1);q.onupgradeneeded=()=>q.result.createObjectStore('chunks');q.onsuccess=()=>ok(q.result);q.onerror=()=>bad(q.error)});let bytes=0,failure=null;try{for(let i=0;i<32;i++){const value=new Uint8Array(1024*1024);for(let off=0;off<value.length;off+=65536)crypto.getRandomValues(value.subarray(off,off+65536));try{await new Promise((ok,bad)=>{const t=db.transaction('chunks','readwrite');t.objectStore('chunks').add(value,i);t.oncomplete=ok;t.onabort=()=>bad(t.error||Error('aborted'));t.onerror=()=>{}});bytes+=value.length}catch(e){failure={name:e.name,message:e.message};break}}}finally{db.close()}return {bytes,failure}});
  const attempt=await p.evaluate(async ({n,revision})=>{const f=fixture;try{const r=await f.apply(n,revision,f.recall('second','s',f.T+2,f.card(1)));return {committed:true,meta:r.meta}}catch(e){return {committed:false,error:{name:e.name,message:e.message}}}},{n,revision:before.meta.revision});
  // Reopen after the fault; original history must be intact and the whole event either committed or absent.
  if(override)await cdp.send('Storage.overrideQuotaForOrigin',{origin});
  override=false;
  await p.evaluate(()=>new Promise((ok,bad)=>{const q=indexedDB.deleteDatabase('adr017-quota-filler');q.onsuccess=ok;q.onerror=()=>bad(q.error);q.onblocked=()=>bad(Error('filler delete blocked'))}));
  await p.evaluate(n=>fixture.open(n),n);const state=await p.evaluate(async n=>{const f=fixture;const m=await f.h(n).status();return {meta:m,hash:await f.sha(await f.h(n).exportBackup()),stats:await f.stats(n)}},n);
  assert.equal(state.stats.sourceHash,before.stats.sourceHash);
  if(attempt.committed){assert.equal(state.meta.revision,before.meta.revision+1);assert.equal(state.stats.count,2)}
  else{assert.equal(state.hash,before.hash);assert.deepEqual(state.stats,before.stats)}
  const retry=await p.evaluate(async n=>{const f=fixture,m=await f.h(n).status(),r=await f.apply(n,m.revision,f.recall('second','s',f.T+2,f.card(1)));return {duplicate:r.duplicate,stats:await f.stats(n)}},n);
  assert.equal(retry.stats.count,2);assert.equal(retry.stats.events,3);assert.equal(retry.duplicate,attempt.committed);
  const details={mode:cdp&&!overrideError?'CDP_QUOTA_OVERRIDE':'BOUNDED_NATURAL_ORIGIN_PROBE',capBytes:cdp&&!overrideError?cap:null,overrideError,fill,attempt,before,afterPressureReleased:state,retry,physicalDiskExhaustion:'NOT_RUN'};
  if(fill.failure&&fill.failure.name!=='QuotaExceededError')throw Error('unexpected filler failure '+JSON.stringify(details));
  if(!attempt.committed&&attempt.error.name!=='QuotaExceededError')throw Error('unexpected learning write error '+JSON.stringify(details));
  return !attempt.committed&&attempt.error.name==='QuotaExceededError'?pass(details):skip('No browser-generated QuotaExceededError on learning transaction within safe bound',details);
 }finally{if(override&&cdp)await cdp.send('Storage.overrideQuotaForOrigin',{origin}).catch(()=>{});if(ctx)await ctx.close()}
}
async function cacheProbe(p,host){
 const result=await bounded(p.evaluate(async()=>{
  const key='adr017-remaining-shell-v1',urls=['/','/bundle.js'].map(x=>new URL(x,location.origin).href),names=await caches.keys(),c=names.includes(key)?await caches.open(key):null,keys=c?(await c.keys()).map(r=>r.url):[],entries=[];
  for(const url of urls){const r=c?await c.match(url):null;entries.push({url,status:r?.status??null,hash:r?await fixture.sha(await r.text()):null})}
  const worker=await new Promise(resolve=>{const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();resolve({error:'worker cache probe timeout'})},8000);channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data)};const controller=navigator.serviceWorker.controller;if(!controller){clearTimeout(timer);channel.port1.close();resolve({error:'no controller'});return}controller.postMessage('cache-probe',[channel.port2])});
  return {origin:location.origin,controller:navigator.serviceWorker.controller?.scriptURL??null,names,keys,entries,worker}
 }),18000,'cache diagnostic');
 const matches=entries=>Array.isArray(entries)&&entries.length===2&&entries.every((e,i)=>e.status===200&&e.hash===host.assetHashes[i]);
 return {...result,pageCacheMatches:matches(result.entries),workerCacheMatches:matches(result.worker?.entries)}
}
async function offline(dir,host,diagnostic=false){
 let ctx;try{
  ctx=await launch(dir);let p=await page(ctx,host.url);const before=await seed(p,'offline');
  const supported=await p.evaluate(()=>({secure:isSecureContext,worker:!!navigator.serviceWorker,cache:typeof caches!=='undefined'}));if(!supported.secure||!supported.worker||!supported.cache)return skip('isolated offline shell APIs unavailable',supported);
  await bounded(p.evaluate(async()=>{await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready}),45000,'offline shell service worker readiness');
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:30000});
  let evidence=null;if(diagnostic){try{evidence=await cacheProbe(p,host)}catch(e){evidence={error:error(e),pageCacheMatches:false,workerCacheMatches:false}}console.log('CACHE_ONLINE '+JSON.stringify(evidence))}else{const cached=await bounded(p.evaluate(async()=>{const c=await caches.open('adr017-remaining-shell-v1');return !!await c.match('/')&&!!await c.match('/bundle.js')}),15000,'offline shell cache verification');assert(cached)}
  await ctx.close();ctx=null;await host.close();
  ctx=await launch(dir);await ctx.setOffline(true);
  try{p=await page(ctx,host.url);assert(await p.evaluate(()=>!!navigator.serviceWorker.controller));const offlineEvidence=diagnostic?await cacheProbe(p,host):null;const restored=await recover(p,'offline',before),next=await append(p,'offline');assert.equal(next.stats.count,2);assert.equal(next.stats.events,3);
   const details={serverStopped:true,offline:true,persistentProfileRestart:true,cachedShell:true,restored,next,...(diagnostic?{onlineCache:evidence,offlineCache:offlineEvidence}:{})};
   if(diagnostic&&(!evidence?.pageCacheMatches||!evidence?.workerCacheMatches||!offlineEvidence?.pageCacheMatches||!offlineEvidence?.workerCacheMatches))return {status:'FAIL',reason:'page/worker exact cache evidence missing',...details};return pass(details)
  }catch(e){if(!diagnostic)throw e;return {status:'FAIL',error:error(e),serverStopped:true,offline:true,onlineCache:evidence}}
 }finally{if(ctx)await ctx.close()}
}
async function captureCrash(p,n){
 return p.evaluate(async n=>{const f=fixture,source=localStorage.getItem('adr017-fixture-source-'+n),fence=localStorage.getItem('adr017-fixture-fence-'+n),raw=await f.h(n).exportBackup();return {source,fence,raw,hash:await f.sha(raw)}},n)
}
async function inspectCrash(p,n,before){
 const read=await bounded(p.evaluate(async n=>{
  const f=fixture,source=localStorage.getItem('adr017-fixture-source-'+n),fence=localStorage.getItem('adr017-fixture-fence-'+n),dbName='vocab990-adr017-fixture-'+n;
  // Abort upgrade on missing DB, never create a substitute for the lost database.
  const probe=await new Promise(resolve=>{let missing=false;const q=indexedDB.open(dbName);q.onupgradeneeded=()=>{missing=true;q.transaction.abort()};q.onerror=()=>resolve({exists:missing?false:null,error:q.error?.name??'unknown'});q.onblocked=()=>resolve({exists:null,error:'blocked'});q.onsuccess=()=>{const db=q.result;const value={exists:true,version:db.version,stores:Array.from(db.objectStoreNames).sort()};db.close();resolve(value)}});
  if(!probe.exists)return {source,fence,probe};
  if(probe.version!==1||probe.stores.join(',')!=='cards,claims,daily,events,memory,meta,sessions,source')return {source,fence,probe,schemaMismatch:true};
  try{await f.open(n);const raw=await f.h(n).exportBackup(),hash=await f.sha(raw),stats=await f.stats(n);
   let guard;try{const m=await f.h(n).status();guard={accepted:true,meta:m}}catch(e){guard={accepted:false,error:{name:e.name,message:e.message}}}
   let blockedWrite=null;
   if(!guard.accepted){try{const r=await f.apply(n,stats.revision,f.recall('second','s',f.T+2,f.card(1)));blockedWrite={committed:true,meta:r.meta}}catch(e){blockedWrite={committed:false,error:{name:e.name,message:e.message}}}}
   return {source,fence,probe,raw,hash,stats,guard,blockedWrite,afterGuardHash:await f.sha(await f.h(n).exportBackup())}
  }catch(e){return {source,fence,probe,rescueError:{name:e.name,message:e.message}}}
 },n),45000,'post-kill read-only rescue and guard probe');
 return {read,summary:{sourcePresent:read.source!==null,sourceExact:read.source===before.source,fencePresent:read.fence!==null,fenceExact:read.fence===before.fence,probe:read.probe,schemaMismatch:read.schemaMismatch??false,rescueError:read.rescueError??null,rescueHash:read.hash??null,rescueExact:typeof read.raw==='string'&&digest(read.raw)===before.hash&&read.hash===before.hash,stats:read.stats??null,guard:read.guard??null,blockedWrite:read.blockedWrite,afterGuardHash:read.afterGuardHash??null}}
}
async function worker(){
 const ctx=await launch(process.argv[4]);try{const p=await page(ctx,process.argv[5]),mode=process.argv[6]??'immediate',before=await seed(p,'kill',mode==='settled'),capture=await captureCrash(p,'kill');process.send({type:'ready',before:{...before,capture}});await new Promise(ok=>process.once('message',ok))}finally{await ctx.close().catch(()=>{})}
}
async function killRecovery(dir,host,mode='immediate'){
 if(process.platform!=='linux')return skip('Linux process ownership verification unavailable');
 if(mode==='settled'){let setup;try{setup=await launch(dir);const p=await page(setup,host.url);await p.evaluate(()=>fixture.create('kill'));await setup.close();setup=null}finally{if(setup)await setup.close()}}
 const child=fork(__filename,[engine,'--kill-worker',dir,host.url,mode],{env:{...process.env,DEBUG:'pw:browser'},stdio:['ignore','pipe','pipe','ipc']});
 let output='',ctx,pid=null,signalSent=false;
 child.stderr.on('data',b=>{output=(output+b.toString()).slice(-100000);const m=output.match(/<launched> pid=(\d+)/);if(m)pid=Number(m[1])});
 child.stdout.resume();
 const done=new Promise(ok=>child.once('exit',(code,signal)=>ok({code,signal})));
 const ready=new Promise((ok,bad)=>{child.on('message',m=>{if(m.type==='ready')ok(m.before)});child.once('error',bad);child.once('exit',()=>bad(Error('worker exited before acknowledged commit')))});
 try{
  const before=await bounded(ready,90000,'worker ready'),{capture,...ack}=before;
  assert.equal(digest(capture.raw),ack.hash);assert.equal(capture.hash,ack.hash);assert(typeof capture.source==='string');assert.equal(capture.fence,'closed-fixture-writers-v1');
  const file='persistence-crash-evidence-'+engine+'-'+mode+'.json',evidence={engine,mode,commit:process.env.GITHUB_SHA??null,preKill:{...ack,...capture},physicalPowerLoss:'NOT_RUN'};
  const writeEvidence=()=>{const fd=fs.openSync(file,'w',0o600);try{fs.writeFileSync(fd,JSON.stringify(evidence,null,2)+'\n');fs.fsyncSync(fd)}finally{fs.closeSync(fd)}};writeEvidence();
  if(!Number.isSafeInteger(pid)||pid<=1)return skip('Playwright browser PID not observed');
  let ps;try{ps=execFileSync('ps',['-o','pid=,ppid=,pgid=','-p',String(pid)],{encoding:'utf8'}).trim().split(/\s+/).map(Number)}catch(e){return skip('browser process ownership could not be verified',error(e))}
  // Only the detached group created by this disposable child, never other browsers/processes.
  if(ps.length!==3||ps[0]!==pid||ps[1]!==child.pid||ps[2]!==pid)return skip('browser PID/group ownership not proven',{pid,ps,worker:child.pid});
  process.kill(-pid,'SIGKILL');signalSent=true;evidence.signal={signal:'SIGKILL',pid,processGroup:pid,workerPid:child.pid,ownership:ps};writeEvidence();
  if(child.connected)child.send('finish',()=>{});evidence.workerExit=await bounded(done,20000,'killed browser worker exit');writeEvidence();
  // Browser group was killed; reopen the same physical synthetic profile.
  ctx=await launch(dir);const p=await page(ctx,host.url),inspection=await inspectCrash(p,'kill',capture);evidence.postKill=inspection.read;writeEvidence();const d=inspection.summary,details={mode,signal:'SIGKILL',browserPid:pid,processGroup:pid,workerPid:child.pid,acknowledgedCommit:ack,diagnosis:d,evidenceFile:file,physicalPowerLoss:'NOT_RUN',exactInFlightKill:'NOT_RUN'};
  if(!d.sourceExact||!d.fenceExact||!d.rescueExact||!d.guard?.accepted){return {status:'FAIL',reason:'post-kill source/fence/IDB/guard integrity gate failed; no automatic repair',...details}}
  assert.deepEqual(d.stats,ack.stats);assert.equal(d.afterGuardHash,ack.hash);const restored=await recover(p,'kill',ack),next=await append(p,'kill');assert.equal(next.stats.count,2);assert.equal(next.stats.events,3);return pass({...details,restored,next});
 }finally{if(ctx)await ctx.close();if(child.exitCode===null&&child.signalCode===null){if(child.connected)child.send('finish');try{await bounded(done,10000,'worker cleanup')}catch{child.kill('SIGKILL');await done}}}
}
async function artifactRecovery(dir,host){
 const file=path.join('prior-crash-evidence','persistence-crash-evidence-'+engine+'-immediate.json'),raw=await fsp.readFile(file,'utf8'),a=JSON.parse(raw);
 assert.equal(a.engine,engine);assert.equal(a.mode,'immediate');assert.equal(a.commit,'978c5a4752c14cb9b7c419d655949e5f12298893');assert.equal(a.signal.signal,'SIGKILL');
 const expected='9fba7f107a5a452b6f1e95686ca31ce93dbde276d0af1a069b653eff45aa6e76',pre=a.preKill,post=a.postKill;
 assert.equal(pre.hash,expected);assert.equal(post.hash,expected);assert.equal(digest(pre.raw),expected);assert.equal(digest(post.raw),expected);assert.equal(pre.raw,post.raw);
 assert.equal(post.source,null);assert.equal(post.fence,null);assert.equal(post.probe.exists,true);assert.equal(post.guard.accepted,false);assert.equal(post.blockedWrite.committed,false);
 assert.equal(pre.fence,'closed-fixture-writers-v1');const src=JSON.parse(pre.source),backup=JSON.parse(post.raw);assert.equal(src.fixture,true);assert.deepEqual(src,backup.payload.source.input);assert.deepEqual(pre.meta,backup.payload.meta);
 let ctx;try{
  ctx=await launch(dir);let p=await page(ctx,host.url);
  const restored=await p.evaluate(async ({source,raw,expected})=>{
   const f=fixture,n='explicit-rescue-target',key='adr017-fixture-source-'+n,fence='adr017-fixture-fence-'+n;
   if(localStorage.length!==0)throw Error('target localStorage not empty');
   // Simulated explicit import into a distinct empty synthetic target; never modify original crashed profile.
   localStorage.setItem(key,source);await f.open(n);const h=f.h(n),staged=await h.restoreBackup(raw);
   if(staged.phase!=='restore-staged')throw Error('restore not staged');
   let writeBlocked=false;try{await f.apply(n,staged.revision,f.recall('second','s',f.T+2,f.card(1)))}catch{writeBlocked=true}
   if(!writeBlocked)throw Error('staged write accepted');
   await f.open(n);const target=f.h(n),stagedVerified=await target.status();await f.installFence(n);const meta=await target.activate(stagedVerified.revision,f.T);
   const hash=await f.sha(await target.exportBackup());if(hash!==expected||localStorage.getItem(key)!==source||localStorage.getItem(fence)!=='closed-fixture-writers-v1')throw Error('rescue import mismatch');
   return {meta,hash,stats:await f.stats(n),writeBlocked}
  },{source:pre.source,raw:post.raw,expected});
  assert.deepEqual(restored.meta,pre.meta);assert.deepEqual(restored.stats,pre.stats);assert.equal(restored.hash,expected);
  await ctx.close();ctx=null;ctx=await launch(dir);p=await page(ctx,host.url);const replayed=await recover(p,'explicit-rescue-target',restored),next=await append(p,'explicit-rescue-target');assert.equal(next.stats.events,3);assert.equal(next.stats.count,2);
  return pass({sourceRun:47014547573,sourceArtifact:file,artifactSha256:digest(raw),syntheticOnly:true,originalProfileModified:false,restored,replayed,next})
 }finally{if(ctx)await ctx.close()}
}
async function minimalCacheControl(dir,ignored,disruption){
 const literal='<html><h1>ADR017 offline control</h1></html>',expected=digest(literal);
 const worker=`self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('fetch',e=>{if(new URL(e.request.url).pathname==='/literal')e.respondWith(new Response(${JSON.stringify(literal)},{headers:{'content-type':'text/html','x-adr017-control':'worker'}}))});self.addEventListener('message',e=>{if(e.data!=='put-control')return;e.waitUntil((async()=>{try{const c=await caches.open('adr017-worker-control'),url=new URL('/worker-value',self.location.origin).href;await c.put(url,new Response('worker-control'));const r=await c.match(url);e.ports[0].postMessage({keys:(await c.keys()).map(x=>x.url),value:r?await r.text():null})}catch(err){e.ports[0].postMessage({error:String(err)})}})())});`;
 let requests=0,closed=false,ctx;const s=http.createServer((req,res)=>{requests++;if(req.url==='/control'){res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});res.end('<html><h1>online control</h1></html>')}else if(req.url==='/control-sw.js'){res.writeHead(200,{'Content-Type':'application/javascript','Cache-Control':'no-store'});res.end(worker)}else{res.writeHead(404);res.end('network negative control')}});
 await new Promise((ok,bad)=>{s.once('error',bad);s.listen(0,'127.0.0.1',ok)});const origin='http://127.0.0.1:'+s.address().port;
 const stop=async()=>{if(closed)return;closed=true;await new Promise(ok=>{s.close(ok);s.closeAllConnections()})};
 try{
  ctx=await launch(dir);let p=await ctx.newPage();await p.goto(origin+'/control');
  await bounded(p.evaluate(async()=>{await navigator.serviceWorker.register('/control-sw.js');await navigator.serviceWorker.ready}),30000,'minimal worker readiness');await p.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:20000});
  const cache=await bounded(p.evaluate(async()=>{const result={};try{const c=await caches.open('adr017-page-control'),url=new URL('/page-value',location.origin).href;await c.put(url,new Response('page-control'));const r=await c.match(url);result.page={keys:(await c.keys()).map(x=>x.url),value:r?await r.text():null}}catch(e){result.page={error:String(e)}}
   result.worker=await new Promise(resolve=>{const c=new MessageChannel(),t=setTimeout(()=>{c.port1.close();resolve({error:'worker timeout'})},8000);c.port1.onmessage=e=>{clearTimeout(t);c.port1.close();resolve(e.data)};navigator.serviceWorker.controller.postMessage('put-control',[c.port2])});return result
  }),20000,'minimal cache.put control');
  // Confirm the SW literal control actually works online before inducing the disruption.
  const online=await p.goto(origin+'/literal');assert.equal(online.status(),200);assert.equal(online.headers()['x-adr017-control'],'worker');assert.equal(digest(await online.text()),expected);
  let navigation;const requestCount=requests;
  if(disruption==='server-stop')await stop();else await ctx.setOffline(true);
  p=await ctx.newPage();try{const r=await p.goto(origin+'/literal',{timeout:12000});navigation={status:r?.status(),marker:r?.headers()['x-adr017-control'],hash:r?digest(await r.text()):null}}catch(e){navigation={error:error(e)}}
  const noNetwork= requests===requestCount;const served=navigation.status===200&&navigation.marker==='worker'&&navigation.hash===expected&&noNetwork;
  const putOK=cache.page?.value==='page-control'&&cache.worker?.value==='worker-control';
  return {status:served&&putOK?'PASS':'FAIL',disruption,cache,onlineLiteralVerified:true,navigation,servedWithoutNetwork:served,noNetwork,syntheticControlOnly:true,fullOfflineGate:'FAIL retained from #77'}
 }finally{if(ctx)await ctx.close();await stop()}
}
async function main(){
 const diagnostic=process.argv.includes('--recovery-diagnostics'),artifact=process.argv.includes('--artifact-recovery');
 const out={commit:process.env.GITHUB_SHA??null,engine,node:process.version,qualification:'QA HOLD',mode:artifact?'artifact-recovery':diagnostic?'recovery-diagnostics':'remaining-all',scope:'targeted follow-up only; full CI not rerun',physicalDiskExhaustion:'NOT_RUN',osEviction:'NOT_RUN',physicalPowerLoss:'NOT_RUN',exactInFlightKill:'NOT_RUN',groups:[]};
 const root=await fsp.mkdtemp(path.join(os.tmpdir(),'adr017-remaining-'));
 const resultPath='persistence-remaining-'+engine+'.json',save=()=>fs.writeFileSync(resultPath,JSON.stringify(out,null,2)+'\n');
 async function group(name,fn){let host;try{host=await server();const dir=path.join(root,name);await fsp.mkdir(dir);out.groups.push({name,...await fn(dir,host)})}catch(e){out.groups.push({name,status:'FAIL',error:error(e)})}finally{if(host)await host.close().catch(()=>{});save();console.log('REMAINING '+JSON.stringify(out.groups.at(-1)))}}
 try{
  if(artifact){out.notRepeated={baseline:'run72/76/77 retained',immediateCrash:'FAIL',quota:'NOT_RUN',webkitOffline:'FAIL',webkitTelemetry:'INCOMPLETE'};await group('explicit-rescue-import',artifactRecovery);if(engine==='webkit'){await group('minimal-server-stop-control',(dir,host)=>minimalCacheControl(dir,host,'server-stop'));await group('minimal-offline-flag-control',(dir,host)=>minimalCacheControl(dir,host,'offline-flag'))}}else if(diagnostic){out.notRepeated={storageCapability:'run76 evidence retained',quota:'NOT_RUN; run76 no native quota error',chromiumOffline:'run76 PASS'};await group('process-kill-immediate', (dir,host)=>killRecovery(dir,host,'immediate'));await group('process-kill-settled', (dir,host)=>killRecovery(dir,host,'settled'));if(engine==='webkit')await group('offline-cold-start-diagnostic',(dir,host)=>offline(dir,host,true))}else{
  await group('storage-capability',async(dir,host)=>{const browser=await types[engine].launch({headless:true});let ephemeral,persistent,ctx;try{const e=await browser.newContext();try{ephemeral=await capability(await page(e,host.url))}finally{await e.close()}}finally{await browser.close()}try{ctx=await launch(dir);persistent=await capability(await page(ctx,host.url))}finally{if(ctx)await ctx.close()}return {status:ephemeral.measurement.status==='COMPLETE'&&persistent.measurement.status==='COMPLETE'?'PASS':'INCOMPLETE',ephemeral,persistent}});
  await group('quota',quota);await group('process-kill',killRecovery);await group('offline-cold-start',offline);}
  out.status=out.groups.some(x=>x.status==='FAIL')?'FAIL':out.groups.every(x=>x.status==='PASS')?'PASS':'INCOMPLETE';save();console.log(JSON.stringify(out));if(out.status!=='PASS')process.exitCode=1;
 }finally{await fsp.rm(root,{recursive:true,force:true})}
}
(process.argv[3]==='--kill-worker'?worker():main()).catch(e=>{console.error(e);process.exitCode=1});
