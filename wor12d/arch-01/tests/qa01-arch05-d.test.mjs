import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openRevisionJournal,assertTransitionDelta} from '../src/arch05-revision/sqlite.mjs';
import {harness,change,T} from './fixtures/arch05-revision-harness.mjs';
const old=await import(new URL('../../../.qa-d-baseline/wor12d/arch-01/src/arch05-revision/sqlite.mjs',import.meta.url));
const card='crd_0000000000000001',sibling='crd_0000000000000100';
const material=(h,id,newId)=>change(h.bytes(id),{card:{cardId:newId,senseId:'sen_0000000000000064',contentRevision:1},content:{cue:'QA '+newId,answer:'QA answer',acceptedAnswers:['QA answer']}},'MATERIAL','meaning');
test('D independent: old C mixed learning, construction and material retirement; copy-on-write prefix isolation and next revision parity',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'qa-d-')),opened=[];let now=T;
 const open=(name,options={},factory=openRevisionJournal)=>{const db=factory(join(dir,name),{clock:()=>now,checkpointEvery:7,...options});opened.push(db);return db;};
 try{
 const prior=open('c',{mode:'create'},old.openRevisionJournal),h=await harness(prior);
 const snapshots=[structuredClone(h.s)];
 const commit=async c=>{assert.equal((await h.commit(c)).status,'staged');snapshots.push(structuredClone(h.s));};
 const prep=async()=>{const id=(await import('../src/arch05-revision/transaction.mjs')).plan(h.s,now).next;assert.ok(id);if(!h.s.exposed.includes(id))await commit(h.make('expose',{cardId:id}));await commit(h.make('prepare',{cardId:id,unaided:true}));};
 await commit(h.make('start'));await prep();const first=h.recall('again');await commit(first);
 await commit(await h.revision([change(h.bytes(card),{card:{contentRevision:2},content:{displayNote:'QA ordinary note'}})]));
 now+=600000;h.now=now;await prep();await commit(h.recall('good'));
 for(let i=0;i<9;i++){await prep();await commit(h.recall('good'));}
 assert.equal(h.s.world.credits,10);assert.equal(h.s.events.length,11);
 const build=h.world({kind:'build',instanceId:h.id('bld'),typeId:'research',x:0,z:0,turn:0});await commit(build);
 await commit(h.world({kind:'move',instanceId:'bld_0000000000000003',x:3,z:3}));
 await commit(h.world({kind:'rotate',instanceId:'bld_0000000000000003',turn:1}));
 const savedMemory=structuredClone(h.s.states[card]);
 const revision=await h.revision([material(h,card,'crd_0000000000000064'),material(h,sibling,'crd_0000000000000065')]);await commit(revision);
 assert.deepEqual(h.s.revisions.at(-1).archive.find(x=>x.state).state,savedMemory);
 assert.equal(h.s.states[card],undefined);assert.equal(h.s.world.credits,0);
 const saved=h.s,anchor=await prior.receipt(),raw=await prior.exportBackup(),bundle=JSON.parse(raw);
 assert.equal(snapshots.length,bundle.records.length+1);
 for(const [i,row] of bundle.records.entries()){
  const before=structuredClone(snapshots[i]),untouched=structuredClone(before),expected=snapshots[i+1];
  const d=JSON.parse(row.payload);
  const result=assertTransitionDelta(before,expected.commands.at(-1),row.previous,d);
  assert.deepEqual(before,untouched);assert.deepEqual(result,expected);
  for(const k of ['commands','events','audits','exposed','revisions','states'])assert.notEqual(result[k],before[k],k+' container shared');
  assert.notEqual(result.world,before.world);assert.notEqual(result.world.journal,before.world.journal);assert.notEqual(result.world.ledger,before.world.ledger);
 }
 const existing=open('c',{anchor});assert.deepEqual(await existing.load(),saved);assert.equal(await existing.exportBackup(),raw);
 const c=open('old-restore',{mode:'create'},old.openRevisionJournal),d=open('d-restore',{mode:'create'});
 for(const db of [c,d]){assert.deepEqual(await db.restoreEmpty(raw,{anchor}),saved);assert.equal(await db.exportBackup(),raw);assert.equal((await db.execute(0,first)).status,'duplicate');assert.equal((await db.execute(0,build)).status,'duplicate');}
 const next=await h.revision([change(h.bytes('crd_0000000000000002'),{card:{contentRevision:2},content:{displayNote:'QA next ordinary revision'}})]);
 const a=await c.execute(saved.revision,next),b=await d.execute(saved.revision,next);
 assert.equal(a.status,'staged');assert.equal(b.status,'staged');assert.deepEqual(a.snapshot,b.snapshot);assert.deepEqual(b.snapshot.world,saved.world);
 assert.deepEqual(await c.receipt(),await d.receipt());assert.equal(await c.exportBackup(),await d.exportBackup());
 const final=await d.receipt();assert.deepEqual(await open('d-restore',{anchor:final}).load(),b.snapshot);
 console.log('QA_D_COW '+JSON.stringify({prefixes:bundle.records.length,checkpoint:bundle.checkpoint.ordinal,events:saved.events.length,buildings:saved.world.buildings.length,credits:saved.world.credits,oldBackupIdentical:true,nextRevisionIdentical:true,priorContainersUnchanged:true}));
 }finally{for(const db of opened.reverse())db.close();rmSync(dir,{recursive:true,force:true});}
});
