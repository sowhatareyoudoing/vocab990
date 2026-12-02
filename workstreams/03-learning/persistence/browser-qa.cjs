'use strict';
const {chromium,webkit}=require('playwright');
const {server}=require('./browser-server.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const engine=process.argv[2],stress=process.argv.includes('--stress');
assert(['chromium','webkit'].includes(engine),'engine');
async function main(){
 const host=await server(),browser=await ({chromium,webkit})[engine].launch({headless:true}),groups=[];
 const ctx=await browser.newContext(),page=await ctx.newPage(),peer=await ctx.newPage();
 let phase='navigation',integrityPassed=false;
 const resultPath='persistence-'+engine+'-result.json';
 const go=async p=>{await p.goto(host.url);await p.waitForFunction(()=>!!window.fixture)};
 const test=async(name,fn)=>{phase=name;await fn();groups.push(name);console.log('PASS '+name)};
 const reject=async f=>{let failed=false;try{await f()}catch{failed=true}assert(failed,'expected rejection')};
 try{
  await go(page);await go(peer);
  await test('actual migration and activation 3.4.1; 3.5.0 reference',async()=>{for(const [n,v] of [['small','3.4.1'],['v350','3.5.0']])await page.evaluate(async([n,v])=>{const f=fixture,source=await f.seed(n,v);await f.open(n);await f.h(n).stage(f.words(24));await f.installFence(n);await f.h(n).intent(0);await f.h(n).activate(1,f.T);if(JSON.stringify(f.read(n))!==JSON.stringify(source))throw Error('source changed')},[n,v]);const x=await page.evaluate(()=>fixture.stats('small'));assert.equal(x.cards,72);assert.equal(x.events,0)});
  await test('interrupted legacy session blocked',async()=>{await page.evaluate(async()=>{const f=fixture;await f.seed('unfinished','3.4.1',true);await f.open('unfinished');await f.h('unfinished').stage(f.words(24));await f.installFence('unfinished')});await reject(()=>page.evaluate(()=>fixture.h('unfinished').intent(0)));assert.equal((await page.evaluate(()=>fixture.stats('unfinished'))).phase,'staged')});
  await test('cooperative old writer fenced; disjoint concurrent tabs with stale CAS',async()=>{assert.equal(await peer.evaluate(()=>fixture.oldWrite('small',true)),false);await peer.evaluate(async()=>{await fixture.open('small');await fixture.h('small').status()});
   const calls=[page,peer].map((p,i)=>p.evaluate(i=>fixture.apply('small',2,fixture.start('start'+i,'s'+i,fixture.T,[fixture.card(i)])),i));const out=await Promise.allSettled(calls);assert.equal(out.filter(x=>x.status==='fulfilled').length,1);
   for(const p of [page,peer])await p.evaluate(async()=>{await fixture.open('small');await fixture.h('small').status()});
   const snap=await page.evaluate(()=>fixture.h('small').snapshot());assert.equal(snap.events.length,1);const owner=snap.sessions[0];const other=owner.id==='s0'?1:0;
   await page.evaluate(({other,rev})=>fixture.apply('small',rev,fixture.start('start-other','other',fixture.T,[fixture.card(other)])),{other,rev:snap.meta.revision});
   await peer.evaluate(async()=>{await fixture.open('small');await fixture.h('small').status()});
   await reject(()=>peer.evaluate(({id})=>fixture.apply('small',4,fixture.start('overlap','overlap',fixture.T,[id])),{id:owner.cardIds[0]}));
   await peer.evaluate(async()=>{await fixture.open('small');await fixture.h('small').status()});
   await page.evaluate(({id,sid})=>fixture.apply('small',4,fixture.recall('answer',sid,fixture.T+100,id)),{id:owner.cardIds[0],sid:owner.id});
   const dup=await peer.evaluate(({id,sid})=>fixture.apply('small',4,fixture.recall('answer',sid,fixture.T+100,id)),{id:owner.cardIds[0],sid:owner.id});assert.equal(dup.duplicate,true);
   const r=await page.evaluate(()=>fixture.stats('small'));assert.equal(r.count,1);assert.equal(r.memory,1);assert.equal(r.events,3)
  });
  await test('actual IDB abort injection and lost acknowledgement',async()=>{await page.evaluate(async()=>{const f=fixture;await f.create('faults');await f.apply('faults',2,f.start('start','s',f.T,[f.card(0),f.card(1)]))});
   for(const fault of ['abort','quota']){await reject(()=>page.evaluate(fault=>fixture.apply('faults',3,fixture.recall('a','s',fixture.T+1,fixture.card(0)),{fault}),fault));const before=await page.evaluate(()=>fixture.stats('faults'));assert.equal(before.count,0);assert.equal(before.events,1);await page.evaluate(async()=>{await fixture.open('faults');await fixture.h('faults').status()})}
   await reject(()=>page.evaluate(()=>fixture.apply('faults',3,fixture.recall('a','s',fixture.T+1,fixture.card(0)),{fault:'lost-ack'})));
   const after=await page.evaluate(()=>fixture.stats('faults'));assert.equal(after.count,1);await page.evaluate(async()=>{await fixture.open('faults');await fixture.h('faults').status()});assert.equal((await page.evaluate(()=>fixture.apply('faults',3,fixture.recall('a','s',fixture.T+1,fixture.card(0))))).duplicate,true)
  });
  await test('page close during request, reopen and verify atomicity',async()=>{let p=await ctx.newPage();await go(p);await p.evaluate(async()=>{await fixture.create('close-test');await fixture.apply('close-test',2,fixture.start('start','s',fixture.T,[fixture.card(0)]))});
   const pending=p.evaluate(()=>fixture.apply('close-test',3,fixture.recall('a','s',fixture.T+1,fixture.card(0)))).catch(()=>null);await p.close();await pending;await page.evaluate(async()=>{await fixture.open('close-test');await fixture.h('close-test').status()});const x=await page.evaluate(()=>fixture.stats('close-test'));assert([0,1].includes(x.count));assert.equal(x.memory,x.count);assert.equal(x.events,1+x.count)
  });
  await test('backup hash, corruption, duplicate key, restore staging and idempotence',async()=>{const x=await page.evaluate(async()=>{const f=fixture,raw=await f.h('faults').exportBackup();f.copySource('faults','restore');await f.open('restore');await f.h('restore').restoreBackup(raw);await f.h('restore').restoreBackup(raw);await f.installFence('restore');await f.h('restore').activate(4,f.T);return [await f.stats('faults'),await f.stats('restore'),raw]});assert.deepEqual(x[0],x[1]);await page.evaluate(async()=>{fixture.copySource('faults','bad');await fixture.open('bad')});
   await reject(()=>page.evaluate(raw=>fixture.h('bad').restoreBackup(raw.slice(0,-1)),x[2]));await page.evaluate(()=>fixture.open('bad'));await reject(()=>page.evaluate(raw=>fixture.h('bad').restoreBackup(raw.replace('"digest":','"digest":"bad","digest":')),x[2]));
   await page.evaluate(()=>fixture.open('bad'));await reject(()=>page.evaluate(raw=>fixture.h('bad').restoreBackup(raw.replace(/"digest":"[a-f0-9]{64}"/,'"digest":"'+'0'.repeat(64)+'"')),x[2]));
  });
  await test('noncooperative old writer drift blocks new writes, rescue export retained',async()=>{await page.evaluate(()=>fixture.create('drift'));await page.evaluate(()=>fixture.apply('drift',2,fixture.start('s','s',fixture.T,[fixture.card(0)])));assert.equal(await peer.evaluate(()=>fixture.oldWrite('drift',false)),true);await reject(()=>page.evaluate(()=>fixture.apply('drift',3,fixture.recall('a','s',fixture.T+1,fixture.card(0)))));assert.equal((await page.evaluate(()=>fixture.stats('drift'))).events,1);assert((await page.evaluate(()=>fixture.h('drift').exportBackup())).length>100);await page.evaluate(()=>fixture.open('drift'));await reject(()=>page.evaluate(()=>fixture.h('drift').status()))});
  await test('offline existing page transactions; separate context isolation',async()=>{await ctx.setOffline(true);try{await page.evaluate(async()=>{const f=fixture;await f.h('faults').queryDue(f.T+100*86400000);await f.apply('faults',4,f.recall('b','s',f.T+2,f.card(1),false))});assert.equal((await page.evaluate(()=>fixture.stats('faults'))).count,2)}finally{await ctx.setOffline(false)}
   const other=await browser.newContext();try{const p=await other.newPage();await go(p);await p.evaluate(()=>fixture.open('faults'));await reject(()=>p.evaluate(()=>fixture.h('faults').status()))}finally{await other.close()}
  });
  await test('future IDB schema rejected',async()=>{await page.evaluate(()=>new Promise((ok,bad)=>{const r=indexedDB.open('vocab990-adr017-fixture-future',2);r.onsuccess=()=>{r.result.close();ok()};r.onerror=()=>bad(r.error)}));await reject(()=>page.evaluate(()=>fixture.open('future')))});
  await test('activation intent survives page close; no recall before activation',async()=>{
   let p=await ctx.newPage();await go(p);
   await p.evaluate(async()=>{const f=fixture;await f.seed('intent-reopen');await f.open('intent-reopen');await f.h('intent-reopen').stage(f.words(24));await f.installFence('intent-reopen');await f.h('intent-reopen').intent(0)});
   await p.close();
   await page.evaluate(async()=>{await fixture.open('intent-reopen');await fixture.h('intent-reopen').status()});
   const before=await page.evaluate(()=>fixture.stats('intent-reopen'));assert.equal(before.phase,'intent');assert.equal(before.events,0);
   await reject(()=>page.evaluate(()=>fixture.apply('intent-reopen',1,fixture.start('early','s',fixture.T,[fixture.card(0)]))));
   assert.equal((await page.evaluate(()=>fixture.stats('intent-reopen'))).events,0);
   await page.evaluate(async()=>{const f=fixture;await f.open('intent-reopen');await f.h('intent-reopen').status();await f.h('intent-reopen').activate(1,f.T)});
   assert.equal((await page.evaluate(()=>fixture.stats('intent-reopen'))).phase,'active')
  });
  await test('noncooperative writer between activation intent and commit',async()=>{
   await page.evaluate(async()=>{const f=fixture;await f.seed('intent-drift');await f.open('intent-drift');await f.h('intent-drift').stage(f.words(24));await f.installFence('intent-drift');await f.h('intent-drift').intent(0)});
   assert.equal(await peer.evaluate(()=>fixture.oldWrite('intent-drift',false)),true);
   await reject(()=>page.evaluate(()=>fixture.h('intent-drift').activate(1,fixture.T)));
   const before=await page.evaluate(()=>fixture.stats('intent-drift'));assert.equal(before.phase,'intent');assert.equal(before.events,0);assert.equal(before.sourceRevision,7);
   assert.equal(await page.evaluate(()=>JSON.parse(fixture.read('intent-drift').raw).revision),8);
   await page.evaluate(()=>fixture.open('intent-drift'));await reject(()=>page.evaluate(()=>fixture.h('intent-drift').status()))
  });
  await test('backup replay rejects altered session with recomputed valid SHA256',async()=>{
   const raw=await page.evaluate(async()=>{const f=fixture,b=JSON.parse(await f.h('faults').exportBackup());b.payload.sessions[0].cursor=0;b.digest=await f.sha(JSON.stringify(b.payload));f.copySource('faults','replay-corrupt');await f.open('replay-corrupt');return JSON.stringify(b)});
   let message='';try{await page.evaluate(raw=>fixture.h('replay-corrupt').restoreBackup(raw),raw)}catch(e){message=String(e)}
   assert.match(message,/replay mismatch sessions/);await page.evaluate(()=>fixture.open('replay-corrupt'));await reject(()=>page.evaluate(()=>fixture.h('replay-corrupt').status()))
  });
  await test('versionchange closes stale connection and aborted upgrade preserves data',async()=>{
   await page.evaluate(()=>fixture.create('upgrade-abort'));await page.evaluate(()=>fixture.apply('upgrade-abort',2,fixture.start('s','s',fixture.T,[fixture.card(0)])));
   const before=await page.evaluate(()=>fixture.stats('upgrade-abort'));
   const aborted=await peer.evaluate(()=>new Promise((ok,bad)=>{const r=indexedDB.open('vocab990-adr017-fixture-upgrade-abort',2);r.onblocked=()=>bad(Error('unexpected blocked upgrade'));r.onupgradeneeded=()=>r.transaction.abort();r.onerror=()=>ok(r.error.name);r.onsuccess=()=>{r.result.close();bad(Error('unexpected upgrade success'))}}));
   assert.equal(aborted,'AbortError');await reject(()=>page.evaluate(()=>fixture.apply('upgrade-abort',3,fixture.recall('a','s',fixture.T+1,fixture.card(0)))));
   await page.evaluate(async()=>{await fixture.open('upgrade-abort');await fixture.h('upgrade-abort').status()});assert.deepEqual(await page.evaluate(()=>fixture.stats('upgrade-abort')),before)
  });
  await test('raw IDB blocked upgrade signal, release, and abort',async()=>{
   const trace=await page.evaluate(()=>new Promise((ok,bad)=>{const name='vocab990-adr017-fixture-blocked-raw',first=indexedDB.open(name,1),seen=[];first.onerror=()=>bad(first.error);first.onupgradeneeded=()=>first.result.createObjectStore('only');first.onsuccess=()=>{const held=first.result;held.onversionchange=()=>seen.push('versionchange');const r=indexedDB.open(name,2);r.onblocked=()=>{seen.push('blocked');held.close()};r.onupgradeneeded=()=>{seen.push('upgrade');r.transaction.abort()};r.onerror=()=>{seen.push(r.error.name);ok(seen)};r.onsuccess=()=>{r.result.close();bad(Error('unexpected success'))}}}));
   assert.deepEqual(trace,['versionchange','blocked','upgrade','AbortError'])
  });
  await test('frame backup interruption and exact staged resume',async()=>{
   const result=await page.evaluate(async()=>{const f=fixture,frames=[];for await(const s of f.h('faults').exportFrames())frames.push(s);f.copySource('faults','frame-resume');await f.open('frame-resume');return {frames,source:await f.stats('faults'),legacy:await f.h('faults').exportBackup()}});
   await reject(()=>page.evaluate(frames=>fixture.h('frame-resume').restoreFrames(frames.slice(0,2)),result.frames));
   await page.evaluate(()=>fixture.open('frame-resume'));await reject(()=>page.evaluate(()=>fixture.h('frame-resume').status()));
   await page.evaluate(()=>fixture.open('frame-resume'));await reject(()=>page.evaluate(raw=>fixture.h('frame-resume').restoreBackup(raw),result.legacy));
   await page.evaluate(()=>fixture.open('frame-resume'));await reject(()=>page.evaluate(()=>fixture.h('frame-resume').stage(fixture.words(24))));
   const restored=await page.evaluate(async frames=>{const f=fixture;await f.open('frame-resume');const m=await f.h('frame-resume').restoreFrames(frames);if(m.phase!=='restore-staged')throw Error('phase');await f.h('frame-resume').restoreFrames(frames);await f.installFence('frame-resume');await f.h('frame-resume').activate(m.revision,f.T);return f.stats('frame-resume')},result.frames);
   assert.deepEqual(restored,result.source)
  });
  await test('frame export rejects concurrent revision change',async()=>{
   await page.evaluate(()=>fixture.create('frame-race'));
   await page.evaluate(async()=>{window.frameIterator=fixture.h('frame-race').exportFrames();await window.frameIterator.next()});
   await peer.evaluate(async()=>{const f=fixture;await f.open('frame-race');await f.h('frame-race').status();await f.apply('frame-race',2,f.start('s','s',f.T,[f.card(0)]))});
   await reject(()=>page.evaluate(()=>window.frameIterator.next()));assert.equal((await page.evaluate(()=>fixture.stats('frame-race'))).events,1)
  });
  await test('byte file Blob roundtrip and truncated restore stays inactive',async()=>{
   const result=await page.evaluate(async()=>{const f=fixture,parts=[],w={write:async x=>parts.push(x.slice()),close:async()=>{},abort:async()=>{throw Error('unexpected abort')}};
    const out=await f.h('faults').exportFile(w),blob=new Blob(parts);if(blob.size!==out.bytes)throw Error('file size');
    f.copySource('faults','byte-resume');await f.open('byte-resume');window.byteFixture=blob;
    let rejected=false;try{await f.h('byte-resume').restoreFile(blob.slice(0,-1))}catch{rejected=true}if(!rejected)throw Error('truncated accepted');
    return {source:await f.stats('faults'),size:blob.size}
   });
   await page.evaluate(()=>fixture.open('byte-resume'));await reject(()=>page.evaluate(()=>fixture.h('byte-resume').status()));
   const recovered=await page.evaluate(async()=>{const f=fixture;await f.open('byte-resume');const m=await f.h('byte-resume').restoreFile(window.byteFixture);await f.installFence('byte-resume');await f.h('byte-resume').activate(m.revision,f.T);return f.stats('byte-resume')});
   assert.deepEqual(recovered,result.source)
  });
  await test('supplement events, checkpoint persistence and both backup formats',async()=>{
   const out=await page.evaluate(async()=>{const f=fixture;await f.create('profile-check');const h=f.h('profile-check'),initial=await h.preferences(),before=await h.snapshot();
    const setting={eventId:'settings',type:'settings',at:f.T,patch:{goal:55,visuals:true}},bookmark={eventId:'bookmark',type:'bookmark',at:f.T,cardId:f.card(0),star:false};
    let m=(await h.apply(2,setting)).meta;m=(await h.apply(m.revision,bookmark)).meta;m=(await h.apply(m.revision,f.start('start','s',f.T,[f.card(0)]))).meta;
    m=(await h.apply(m.revision,{eventId:'observe',type:'observe',sessionId:'s',at:f.T+1,cardId:f.card(0),kind:'hinted',correct:true,hintUsed:true,revealedBeforeResponse:false})).meta;
    const snap=await h.snapshot();if(snap.memory.length||snap.daily.length||snap.sessions[0].cursor!==0)throw Error('observation changed learning state');
    const cp=await h.saveCheckpoint(m.revision);await f.open('profile-check');await f.h('profile-check').status();
    const pref=await f.h('profile-check').preferences();if(pref.settings.goal!==55||pref.bookmarks[f.word(0)])throw Error('preferences mismatch');
    const raw=await f.h('profile-check').exportBackup(),frames=[];for await(const x of f.h('profile-check').exportFrames())frames.push(x);
    for(const n of ['profile-json','profile-frames']){f.copySource('profile-check',n);await f.open(n);const dst=f.h(n),staged=n==='profile-json'?await dst.restoreBackup(raw):await dst.restoreFrames(frames);await f.installFence(n);await dst.activate(staged.revision,f.T);const actual=await dst.preferences(),ordered=x=>JSON.stringify(Object.entries(x).sort(([a],[b])=>a.localeCompare(b)));if(ordered(actual.settings)!==ordered(pref.settings)||ordered(actual.bookmarks)!==ordered(pref.bookmarks))throw Error('restore preferences')}
    const after=await f.h('profile-check').snapshot();if(JSON.stringify(before.source)!==JSON.stringify(after.source))throw Error('source changed');
    return {initial,pref,cp,rev:m.revision,seq:m.seq}
   });assert.equal(out.seq,4);assert.equal(out.cp.meta.revision,out.rev);
   await page.evaluate(async()=>{const f=fixture,h=f.h('profile-check');await h.apply(6,f.recall('answer','s',f.T+2,f.card(0)));await f.open('profile-check');await f.h('profile-check').status()});
   assert.equal((await page.evaluate(()=>fixture.stats('profile-check'))).count,1)
  });
  await test('checkpoint corruption blocks startup; checkpoint never bypasses event replay',async()=>{
   await page.evaluate(async()=>{const f=fixture;await f.create('checkpoint-bad');await f.h('checkpoint-bad').saveCheckpoint(2);f.h('checkpoint-bad').close()});
   await page.evaluate(()=>new Promise((ok,bad)=>{const r=indexedDB.open('vocab990-adr017-fixture-checkpoint-bad',1);r.onerror=()=>bad(r.error);r.onsuccess=()=>{const db=r.result,t=db.transaction(['meta'],'readwrite'),s=t.objectStore('meta'),g=s.get('verified-checkpoint');g.onsuccess=()=>{const cp=g.result;cp.parts.memory='b'.repeat(64);s.put(cp)};t.oncomplete=()=>{db.close();ok()};t.onabort=()=>{db.close();bad(t.error)}}}));
   await page.evaluate(()=>fixture.open('checkpoint-bad'));await reject(()=>page.evaluate(()=>fixture.h('checkpoint-bad').status()))
  });
  let load=null;if(stress){phase='100k persistence and restore';await page.evaluate(()=>fixture.create('large',4000));load=await page.evaluate(()=>fixture.stress('large',25));assert.equal(load.recallCommits,100000);assert.equal(load.post.memory,4000);assert.equal(load.post.events,102000);assert.equal(load.originalBackupHash,load.restoredBackupHash);console.log('STRESS '+JSON.stringify(load))}
  const result={engine,version:browser.version(),commit:process.env.GITHUB_SHA??null,groups,stress:load,actualBrowser:true,integrityStatus:'PASS',stressStatus:stress?'PASS':'NOT_RUN',storageTelemetry:{status:'NOT_RUN'},quota:'injected abort only',powerLoss:'NOT RUN',node:process.version};
  const save=()=>fs.writeFileSync(resultPath,JSON.stringify(result,null,2)+'\n');
  save();integrityPassed=true;phase='storage telemetry';console.log('INTEGRITY '+JSON.stringify({status:result.integrityStatus,groups:groups.length,stress:load!==null}));
  if(stress){
   // Evidence survives a failed metric. Preserve a failed CI gate for incomplete measurements.
   try{result.storageTelemetry=await page.evaluate(()=>fixture.storageTelemetry())}
   catch(e){result.storageTelemetry={status:'INCOMPLETE',errorName:e.name,errorMessage:e.message}}
   save();console.log('STORAGE_TELEMETRY '+JSON.stringify(result.storageTelemetry));
   if(result.storageTelemetry.status!=='COMPLETE')process.exitCode=1;
  }
  console.log(JSON.stringify(result));
 }catch(e){
  if(!integrityPassed)fs.writeFileSync(resultPath,JSON.stringify({engine,version:browser.version(),commit:process.env.GITHUB_SHA??null,actualBrowser:true,groups,integrityStatus:'FAIL',stressStatus:stress?'UNVERIFIED':'NOT_RUN',storageTelemetry:{status:'NOT_RUN'},failedPhase:phase,errorName:e.name,errorMessage:e.message,node:process.version},null,2)+'\n');
  throw e;
 }finally{await ctx.close();await browser.close();await host.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
