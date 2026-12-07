import test from "node:test";
import assert from "node:assert/strict";
import {anchorFromVerified} from "../time-01/time-model.mjs";
import {fresh,envelope,capture,transition,readback,view,validateRecord} from "./adapter.mjs";
import {fresh as oldFresh} from "../pwa-preview-integrated-01/save-model.mjs";
const T=1796439600000,DAY=86400000,PART="0000000000000001";
const R=(tickMs,domain="page-A",wallUtcMs=T+tickMs,continuous=true)=>({domain,scope:"process",tickMs,continuous,wallUtcMs});
const A=(r=R(0),lo=T)=>anchorFromVerified({sourceId:"synthetic-only",challengeId:"nonce-"+r.domain,domain:r.domain,scope:r.scope,receivedTickMs:r.tickMs,lowerUtcMs:lo,upperUtcMs:lo+2},r,"nonce-"+r.domain);
const id=n=>"cmd_"+n.toString(16).padStart(16,"0");
function harness(a=A(),r=fresh(PART)){
 let i=r.snapshot.revision,s=r;
 const issue=intent=>envelope(s,intent,id(++i));
 const run=(intent,tick,commitTick=tick+20)=>{
  const e=issue(intent),c=capture(s,e,a,R(tick,a.domain));assert.equal(c.status,"captured",c.reason);
  const out=transition(s,e,c,a,R(commitTick,a.domain));assert.equal(out.status,"staged",out.reason);s=out.record;return {e,c,out};
 };
 const prepare=(tick=100)=>{const cardId=view(s,a,R(tick,a.domain)).plan.next;if(!s.snapshot.exposed.includes(cardId))run({kind:"expose",cardId},tick,tick+20);run({kind:"prepare",cardId,unaided:true},tick+30,tick+50);return cardId;};
 return {get r(){return s},a,run,issue,prepare};
}
test("actual pinned engine: dual capture/commit, real elapsed scheduling, paid+zero, serialized reopen and retry",()=>{
 const h=harness();h.run({kind:"start"},10);const cardId=h.prepare();
 const first=h.run({kind:"grade",cardId,grade:"again"},1000,1020);
 const e=first.out.receipt.command.event.occurredAtMs,accepted=first.out.receipt.acceptedAtMs;
 assert.ok(accepted>e);assert.equal(h.r.snapshot.states[cardId].due,e+600000);
 assert.equal(h.r.snapshot.states[cardId].S,.212);assert.equal(h.r.snapshot.world.credits,1);
 assert.equal(h.r.snapshot.lastCommittedAtMs,e);assert.equal(h.r.snapshot.lastAcceptedAtMs,accepted);
 const reopened=JSON.parse(JSON.stringify(h.r));validateRecord(reopened);
 const dup=transition(reopened,first.e,null,null,null);assert.equal(dup.status,"duplicate");assert.deepEqual(dup.record,reopened);assert.deepEqual(dup.receipt,first.out.receipt);
 const q=harness(h.a,reopened);const correction=q.prepare(602000);assert.equal(correction,cardId);
 q.run({kind:"grade",cardId,grade:"good"},602100,602120);
 const s=q.r.snapshot;assert.equal(s.states[cardId].D,6.40211507);assert.equal(s.states[cardId].S,.24668919);assert.equal(s.states[cardId].due,s.states[cardId].last+DAY);
 assert.equal(s.day.attempts,2);assert.equal(s.day.newCards,1);assert.equal(s.world.credits,1);assert.equal(s.world.journal.length,2);assert.equal(s.world.ledger.length,1);
});
test("no authority/reload/reboot/regression and wall jumps: hold or same canonical estimate, never wall UTC",()=>{
 const h=harness();h.run({kind:"start"},10);const before=JSON.stringify(h.r);
 assert.equal(view(h.r,null,R(100)).plan,null);
 assert.equal(view(h.r,h.a,R(100,"page-B")).time.reason,"continuity-lost");
 assert.equal(view(h.r,h.a,R(100,"page-A",T,false)).time.reason,"continuity-unverified");
 assert.equal(view(h.r,h.a,R(1)).time.reason,"monotonic-regression");
 assert.equal(view(h.r,h.a,R(73*3600000)).time.reason,"anchor-expired");
 const now=view(h.r,h.a,R(10000)).time.nowMs;
 for(const wall of [T+30*DAY,T-DAY,NaN])assert.equal(view(h.r,h.a,R(10000,"page-A",wall)).time.nowMs,now);
 const b=R(0,"page-B"),newAnchor=A(b,T+DAY);assert.equal(view(h.r,newAnchor,R(100,"page-B")).time.status,"eligible-time");
 assert.equal(JSON.stringify(h.r),before);
 const reopened=JSON.parse(before),q=harness(h.a,reopened),cardId=q.prepare(100),e=q.issue({kind:"grade",cardId,grade:"good"}),saved=JSON.stringify(q.r);
 assert.equal(capture(q.r,e,null,R(1000)).reason,"no-anchor");
 const cap=capture(q.r,e,h.a,R(1000));assert.equal(cap.status,"captured");
 assert.equal(transition(q.r,e,cap,null,R(1020)).reason,"anchor-changed");
 assert.equal(transition(q.r,e,cap,h.a,R(1020,"page-B")).reason,"continuity-lost");
 assert.equal(JSON.stringify(q.r),saved);
 // New verified-domain fixture reopens the same durable record. Cancel expired old pending
 // under ordinary guard, then reprepare; no old grade is carried into the new domain.
 const resumed=harness(newAnchor,JSON.parse(saved));resumed.run({kind:"cancel"},200);
 const next=resumed.prepare(300);assert.equal(next,cardId);
 resumed.run({kind:"grade",cardId:next,grade:"good"},1000);
 assert.equal(resumed.r.snapshot.events.length,1);assert.equal(resumed.r.snapshot.world.credits,1);
 assert.equal(resumed.r.snapshot.states[next].last,resumed.r.snapshot.events[0].occurredAtMs);
});
test("capture cannot cross anchor/domain, stale head, attempt identity or command identity",()=>{
 const h=harness();h.run({kind:"start"},10);const cardId=h.prepare(),e=h.issue({kind:"grade",cardId,grade:"again"}),c=capture(h.r,e,h.a,R(1000)),before=JSON.stringify(h.r);
 assert.equal(transition(h.r,e,c,h.a,R(1020,"page-B")).reason,"continuity-lost");
 assert.equal(transition(h.r,e,c,A(R(0),T+1),R(1020)).reason,"anchor-changed");
 assert.equal(transition(h.r,e,c,h.a,R(999)).reason,"monotonic-regression");
 assert.equal(transition(h.r,e,{...c,interval:{...c.interval,nowMs:T+123}},h.a,R(1020)).reason,"capture-evidence");
 assert.throws(()=>capture(h.r,{...e,attemptId:id(99)},h.a,R(1000)),/attempt-binding/);
 assert.equal(JSON.stringify(h.r),before);
 h.run({kind:"cancel"},2000);assert.throws(()=>transition(h.r,e,c,h.a,R(2020)),/revision-conflict/);
});
test("dual-time pending TTL, UTC+09 midnight and newly due card prevent admission",()=>{
 const h=harness();h.run({kind:"start"},10);const cardId=h.prepare(),e=h.issue({kind:"grade",cardId,grade:"again"}),c=capture(h.r,e,h.a,R(299000));
 assert.equal(c.status,"captured");const prior=JSON.stringify(h.r);
 assert.throws(()=>transition(h.r,e,c,h.a,R(301000)),/attempt-expired/);
 assert.equal(JSON.stringify(h.r),prior);
 const midnight=T+43200000, m=harness(A(R(0),midnight-10000));m.run({kind:"start"},10);const mc=m.prepare(100),me=m.issue({kind:"grade",cardId:mc,grade:"good"}),cap=capture(m.r,me,m.a,R(9000));assert.equal(cap.status,"captured");
 assert.equal(transition(m.r,me,cap,m.a,R(10000)).reason,"day-boundary");
 assert.throws(()=>transition(m.r,me,cap,m.a,R(11000)),/attempt-day-changed/);
 const d=harness();d.run({kind:"start"},10);const dc=d.prepare();d.run({kind:"grade",cardId:dc,grade:"again"},1000);const other=d.prepare(599000);assert.notEqual(other,dc);
 const de=d.issue({kind:"grade",cardId:other,grade:"good"}),cc=capture(d.r,de,d.a,R(600000));assert.equal(cc.status,"captured");
 assert.throws(()=>transition(d.r,de,cc,d.a,R(602000)),/attempt-priority-changed/);
});
test("exact durable identity lookup, changed payload rejection, no legacy virtual profile acceptance",()=>{
 const h=harness();h.run({kind:"start"},10);const cardId=h.prepare(),{e}=h.run({kind:"grade",cardId,grade:"good"},1000);const r=JSON.parse(JSON.stringify(h.r));
 assert.equal(readback(r,e).status,"duplicate");assert.throws(()=>readback(r,{...e,intent:{...e.intent,grade:"again"}}),/command-id-conflict/);
 assert.throws(()=>capture(r,{...e,id:id(99),expectedRevision:r.snapshot.revision,expectedWorldRevision:r.snapshot.world.revision},h.a,R(3000)),/attempt-binding/);
 assert.throws(()=>validateRecord(oldFresh()),/record-identity/);
 const inconsistent=structuredClone(r);inconsistent.journal.at(-1).receipt.acceptedAtMs++;assert.throws(()=>validateRecord(inconsistent),/evidence-replay/);
});
