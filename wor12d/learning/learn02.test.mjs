import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCatalog} from '../core/domain.mjs';
import {DAY} from './fsrs6.mjs';
import {estimatedRetention} from './engine.mjs';
import {stageBudgetedRecall,planGuarded,dayIndex} from './commit-guard.mjs';
import {stageContentRevision} from './revision.mjs';
import {matrix,simulate} from './simulation.mjs';
const id=(p,n)=>p+'_'+n.toString(16).padStart(16,'0');
const t=Date.UTC(2026,0,1),offsetMinutes=540;
const card=(i,rev=1)=>({lexemeId:id('lex',i),senseId:id('sen',i),cardId:id('crd',i),promptKind:'recognition',contentRevision:rev});
const cards=Array.from({length:120},(_,i)=>card(i+1));
const catalog=buildCatalog(cards);
const ev=(i,n,at=t,rev=1,grade='good')=>({eventId:id('evt',i),cardId:id('crd',n),contentRevision:rev,occurredAtMs:at,grade});
const context=(event,over={})=>({catalog,states:new Map(),event,existingEvent:null,lastCommittedAtMs:null,lastAcceptedAtMs:null,nowMs:event.occurredAtMs,offsetMinutes,day:{index:dayIndex(t,offsetMinutes),attempts:0,newCards:0},session:{id:id('ses',1),startedAtMs:t,attempts:0,closed:false},...over});
function commit(c,p){return {...c,states:new Map([...c.states,[p.event.cardId,p.state]]),day:p.day,session:p.session,lastCommittedAtMs:p.lastCommittedAtMs,lastAcceptedAtMs:p.lastAcceptedAtMs};}
test('guard stages FSRS and budget projection; due-first; no mutation',()=>{
 const c=context(ev(1,1)),p=stageBudgetedRecall(c);
 assert.equal(p.status,'staged');assert.equal(p.state.S,2.3065);assert.equal(p.day.attempts,1);assert.equal(p.day.newCards,1);assert.equal(p.session.attempts,1);assert.equal(p.rewardEvent.eventId,p.event.eventId);assert.equal(c.states.size,0);
 assert.equal(estimatedRetention(p.state,t),1);
 assert.throws(()=>stageBudgetedRecall(context(ev(2,2))),/not-next/);
 let n=commit(c,p);n={...n,event:ev(2,2,p.state.due),nowMs:p.state.due};
 assert.throws(()=>stageBudgetedRecall(n),/not-next/);
 assert.deepEqual(planGuarded(n).reviewCardIds,[p.event.cardId]);
});
test('10 fresh maximum and fixed-offset day rollover',()=>{
 let c=context(ev(1,1));
 for(let i=1;i<=10;i++){c={...c,event:ev(i,i,t+i),nowMs:t+i};c=commit(c,stageBudgetedRecall(c));}
 assert.equal(c.day.newCards,10);
 assert.throws(()=>stageBudgetedRecall({...c,event:ev(11,11,t+11),nowMs:t+11}),/daily-new-limit/);
 const at=t+DAY,p=stageBudgetedRecall({...c,event:ev(12,11,at),nowMs:at});
 assert.equal(p.day.newCards,1);assert.equal(p.day.attempts,1);assert.equal(p.session.attempts,11);
});
test('session/day caps, corrupt counters, rollback, stale-day, old revision retry',()=>{
 const c=context(ev(1,1)),p=stageBudgetedRecall(c),n=commit(c,p),next={...n,event:ev(2,2,t+1),nowMs:t+1};
 assert.throws(()=>stageBudgetedRecall({...next,session:{...n.session,attempts:30}}),/session-attempt-limit/);
 assert.throws(()=>stageBudgetedRecall({...next,day:{...n.day,attempts:100}}),/daily-attempt-limit/);
 assert.throws(()=>stageBudgetedRecall({...next,day:{...n.day,attempts:0}}),/invalid-day|journal/);
 assert.throws(()=>stageBudgetedRecall({...next,existingEvent:undefined}),/missing-verified/);
 assert.throws(()=>stageBudgetedRecall({...next,nowMs:t-1}),/clock-rollback/);
 assert.throws(()=>stageBudgetedRecall({...next,nowMs:t+DAY}),/event-session-day/);
 const duplicate=stageBudgetedRecall({...next,catalog:buildCatalog([card(1,2)]),event:p.event,existingEvent:p.event,session:null,day:null});
 assert.equal(duplicate.status,'duplicate');assert.equal(duplicate.rewardEvent,null);assert.equal(duplicate.state,null);
 assert.throws(()=>stageBudgetedRecall({...next,event:{...p.event,grade:'again'},existingEvent:p.event}),/conflict/);
});
test('correction counts as attempt; early review and explicit feedback payload rejected',()=>{
 const c=context(ev(1,1,t,1,'again')),p=stageBudgetedRecall(c),n=commit(c,p);
 assert.throws(()=>stageBudgetedRecall({...n,event:ev(2,1,t+599999),nowMs:t+599999}),/not-due/);
 const e=ev(2,1,t+600000),q=stageBudgetedRecall({...n,event:e,nowMs:e.occurredAtMs});
 assert.equal(q.day.attempts,2);assert.equal(q.day.newCards,1);assert.equal(q.rewardEvent.attemptKind,'correction');
 assert.throws(()=>stageBudgetedRecall({...n,event:{...ev(3,2,t+1),kind:'feedback'},nowMs:t+1}),/event-shape/);
});
test('revision rebind preserves memory; historical retry; stale revision rejected',()=>{
 const c=context(ev(1,1)),p=stageBudgetedRecall(c),n=commit(c,p);
 const before=card(1),after=card(1,2),decision={id:'synthetic-r1',kind:'compatible',before,after,beforeDigest:'a'.repeat(64),afterDigest:'b'.repeat(64)};
 const args={catalog,states:n.states,usedCardIds:new Set(cards.map(x=>x.cardId)),usedSenseIds:new Set(cards.map(x=>x.senseId)),decision,approval:{...decision,mode:'synthetic-test',lexicalEvidence:'test-only-04',integrationEvidence:'test-only-01'},nowMs:t+1};
 const r=stageContentRevision(args);
 assert.deepEqual(r.state,{...p.state,contentRevision:2});assert.deepEqual(r.archive.state,p.state);assert.equal(r.rewardEvent,null);
 assert.throws(()=>stageContentRevision({...args,approval:null}),/not-approved/);
 assert.throws(()=>stageContentRevision({...args,approval:{...args.approval,afterDigest:'c'.repeat(64)}}),/digest-unapproved/);
 assert.throws(()=>stageContentRevision({...args,decision:{...decision,kind:'hold'}}),/hold/);
 const updated=buildCatalog([after,...cards.slice(1)]),states=new Map([[after.cardId,r.state]]);
 assert.throws(()=>stageBudgetedRecall({...n,catalog:updated,states,event:ev(2,1,p.state.due,1),nowMs:p.state.due}),/stale/);
 assert.equal(stageBudgetedRecall({...n,catalog:updated,states,event:p.event,existingEvent:p.event,nowMs:t+1}).status,'duplicate');
 const q=stageBudgetedRecall({...n,catalog:updated,states,event:ev(3,1,p.state.due,2),nowMs:p.state.due});
 assert.equal(q.state.reps,2);assert.equal(q.state.contentRevision,2);
});
test('material change requires new ID; archive; no inherited memory',()=>{
 const p=stageBudgetedRecall(context(ev(1,1))),before=card(1);
 const usedCardIds=new Set(cards.map(x=>x.cardId)),usedSenseIds=new Set(cards.map(x=>x.senseId));
 const run=(kind,after)=>{const decision={id:'synthetic-replace',kind,before,after,beforeDigest:'a'.repeat(64),afterDigest:'b'.repeat(64)};return stageContentRevision({catalog,states:new Map([[before.cardId,p.state]]),usedCardIds,usedSenseIds,decision,approval:{...decision,mode:'synthetic-test',lexicalEvidence:'test-only',integrationEvidence:'test-only'},nowMs:t+1})};
 const after=card(121),x=run('meaning-changed',after);assert.equal(x.state,null);assert.deepEqual(x.archive.state,p.state);assert.equal(x.rewardEvent,null);
 assert.throws(()=>run('meaning-changed',{...after,senseId:before.senseId}),/sense-reuse/);
 assert.throws(()=>run('meaning-changed',{...after,cardId:before.cardId}),/card-reuse/);
 assert.equal(run('task-changed',{...before,cardId:after.cardId}).state,null);
});
test('deterministic proposals; discard does not advance counters',()=>{
 const c=context(ev(1,1)),p=stageBudgetedRecall(c);assert.deepEqual(stageBudgetedRecall(c),p);
 assert.equal(c.states.size,0);assert.equal(c.day.attempts,0);assert.ok(Object.isFrozen(p.audit)&&Object.isFrozen(p.day));
 const n=commit(c,p),q=stageBudgetedRecall({...n,event:ev(2,2,t+1),nowMs:t+1});
 assert.deepEqual(q,stageBudgetedRecall({...commit(c,stageBudgetedRecall(c)),event:ev(2,2,t+1),nowMs:t+1}));
});
test('54 deterministic synthetic workload scenarios; invariants',()=>{
 const m=matrix();assert.equal(m.length,54);
 for(const x of m){assert.equal(x.attempts,x.reviewAttempts+x.newCards);assert.ok(x.peakAttempts<=100&&x.newCards<=x.newLimit*x.activeDays&&x.newCards<=x.cardCount);assert.ok(x.meanEstimatedRetention>=0&&x.meanEstimatedRetention<=1&&x.latentProxyRecall>=0&&x.latentProxyRecall<=1);assert.equal(x.activeDays,x.days-x.pauseDays);console.log('LEARN02_SIM '+JSON.stringify(x));}
 assert.deepEqual(m[0],simulate({days:30,retention:.85,newLimit:5,pauseDays:0}));
});

