// RESEARCH ONLY. Never import into active runtime. Caller is trusted LEARN guard coordinator.
import {isDeepStrictEqual} from 'node:util';
import {dayIndex,GUARD_VERSION} from '../../.world-learn-pin/wor12d/learning/commit-guard.mjs';
export const POLICIES=Object.freeze(['day-flat5-research-v1','day-cap3-research-v1']);
const ok=(p,m)=>{if(!p)throw Error(m)};
const id=v=>typeof v==='string'&&/^evt_[0-9a-f]{16}$/.test(v)&&v.length===20;
export function candidate(policy,offsetMinutes=540){
 ok(POLICIES.includes(policy),'policy');ok(Number.isInteger(offsetMinutes)&&Math.abs(offsetMinutes)<=840,'offset');
 const receipts=new Map(),days=new Map();let credits=0,last=null;
 function apply(result){
  ok(result&&result.status==='staged'&&result.rewardEvent&&result.audit,'trusted-staged-required');
  const p=result.rewardEvent,a=result.audit;
  ok(p.kind==='recall-accepted'&&p.version===1&&id(p.eventId)&&result.event?.eventId===p.eventId&&result.event.cardId===p.cardId&&result.event.grade===p.grade&&result.event.occurredAtMs===p.occurredAtMs&&result.event.contentRevision===p.contentRevision,'event-contract');
  ok(a.guardVersion===GUARD_VERSION&&a.offsetMinutes===offsetMinutes&&a.dayIndex===dayIndex(a.acceptedAtMs,offsetMinutes)&&a.dayIndex===dayIndex(p.occurredAtMs,offsetMinutes)&&a.acceptedAtMs>=p.occurredAtMs,'audit-contract');
  const payload={event:structuredClone(p),audit:structuredClone(a)},prior=receipts.get(p.eventId);
  if(prior){ok(isDeepStrictEqual(prior.payload,payload),'id-conflict');return {status:'duplicate',delta:0};}
  ok(last===null||a.acceptedAtMs>=last,'clock-rollback');
  const count=days.get(a.dayIndex)??0,delta=policy===POLICIES[0]?(count===0?5:0):(count<3?1:0);
  ok(Number.isSafeInteger(credits+delta)&&Number.isSafeInteger(count+1),'overflow');
  receipts.set(p.eventId,{payload,delta});days.set(a.dayIndex,count+1);credits+=delta;last=a.acceptedAtMs;
  return {status:'staged',delta};
 }
 return Object.freeze({apply,summary:()=>({policy,credits,receipts:receipts.size,activeDays:days.size}),snapshot:()=>structuredClone({policy,offsetMinutes,credits,last,receipts:[...receipts],days:[...days]})});
}
