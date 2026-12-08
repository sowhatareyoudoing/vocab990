import test from "node:test";
import assert from "node:assert/strict";
import {fresh,clockAction,envelope,transition,readback,view,validateRecord} from "./adapter.mjs";
import {fresh as strictFresh} from "../alpha05-core-01/adapter.mjs";
import {POLICY,DAY} from "./clock.mjs";
const T=1796439600000,PART="0000000000000001";
const R=(tick,domain="A",wall=T+tick,continuous=true)=>({domain,wall,before:tick,after:tick,continuous});
const id=n=>"cmd_"+n.toString(16).padStart(16,"0");
const open=(r,x,confirm=false)=>clockAction(r,"open",x,{seq:r.journal.length,confirm});
const obs=(r,x)=>clockAction(r,"observe",x,{seq:r.journal.length});
const reopen=r=>validateRecord(JSON.parse(JSON.stringify(r)));
function harness(){
 let r=open(fresh(PART),R(0),true).record,n=0;
 const act=(i,t,domain="A",wall=T+t)=>{const e=envelope(r,i,id(++n)),out=transition(r,e,R(t,domain,wall),R(t+20,domain,wall+20));r=out.record;assert.equal(out.status,"staged",out.reason);return {e,out};};
 const prep=(t,domain="A",wall=T+t)=>{const cardId=view(r).plan.next;if(!r.snapshot.exposed.includes(cardId))act({kind:"expose",cardId},t,domain,wall);act({kind:"prepare",cardId,unaided:true},t+30,domain,wall+30);return cardId;};
 return {get r(){return r},set r(v){r=v},act,prep,issue:i=>envelope(r,i,id(++n))};
}
test("actual FSRS/WORLD: Again and correction Good, exact retry after reopen without clock, no double credit",()=>{
 const h=harness();h.act({kind:"start"},10);const cardId=h.prep(100),first=h.act({kind:"grade",cardId,grade:"again"},1000);
 assert.equal(h.r.snapshot.states[cardId].due,T+601000);assert.equal(h.r.snapshot.lastAcceptedAtMs,T+1020);assert.equal(h.r.snapshot.world.credits,1);
 h.r=reopen(h.r);const dup=transition(h.r,first.e,null,null);assert.equal(dup.status,"duplicate");assert.equal(dup.write,false);assert.deepEqual(dup.record,h.r);
 assert.equal(dup.receipt.utcVerified,false);assert.equal(dup.receipt.rewardUniverse,"local-test:"+PART);
 assert.equal(obs(h.r,R(601000)).status,"ready");h.r=obs(h.r,R(601000)).record;
 assert.equal(h.prep(601010),cardId);const second=h.act({kind:"grade",cardId,grade:"good"},601100);
 const s=h.r.snapshot;assert.equal(s.states[cardId].D,6.40211507);assert.equal(s.states[cardId].S,.24668919);
 assert.equal(s.states[cardId].due,T+601100+DAY);assert.equal(s.day.attempts,2);assert.equal(s.day.newCards,1);assert.equal(s.world.credits,1);assert.equal(s.world.journal.length,2);assert.equal(second.out.receipt.creditDelta,0);
 assert.throws(()=>readback(h.r,{...first.e,intent:{...first.e.intent,grade:"good"}}),/command-id-conflict/);
 assert.throws(()=>validateRecord(strictFresh(PART)),/record-identity/);
});
test("forward/backward discontinuity latches across serialization, no learning mutation; corrected same-domain explicit recheck only",()=>{
 for(const wall of [T+30*DAY,T-DAY]){
  const h=harness();h.act({kind:"start"},10);const before=structuredClone(h.r.snapshot),e=h.issue({kind:"end"});
  const out=transition(h.r,e,R(1000,"A",wall),R(1020,"A",wall+20));assert.equal(out.status,"hold");assert.equal(out.reason,"wall-discontinuity");assert.deepEqual(out.record.snapshot,before);
  const r=reopen(out.record);assert.equal(view(r).clockStatus,"hold");
  assert.match(open(r,R(0,"B",T+2000),true).reason,/latched/);
  assert.match(obs(r,R(2000)).reason,/latched/);
  const fixed=clockAction(r,"recheck",R(2000),{seq:r.journal.length,confirm:true});assert.equal(fixed.status,"ready");assert.deepEqual(fixed.record.snapshot,before);
  assert.throws(()=>transition(fixed.record,e,R(2100),R(2120)),/reused-intent/);
 }
});
test("monotonic regression, invalid sample, cumulative small drift, unknown continuity and old domain reuse",()=>{
 const r=open(fresh(PART),R(100),true).record;
 assert.equal(obs(r,R(99)).reason,"monotonic-regression");
 assert.equal(obs(r,{...R(200),after:301}).reason,"invalid-sample");
 let x=r;for(let i=1;i<=5;i++){const t=100+i*10000;x=obs(x,R(t,"A",T+t+i*1000)).record;}
 assert.equal(x.clock.latch,null);assert.equal(obs(x,R(60100,"A",T+66100)).reason,"wall-discontinuity");
 const lost=obs(r,R(200,"A",T+200,false)).record;assert.equal(lost.clock.lost,true);
 assert.equal(obs(lost,R(300)).reason,"continuity-lost");assert.equal(open(lost,R(0,"A",T+300)).reason,"domain-reuse");
 assert.equal(open(lost,R(0,"B",T+300)).status,"ready");
});
test("offline restart: negative gap, <=24h opt-in, long confirmation, no old pending grade",()=>{
 const h=harness();h.act({kind:"start"},10);const cardId=h.prep(100),last=h.r.clock.last,base=reopen(h.r);
 assert.equal(open(base,R(0,"B",last.wall-1)).reason,"restart-backward");
 const six=open(base,R(0,"B",last.wall+6*3600000));assert.equal(six.status,"ready");assert.equal(six.record.clock.last.local,last.local+6*3600000);assert.equal(six.record.clock.epoch.source,"device-reported-gap");assert.equal(six.record.journal.at(-1).clockEvidence.epoch.gapMs,6*3600000);assert.deepEqual(six.record.snapshot,base.snapshot);
 assert.equal(open(base,R(0,"B",last.wall+23*3600000)).status,"ready"); // residual plausible spoof
 const long=open(base,R(0,"B",last.wall+30*DAY));assert.equal(long.reason,"long-gap-confirmation");assert.deepEqual(long.record.snapshot,base.snapshot);
 const yes=open(long.record,R(0,"B",last.wall+30*DAY),true);assert.equal(yes.status,"ready");assert.equal(yes.record.clock.last.local,last.local+30*DAY);assert.equal(yes.record.clock.epoch.source,"learner-declared-gap");assert.equal(yes.record.utcVerified,false);
 h.r=six.record;const old=h.issue({kind:"grade",cardId,grade:"good"}),reject=transition(h.r,old,R(100,"B",last.wall+6*3600000+100),R(120,"B",last.wall+6*3600000+120));
 assert.equal(reject.reason,"attempt-domain");assert.deepEqual(reject.record.snapshot,base.snapshot);
 h.r=reject.record;h.act({kind:"cancel"},200,"B",last.wall+6*3600000+200);assert.equal(h.prep(300,"B",last.wall+6*3600000+300),cardId);
 h.act({kind:"grade",cardId,grade:"good"},1000,"B",last.wall+6*3600000+1000);assert.equal(h.r.snapshot.events.length,1);assert.equal(h.r.snapshot.world.credits,1);
});
test("local estimate boundary disagreement holds whole command; stale CAS, receipt tamper and reused rejection denied",()=>{
 const h=harness();h.act({kind:"start"},10);const c=h.prep(100);h.act({kind:"grade",cardId:c,grade:"again"},1000);
 const e=h.issue({kind:"end"}),old=h.r;
 const ambiguous=obs(old,R(600999,"A",T+601001));assert.equal(view(ambiguous.record).reason,"due-boundary");assert.equal(view(ambiguous.record).plan,null);
 const hold=transition(old,e,R(600999,"A",T+601001),R(601010));assert.equal(hold.reason,"due-boundary");assert.deepEqual(hold.record.snapshot,old.snapshot);
 assert.throws(()=>transition(hold.record,e,R(602000),R(602020)),/reused-intent/);
 const stale=h.issue({kind:"end"});h.r=obs(h.r,R(2000)).record;assert.throws(()=>transition(h.r,stale,R(2010),R(2030)),/revision-conflict/);
 const bad=structuredClone(h.r);bad.journal.find(x=>x.receipt).receipt.utcVerified=true;assert.throws(()=>validateRecord(bad),/journal-replay/);
});
test("unchanged paid 24h window at exact local elapsed day, no duplicate payout",()=>{
 const h=harness();h.act({kind:"start"},10);const cardId=h.prep(100);const first=h.act({kind:"grade",cardId,grade:"again"},1000);
 assert.equal(h.r.snapshot.states[cardId].due,T+601000);
 h.act({kind:"end"},2000);const last=h.r.clock.last;const gap=DAY-2000;
 h.r=open(reopen(h.r),R(0,"B",last.wall+gap)).record;
 const W=last.wall+gap;h.act({kind:"start"},10,"B",W+10);
 assert.equal(h.prep(100,"B",W+100),cardId);
 // A 2ms local-estimate disagreement straddles the paid threshold and FSRS day.
 const e=h.issue({kind:"grade",cardId,grade:"good"}),blocked=transition(h.r,e,R(979,"B",W+981),R(979,"B",W+981));
 assert.equal(blocked.status,"hold");assert.match(blocked.reason,/fsrs-day-boundary|reward-window-boundary/);assert.deepEqual(blocked.record.snapshot,h.r.snapshot);
 h.r=blocked.record;
 const second=h.act({kind:"grade",cardId,grade:"good"},980,"B",W+980);
 assert.equal(second.out.receipt.command.event.occurredAtMs-first.out.receipt.command.event.occurredAtMs,DAY);
 assert.equal(second.out.receipt.creditDelta,1);assert.equal(h.r.snapshot.world.credits,2);
 const dup=transition(reopen(h.r),second.e,null,null);assert.equal(dup.status,"duplicate");assert.equal(dup.record.snapshot.world.credits,2);
 assert.equal(first.out.receipt.creditDelta,1);
});

