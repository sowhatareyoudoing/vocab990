// Ordinary valid history compatibility across B semantic replay correction.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openRevisionJournal as openOld} from '../../.learn-b-old/wor12d/arch-01/src/arch05-revision/sqlite.mjs';
import {openRevisionJournal as openFixed} from '../../.learn-b-fixed/wor12d/arch-01/src/arch05-revision/sqlite.mjs';
import {plan as oldPlan} from '../../.learn-b-old/wor12d/arch-01/src/arch05-revision/transaction.mjs';
import {plan as fixedPlan} from '../../.learn-b-fixed/wor12d/arch-01/src/arch05-revision/transaction.mjs';
import {harness,change,T} from '../../.learn-b-old/wor12d/arch-01/tests/fixtures/arch05-revision-harness.mjs';
import {review} from './engine.mjs';
const card='crd_0000000000000001',sibling='crd_0000000000000100',id=(p,n)=>p+'_'+n.toString(16).padStart(16,'0');
test('valid prior-B retirement and pending recall history replays unchanged on corrected B and continues identically',async()=>{
 for(const [dir,sha] of [['.learn-b-old','0f179062f0aa0ae0b89f79929f75d5330b264571'],['.learn-b-fixed','8c490d196a19e09242893cd6c606aa9b5ea27b8b']]){
  assert.equal(execFileSync('git',['-C',dir,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),sha);
 }
 const dir=mkdtempSync(join(tmpdir(),'learn03-b-delta-')),path=join(dir,'old.db'),opened=new Set();let now=T;
 const open=(factory,p,opts={})=>{const d=factory(p,{clock:()=>now,checkpointEvery:7,...opts});opened.add(d);return d;};
 const close=d=>{d.close();opened.delete(d);};
 try{
  const prior=open(openOld,path,{mode:'create'}),h=await harness(prior);
  await h.doIt('start');await h.prep();await h.commit(h.recall('again'));
  const oldMemory=h.s.states[card],newSense=id('sen',512),a=id('crd',512),b=id('crd',513);
  const meaning=(old,c)=>change(h.bytes(old),{card:{cardId:c,senseId:newSense,contentRevision:1},content:{cue:'new cue '+c,answer:'new answer '+c,acceptedAnswers:['new answer '+c]}},'MATERIAL','meaning');
  await h.commit(await h.revision([meaning(card,a),meaning(sibling,b)]));
  const retired=h.s.revisions.at(-1);assert.deepEqual(retired.archive[0].state,oldMemory);assert.equal(h.s.states[card],undefined);
  await h.prep();const pending=h.s.pending;
  const u=await h.revision([change(h.bytes(a),{},'UNCHANGED')]);await h.commit(u);
  const before=h.s,backup=await prior.exportBackup(),anchor=await prior.receipt();
  assert.deepEqual(before.pending,pending);
  // Restore only a genuine valid backup, no edited record or hash chain.
  const fixed=open(openFixed,join(dir,'fixed.db'),{mode:'create'});
  assert.deepEqual(await fixed.restoreEmpty(backup,{anchor}),before);
  assert.equal(await fixed.exportBackup(),backup);assert.deepEqual(await fixed.receipt(),anchor);
  assert.deepEqual(await fixed.load(),before);assert.deepEqual(fixedPlan(before,now),oldPlan(before,now));
  now=T+1;h.now=now;const cmd=h.recall('good'),expected=review(null,cmd.event);
  const oldResult=await h.commit(cmd),newResult=await fixed.execute(before.revision,cmd);
  assert.equal(oldResult.status,'staged');assert.equal(newResult.status,'staged');
  assert.deepEqual(newResult.snapshot,oldResult.snapshot);
  assert.deepEqual(newResult.snapshot.states[cmd.event.cardId],expected);
  assert.deepEqual(newResult.snapshot.revisions[0],retired);
  assert.equal(newResult.snapshot.day.attempts,2);assert.equal(newResult.snapshot.day.newCards,2);
  assert.equal(newResult.snapshot.world.credits,2);
  const afterBackup=await prior.exportBackup(),afterAnchor=await prior.receipt();
  assert.equal(await fixed.exportBackup(),afterBackup);assert.deepEqual(await fixed.receipt(),afterAnchor);
  close(prior);const reopened=open(openFixed,path,{anchor:afterAnchor});
  assert.deepEqual(await reopened.load(),oldResult.snapshot);assert.equal(await reopened.exportBackup(),afterBackup);
  console.log('LEARN03_B_CORRECTION '+JSON.stringify({commands:oldResult.snapshot.revision,archived:retired.archive.length,credits:oldResult.snapshot.world.credits,dayAttempts:oldResult.snapshot.day.attempts,identicalBackup:true,identicalBoundary:afterAnchor.boundary}));
 }finally{for(const d of opened)d.close();rmSync(dir,{recursive:true,force:true});}
});
