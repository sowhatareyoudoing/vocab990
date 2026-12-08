import test from "node:test";
import assert from "node:assert/strict";
import * as v1 from "./adapter-v1.test-helper.mjs";
import {fresh,clockAction,envelope,transition,readback,validateRecord,recoveryRequest,recover,view} from "./adapter.mjs";
import {DAY} from "./clock.mjs";
const T=1796439600000,P="0000000000000001",id=n=>n.toString(16).padStart(16,"0");
const R=(tick,domain="A",wall=T+tick,continuous=true)=>({domain,wall,before:tick,after:tick,continuous});
const open=(r,x,confirm=false)=>clockAction(r,"open",x,{seq:r.journal.length,confirm});
const obs=(r,x)=>clockAction(r,"observe",x,{seq:r.journal.length});
const json=r=>JSON.parse(JSON.stringify(r));
function fixture(api=v1,direction=1){
 let r=api.clockAction(api.fresh(P),"open",R(0),{seq:0,confirm:true}).record,n=0;
 const act=(i,t)=>{const e=api.envelope(r,i,"cmd_"+id(++n)),out=api.transition(r,e,R(t),R(t+20));assert.equal(out.status,"staged",out.reason);r=out.record;return e;};
 act({kind:"start"},10);const c=api.view(r).plan.next;act({kind:"expose",cardId:c},100);act({kind:"prepare",cardId:c,unaided:true},130);
 const paid=act({kind:"grade",cardId:c,grade:"again"},1000);
 // preserve a real pending attempt on another card across recovery
 const other=api.view(r).plan.next;act({kind:"expose",cardId:other},2000);act({kind:"prepare",cardId:other,unaided:true},2030);
 r=api.clockAction(r,"observe",R(3000,"A",T+direction*30*DAY),{seq:r.journal.length}).record;
 assert.equal(r.clock.latch,"wall-discontinuity");
 r=api.clockAction(r,"open",R(0,"B",T+4000),{seq:r.journal.length,confirm:true}).record;
 assert.equal(r.clock.lost,true);return {r:json(r),paid,c,other,n};
}
const req=(r,n=1,w=T+10000,domain="C",confirm=true)=>recoveryRequest(r,id(n),R(0,domain,w),R(10000,domain,w+10000),confirm);
test("forward/backward lost-domain recovery preserves exact legacy history, FSRS, pending and paid ledger",()=>{
 for(const sign of [1,-1]){
  const {r,paid}=fixture(v1,sign);validateRecord(r);const old=json(r),a=req(r),out=recover(r,a);
  assert.equal(out.status,"ready",out.reason);const next=validateRecord(json(out.record));
  assert.deepEqual(next.snapshot,old.snapshot);assert.deepEqual(next.journal.slice(0,-1),old.journal);assert.equal(next.clock.last.local,old.clock.last.local+(T+10000-old.clock.last.wall)+10000);
  assert.equal(next.clock.epoch.source,"learner-declared-recovery-gap");assert.equal(next.utcVerified,false);assert.equal(next.clock.latch,null);
  assert.equal(next.clock.domains.at(-1),"C");assert.equal(next.snapshot.world.credits,1);
  const repeat=recover(next,a);assert.equal(repeat.status,"duplicate-recovery");assert.equal(repeat.write,false);assert.deepEqual(repeat.record,next);
  assert.equal(transition(next,paid,null,null).status,"duplicate");assert.equal(readback(next,paid).receipt.creditDelta,1);
  assert.throws(()=>v1.validateRecord(next),/clock-cas|clock-action/);
 }
});
test("uncorrected future, negative/long gap, no declaration and unstable samples fail closed",()=>{
 const {r}=fixture();
 const cases=[
  [req(r,1,T+30*DAY),"recovery-gap-limit"],
  [req(r,2,r.clock.last.wall-1),"recovery-backward"],
  [req(r,3,T+10000,"C",false),"recovery-confirmation-required"],
  [recoveryRequest(r,id(4),R(0,"C",T+10000),R(9999,"C",T+19999),true),"recovery-stability"],
  [recoveryRequest(r,id(5),R(0,"C",T+10000),R(10000,"D",T+20000),true),"recovery-domain"],
  [req(r,6,T+10000,"A"),"recovery-domain"]
 ];
 for(const [a,reason] of cases){const out=recover(r,a);assert.equal(out.reason,reason);assert.deepEqual(out.record.snapshot,r.snapshot);assert.deepEqual(out.record.clock,r.clock);assert.equal(view(out.record).plan,null);}
 // Known forward jump within automatic gap limit must also be corrected.
 const g=fresh(P),o=open(g,R(0),true).record,f=obs(o,R(1000,"A",T+3600000)).record,l=open(f,R(0,"B",T+3600000),true).record;
 assert.equal(recover(l,req(l,9,T+3600000)).reason,"recovery-forward-not-corrected");
});
test("recovery request CAS, duplicate/conflict, retired candidate and tampered audit fail closed",()=>{
 const {r}=fixture(),a=req(r),changed=obs(r,R(0,"D",T+5000)).record;
 assert.throws(()=>recover(changed,a),/recovery-cas/);
 const denied=recover(r,req(r,2,T+10000,"C",false)).record;
 assert.equal(recover(denied,req(denied,3,T+10000,"C")).reason,"recovery-domain-reuse");
 const good=recover(denied,req(denied,4,T+10000,"E")).record;
 assert.throws(()=>recover(good,{...good.journal.at(-1).action,confirm:false}),/recovery-id-conflict/);
 const bad=json(good);bad.journal.at(-1).action.second.wall++;assert.throws(()=>validateRecord(bad),/journal-replay|record-projection/);
 const modified=json(good);modified.snapshot.world.credits++;assert.throws(()=>validateRecord(modified));
});
test("after recovery old pending grade denied, ordinary cancel/reprepare and due correction preserve reward rule",()=>{
 const {r,paid,c,other,n}=fixture();let v=recover(r,req(r)).record,k=n;
 const act=(i,t)=>{const e=envelope(v,i,"cmd_"+id(++k)),o=transition(v,e,R(t,"C",T+10000+t),R(t+20,"C",T+10000+t+20));v=o.record;return o;};
 assert.equal(act({kind:"grade",cardId:other,grade:"good"},10100).reason,"attempt-domain");
 assert.equal(act({kind:"cancel"},10200).status,"staged");
 // Original Again due at T+601000; no timestamp rewriting to bring it forward.
 assert.equal(v.snapshot.states[c].due,T+601000);
 v=obs(v,R(591010,"C",T+601010)).record;assert.equal(view(v).plan.next,c);
 assert.equal(act({kind:"prepare",cardId:c,unaided:true},591020).status,"staged");
 const o=act({kind:"grade",cardId:c,grade:"good"},591100);assert.equal(o.status,"staged",o.reason);assert.equal(o.receipt.creditDelta,0);
 assert.equal(v.snapshot.states[c].D,6.40211507);assert.equal(v.snapshot.states[c].S,.24668919);assert.equal(v.snapshot.world.credits,1);assert.equal(v.snapshot.events.length,2);
 assert.equal(transition(validateRecord(json(v)),paid,null,null).write,false);
});
test("unsupported fault and missing continuity remain held, old strict profile not accepted",()=>{
 let r=open(fresh(P),R(100),true).record;r=obs(r,R(99)).record;assert.equal(r.clock.latch,"monotonic-regression");
 assert.equal(recover(r,req(r)).reason,"recovery-ineligible");
 const x=open(fresh(P),R(0),true).record;assert.equal(recover(x,req(x)).reason,"recovery-ineligible");
 const {r:old}=fixture();assert.equal(recover(old,recoveryRequest(old,id(1),R(0,"C",T+10000,false),R(10000,"C",T+20000),true)).reason,"recovery-domain");
 assert.throws(()=>validateRecord({...old,utcVerified:true}),/record-identity/);
});

