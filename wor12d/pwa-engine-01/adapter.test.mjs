import test from "node:test";
import assert from "node:assert/strict";
import {createPwaAdapter,LIMIT} from "./adapter.mjs";
const send=(a,i)=>a.dispatch(i);
const init=a=>{assert.equal(a.get().credits,0);assert.equal(a.get().world.buildings.length,6);assert.equal(a.get().persistence,"none");assert.equal(a.get().utc,"untrusted-no-utc-evidence");};
const recall=(a,i)=>{let p=a.get().practice;assert.equal(p.phase,"exposure");send(a,{kind:"expose",cardId:p.card.id});p=a.get().practice;assert.equal(p.phase,"recall");assert.equal(p.card.answer,null);send(a,{kind:"prepare",cardId:p.card.id,unaided:i!==0});p=a.get().practice;assert.equal(p.phase,"grade");if(i===0){const before=a.get();assert.throws(()=>send(a,{kind:"grade",cardId:p.card.id,grade:"good"}),/invalid-grade/);assert.deepEqual(a.get(),before);}const e=a.issue({kind:"grade",cardId:p.card.id,grade:i===0?"again":"good"}),v=a.execute(e);assert.equal(v.credits,i+1);assert.equal(v.stats.total,i+1);const state=v.states[p.card.id];assert.equal(state.reps,1);assert.equal(state.last,v.receipt.command.event.occurredAtMs);assert.equal(v.receipt.acceptedAtMs-state.last,20);assert.equal(state.lastGrade,i===0?"again":"good");const before=a.get(),dup=a.execute(e);assert.equal(dup.duplicate,true);assert.deepEqual(dup.receipt,v.receipt);assert.deepEqual(a.get(),before);return e;};
test("actual FSRS/credits/build; exact historical receipt, CAS and no partial debit",()=>{
 const a=createPwaAdapter();init(a);let before=a.get();assert.throws(()=>send(a,{kind:"build"}));assert.deepEqual(a.get(),before);
 send(a,{kind:"start"});const stale=a.issue({kind:"end"});let first;
 for(let i=0;i<10;i++){const e=recall(a,i);if(i===0)first=e;}
 assert.equal(a.get().revision,31);assert.equal(a.get().practice.phase,"complete");assert.equal(a.get().credits,10);assert.equal(a.get().stats.again,1);assert.equal(a.get().stats.good,9);
 before=a.get();assert.throws(()=>a.execute(stale),/revision-conflict/);assert.deepEqual(a.get(),before);
 const build=a.issue({kind:"build"}),v=a.execute(build);assert.equal(v.revision,32);assert.equal(v.credits,0);assert.equal(v.world.buildings.length,7);assert.equal(v.world.buildings.at(-1).type,"research");assert.deepEqual(v.world.buildings.at(-1).pivot,[4,0,2]);assert.equal(v.receipt.command.payload.kind,"build");
 before=a.get();assert.equal(a.retryLast().duplicate,true);assert.deepEqual(a.retryLast().receipt,v.receipt);assert.equal(a.execute(first).duplicate,true);assert.deepEqual(a.get(),before);assert.throws(()=>send(a,{kind:"build"}),/alpha-build-cap/);assert.deepEqual(a.get(),before);
 const other=createPwaAdapter();init(other);assert.throws(()=>other.execute(build),/preview-envelope/);
});
test("typed intent forbids time, currency and arbitrary build fields; projections cannot mutate state",()=>{
 const a=createPwaAdapter();const before=a.get();for(const i of [{kind:"start",now:Date.now()},{kind:"build",credits:999},{kind:"build",x:1},{kind:"start",id:"cmd_0000000000000001"}])assert.throws(()=>send(a,i),/intent-shape/);assert.deepEqual(a.get(),before);
 const copy=a.get();copy.world.buildings.length=0;copy.credits=999;copy.cards[0].answer="wrong";assert.deepEqual(a.get(),before);
 const e=a.issue({kind:"start"});assert.throws(()=>a.execute({...e,intent:{kind:"end"}}),/command-id-conflict/);assert.deepEqual(a.get(),before);a.execute(e);assert.equal(a.get().revision,1);
});
test("virtual cap and reset on a new instance; old exact retry still read-only",()=>{
 const a=createPwaAdapter(),start=a.issue({kind:"start"});a.execute(start);for(let i=1;i<LIMIT;i++)send(a,{kind:i%2?"end":"start"});const before=a.get();assert.equal(before.revision,LIMIT);assert.throws(()=>send(a,{kind:"start"}),/preview-limit/);assert.deepEqual(a.get(),before);assert.equal(a.execute(start).duplicate,true);assert.deepEqual(a.get(),before);init(createPwaAdapter());
});
