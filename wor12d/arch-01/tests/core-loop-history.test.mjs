import test from "node:test";import assert from "node:assert/strict";import {performance} from "node:perf_hooks";
import {stageBudgetedRecall,planGuarded,dayIndex} from "../../learning/commit-guard.mjs";
import {stageReward} from "../../world-01/engine.mjs";
import {catalog} from "../src/core-loop/content.mjs";
import {initial,validate,stage,backup,parseBackup} from "../src/core-loop/transaction.mjs";
import {T,DAY} from "./fixtures/core-harness.mjs";
// Independent fixture uses pinned real guard+WORLD outputs. The aggregate validator
// checks every historical command; no trusted-import or fast-path exists at runtime.
function fixture(count){
 const s=structuredClone(initial());let seq=0,now=T;
 const id=p=>p+"_"+(++seq).toString(16).padStart(16,"0");
 const record=(kind,fields={})=>{const c={id:id("cmd"),kind,...fields};s.commands.push({command:c,acceptedAtMs:now});s.revision++;s.lastCommandAtMs=now;return c;};
 const start=()=>{const c=record("start");s.session={id:"ses_"+c.id.slice(4),startedAtMs:now,attempts:0,closed:false};};
 const stop=()=>{record("end");s.session=null;};
 const ctx=()=>({catalog,states:new Map(Object.entries(s.states)),lastCommittedAtMs:s.lastCommittedAtMs,lastAcceptedAtMs:s.lastAcceptedAtMs,nowMs:now,offsetMinutes:540,day:s.day||{index:dayIndex(now,540),attempts:0,newCards:0},session:s.session});
 start();
 for(let i=0;i<count;i++){
  if(s.session.attempts===30){stop();start();}
  if(s.day?.index===dayIndex(now,540)&&s.day.attempts===100){now=(dayIndex(now,540)+1)*DAY-32400000;stop();start();}
  let p=planGuarded(ctx()),cardId=p.reviewCardIds[0]??p.newCardIds[0];
  if(!cardId){now+=600000;p=planGuarded(ctx());cardId=p.reviewCardIds[0]??p.newCardIds[0];}
  assert.ok(cardId);
  if(!s.exposed.includes(cardId)){record("expose",{cardId});s.exposed.push(cardId);}
  const prep=record("prepare",{cardId,unaided:true});
  const event={eventId:id("evt"),cardId,contentRevision:1,occurredAtMs:now,grade:"again"};
  const l=stageBudgetedRecall({...ctx(),event,existingEvent:null});const w=stageReward(s.world,l.rewardEvent,s.world.revision);
  assert.equal(l.status,"staged");assert.equal(w.status,"staged");record("recall",{attemptId:prep.id,event});
  s.events.push(l.event);s.states[cardId]=l.state;s.audits.push(l.audit);s.day=l.day;s.session=l.session;s.lastCommittedAtMs=l.lastCommittedAtMs;s.lastAcceptedAtMs=l.lastAcceptedAtMs;s.world=w.next;
 }
 stop();return s;
}
test("long real learning history replay 1000 graded recalls with actual WORLD receipts",{timeout:90000},()=>{
 const s=fixture(1000);assert.equal(s.events.length,1000);assert.equal(s.world.journal.length,1000);
 const c={id:"cmd_ffffffffff000001",kind:"start"},v=[],w=[];
 for(let i=0;i<3;i++){let t=performance.now();validate(s);v.push(performance.now()-t);t=performance.now();const r=stage(s,c,s.revision,s.lastCommandAtMs);assert.equal(r.snapshot.revision,s.revision+1);w.push(performance.now()-t);}
 assert.deepEqual(parseBackup(backup(s)),s);
 const med=a=>+a.sort((a,b)=>a-b)[1].toFixed(2);
 console.log("ARCH03_RECALL_HISTORY "+JSON.stringify({recalls:1000,worldEntries:s.world.revision,aggregateCommands:s.revision,ledgerRows:s.world.ledger.length,validateMedianMs:med(v),stageMedianMs:med(w),jsonBytes:Buffer.byteLength(JSON.stringify(s))}));
});