test("known elapsed, due boundary, prior refused open generation and noncanonical input are rejected",()=>{
 const {r}=fixture();
 assert.equal(recover(r,req(r,1,T+10000,"B")).reason,"recovery-domain-reuse");
 const a=recoveryRequest(r,id(2),R(0,"C",T+590999),R(10000,"C",T+601001),true);
 const out=recover(r,a);assert.equal(out.reason,"recovery-due-boundary");assert.deepEqual(out.record.snapshot,r.snapshot);assert.deepEqual(out.record.clock,r.clock);
 assert.throws(()=>recover(r,{...a,first:{...a.first,extra:1}}),/recovery-shape/);
 let o=open(fresh(P),R(0),true).record;o=obs(o,R(60000,"A",T+30*DAY)).record;o=open(o,R(0,"B",T+10000),true).record;
 assert.equal(recover(o,req(o,3,T+10000)).reason,"recovery-known-elapsed");
});
test("fault at commit after valid capture is recoverable without accepting interrupted command",()=>{
 let r=open(fresh(P),R(0),true).record;
 const e=envelope(r,{kind:"start"},"cmd_"+id(1)),fault=transition(r,e,R(1000),R(1020,"A",T+30*DAY));
 assert.equal(fault.reason,"wall-discontinuity");assert.deepEqual(fault.record.snapshot,r.snapshot);
 r=open(fault.record,R(0,"B",T+4000),true).record;
 const x=recover(r,req(r));assert.equal(x.status,"ready",x.reason);assert.deepEqual(x.record.snapshot,r.snapshot);assert.equal(x.record.snapshot.commands.length,0);
 assert.throws(()=>transition(x.record,e,R(10100,"C",T+20100),R(10120,"C",T+20120)),/reused-intent/);
});