test('actual 100 accumulated attempts, 30 per session, historical replay and duplicate no-op',()=>{
 let c=context(ev(1,1,t,1,'again')),n=0;const history=[];
 const record=(event)=>{const input={...c,event,nowMs:event.occurredAtMs};const p=stageBudgetedRecall(input);history.push({input,p});c=commit(input,p);n++;};
 for(let i=1;i<=10;i++)record(ev(n+1,i,t,1,'again'));
 for(let round=1;round<=9;round++){
   const at=t+round*600000;
   if(c.session.attempts===30){
     assert.throws(()=>stageBudgetedRecall({...c,event:ev(n+1,1,at,1,'again'),nowMs:at}),/session-attempt-limit/);
     c={...c,session:{id:id('ses',round+1),startedAtMs:at,attempts:0,closed:false}};
   }
   for(let i=1;i<=10;i++)record(ev(n+1,i,at,1,'again'));
 }
 assert.equal(n,100);assert.equal(c.day.attempts,100);assert.equal(c.day.newCards,10);assert.equal(c.session.attempts,10);
 const at=t+10*600000;
 assert.throws(()=>stageBudgetedRecall({...c,event:ev(101,1,at,1,'again'),nowMs:at}),/daily-attempt-limit/);
 const old=history[0].p.event;
 const dup=stageBudgetedRecall({...c,event:old,existingEvent:old,nowMs:at});
 assert.equal(dup.status,'duplicate');assert.equal(dup.rewardEvent,null);assert.equal(c.day.attempts,100);
 for(const {input,p} of history)assert.deepEqual(stageBudgetedRecall(input),p);
});
test('sensitivity proxy is explicitly versioned and reproducible',()=>{
 const o={days:30,retention:.9,newLimit:10,pauseDays:7,seed:99,proxy:'feedback-support'};
 const a=simulate(o);assert.deepEqual(a,simulate(o));assert.equal(a.version,'learn02-workload-v2-feedback-support');
 assert.ok(a.peakAttempts<=100&&a.newCards<=230);assert.notDeepEqual(a,simulate({...o,proxy:'stress'}));
});
