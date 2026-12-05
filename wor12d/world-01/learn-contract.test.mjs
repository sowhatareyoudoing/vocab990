import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCatalog} from '../../.world-learn-pin/wor12d/core/domain.mjs';
import {stageRecall} from '../../.world-learn-pin/wor12d/learning/engine.mjs';
import {initial,stageReward,validateSnapshot} from './engine.mjs';
const card={lexemeId:'lex_0000000000000001',senseId:'sen_0000000000000001',cardId:'crd_0000000000000001',promptKind:'recognition',contentRevision:1};
const catalog=buildCatalog([card]);
const event=(n,occurredAtMs,grade='again')=>({eventId:'evt_'+n.toString(16).padStart(16,'0'),cardId:card.cardId,contentRevision:1,occurredAtMs,grade});
const accept=(e,previous=null,existingEvent=null,lastCommittedAtMs=null,active=catalog)=>stageRecall({catalog:active,event:e,previous,existingEvent,lastCommittedAtMs,nowMs:e.occurredAtMs});
test('actual LEARN accepted output, correction and retry after revision change',()=>{
 const a=accept(event(1,1000));assert.equal(a.status,'staged');assert.equal(a.rewardEvent.attemptKind,'new');assert.equal(a.rewardEvent.kind,'recall-accepted');
 const one=stageReward(initial(),a.rewardEvent,0);assert.equal(one.creditDelta,1);
 const b=accept(event(2,a.state.due,'good'),a.state,null,a.event.occurredAtMs);assert.equal(b.rewardEvent.attemptKind,'correction');const two=stageReward(one.next,b.rewardEvent,1);assert.equal(two.creditDelta,0);
 const changed=buildCatalog([{...card,contentRevision:2}]);const retry=accept(a.event,b.state,a.event,b.event.occurredAtMs,changed);assert.equal(retry.status,'duplicate');assert.equal(retry.rewardEvent,null);assert.equal(stageReward(two.next,a.rewardEvent,0).creditDelta,0);
 const c=accept(event(3,b.state.due,'again'),b.state,null,b.event.occurredAtMs);assert.equal(c.rewardEvent.attemptKind,'review');assert.equal(stageReward(two.next,c.rewardEvent,2).creditDelta,1);
 assert.throws(()=>accept(event(4,b.event.occurredAtMs+1,'good'),b.state,null,b.event.occurredAtMs),{message:'not-due'});
});
test('actual LEARN both first grades yield same reward; mock aggregate CAS failure and retry',()=>{
 for(const grade of ['again','good']){const x=accept(event(1,1000,grade));assert.equal(stageReward(initial(),x.rewardEvent,0).creditDelta,1);}
 let durable={revision:0,world:initial(),events:[],state:null};
 const e=event(1,1000);const stage=()=>{const old=durable.events.find(v=>v.eventId===e.eventId)??null;const l=accept(e,durable.state,old,durable.events.at(-1)?.occurredAtMs??null);if(l.status==='duplicate')return null;const w=stageReward(durable.world,l.rewardEvent,durable.world.revision);return {revision:durable.revision+1,world:w.next,events:[...durable.events,l.event],state:l.state};};
 const commit=(expected,next,fail=false)=>{if(expected!==durable.revision)throw Error('cas');if(fail)throw Error('fault');durable=JSON.parse(JSON.stringify(next));};
 const candidate=stage();assert.throws(()=>commit(0,candidate,true),{message:'fault'});assert.equal(durable.events.length,0);assert.equal(durable.world.credits,0);assert.equal(durable.state,null);commit(0,stage());assert.throws(()=>commit(0,candidate),{message:'cas'});assert.equal(stage(),null);assert.equal(durable.world.credits,1);assert.equal(durable.events.length,1);assert.equal(durable.state.reps,1);assert.deepEqual(validateSnapshot(durable.world),durable.world);
});
