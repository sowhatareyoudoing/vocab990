import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCatalog} from '../core/domain.mjs';
import {W,R,step,interval,schedule,DAY} from './fsrs6.mjs';
import {POLICY,review,stageRecall,planSession,estimatedRetention} from './engine.mjs';
import oracleModule from './reference/fsrs6-oracle.cjs';
const {FSRS6Algorithm,FSRS6_DEFAULT_WEIGHTS,FSRS6_MODEL_BOUNDS}=oracleModule;
const oracle=new FSRS6Algorithm([...FSRS6_DEFAULT_WEIGHTS],true,FSRS6_MODEL_BOUNDS);
const id=(p,n)=>p+'_'+n.toString(16).padStart(16,'0');
const t=Date.UTC(2026,0,1), a=id('crd',1),b=id('crd',2),c=id('crd',3);
const card=(n,kind='recognition',sense=1,rev=1)=>({lexemeId:id('lex',sense),senseId:id('sen',sense),cardId:id('crd',n),promptKind:kind,contentRevision:rev});
const catalog=buildCatalog([card(1),card(2,'production'),card(3,'recognition',2)]);
const event=(n,cardId=a,grade='good',at=t,contentRevision=1)=>({eventId:id('evt',n),cardId,contentRevision,occurredAtMs:at,grade});
const stage=(e,extra={})=>stageRecall({catalog,event:e,previous:null,nowMs:e.occurredAtMs,...extra});
test('pinned FSRS6 oracle: grid, curves, intervals and seeded histories',()=>{
  assert.deepEqual(W,FSRS6_DEFAULT_WEIGHTS);
  let states=0,curves=0,intervals=0,maxError=0;
  const eq=(x,y)=>{maxError=Math.max(maxError,Math.abs(x-y));assert.ok(Math.abs(x-y)<=1e-7)};
  const compare=(p,g,d)=>{const x=step(p,g,d),y=oracle.next_state(p?{difficulty:p.D,stability:p.S}:null,d,g);eq(x.D,y.difficulty);eq(x.S,y.stability);states++;return x};
  for(let g=1;g<=4;g++)compare(null,g,0);
  for(const D of [1,3,5,7,10])for(const S of [.001,.01,.212,1,2,10,60,365,36500])for(const d of [0,1,2,7,30,365,3650])for(let g=1;g<=4;g++)compare({D,S},g,d);
  for(const S of [.001,.01,.212,1,2,10,60,365,36500]){
    for(const d of [0,1,2,7,30,365,3650]){eq(R(S,d),oracle.forgetting_curve(d,S));curves++}
    for(const r of [.8,.85,.9,.93,.95,.97,1]){assert.equal(interval(S,r),oracle.next_interval(S,r));intervals++}
  }
  let seed=42;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  for(let i=0;i<100;i++){let p=null;for(let j=0;j<30;j++)p=compare(p,1+Math.floor(rnd()*4),j===0?0:Math.floor(rnd()*120))}
  assert.deepEqual([states,curves,intervals],[4264,63,63]);console.log({states,curves,intervals,maxError});
});
test('historical lapse regression',()=>assert.equal(step({D:1,S:.01},1,2).S,.00951728));
test('separate directions; no phantom memory; immutable accepted event',()=>{
  const e=event(1);const x=stage(e);const y=stage(event(2,b,'again'));
  assert.equal(x.state.cardId,a);assert.equal(y.state.cardId,b);assert.notEqual(x.state.S,y.state.S);
  assert.equal(estimatedRetention(null,t),null);assert.equal(estimatedRetention(x.state,t),1);
  assert.equal(x.rewardEvent.promptKind,'recognition');assert.equal(y.rewardEvent.promptKind,'production');
  assert.ok(Object.isFrozen(x.event)&&Object.isFrozen(x.state)&&Object.isFrozen(x.rewardEvent));
  e.grade='again';assert.equal(x.event.grade,'good');
});
test('binary schedule and correction delay',()=>{
  const x=stage(event(1,a,'again'));assert.equal(x.state.due,t+600000);
  assert.throws(()=>review(x.state,event(2,a,'good',t+599999)),/not-due/);
  const y=stage(event(2,a,'good',x.state.due),{previous:x.state,lastCommittedAtMs:t});
  assert.equal(y.rewardEvent.attemptKind,'correction');assert.equal(y.state.reps,2);assert.equal(y.state.agains,1);
  assert.ok(y.state.due>=x.state.due+DAY);assert.equal(y.state.S,schedule(x.state,3,x.state.due,.9).S);
});
test('duplicate/conflicting ID and historical retry after revision change',()=>{
  const e=event(1),x=stage(e);
  const duplicate=stage(e,{existingEvent:x.event});assert.equal(duplicate.status,'duplicate');assert.equal(duplicate.rewardEvent,null);
  assert.throws(()=>stage(event(1,b),{existingEvent:x.event}),/conflict|unknown/);
  const updated=buildCatalog([card(1,'recognition',1,2)]);
  assert.equal(stage(e,{catalog:updated,existingEvent:x.event}).status,'duplicate');
  assert.throws(()=>stage(e,{catalog:updated}),/stale/);
  assert.throws(()=>stage(event(2,a,'good',x.state.due,2),{catalog:updated,previous:x.state,lastCommittedAtMs:t}),/revision/);
});
test('time/order/shape failures do not mutate projection',()=>{
  const x=stage(event(1));const original=JSON.stringify(x.state);
  for(const e of [event(2,a,'good',t-1),event(2,a,'good',t),event(2,a,'good',NaN),event(2,a,'good',-1),event(2,a,'easy',t),event(2,a,'good',t+1,0),{...event(2),extra:true}])assert.throws(()=>stage(e,{previous:x.state,lastCommittedAtMs:t,nowMs:t+DAY}));
  assert.throws(()=>stage(event(2,b,'good',t-1),{lastCommittedAtMs:t,nowMs:t}),/global/);
  assert.throws(()=>stage(event(2,b,'good',t+1),{nowMs:t}),/future/);
  assert.throws(()=>stage(event(2,b,'good',t),{previous:x.state,lastCommittedAtMs:t}),/card/);
  assert.throws(()=>stage(event(2,a,'good',8640000000000000),{}),/time/);
  assert.equal(JSON.stringify(x.state),original);
});
test('due-first deterministic and bounded, no new while backlog remains',()=>{
  const x=stage(event(1,a,'again')).state,y=stage(event(2,b,'again')).state,nowMs=t+600000;
  const states=new Map([[b,y],[a,x]]);
  assert.deepEqual(planSession({catalog,states,nowMs,sessionLimit:1}).reviewCardIds,[a]);
  assert.deepEqual(planSession({catalog,states,nowMs,sessionLimit:1}).newCardIds,[]);
  const p=planSession({catalog,states,nowMs,sessionLimit:3});assert.deepEqual(p.reviewCardIds,[a,b]);assert.deepEqual(p.newCardIds,[c]);
  assert.deepEqual(planSession({catalog,states,nowMs,attemptsToday:100}).reviewCardIds,[]);
  assert.deepEqual(planSession({catalog,states,nowMs,newToday:10,attemptsToday:10}).newCardIds,[]);
  assert.deepEqual(planSession({catalog,states,nowMs:t}).reviewCardIds,[]);
  assert.throws(()=>planSession({catalog:buildCatalog([card(1,'recognition',1,2)]),states:new Map([[a,x]]),nowMs}),/mismatch/);
});
test('120000 binary transitions; independent oracle and deterministic replay',()=>{
  let n=0, maxError=0;
  for(let i=0;i<400;i++){
    let p=null,q=null,at=t+i,ref=null;
    for(let j=0;j<300;j++){
      const grade=(i+j*7)%11===0?'again':'good',g=grade==='again'?1:3;
      const elapsed=p?Math.floor((at-p.last)/DAY):0;
      ref=oracle.next_state(ref,elapsed,g);
      const e=event(++n,a,grade,at);
      p=review(p,e);q=review(q,e);assert.deepEqual(p,q);
      maxError=Math.max(maxError,Math.abs(p.D-ref.difficulty),Math.abs(p.S-ref.stability));
      assert.ok(Math.abs(p.D-ref.difficulty)<=1e-7&&Math.abs(p.S-ref.stability)<=1e-7);
      at=p.due;
    }
  }
  assert.equal(n,120000);console.log({transitions:n,maxError});
});
