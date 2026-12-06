// 03 independent, learning-domain assertions on exact ARCH05 B SQLite journal.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openRevisionJournal} from '../../.learn-arch05-pin/wor12d/arch-01/src/arch05-revision/sqlite.mjs';
import {plan,pendingIssue} from '../../.learn-arch05-pin/wor12d/arch-01/src/arch05-revision/transaction.mjs';
import {harness,change,signed,T} from '../../.learn-arch05-pin/wor12d/arch-01/tests/fixtures/arch05-revision-harness.mjs';
import {decodeContent,hash} from './revision-manifest.mjs';
import {review,estimatedRetention,POLICY} from './engine.mjs';
const pin='0f179062f0aa0ae0b89f79929f75d5330b264571',DAY=86400000,card='crd_0000000000000001',sibling='crd_0000000000000100';
const id=(p,n)=>p+'_'+n.toString(16).padStart(16,'0');
const learning=s=>Object.fromEntries(['cards','states','events','audits','day','session','pending','exposed','lastCommittedAtMs','lastAcceptedAtMs','usedCardIds','usedSenseIds','world'].map(k=>[k,s[k]]));
const equalExceptRevision=(state,r)=>({...state,contentRevision:r});
function exactPin(){assert.equal(execFileSync('git',['-C','.learn-arch05-pin','rev-parse','HEAD'],{encoding:'utf8'}).trim(),pin);}
async function fixture(fn){
 const dir=mkdtempSync(join(tmpdir(),'learn03-b-')),path=join(dir,'db');let now=T,db;
 try{db=openRevisionJournal(path,{mode:'create',clock:()=>now,checkpointEvery:7});const h=await harness(db);
 const clock=t=>{now=t;h.now=t;};
 const reopen=async()=>{const anchor=await db.receipt();db.close();db=openRevisionJournal(path,{clock:()=>now,anchor,checkpointEvery:7});return db;};
 await fn(h,clock,()=>db,reopen);
 }finally{db?.close();rmSync(dir,{recursive:true,force:true});}
}
test('compatible rebind preserves exact due boundary and next FSRS result; UNCHANGED preserves an actual in-flight recall',async()=>{
 exactPin();
 assert.equal(POLICY.retention,.9);assert.equal(POLICY.newLimit,10);assert.equal(POLICY.reviewLimit,100);assert.equal(POLICY.correctionDelayMs,600000);
 await fixture(async(h,clock,db,reopen)=>{
 await h.doIt('start');await h.prep();const first=h.recall('again');await h.commit(first);
 const original=h.s.states[card],due=original.due;assert.equal(due,T+600000);
 clock(due-1);const baselinePlan=plan(h.s,due-1);assert.ok(!baselinePlan.reviewCardIds.includes(card));
 const before=h.s,c=await h.revision([change(h.bytes(card),{card:{contentRevision:2},content:{displayNote:'표시만 수정 🚀'}})]);
 await h.commit(c);
 assert.deepEqual(h.s.states[card],equalExceptRevision(original,2));assert.deepEqual(plan(h.s,due-1),baselinePlan);
 assert.equal(estimatedRetention(h.s.states[card],due),estimatedRetention(original,due));
 for(const k of ['day','session','events','audits','world','lastCommittedAtMs','lastAcceptedAtMs','exposed'])assert.deepEqual(h.s[k],before[k],k);
 assert.deepEqual(h.s.revisions.at(-1).archive[0],{bytes:before.cards.find(b=>decodeContent(b).card.cardId===card),digest:c.manifest.changes[0].beforeDigest,state:original});
 clock(due);assert.equal(plan(h.s,due).next,card);await h.prep();
 const old=h.s,oldPlan=plan(old,due+1),attempt=old.pending;clock(due+1);
 const u=await h.revision([change(h.bytes(card),{},'UNCHANGED')]);await h.commit(u);
 assert.deepEqual(learning(h.s),learning(old));assert.equal(h.s.revisions.at(-1).receipt.status,'unchanged');assert.deepEqual(plan(h.s,due+1),oldPlan);assert.equal(pendingIssue(h.s,due+1),null);
 const recall=h.recall('good');assert.equal(recall.attemptId,attempt.id);
 const expected=review(original,{...recall.event,contentRevision:1});
 await h.commit(recall);assert.deepEqual(h.s.states[card],equalExceptRevision(expected,2));
 assert.equal(h.s.day.attempts,2);assert.equal(h.s.day.newCards,1);assert.equal(h.s.session.attempts,2);
 assert.equal(h.s.world.credits,1);assert.equal(h.s.world.journal.length,2);assert.equal(h.s.world.ledger.length,1);
 const saved=h.s,store=await reopen();assert.deepEqual(await store.load(),saved);
 clock(T);for(const cmd of [first,c,u,recall])assert.equal((await store.execute(0,cmd)).status,'duplicate');
 assert.deepEqual(await store.load(),saved);
 console.log('LEARN03_B_DUE '+JSON.stringify({firstDue:due,afterGoodDue:expected.due,reps:expected.reps,agains:expected.agains,credits:saved.world.credits}));
 });
});
test('both learned siblings retire atomically, archive distinct memory, reject split/retired sense reuse and relearn fresh without old schedule',async()=>{
 await fixture(async(h,clock,db,reopen)=>{
 await h.doIt('start');
 async function learnUntil(predicate,maxDays=4){
  for(let d=0;d<maxDays;d++){
   while(!predicate()&&plan(h.s,h.now).next){await h.prep();await h.commit(h.recall('good'));}
   if(predicate())return;
   await h.doIt('end');clock(h.now+DAY);await h.doIt('start');
  }
  assert.fail('bounded fixture did not reach target');
 }
 await learnUntil(()=>!!h.s.states[card]&&!!h.s.states[sibling]);
 const before=h.s,oldSense=decodeContent(h.bytes(card)).card.senseId,newSense=id('sen',512),a=id('crd',512),b=id('crd',513);
 assert.ok(before.states[card]&&before.states[sibling]);assert.notEqual(before.states[card].lastEventId,before.states[sibling].lastEventId);
 const meaning=(old,newId,sense)=>change(h.bytes(old),{card:{cardId:newId,senseId:sense,contentRevision:1},content:{cue:'replacement '+old,answer:'new answer '+old,acceptedAnswers:['new answer '+old]}},'MATERIAL','meaning');
 const m1=meaning(card,a,newSense),m2=meaning(sibling,b,newSense),split=meaning(sibling,b,id('sen',513));
 const bad=await h.revision([m1,split]);await assert.rejects(h.commit(bad),/meaning-split/);assert.deepEqual(await db().load(),before);
 const partial=await h.revision([m1]);await assert.rejects(h.commit(partial),/incomplete-sense-batch/);assert.deepEqual(await db().load(),before);
 const m=await h.revision([m2,m1]);await h.commit(m);const after=h.s,archive=after.revisions.at(-1).archive;
 assert.deepEqual(archive.map(x=>decodeContent(x.bytes).card.cardId),[card,sibling]);
 for(const x of archive){const c=decodeContent(x.bytes).card.cardId;assert.deepEqual(x.state,before.states[c]);assert.equal(x.bytes,before.cards.find(y=>decodeContent(y).card.cardId===c));}
 for(const c of [card,sibling,a,b])assert.equal(after.states[c],undefined);
 for(const c of [card,sibling,a,b])assert.ok(after.usedCardIds.includes(c));
 assert.ok(after.usedSenseIds.includes(oldSense)&&after.usedSenseIds.includes(newSense));
 for(const [k,v] of Object.entries(before.states))if(k!==card&&k!==sibling)assert.deepEqual(after.states[k],v,k);
 for(const k of ['day','session','events','audits','world','lastCommittedAtMs','lastAcceptedAtMs'])assert.deepEqual(after[k],before[k],k);
 const p=plan(after,h.now);assert.ok(![...p.reviewCardIds,...p.newCardIds].some(c=>c===card||c===sibling));assert.ok(!p.reviewCardIds.includes(a)&&!p.reviewCardIds.includes(b));
 const reuse=await h.revision([meaning(a,id('crd',520),oldSense),meaning(b,id('crd',521),oldSense)]);
 await assert.rejects(h.commit(reuse),/retired-sense-reuse/);assert.deepEqual(await db().load(),after);
 const reuseCard=await h.revision([meaning(a,card,id('sen',520)),meaning(b,id('crd',521),id('sen',520))]);
 await assert.rejects(h.commit(reuseCard),/retired-card-reuse/);
 const oldRecall=before.commands.find(x=>x.command.kind==='recall'&&x.command.event.cardId===sibling).command;
 assert.equal((await h.commit(oldRecall,0)).status,'duplicate');assert.equal((await h.commit(m,0)).status,'duplicate');
 await assert.rejects(h.commit({...m,id:h.id('cmd')},0),/decision-id-conflict/);
 await learnUntil(()=>!!h.s.states[a]&&!!h.s.states[b]);
 for(const c of [a,b]){
  const e=h.s.events.find(x=>x.cardId===c);assert.ok(e);
  // Stop as soon as both new cards have first recall; all due-first progression remains actual engine.
  const es=h.s.events.filter(x=>x.cardId===c);let state=null;for(const event of es)state=review(state,event);
  assert.deepEqual(h.s.states[c],state);assert.equal(es[0].contentRevision,1);
 }
 assert.deepEqual(h.s.revisions.at(-1).archive,archive);
 const saved=h.s,store=await reopen();assert.deepEqual(await store.load(),saved);
 console.log('LEARN03_B_SIBLINGS '+JSON.stringify({oldArchived:archive.length,oldMemoryReps:archive.map(x=>x.state.reps),newMemoryReps:[saved.states[a].reps,saved.states[b].reps],revisionReceipt:hash(saved.revisions.at(-1).receipt)}));
 });
});