test("latched highwater, retired generation and local midnight/TTL admission guards",()=>{
 const h=harness();h.act({kind:"start"},10);
 const r=obs(h.r,R(1000,"A",T+30*DAY)).record;
 const later=obs(r,R(5000)).record;assert.equal(later.clock.high,5000);
 const reg=clockAction(later,"recheck",R(3000),{seq:later.journal.length,confirm:true});assert.equal(reg.reason,"monotonic-regression");assert.equal(reg.record.clock.lost,true);
 const restarted=open(r,R(0,"B",T+2000),true).record;assert.equal(restarted.clock.lost,true);
 assert.equal(clockAction(restarted,"recheck",R(2000),{seq:restarted.journal.length,confirm:true}).reason,"continuity-lost");
 const refused=open(h.r,R(0,"B",T-1)).record;assert.equal(refused.clock.lost,true);assert.equal(obs(refused,R(100)).reason,"continuity-lost");
 const q=harness();q.act({kind:"start"},10);const c=q.prep(100),e=q.issue({kind:"grade",cardId:c,grade:"good"}),p=q.r.snapshot.pending.preparedAtMs-T;
 const x=transition(q.r,e,R(p+299990),R(p+300000));assert.equal(x.reason,"attempt-expired");assert.deepEqual(x.record.snapshot,q.r.snapshot);
 // Local midnight: exact times individually valid but existing admission day guard rejects.
 const m=harness();const midnight=12*3600000;m.act({kind:"start"},midnight-2000);const mc=m.prep(midnight-1000),me=m.issue({kind:"grade",cardId:mc,grade:"good"});
 const y=transition(m.r,me,R(midnight-100),R(midnight));assert.equal(y.reason,"attempt-day-changed");assert.deepEqual(y.record.snapshot,m.r.snapshot);
});
