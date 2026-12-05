import test from "node:test";import assert from "node:assert/strict";
import {createKernel,kernel,dayKey,estimatedRetention,POLICY} from "../src/learn/transaction.mjs";
import {catalog} from "../src/slice/content.mjs";import {initial as oldInitial,backup as oldBackup} from "../src/slice/transaction.mjs";
const T=Date.parse("2026-12-05T00:00:00+09:00"),DAY=86400000;
function harness(k=kernel,at=T){
 let s=k.initial(),i=0,now=at;const id=()=>String(++i).padStart(16,"0");
 const make=(kind,fields={})=>({id:"cmd_"+id(),kind,...fields});
 const commit=(c,expected=s.revision)=>{const r=k.stage(s,c,expected,now);s=r.snapshot;return r;};
 const doIt=(kind,fields)=>commit(make(kind,fields));
 const start=()=>doIt("start"),end=()=>doIt("end");
 const prep=(cardId,unaided=true)=>{if(!s.exposed.includes(cardId))doIt("expose",{cardId});doIt("prepare",{cardId,unaided});};
 const recall=(grade="again")=>{const p=s.session.pending;return make("recall",{attemptId:p.id,event:{eventId:"evt_"+id(),cardId:p.cardId,contentRevision:1,occurredAtMs:now,grade}});};
 return {get s(){return s;},get now(){return now;},set now(v){now=v;},make,commit,doIt,start,end,prep,recall,next:()=>k.plan(s,now).next};
}
test("full stageRecall, exposure and attempt guard, retry and retention",()=>{
 const h=harness(),c=[...catalog.keys()][0];h.start();
 assert.throws(()=>h.doIt("prepare",{cardId:c,unaided:true}),/exposure/);
 h.prep(c,false);assert.equal(h.s.events.length,0);assert.equal(h.s.signals.length,0);
 assert.throws(()=>h.commit(h.recall("good")),/assisted/);
 const r=h.recall();h.commit(r);assert.equal(h.s.events.length,1);assert.equal(h.s.signals.length,1);
 const st=h.s.states[c];assert.equal(st.due,T+600000);assert.equal(st.model,POLICY.model);assert.equal(estimatedRetention(st,T),1);
 assert.equal(h.commit(r,0).status,"duplicate");
 assert.equal(h.commit({...r,id:h.make("start").id},0).status,"duplicate");
 const newer=new Map(catalog);newer.set(c,{...catalog.get(c),contentRevision:2});
 assert.equal(kernel.historicalRetry(h.s,r,T,newer),true);
 assert.throws(()=>kernel.historicalRetry(h.s,{...r,event:{...r.event,contentRevision:2}},T,newer),/conflict|revision/);
 assert.throws(()=>h.commit({...r,event:{...r.event,grade:"good"}},0),/conflict/);
 assert.throws(()=>h.doIt("prepare",{cardId:c,unaided:true}),/ineligible/);
 h.now=T+600000;assert.equal(h.next(),c);h.prep(c);h.commit(h.recall("good"));assert.equal(h.s.states[c].reps,2);assert.equal(h.s.signals[1].attemptKind,"correction");
 assert.equal(h.s.states[c].lastGrade,"good");assert.equal(h.s.days[dayKey(T)].attempts,2);
 kernel.validate(h.s);assert.deepEqual(kernel.parseBackup(kernel.backup(h.s)),h.s);
 assert.throws(()=>kernel.parseBackup(oldBackup(oldInitial())),/backup-format/);
 assert.throws(()=>kernel.validate({...h.s,signals:[]}),/projection/);assert.throws(()=>kernel.validate({...h.s,pin:{...h.s.pin,source:"bad"}}),/pin/);
 h.now=T;assert.throws(()=>h.end(),/clock-rollback/);assert.equal(h.s.events.length,2);
});
test("first exposure and session/day counts enforced in commit, 10 new cards",()=>{
 const many=new Map(Array.from({length:12},(_,i)=>{const x=String(i+1).padStart(16,"0"),cardId="crd_"+x;return [cardId,{cardId,lexemeId:"lex_"+x,senseId:"sen_"+x,contentRevision:1,promptKind:"recognition"}];}));
 const k=createKernel(many,"test-12-only"),h=harness(k);h.start();
 for(let i=0;i<10;i++){h.prep(h.next());h.commit(h.recall("good"));}
 assert.equal(h.next(),null);assert.equal(h.s.days[dayKey(T)].newCards,10);
 assert.throws(()=>h.doIt("expose",{cardId:[...many.keys()][10]}),/ineligible/);
 h.end();h.start();assert.equal(h.next(),null);
 h.now=T+DAY;assert.equal(h.next(),[...many.keys()][10]);h.prep(h.next());h.commit(h.recall("good"));assert.equal(h.s.days[dayKey(h.now)].newCards,1);k.validate(h.s);
});
test("100 attempts/day and 30/session, due-first, clock and midnight",()=>{
 const one=new Map([[catalog.keys().next().value,catalog.values().next().value]]);
 const k=createKernel(one,"test-one-only"),h=harness(k);h.start();
 for(let i=0;i<100;i++){if(i&&i%30===0){assert.equal(h.next(),null);assert.throws(()=>h.doIt("start"),/session-active/);h.end();h.start();}h.prep(h.next());h.commit(h.recall());h.now+=600000;}
 assert.equal(h.s.days[dayKey(T)].attempts,100);assert.equal(h.next(),null);h.end();h.start();assert.equal(h.next(),null);
 h.now=T+DAY-1;assert.equal(h.next(),null);h.now=T+DAY;assert.ok(h.next());h.prep(h.next());h.commit(h.recall());assert.equal(h.s.days[dayKey(h.now)].attempts,1);k.validate(h.s);
 assert.notEqual(dayKey(T-1),dayKey(T));assert.equal(dayKey(T+DAY-1),dayKey(T));
});
test("stale CAS, pending attempt and historical retry survive reload, new revision fails closed",()=>{
 const h=harness();h.start();h.prep(h.next());const c=h.recall();
 assert.throws(()=>kernel.stage(h.s,c,h.s.revision-1,h.now),/revision-conflict/);
 assert.throws(()=>kernel.stage(h.s,{...c,event:{...c.event,contentRevision:2}},h.s.revision,h.now),/revision/);
 const saved=kernel.parseBackup(kernel.backup(h.s));assert.deepEqual(saved.session.pending,h.s.session.pending);
 h.commit(c);assert.equal(kernel.readback(h.s,c,h.now).status,"duplicate");
 assert.equal(kernel.readback(h.s,h.make("end"),h.now),null);
 assert.throws(()=>kernel.stage(h.s,{...c,id:h.make("end").id,event:{...c.event,eventId:"evt_0000000000009999"}},h.s.revision,h.now),/attempt-required/);
});
