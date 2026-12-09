import test from "node:test";import assert from "node:assert/strict";
import * as a from "./adapter.mjs";import * as r from "./record.mjs";import {makeSampler} from "../alpha05-device-host-01/host.mjs";import {fresh as old} from "../alpha05-local-clock-01/adapter.mjs";
const T=1796439600000,D=86400000,P="0000000000000001";
const R=(t,domain="A",wall=T+t)=>({domain,wall,before:t,after:t,continuous:true});
function harness(){let s=a.clockAction(a.fresh(P),"open",R(0),{seq:0,confirm:true}).record,n=0,t=100,domain="A",wall0=T;
 const op=i=>{const e=a.envelope(s,i,"cmd_"+(++n).toString(16).padStart(16,"0")),o=a.transition(s,e,R(t,domain,wall0+t),R(t+20,domain,wall0+t+20));t+=100;s=o.record;assert.equal(o.status,"staged",o.reason);return {e,o};};
 const grade=()=>{const cardId=a.view(s).plan.next;assert(cardId);if(!s.snapshot.exposed.includes(cardId))op({kind:"expose",cardId});op({kind:"prepare",cardId,unaided:true});return op({kind:"grade",cardId,grade:"good"});};
 return {get s(){return s},set s(v){s=v},op,grade,restart(w){domain="B";wall0=w;t=100;s=a.clockAction(s,"open",R(0,domain,w),{seq:s.journal.length,confirm:true}).record;}};
}
test("same local universe: 10 paid cards, build, due review, same-ID upgrade, replay and exact retries",()=>{
 const h=harness();h.op({kind:"start"});for(let i=0;i<10;i++)h.grade();h.op({kind:"end"});assert.equal(h.s.snapshot.world.credits,10);
 const built=h.op({kind:"build"});assert.equal(h.s.snapshot.world.credits,0);const instanceId=built.o.receipt.command.payload.instanceId;assert.equal(a.view(h.s).world.buildings.find(x=>x.id===instanceId).model,"std-research-l1");
 h.restart(T+3*D);h.op({kind:"start"});for(let i=0;i<10;i++)h.grade();h.op({kind:"end"});assert.equal(h.s.snapshot.world.credits,10);
 const upgraded=h.op({kind:"upgrade",instanceId});assert.equal(h.s.snapshot.world.credits,0);assert.equal(h.s.snapshot.events.length,20);assert.equal(a.view(h.s).world.buildings.find(x=>x.id===instanceId).model,"std-research-l2");
 const v=a.validateRecord(JSON.parse(JSON.stringify(h.s)));for(const {e} of [built,upgraded]){const o=a.transition(v,e,null,null);assert.equal(o.status,"duplicate");assert.equal(o.write,false);assert.deepEqual(o.record,v);}
 assert.throws(()=>a.validateRecord(old(P)),/record-identity/);
});
test("clock fault blocks world, recovery is clock-only, stale and mismatched request denied",()=>{
 const h=harness();h.op({kind:"start"});h.grade();const before=h.s.snapshot,e=a.envelope(h.s,{kind:"build"},"cmd_000000000000ffff");
 let x=a.transition(h.s,e,R(10000,"A",T+30*D),null);assert.equal(x.status,"hold");assert.deepEqual(x.record.snapshot,before);
 let v=a.clockAction(x.record,"open",R(0,"B",T+11000),{seq:x.record.journal.length}).record;
 const request=a.recoveryRequest(v,"0000000000000001",R(0,"C",T+20000),R(10000,"C",T+30000),true),out=a.recover(v,request);
 assert.equal(out.status,"ready",out.reason);assert.deepEqual(out.record.snapshot,before);assert.deepEqual(out.record.journal.slice(0,-1),v.journal);
 assert.equal(a.readRecovery(out.record,request).write,false);assert.throws(()=>a.recover(out.record,{...request,confirm:false}),/recovery-id-conflict/);
 assert.throws(()=>a.transition(out.record,e,R(11000,"C",T+31000),R(11020,"C",T+31020)),/reused-intent/);
 const f=a.envelope(out.record,{kind:"build"},"cmd_000000000000fffe"),denied=a.transition(out.record,f,R(11000,"C",T+31000),R(11020,"C",T+31020));assert.equal(denied.status,"reject");assert.deepEqual(denied.record.snapshot,before);
});
test("versioned safety record, recovery reservation, original evidence and backup isolation",async()=>{
 let s=r.fresh("primary");const apply=(kind,x,yes=false)=>{const armed=r.arm(s,"clock"),o=r.applyClock(armed,kind,x,yes);s=r.release(armed,o.record);};
 apply("open",R(0),true);apply("observe",R(1000,"A",T+30*D));apply("open",R(0,"B",T+2000));
 const before=s,armed=r.arm(s,"recovery");
 assert.throws(()=>r.applyRecovery(s,"0000000000000001",R(0,"C",T+10000),R(10000,"C",T+20000),true),/reservation/);
 const out=r.applyRecovery(armed,"0000000000000001",R(0,"C",T+10000),R(10000,"C",T+20000),true);assert.equal(out.status,"ready");
 s=r.release(armed,out.record);assert.deepEqual(s.snapshot,before.snapshot);assert.equal(s.safety.guard,null);assert.equal(r.recoveryPrior(s,out.request).write,false);
 const restored=await r.restore(await r.backup(s));assert.deepEqual(restored.journal,s.journal);assert.deepEqual(restored.snapshot,s.snapshot);assert.notEqual(restored.slotId,s.slotId);
 assert.throws(()=>r.validate({...s,safety:{...s.safety,mode:"local-safety-test-v1"}}),/safety-identity/);
});
test("recovery respects continuous elapsed evidence after the initial wall fault",()=>{
 let s=a.clockAction(a.fresh(P),"open",R(0),{seq:0,confirm:true}).record;
 for(const observation of [R(1000,"A",T+30*D),R(3600000,"A",T+30*D+3600000)]) {
   s=a.clockAction(s,"observe",observation,{seq:s.journal.length}).record;
 }
 s=a.clockAction(s,"open",R(0,"B",T+20000),{seq:s.journal.length}).record;
 const request=a.recoveryRequest(s,"0000000000000001",R(0,"C",T+20000),R(10000,"C",T+30000),true);
 const result=a.recover(s,request);
 assert.equal(result.reason,"recovery-known-elapsed");
 assert.deepEqual(result.record.snapshot,s.snapshot);
});
test("PR82 sampler remains unverified and sticky loss prevents recovery admission",()=>{
 let m=0,w=T;const host=makeSampler({wall:()=>w,mono:()=>m,newDomain:()=>"device-"+"1".repeat(32),visible:()=>true});
 const first=host.read();m=10000;w+=10000;host.invalidate("lifecycle-loss");const second=host.read();assert.equal(second.continuous,false);assert.equal(host.status().utcVerified,false);
 let s=a.clockAction(a.fresh(P),"open",R(0),{seq:0,confirm:true}).record;s=a.clockAction(s,"observe",R(1000,"A",T+30*D),{seq:s.journal.length}).record;s=a.clockAction(s,"open",R(0,"B",T+2000),{seq:s.journal.length}).record;
 const out=a.recover(s,a.recoveryRequest(s,"0000000000000001",first,second,true));assert.equal(out.status,"hold");assert.deepEqual(out.record.snapshot,s.snapshot);
});
