// Independent tests against an exact 01-owned candidate, not an alternative store.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {performance} from 'node:perf_hooks';
import {DatabaseSync} from 'node:sqlite';
import {openJournal} from '../../.world-arch-pin/wor12d/arch-01/src/arch04-journal/sqlite.mjs';
import {harness,T} from '../../.world-arch-pin/wor12d/arch-01/tests/fixtures/core-harness.mjs';
async function fixture(dir,moves=0){
 const h=harness(),p=join(dir,'base.db');let now=T;const d=openJournal(p,{clock:()=>now,checkpointEvery:4});
 const replay=async()=>{for(const row of h.s.commands.slice((await d.receipt()).ordinal)){now=row.acceptedAtMs;const x=await d.execute((await d.receipt()).ordinal,row.command);assert.equal(x.status,'staged');}assert.deepEqual(await d.load(),h.s);};
 try{
  await d.init();h.start();h.prep();const first=h.recall('again');h.commit(first);await replay();
  h.now=T+600000;h.prep();const zero=h.recall('good');h.commit(zero);await replay();
  const initialPaid=JSON.parse(await d.exportBackup()).paid[0];assert.equal(initialPaid.eventId,first.event.eventId);assert.equal(h.s.world.credits,1);
  h.end();h.now=h.s.states[first.event.cardId].due;assert.ok(h.now>=T+86400000);h.start();assert.equal(h.next(),first.event.cardId);h.prep();const later=h.recall('good');h.commit(later);await replay();
  assert.equal(h.s.world.credits,2);const b=JSON.parse(await d.exportBackup());assert.equal(b.paid.length,1);assert.equal(b.paid[0].eventId,later.event.eventId);assert.equal(b.paid[0].occurredAtMs,later.event.occurredAtMs);
  for(let i=0;i<8;i++)h.learn();const build=h.world({kind:'build',instanceId:h.id('bld'),typeId:'research',x:0,z:0,turn:0});h.commit(build);
  for(let i=0;i<moves;i++)h.commit(h.world({kind:'move',instanceId:'bld_0000000000000003',x:3,z:i%2?4:3}));
  await replay();assert.equal(h.s.world.credits,0);assert.equal(h.s.world.buildings.length,7);
  const raw=await d.exportBackup(),bundle=JSON.parse(raw);assert.equal(bundle.paid.length,9);assert.equal(bundle.paid.find(x=>x.cardId===first.event.cardId).eventId,later.event.eventId);
  return {p,s:h.s,raw,bundle,first,zero,later,build,now};
 }finally{d.close();}
}
const withDir=async fn=>{const dir=mkdtempSync(join(tmpdir(),'world-journal-'));try{await fn(dir);}finally{rmSync(dir,{recursive:true,force:true});}};
test('later paid recall updates durable index; zero receipt and old retries retain exact state',()=>withDir(async dir=>{
 const f=await fixture(dir),d=openJournal(f.p,{clock:()=>f.now});try{
  for(const c of [f.first,f.zero,f.later,f.build]){const r=await d.readback(c);assert.equal(r.status,'duplicate');assert.equal((await d.execute(0,c)).status,'duplicate');}
  assert.deepEqual(await d.load(),f.s);assert.equal(await d.exportBackup(),f.raw);
  assert.equal(f.s.world.journal.filter(x=>x.kind==='reward').length,11);assert.equal(f.s.world.ledger.filter(x=>x.kind==='reward').length,10);
 }finally{d.close();}
}));
test('missing checkpoint and altered paid timestamp fail closed; no restore partial write',()=>withDir(async dir=>{
 const f=await fixture(dir);
 for(const [label,sql,pattern] of [['checkpoint','DELETE FROM jcheckpoint',/bundle-shape/],['paid','UPDATE jpaid SET occurredAtMs=occurredAtMs+1',/paid-index-mismatch/]]){
  const p=join(dir,label+'.db'),d=openJournal(p,{clock:()=>f.now});try{
   await d.restoreEmpty(f.raw);const raw=new DatabaseSync(p);try{raw.exec(sql);}finally{raw.close();}
   await assert.rejects(d.load(),pattern);await assert.rejects(d.execute(f.s.revision,f.build),pattern);assert.throws(()=>openJournal(p),pattern);
  }finally{d.close();}
 }
 const p=join(dir,'target.db'),d=openJournal(p,{clock:()=>f.now});try{
  const bad=structuredClone(f.bundle);bad.checkpoint.digest='0'.repeat(64);await assert.rejects(d.restoreEmpty(JSON.stringify(bad)),/checkpoint-mismatch/);assert.equal(await d.load(),null);assert.deepEqual(await d.restoreEmpty(f.raw),f.s);
 }finally{d.close();}
}));
test('mixed paid/zero/build history: actual SQLite duplicate readback/export/restore timing',{timeout:90000},()=>withDir(async dir=>{
 const f=await fixture(dir,256),d=openJournal(f.p,{clock:()=>f.now});try{
  const measure=async fn=>{const t=performance.now();const v=await fn();return [performance.now()-t,v];};const med=a=>+a.sort((x,y)=>x-y)[Math.floor(a.length/2)].toFixed(3);
  const read=[],dup=[],backup=[],restore=[];await d.readback(f.zero);
  for(let i=0;i<5;i++){let t,v;[t,v]=await measure(()=>d.readback(f.zero));read.push(t);assert.equal(v.status,'duplicate');[t,v]=await measure(()=>d.execute(0,f.zero));dup.push(t);assert.equal(v.status,'duplicate');[t,v]=await measure(()=>d.exportBackup());backup.push(t);assert.equal(v,f.raw);}
  for(let i=0;i<3;i++){const target=openJournal(join(dir,'restore'+i+'.db'),{clock:()=>f.now});try{const [t,v]=await measure(()=>target.restoreEmpty(f.raw));restore.push(t);assert.deepEqual(v,f.s);assert.deepEqual(await target.load(),f.s);}finally{target.close();}}
  console.log('WORLD02_DURABLE '+JSON.stringify({aggregateCommands:f.s.revision,worldEntries:f.s.world.revision,paid:10,zero:1,backupBytes:Buffer.byteLength(f.raw),readbackMedianMs:med(read),duplicateExecuteMedianMs:med(dup),exportMedianMs:med(backup),restoreEmptyMedianMs:med(restore)}));
 }finally{d.close();}
}));
