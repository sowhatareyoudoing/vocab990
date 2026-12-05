import test from 'node:test';
import assert from 'node:assert/strict';
import {candidate,POLICIES} from './candidate.mjs';
import {run} from './simulation.mjs';
import {buildCatalog} from '../../.world-learn-pin/wor12d/core/domain.mjs';
import {stageBudgetedRecall,dayIndex,planGuarded} from '../../.world-learn-pin/wor12d/learning/commit-guard.mjs';
const DAY=86400000,offsetMinutes=540,T=DAY-offsetMinutes*60000;
function events(){
 const catalog=buildCatalog(Array.from({length:4},(_,i)=>{const s=(i+1).toString(16).padStart(16,'0');return {cardId:'crd_'+s,lexemeId:'lex_'+s,senseId:'sen_'+s,promptKind:'recognition',contentRevision:1}})),states=new Map();
 let day={index:dayIndex(T,offsetMinutes),attempts:0,newCards:0},session={id:'ses_0000000000000001',startedAtMs:T,attempts:0,closed:false},lastCommittedAtMs=null,lastAcceptedAtMs=null;
 return Array.from({length:4},(_,i)=>{const nowMs=T+i*60000,c={catalog,states,day,session,lastCommittedAtMs,lastAcceptedAtMs,nowMs,offsetMinutes,existingEvent:null};const cardId=planGuarded(c).newCardIds[0];const event={eventId:'evt_'+(i+1).toString(16).padStart(16,'0'),cardId,grade:i%2?'good':'again',contentRevision:1,occurredAtMs:nowMs};const a=stageBudgetedRecall({...c,event});states.set(cardId,a.state);({day,session,lastCommittedAtMs,lastAcceptedAtMs}=a);return a;});
}
test('actual guard accepted signals, flat and capped payout, duplicate zero and conflict',()=>{
 const es=events();for(const [i,p] of POLICIES.entries()){const c=candidate(p);const deltas=es.map(e=>c.apply(e).delta);assert.deepEqual(deltas,i===0?[5,0,0,0]:[1,1,1,0]);assert.equal(c.summary().receipts,4);const before=c.snapshot();for(const e of es)assert.deepEqual(c.apply(e),{status:'duplicate',delta:0});const changed=structuredClone(es[0]);changed.rewardEvent.grade='good';changed.event.grade='good';assert.throws(()=>c.apply(changed),/id-conflict/);assert.throws(()=>c.apply({status:'duplicate',rewardEvent:null}),/trusted-staged-required/);assert.deepEqual(c.snapshot(),before);}
});
test('audit day/offset mismatch, no exposure grant, failed validation atomic',()=>{const c=candidate(POLICIES[0]),[e]=events();const before=c.snapshot();for(const v of [null,{kind:'exposure'},{...e,audit:{...e.audit,offsetMinutes:0}},{...e,audit:{...e.audit,dayIndex:e.audit.dayIndex+1}}])assert.throws(()=>c.apply(v));assert.deepEqual(c.snapshot(),before);});
test('matched daily single opportunity: grades do not directly change alternative payout',()=>{const a=run({days:30,slots:1,mode:'again'}),b=run({days:30,slots:1,mode:'good'});assert.equal(a.opportunities,b.opportunities);assert.equal(a.attempts,b.attempts);assert.equal(a.flat5,b.flat5);assert.equal(a.cap3,b.cap3);});
test('matched opportunities, actual due/budget guard and no gate, flat paid only active days',()=>{for(const mode of ['again','good','mixed']){const a=run({days:30,slots:10,mode,cards:20});assert.equal(a.attempts+a.emptySlots,a.opportunities);assert.equal(a.flat5,a.activeDays*5);assert.ok(a.cap3<=a.activeDays*3);assert.ok(a.cap3<=a.attempts);assert.ok(a.newCards<=20);}});
