// TIME-01 v1: inactive pure reference. Trust/continuity evidence must come from a host adapter, never UI.
export const POLICY=Object.freeze({id:'time01-reference-v1',maxAgeMs:72*3600000,maxWidthMs:30000,ratePpm:50,tickErrorMs:2});
const DAY=86400000,OFFSET=540*60000,TTL=300000,MAX=8640000000000000;
const valid=x=>Number.isSafeInteger(x)&&x>=0&&x<=MAX;
const token=x=>typeof x==='string'&&x.length>0&&x.length<=128;
const ok=(p,m)=>{if(!p)throw Error(m);};
const hold=(reason,extra={})=>({status:'hold',reason,...extra});
const domainOk=x=>x&&token(x.domain)&&['process','verified-boot'].includes(x.scope)&&x.continuous===true&&valid(x.tickMs);
const sameDomain=(a,b)=>a.domain===b.domain&&a.scope===b.scope;
const rangeOk=(a,b)=>valid(a)&&valid(b)&&a<=b;
// The trusted adapter verifies origin, freshness, challenge consumption, latency bounds,
// uncertainty, and device continuity BEFORE constructing this sample. This is not a verifier.
export function anchorFromVerified(sample,reading,expectedChallenge){
 ok(domainOk(reading),'continuity-required');
 ok(sample&&token(sample.sourceId)&&token(expectedChallenge)&&sample.challengeId===expectedChallenge,'sample-challenge');
 ok(sameDomain(sample,reading)&&sample.receivedTickMs===reading.tickMs,'sample-domain');
 ok(rangeOk(sample.lowerUtcMs,sample.upperUtcMs)&&sample.upperUtcMs-sample.lowerUtcMs<=POLICY.maxWidthMs,'sample-interval');
 return Object.freeze({version:POLICY.id,sourceId:sample.sourceId,challengeId:sample.challengeId,domain:reading.domain,scope:reading.scope,tickMs:reading.tickMs,lowerUtcMs:sample.lowerUtcMs,upperUtcMs:sample.upperUtcMs});
}
// Given measured elapsed m, oscillator rate in [1-r,1+r], bound true elapsed
// with outward rounding. BigInt avoids unsafe products. Quantization allowance is a test assumption.
function elapsedBounds(m){
 const scale=1000000n,r=BigInt(POLICY.ratePpm),e=BigInt(POLICY.tickErrorMs),v=BigInt(m);
 const lo=(v>e?v-e:0n)*scale/(scale+r);
 const n=(v+e)*scale,d=scale-r,hi=(n+d-1n)/d;
 return [lo,hi];
}
export function project(anchor,reading,previousTickMs=null){
 if(!anchor)return hold('no-anchor');
 if(!domainOk(reading))return hold('continuity-unverified');
 if(anchor.version!==POLICY.id||!token(anchor.sourceId)||!token(anchor.challengeId)||!token(anchor.domain)||!['process','verified-boot'].includes(anchor.scope)||!valid(anchor.tickMs)||!rangeOk(anchor.lowerUtcMs,anchor.upperUtcMs)||anchor.upperUtcMs-anchor.lowerUtcMs>POLICY.maxWidthMs)return hold('anchor-invalid');
 if(!sameDomain(anchor,reading))return hold('continuity-lost');
 if(reading.tickMs<anchor.tickMs||previousTickMs!==null&&(!valid(previousTickMs)||reading.tickMs<previousTickMs))return hold('monotonic-regression');
 const age=reading.tickMs-anchor.tickMs;
 if(age>POLICY.maxAgeMs)return hold('anchor-expired');
 const [l,h]=elapsedBounds(age),lo=BigInt(anchor.lowerUtcMs)+l,hi=BigInt(anchor.upperUtcMs)+h;
 if(lo<0n||hi>BigInt(MAX))return hold('utc-overflow');
 const lowerUtcMs=Number(lo),upperUtcMs=Number(hi);
 if(upperUtcMs-lowerUtcMs>POLICY.maxWidthMs)return hold('uncertainty-limit');
 const wall=reading.wallUtcMs;
 const wallStatus=!valid(wall)?'invalid':wall<lowerUtcMs?'behind':wall>upperUtcMs?'ahead':'inside';
 return {status:'bounded',lowerUtcMs,upperUtcMs,ageMs:age,wallStatus,sourceId:anchor.sourceId,challengeId:anchor.challengeId,domain:anchor.domain,scope:anchor.scope};
}
const day=t=>Math.floor((t+OFFSET)/DAY);
const crosses=(lo,hi,t)=>lo<t&&t<=hi;
const paidTimes=s=>{
 const paid=new Set(s.world.ledger.filter(x=>x.kind==='reward').map(x=>x.sourceId)),out=new Map();
 for(const row of s.world.journal)if(row.kind==='reward'&&paid.has(row.payload.eventId))out.set(row.payload.cardId,row.payload.occurredAtMs);
 return out;
};
// s is the authoritative, already verified projection (not a caller/UI object).
// The interval test is conservative across ALL active cards; eligibility itself remains the existing engine.
// A lower bound is a candidate canonical UTC estimate, not proof of exact event time.
export function authorizeTime(anchor,reading,s,previousTickMs=null){
 const p=project(anchor,reading,previousTickMs);if(p.status!=='bounded')return p;
 if(!s||!Object.hasOwn(s,'lastCommandAtMs')||!(s.lastCommandAtMs===null||valid(s.lastCommandAtMs))||!Number.isSafeInteger(s.revision)||s.revision<0||!s.states||!s.world||!Array.isArray(s.world.ledger)||!Array.isArray(s.world.journal))return hold('projection-invalid');
 const lo=p.lowerUtcMs,hi=p.upperUtcMs,floor=s.lastCommandAtMs;
 const stop=reason=>hold(reason,{lowerUtcMs:lo,upperUtcMs:hi,wallStatus:p.wallStatus});
 if(floor!==null&&lo<floor)return stop('durable-floor');
 if(day(lo)!==day(hi))return stop('day-boundary');
 for(const x of Object.values(s.states)){
  if(!x||!valid(x.last)||!valid(x.due)||x.due<=x.last||x.last>=MAX)return stop('projection-invalid');
  if(lo<x.last||crosses(lo,hi,x.last+1))return stop('recall-order-boundary');
  if(crosses(lo,hi,x.due))return stop('due-boundary');
  if(Math.floor((lo-x.last)/DAY)!==Math.floor((hi-x.last)/DAY))return stop('fsrs-day-boundary');
 }
 if(s.session!==null&&s.session!==undefined){if(!valid(s.session.startedAtMs)||lo<s.session.startedAtMs)return stop('session-clock');}
 if(s.pending!==null&&s.pending!==undefined){
  const t=s.pending.preparedAtMs;if(!valid(t)||lo<t||!valid(t+TTL))return stop('pending-clock');
  if(crosses(lo,hi,t+TTL))return stop('attempt-ttl-boundary');
 }
 for(const t of paidTimes(s).values()){
  if(!valid(t)||lo<t||!valid(t+DAY))return stop('paid-clock');
  if(crosses(lo,hi,t+DAY))return stop('reward-window-boundary');
 }
 return {...p,status:'eligible-time',nowMs:lo,expectedRevision:s.revision};
}
// No historical repair, no persisted mutation, no reward, no authority/network client.
// Original exact committed retry belongs to existing store before new-command gate.
