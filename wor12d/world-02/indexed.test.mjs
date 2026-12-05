import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,stageReward,stageCommand,validateSnapshot} from '../world-01/engine.mjs';
import {createIndexed,rebuild,openVerified} from './indexed.mjs';
import {reward,command,fixture,DAY,starter} from './fixture.mjs';
test('per-step full oracle equivalence, all mixed operations and duplicate receipts',()=>{
 const {s}=fixture(350);let old=initial();const c=createIndexed();
 for(const row of s.journal){
  const ref=(row.kind==='reward'?stageReward:stageCommand)(old,row.payload,old.revision);
  const actual=c.apply(row.kind,row.payload,old.revision);
  assert.equal(actual.creditDelta,ref.creditDelta);assert.equal(actual.status,ref.status);old=ref.next;assert.deepEqual(c.snapshot(),old);
  assert.equal(c.apply(row.kind,row.payload,0).status,'duplicate');
 }
 assert.deepEqual(old,s);assert.deepEqual(openVerified(s,c.checkpoint()).snapshot(),s);
});
test('zero receipt, revision continuity, new ID, exact 24h and conflict',()=>{
 const c=createIndexed();const p=reward(1,1,0,'again');assert.equal(c.apply('reward',p,0).creditDelta,1);
 const q=reward(2,1,600000,'good',2);assert.equal(c.apply('reward',q,1).creditDelta,0);
 assert.equal(c.apply('reward',q,0).status,'duplicate');assert.throws(()=>c.apply('reward',{...q,grade:'again'},0),/id-conflict/);
 assert.equal(c.apply('reward',reward(3,1,DAY-1),2).creditDelta,0);
 assert.equal(c.apply('reward',reward(4,1,DAY),3).creditDelta,1);
 assert.equal(c.apply('reward',reward(5,2,DAY),4).creditDelta,1);
 assert.equal(c.snapshot().journal.length,5);assert.equal(c.snapshot().ledger.length,3);
});
test('failure atomicity and isolation of returned objects',()=>{
 const c=createIndexed(),before=c.checkpoint();
 const build=command(1,{kind:'build',instanceId:'bld_0000000000000007',typeId:'research',x:0,z:0,turn:0});
 for(const [kind,p,rev] of [['command',build,0],['reward',reward(1),1],['reward',{...reward(1),amount:99},0],['command',command(2,{kind:'move',instanceId:starter,x:99,z:0}),0]]){assert.throws(()=>c.apply(kind,p,rev));assert.deepEqual(c.checkpoint(),before);}
 const p=reward(1);c.apply('reward',p,0);p.grade='again';const snap=c.snapshot();snap.credits=99;snap.journal[0].payload.grade='again';assert.equal(c.snapshot().credits,1);assert.equal(c.snapshot().journal[0].payload.grade,'good');
});
test('checkpoint, index, boundary, ledger and original record damage fail closed; explicit rebuild',()=>{
 const {c,s}=fixture(200),p=c.checkpoint();
 for(const edit of [x=>x.ids.pop(),x=>x.lastPaid.pop(),x=>x.boundary='0',x=>x.digest='0',x=>x.version++,x=>x.projection.credits++,x=>x.ledgerHash='0',x=>x.revision--]){const bad=structuredClone(p);edit(bad);assert.throws(()=>openVerified(s,bad),/checkpoint-mismatch/);}
 assert.throws(()=>openVerified(s,null),/missing-checkpoint/);
 for(const edit of [x=>x.journal.pop(),x=>x.ledger.pop(),x=>x.journal[0].payload.grade='good',x=>x.credits++]){const bad=structuredClone(s);edit(bad);assert.throws(()=>openVerified(bad,p));}
 const recovered=rebuild(s.journal);assert.deepEqual(recovered.snapshot(),s);assert.deepEqual(recovered.checkpoint(),p);
 assert.throws(()=>rebuild([s.journal[0],s.journal[0]]),/duplicate-journal-id/);
});
