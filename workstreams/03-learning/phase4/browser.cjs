'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {tmpdir}=require('node:os');
const path=require('node:path');
const {chromium,webkit}=require('playwright');
const {server}=require('./server.cjs');
const engine=process.argv[2], type={chromium,webkit}[engine];
if(!type) throw Error('engine');
async function profile(test) {
  const host=await server(), dir=await fs.mkdtemp(path.join(tmpdir(),'phase4-synthetic-'));
  let ctx;
  const open=async()=>{ctx=await type.launchPersistentContext(dir,{headless:true});return ctx};
  try{return await test(host,open)}finally{await ctx?.close();await host.close();await fs.rm(dir,{recursive:true,force:true})}
}
async function writer(host,open) {
  const ctx=await open(), a=await ctx.newPage(), b=await ctx.newPage();
  await Promise.all([a.goto(host.url),b.goto(host.url)]);
  const receipt=await a.evaluate(async()=>{
    await qa.seed('legacy');const c=qa.scope('legacy').client;
    const r=await c.prepare(qa.f.words(24));const again=await c.prepare(qa.f.words(24));
    if(JSON.stringify(r)!==JSON.stringify(again))throw Error('duplicate changed state');
    return r;
  });
  assert.equal(receipt.sourceRevision,7);
  const review=()=>a.evaluate(h=>qa.scope('legacy').client.review(h),receipt.sourceHash);
  assert.equal((await review()).decision,'HOLD_LEGACY_WRITER');
  await assert.rejects(a.evaluate(()=>qa.scope('legacy').client.review('wrong')),/identity/);
  await b.evaluate(async()=>{
    window.historical=qa.oldWriter('legacy');await historical.open();
    window.releaseLegacy=null;
    let acquired;const held=new Promise(resolve=>{acquired=resolve});window.released=navigator.locks.request(qa.old.LOCK,()=>new Promise(release=>{
      window.releaseLegacy=release;acquired();
    }));await held;
  });
  await assert.rejects(a.evaluate(()=>qa.scope('legacy').client.prepare(qa.f.words(24))),/writer busy/);
  await b.evaluate(async()=>{releaseLegacy();await released;const state=historical.current();state.data.settings.goal=42;await historical.commit(state.data)});
  assert.equal((await review()).decision,'HOLD_SOURCE_CHANGED');
  await assert.rejects(a.evaluate(()=>qa.scope('legacy').client.prepare(qa.f.words(24))),/stage conflict/);
  await a.evaluate(()=>localStorage.removeItem(qa.scope('legacy').key(qa.old.KEY)));
  assert.equal((await review()).decision,'HOLD_SOURCE_CHANGED');
  assert.deepEqual(await a.evaluate(()=>Object.keys(qa.scope('legacy').client)),['prepare','review','exportPrepared']);
  const evidence=await a.evaluate(h=>qa.scope('legacy').client.exportPrepared(h),receipt.sourceHash);
  // The recovery origin is another loopback port with no shared browser storage.
  const recoveryHost=await server();
  try {
    const target=await ctx.newPage();await target.goto(recoveryHost.url);
    const recover=(backup,sha)=>target.evaluate(async({backup,sha})=>{
      const vault=qa.recovery;return vault.importPrepared(backup,sha);
    },{backup,sha});
    await assert.rejects(recover(evidence.backup+' ',evidence.sha256),/digest/);
    const saved=await recover(evidence.backup,evidence.sha256);
    assert.equal(saved.duplicate,false);
    assert.equal((await recover(evidence.backup,evidence.sha256)).duplicate,true);
    assert.equal(await target.evaluate(hash=>qa.recovery.readPrepared(hash),evidence.sha256),evidence.backup);
    assert.equal(await target.evaluate(()=>localStorage.length),0);
    assert.equal((await review()).decision,'HOLD_SOURCE_CHANGED');
  } finally {await recoveryHost.close()}
  return {receipt,recoveryDigest:evidence.sha256,oldWriterRevision:await b.evaluate(()=>historical.current().revision),lostAcknowledgementRetry:'same receipt',activation:'HOLD'};
}
async function cacheEvidence(page){
  return page.evaluate(async()=>{
    const pageHashes={};for(const path of ['/','/fixture.js']){const r=await caches.match(path,{cacheName:'phase4-shell-v1'});pageHashes[path]=r?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join(''):null}
    const worker=await new Promise((ok,bad)=>{const channel=new MessageChannel();const t=setTimeout(()=>{channel.port1.close();bad(Error('worker probe timeout'))},8000);
      channel.port1.onmessage=e=>{clearTimeout(t);channel.port1.close();ok(e.data)};navigator.serviceWorker.controller.postMessage('probe',[channel.port2])});
    return {page:pageHashes,worker};
  });
}
async function preparedDigest(page,hash){
  return page.evaluate(async h=>(await qa.scope('cold').client.exportPrepared(h)).sha256,hash);
}
async function offline(host,open,flag,rejectCache=false){
  let ctx=await open(),page=await ctx.newPage();await page.goto(host.url);
  const receipt=await page.evaluate(async()=>{await qa.seed('cold');return qa.scope('cold').client.prepare(qa.f.words(24))});
  const staged=await preparedDigest(page,receipt.sourceHash);
  if(rejectCache)host.rejectShellFetches();
  await page.evaluate(async()=>{await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready});
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const online=await cacheEvidence(page);
  if(rejectCache)assert.ok(host.rejected()>0,'cache install must receive HTTP 503');
  await ctx.close();await host.close();ctx=await open();if(flag)await ctx.setOffline(true);
  page=await ctx.newPage();const nav=await page.goto(host.url,{timeout:20000});
  assert.equal(nav.headers()['x-phase4-source'],'worker-embedded');
  const actual=await page.evaluate(async()=>{
    const result={};
    for(const path of ['/','/fixture.js']){
      const response=await fetch(path);
      if(response.headers.get('x-phase4-source')!=='worker-embedded')throw Error('shell provenance');
      const hash=await crypto.subtle.digest('SHA-256',await response.arrayBuffer());
      result[path]=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
    }
    return result;
  });
  assert.deepEqual(actual,host.hashes);
  const result=await page.evaluate(h=>qa.scope('cold').client.review(h),receipt.sourceHash);
  assert.equal(result.decision,'HOLD_LEGACY_WRITER');
  const reopened=await preparedDigest(page,receipt.sourceHash);assert.equal(reopened,staged);
  const cold=await cacheEvidence(page);
  console.log(JSON.stringify({flag,rejectCache,rejected:host.rejected(),staged,reopened,online,cold,actual,expected:host.hashes,embeddedShell:'PASS'}));
  if(rejectCache){const absent={'/':null,'/fixture.js':null};for(const probe of [online,cold]){assert.deepEqual(probe.page,absent);assert.deepEqual(probe.worker,absent)}return}
  for(const probe of [online,cold]) {assert.deepEqual(probe.page,host.hashes);assert.deepEqual(probe.worker,host.hashes)}
}
(async()=>{
  const cases=[['writer',writer],['storage',async(host,open)=>{const ctx=await open(),p=await ctx.newPage();await p.goto(host.url);const r=await p.evaluate(()=>qa.f.storageTelemetry());console.log('STORAGE',JSON.stringify(r));if(r.status!=='COMPLETE')throw Error('storage capability incomplete');}],['cold-server-stop',(h,o)=>offline(h,o,false)],['cold-emulation',(h,o)=>offline(h,o,true)]];
  const selected=process.argv.slice(3);
  if(selected.length)cases.push(['cache-install-503',(h,o)=>offline(h,o,false,true)]);
  for(const name of selected)if(!cases.some(([id])=>id===name))throw Error('unknown test '+name);
  for(const [name,test] of cases){
    if(selected.length&&!selected.includes(name))continue;
    try{console.log(name,'PASS',JSON.stringify(await profile(test)))}catch(e){console.error(name,'FAIL',e);process.exitCode=1}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
