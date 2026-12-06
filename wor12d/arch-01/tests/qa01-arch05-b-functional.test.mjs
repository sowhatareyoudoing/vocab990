import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openRevisionJournal} from '../src/arch05-revision/sqlite.mjs';
import {plan} from '../src/arch05-revision/transaction.mjs';
import {harness,change,T} from './fixtures/arch05-revision-harness.mjs';

test('normal backup during an in-progress learning attempt restores and resumes identically',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'qa-b-resume-'));let a,b,now=T,active;
 try{
  const source=join(dir,'source'),target=join(dir,'target');
  a=openRevisionJournal(source,{mode:'create',clock:()=>now,checkpointEvery:3});active=a;
  const proxy={init:(...x)=>active.init(...x),execute:(...x)=>active.execute(...x),receipt:(...x)=>active.receipt(...x)};
  const h=await harness(proxy);await h.doIt('start');await h.prep();await h.commit(h.recall('good'));
  await h.prep();const pending=h.s.pending,card=pending.cardId;
  const before=h.s,u=await h.revision([change(h.bytes(card),{},'UNCHANGED')]);await h.commit(u);
  assert.deepEqual(h.s.pending,before.pending);assert.deepEqual(h.s.states,before.states);assert.deepEqual(h.s.world,before.world);
  const backup=await a.exportBackup(),anchor=await a.receipt(),saved=h.s;
  b=openRevisionJournal(target,{mode:'create',clock:()=>now,checkpointEvery:3});
  assert.deepEqual(await b.restoreEmpty(backup,{anchor}),saved);
  b.close();b=openRevisionJournal(target,{clock:()=>now,checkpointEvery:3,anchor});
  assert.deepEqual(await b.load(),saved);assert.equal(await b.exportBackup(),backup);
  now+=60000;h.now=now;
  const c=h.recall('good');const sourceResult=await a.execute(saved.revision,c);
  active=b;const restoredResult=await h.commit(c);
  assert.equal(restoredResult.status,'staged');assert.deepEqual(restoredResult.snapshot,sourceResult.snapshot);
  assert.deepEqual(await b.receipt(),await a.receipt());assert.equal(await b.exportBackup(),await a.exportBackup());
  assert.equal(h.s.events.length,2);assert.equal(h.s.day.attempts,2);assert.equal(h.s.world.credits,2);
  await h.doIt('end');const closed=h.s;const last=await b.receipt();b.close();b=openRevisionJournal(target,{clock:()=>now,anchor:last});
  assert.deepEqual(await b.load(),closed);assert.equal(closed.session,null);assert.equal(closed.pending,null);
  console.log('QA_FUNCTIONAL_RESUME '+JSON.stringify({events:closed.events.length,credits:closed.world.credits,revision:closed.revision,identicalBranchResume:true}));
 }finally{a?.close();b?.close();rmSync(dir,{recursive:true,force:true});}
});
test('ordinary KST day rollover with a persisted pending attempt and explicit cancel preserves learning counters',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'qa-b-midnight-')),path=join(dir,'state');let db,now=T+86400000-120000;
 try{
  db=openRevisionJournal(path,{mode:'create',clock:()=>now,checkpointEvery:3});
  const proxy={init:(...x)=>db.init(...x),execute:(...x)=>db.execute(...x),receipt:(...x)=>db.receipt(...x)};
  const h=await harness(proxy);h.now=now;await h.doIt('start');await h.prep();await h.commit(h.recall('good'));await h.prep();
  const prior=h.s,day=prior.day.index,anchor=await db.receipt(),backup=await db.exportBackup();
  db.close();now=T+86400000+1000;h.now=now;
  db=openRevisionJournal(path,{clock:()=>now,checkpointEvery:3,anchor});
  assert.deepEqual(await db.load(),prior);
  assert.equal(plan(prior,now).day.index,day+1);
  const oldAttempt=h.recall('good');
  await assert.rejects(h.commit(oldAttempt),/attempt-day-changed/);
  assert.equal(await db.exportBackup(),backup);assert.equal(await db.readback(oldAttempt),null);
  await h.doIt('cancel');await h.prep();await h.commit(h.recall('good'));
  assert.equal(h.s.day.index,day+1);assert.equal(h.s.day.attempts,1);assert.equal(h.s.day.newCards,1);
  assert.equal(h.s.session.attempts,2);assert.equal(h.s.events.length,2);assert.equal(h.s.world.credits,2);
  await h.doIt('end');const saved=h.s,last=await db.receipt();
  db.close();db=openRevisionJournal(path,{clock:()=>now,anchor:last});assert.deepEqual(await db.load(),saved);
  console.log('QA_FUNCTIONAL_MIDNIGHT '+JSON.stringify({dayBefore:day,dayAfter:saved.day.index,attempts:saved.day.attempts,events:saved.events.length,credits:saved.world.credits}));
 }finally{db?.close();rmSync(dir,{recursive:true,force:true});}
});
