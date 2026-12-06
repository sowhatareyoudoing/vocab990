import test from "node:test";import assert from "node:assert/strict";import {performance} from "node:perf_hooks";
import {initial,stage,validate,plan,pendingIssue,readback,historicalRetry,backup,parseBackup,ATTEMPT_TTL,MAX_COMMANDS} from "../src/core-loop/transaction.mjs";
import {catalog,FIXTURES,assertPackage} from "../src/core-loop/content.mjs";
import {initial as old2,backup as backup2,parseBackup as parse2} from "../src/slice/transaction.mjs";
import {initial as old3,backup as backup3,parseBackup as parse3} from "../src/learn/transaction.mjs";
import {harness,T,DAY} from "./fixtures/core-harness.mjs";
test("actual guarded recall and WORLD: grade-neutral, rolling window, zero receipt, exact historical retry",()=>{
 for(const grade of ["again","good"]){const h=harness();h.start();h.prep();assert.equal(h.s.world.revision,0);assert.equal(h.s.events.length,0);h.commit(h.recall(grade));assert.equal(h.s.world.credits,1);assert.equal(h.s.world.ledger.length,1);assert.equal(h.s.world.journal.length,1);}
 const h=harness();h.start();h.prep();const a=h.recall("again");h.commit(a);
 const first=h.s.states[a.event.cardId];assert.equal(first.due,T+600000);assert.equal(h.s.audits[0].guardVersion,"recall-guard-v1");
 h.now=first.due;h.prep();const b=h.recall("good");h.commit(b);
 assert.equal(h.s.world.credits,1);assert.equal(h.s.world.journal.length,2);assert.equal(h.s.world.ledger.length,1);assert.equal(h.s.day.attempts,2);assert.equal(h.s.day.newCards,1);
 const unchanged=backup(h.s);assert.equal(h.commit(a,0).status,"duplicate");assert.throws(()=>h.commit({...a,id:h.id("cmd")},0),/recall-command-alias/);assert.equal(backup(h.s),unchanged);
 assert.throws(()=>h.commit({...a,id:h.id("cmd"),event:{...a.event,grade:"good"}},0),/recall-command-alias/);assert.throws(()=>h.commit({...a,event:{...a.event,grade:"good"}},0),/command-id-conflict/);assert.equal(backup(h.s),unchanged);
 const active=new Map(catalog);active.set(a.event.cardId,{...catalog.get(a.event.cardId),contentRevision:2});assert.equal(historicalRetry(h.s,a,h.now,active),true);
 h.now=h.s.states[a.event.cardId].due;assert.equal(h.next(),a.event.cardId);h.prep();h.commit(h.recall("again"));assert.equal(h.s.world.credits,2);assert.equal(h.s.world.journal.length,3);assert.equal(h.s.world.ledger.length,2);validate(h.s);
});
test("build, move, rotate, upgrade and expansion use authoritative WORLD and separate revisions",()=>{
 const h=harness();h.start();const build=()=>h.world({kind:"build",instanceId:h.id("bld"),typeId:"research",x:0,z:0,turn:0});
 assert.throws(()=>h.commit(build()),/insufficient-credits/);for(let i=0;i<10;i++)h.learn();
 assert.equal(h.s.world.credits,10);assert.equal(h.s.world.revision,10);assert.notEqual(h.s.revision,h.s.world.revision);assert.equal(h.next(),null);
 const before=backup(h.s),bad=h.world({kind:"build",instanceId:h.id("bld"),typeId:"research",x:3,z:1,turn:0});assert.throws(()=>h.commit(bad),/occupied/);assert.equal(backup(h.s),before);
 const wrong=build();wrong.expectedWorldRevision--;assert.throws(()=>h.commit(wrong),/world-revision-conflict/);
 const c=build(),aggregate=h.s.revision;h.commit(c);assert.equal(h.s.world.credits,0);assert.equal(h.s.world.buildings.length,7);assert.equal(h.commit(c,aggregate).status,"duplicate");assert.throws(()=>h.commit({...c,payload:{...c.payload,x:1}},aggregate),/command-id-conflict/);
 assert.throws(()=>h.commit(h.world({kind:"rotate",instanceId:c.payload.instanceId,turn:1})),/occupied/);
 assert.throws(()=>h.commit(h.world({kind:"move",instanceId:c.payload.instanceId,x:7,z:0})),/out-of-bounds/);
 const id=h.s.world.buildings.find(b=>b.typeId==="research"&&b.instanceId!==c.payload.instanceId).instanceId;
 h.commit(h.world({kind:"move",instanceId:id,x:3,z:3}));h.commit(h.world({kind:"rotate",instanceId:id,turn:1}));assert.equal(h.s.world.credits,0);
 assert.throws(()=>h.commit(h.world({kind:"upgrade",instanceId:id})),/insufficient/);
 h.end();h.now=Math.max(T+DAY,...Object.values(h.s.states).map(x=>x.due));h.start();for(let i=0;i<10;i++)h.learn();assert.equal(h.s.world.credits,10);h.commit(h.world({kind:"upgrade",instanceId:id}));assert.equal(h.s.world.buildings.find(b=>b.instanceId===id).level,2);assert.equal(h.s.world.credits,0);
 h.end();h.now=Math.max(h.now+DAY,...Object.values(h.s.states).map(x=>x.due));h.start();for(let i=0;i<7;i++)h.learn();h.commit(h.world({kind:"expand",width:9,depth:7}));assert.equal(h.s.world.width,9);assert.equal(h.s.world.credits,0);validate(h.s);
 assert.deepEqual(parseBackup(backup(h.s)),h.s);
});
test("guard: due first, midnight, TTL, rollback and stale CAS; no phantom reward",()=>{
 const h=harness();h.start();h.prep(undefined,false);assert.throws(()=>h.commit(h.recall("good")),/assisted/);h.commit(h.recall("again"));
 h.now=T+9*60000;h.prep();const old=h.recall();h.now=T+10*60000;assert.equal(pendingIssue(h.s,h.now),"attempt-priority-changed");assert.throws(()=>h.commit(old),/attempt-priority-changed/);h.doIt("cancel");h.prep();h.commit(h.recall("good"));
 h.prep();h.now+=ATTEMPT_TTL;assert.equal(pendingIssue(h.s,h.now),"attempt-expired");assert.throws(()=>h.commit(h.recall()),/attempt-expired/);h.doIt("cancel");
 h.now=T+DAY-1000;h.prep();h.now=T+DAY;assert.equal(pendingIssue(h.s,h.now),"attempt-day-changed");assert.throws(()=>h.commit(h.recall()),/attempt-day-changed/);h.doIt("cancel");h.prep();const c=h.recall();
 assert.throws(()=>h.commit(c,h.s.revision-1),/revision-conflict/);h.commit(c);assert.equal(h.s.day.attempts,1);assert.equal(h.s.world.journal.filter(j=>j.kind==="reward").length,h.s.events.length);
 h.now=T;assert.throws(()=>h.end(),/clock-rollback/);assert.equal(h.commit(c,0).status,"duplicate");validate(h.s);
});
test("100 daily /30 session cap enforced using real guard, daily new limit cannot reset",()=>{
 const h=harness();h.start();
 for(let i=0;i<10;i++)h.learn("again");assert.equal(h.s.day.newCards,10);assert.equal(h.next(),null);h.end();h.start();assert.equal(h.next(),null);h.now+=600000;
 for(let i=10;i<100;i++){if(h.s.session.attempts===30){assert.equal(h.next(),null);h.end();h.start();if(!h.next())h.now+=600000;}h.learn("again");if(!h.next()&&i<99&&h.s.session.attempts!==30)h.now+=600000;}
 assert.equal(h.s.day.attempts,100);h.end();h.start();assert.equal(h.next(),null);assert.equal(h.s.world.credits,10);assert.equal(h.s.world.journal.length,100);assert.equal(h.s.world.ledger.length,10);validate(h.s);
});
test("backup isolation, revision/content gate, corrupt projection and world mismatch",()=>{
 const h=harness();h.start();h.prep();const c=h.recall();
 assert.throws(()=>h.commit({...c,event:{...c.event,contentRevision:2}}),/stale/);h.commit(c);const s=h.s;
 const a=backup2(old2()),b=backup3(old3());assert.deepEqual(parse2(a),old2());assert.deepEqual(parse3(b),old3());assert.throws(()=>parseBackup(a),/backup-format/);assert.throws(()=>parseBackup(b),/backup-format/);
 assert.throws(()=>validate({...s,world:{...s.world,credits:999}}),/snapshot-mismatch/);assert.throws(()=>validate({...s,events:[]}),/projection/);assert.throws(()=>validate({...s,pin:{...s.pin,world:"bad"}}),/pin/);
 assert.throws(()=>validate({...s,world:initial().world}),/world-journal-mismatch/);
 assertPackage("synthetic-test");assert.throws(()=>assertPackage("release"),/HOLD/);assert.throws(()=>assertPackage("synthetic-test",[{...FIXTURES[0],status:"HOLD"},...FIXTURES.slice(1)]),/unapproved/);
 assert.equal(readback(s,c,h.now).status,"duplicate");assert.equal(readback(s,h.make("end"),h.now),null);
});
// Independent test fixture extends a validated mixed history with known legal free move pairs.
// Generates a long snapshot without calling stage for every entry (not a production import path).
function longFixture(n){
 const h=harness();h.start();for(let i=0;i<10;i++)h.learn();h.end();
 const s=structuredClone(h.s),b=s.world.buildings.find(b=>b.typeId==="research");
 for(let i=0;i<n;i++){
  const commandId="cmd_"+(1000000+i).toString(16).padStart(16,"0");
  const payload={commandId,kind:"move",instanceId:b.instanceId,x:3,z:i%2?4:3};
  s.commands.push({command:{id:commandId,kind:"world",expectedWorldRevision:s.world.revision,payload},acceptedAtMs:T+i+1});s.world.journal.push({kind:"command",payload});s.world.revision++;s.revision++;b.z=payload.z;s.lastCommandAtMs=T+i+1;
 }
 return s;
}
test("long-history measurement 1k/5k/10k WORLD entries; replay is not nested",{timeout:60000},()=>{
 for(const n of [1000,5000,10000]){
  const s=longFixture(n),id="cmd_0000000000ffffff",b=s.world.buildings.find(b=>b.typeId==="research"),c={id,kind:"world",expectedWorldRevision:s.world.revision,payload:{commandId:id,kind:"move",instanceId:b.instanceId,x:3,z:b.z===3?4:3}};validate(s);
  const v=[],w=[];for(let i=0;i<3;i++){let t=performance.now();validate(s);v.push(performance.now()-t);t=performance.now();const r=stage(s,c,s.revision,s.lastCommandAtMs);assert.equal(r.snapshot.revision,s.revision+1);w.push(performance.now()-t);}
  const med=a=>+a.sort((x,y)=>x-y)[1].toFixed(2);console.log("ARCH03_HISTORY "+JSON.stringify({worldMoves:n,worldEntries:s.world.revision,aggregateCommands:s.revision,validateMedianMs:med(v),stageMedianMs:med(w),jsonBytes:Buffer.byteLength(JSON.stringify(s))}));
 }
 assert.equal(MAX_COMMANDS,50000);
});
