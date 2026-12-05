// Test-only interop against exact WORLD v2 checkout. No application/store changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {buildCatalog} from '../core/domain.mjs';
import {DAY} from './fsrs6.mjs';
import {stageBudgetedRecall,dayIndex} from './commit-guard.mjs';
import {stageContentRevision} from './revision.mjs';
import {initial,stageReward,validateSnapshot} from '../../.learn-world-pin/wor12d/world-01/engine.mjs';
const PIN='7cb9e9352de32ba88c3711d02f11cfcc8dbe72e2';
const t=Date.UTC(2026,0,1), id=(p,n)=>p+'_'+n.toString(16).padStart(16,'0');
const card={lexemeId:id('lex',1),senseId:id('sen',1),cardId:id('crd',1),promptKind:'recognition',contentRevision:1};
const catalog=buildCatalog([card]);
const event=(i,at=t,grade='again',rev=1)=>({eventId:id('evt',i),cardId:card.cardId,contentRevision:rev,occurredAtMs:at,grade});
function init(){return {revision:0,catalog,states:new Map(),events:[],world:initial(),day:{index:dayIndex(t,540),attempts:0,newCards:0},session:{id:id('ses',1),startedAtMs:t,attempts:0,closed:false},lastCommittedAtMs:null,lastAcceptedAtMs:null};}
function propose(s,e,now=e.occurredAtMs){
 const p=stageBudgetedRecall({...s,event:e,existingEvent:s.events.find(x=>x.eventId===e.eventId)??null,nowMs:now,offsetMinutes:540});
 if(p.status==='duplicate')return {status:'duplicate',p,next:s};
 const w=stageReward(s.world,p.rewardEvent,s.world.revision);
 assert.equal(w.status,'staged');
 return {status:'staged',p,w,next:{...s,revision:s.revision+1,states:new Map([...s.states,[e.cardId,p.state]]),events:[...s.events,p.event],world:w.next,day:p.day,session:p.session,lastCommittedAtMs:p.lastCommittedAtMs,lastAcceptedAtMs:p.lastAcceptedAtMs}};
}
test('exact WORLD source and full guard: grade neutral, correction zero payout, no raw event',()=>{
 assert.equal(execFileSync('git',['-C','.learn-world-pin','rev-parse','HEAD'],{encoding:'utf8'}).trim(),PIN);
 for(const grade of ['again','good']){
  const a=propose(init(),event(1,t,grade));
  assert.equal(a.w.creditDelta,1);assert.equal(a.next.day.attempts,1);
  assert.throws(()=>stageReward(initial(),a.p.event,0),/invalid-reward-event/);
 }
 const a=propose(init(),event(1)), b=propose(a.next,event(2,a.p.state.due,'good'));
 assert.equal(b.w.creditDelta,0);assert.equal(b.next.world.journal.length,2);
 assert.equal(b.next.world.ledger.length,1);assert.equal(b.next.day.newCards,1);
 const c=propose(b.next,event(3,b.p.state.due));
 assert.equal(c.w.creditDelta,1);assert.deepEqual(validateSnapshot(c.next.world),c.next.world);
 assert.throws(()=>propose(a.next,event(4,t+1)),/not-due/);
});
test('compatible revision archive does not earn; old event retry and rolling window preserved',()=>{
 const a=propose(init(),event(1));
 const after={...card,contentRevision:2},decision={id:'synthetic-interop-rev',kind:'compatible',before:card,after,beforeDigest:'a'.repeat(64),afterDigest:'b'.repeat(64)};
 const p=stageContentRevision({catalog,states:a.next.states,usedCardIds:new Set([card.cardId]),usedSenseIds:new Set([card.senseId]),decision,approval:{...decision,mode:'synthetic-test',lexicalEvidence:'synthetic',integrationEvidence:'synthetic'},nowMs:t+1});
 assert.equal(p.rewardEvent,null);assert.deepEqual(p.archive.state,a.p.state);
 const s={...a.next,catalog:buildCatalog([after]),states:new Map([[card.cardId,p.state]])};
 const dup=propose(s,a.p.event,t+1);assert.equal(dup.status,'duplicate');assert.equal(dup.p.rewardEvent,null);assert.equal(dup.next,s);
 assert.throws(()=>propose(s,event(2,a.p.state.due)),/stale/);
 const b=propose(s,event(2,a.p.state.due,'good',2));
 assert.equal(b.w.creditDelta,0);assert.equal(b.next.world.journal.length,2);assert.equal(b.next.world.credits,1);
});
test('mock aggregate CAS abort, retry and budget rejection do not alter world',()=>{
 let durable=init();const e=event(1);
 const commit=(expected,next,fail=false)=>{if(expected!==durable.revision)throw Error('cas');if(fail)throw Error('abort');durable=next;};
 const a=propose(durable,e);
 assert.throws(()=>commit(0,a.next,true),/abort/);assert.equal(durable.world.credits,0);assert.equal(durable.states.size,0);
 commit(0,propose(durable,e).next);assert.throws(()=>commit(0,a.next),/cas/);
 const old=durable,dup=propose(durable,e,t+1);assert.equal(dup.next,old);assert.equal(dup.p.rewardEvent,null);
 const capped={...durable,day:{...durable.day,attempts:100}};
 assert.throws(()=>propose(capped,event(2,a.p.state.due)),/daily-attempt-limit/);
 assert.equal(durable.world.credits,1);assert.equal(durable.world.journal.length,1);
});
