// Inactive personal-clock candidate. Device-reported time is NEVER authenticated UTC.
export const POLICY=Object.freeze({id:"local-personal-clock-v1",toleranceMs:5000,autoGapMs:86400000,bracketMs:100});
export const MAX=8640000000000000,DAY=86400000;
export const valid=n=>Number.isSafeInteger(n)&&n>=0&&n<=MAX;
const token=x=>typeof x==="string"&&/^[a-zA-Z0-9_-]{1,128}$/.test(x);
export const freshClock=()=>({epoch:null,last:null,high:null,latch:null,lost:false,domains:[]});
export function sample(x){
 if(!x||!token(x.domain)||typeof x.continuous!=="boolean"||!valid(x.wall)||!valid(x.before)||!valid(x.after)||x.after<x.before||x.after-x.before>POLICY.bracketMs)return null;
 return {domain:x.domain,continuous:x.continuous,wall:x.wall,before:x.before,after:x.after};
}
const hold=(clock,reason)=>({status:"hold",reason,clock,utcVerified:false});
function fault(c,reason,x){
 const high=x&&c.epoch?.domain===x.domain?Math.max(c.high??0,x.after):c.high;
 return hold({...c,high,latch:c.latch??reason},reason);
}
const add=(a,b)=>valid(a+b)?a+b:null;
function ready(c,x,local,wallLocal,source,gap=null){
 const width=x.after-x.before,lo=Math.min(local,wallLocal)-width,hi=Math.max(local,wallLocal)+width;
 if(!valid(lo)||!valid(hi))return fault(c,"range-overflow",x);
 return {status:"ready",clock:{...c,last:{domain:x.domain,wall:x.wall,tick:x.after,local,lowerLocalMs:lo,upperLocalMs:hi,source,gapMs:gap},high:x.after,lost:false},localMs:local,lowerLocalMs:lo,upperLocalMs:hi,source,gapMs:gap,utcVerified:false};
}
function open(c,x,confirm){
 // An observed new execution domain retires the previous domain even if the new gap is refused.
 if(c.epoch&&(!x||!x.continuous||x.domain!==c.epoch.domain))c={...c,lost:true};
 if(c.latch)return hold(c,"latched-"+c.latch);
 if(!x||!x.continuous)return hold(c,"new-domain-sample");
 if(c.domains.includes(x.domain))return hold(c,"domain-reuse");
 const gap=c.last?x.wall-c.last.wall:null;
 if(gap!==null&&gap<0)return hold(c,"restart-backward");
 if((gap===null||gap>POLICY.autoGapMs)&&!confirm)return hold(c,gap===null?"opt-in-required":"long-gap-confirmation");
 const local=gap===null?x.wall:add(c.last.local,gap);
 if(local===null)return hold(c,"range-overflow");
 const source=gap===null?"device-wall-initial":gap>POLICY.autoGapMs?"learner-declared-gap":"device-reported-gap";
 const n={...c,epoch:{domain:x.domain,wall0:x.wall,tick0:x.after,local0:local,source,gapMs:gap},domains:[...c.domains,x.domain],high:x.after,lost:false};
 return ready(n,x,local,local,source,gap);
}
function observe(c,x,recheck){
 if(!c.epoch)return hold(c,"no-domain");
 if(c.latch&&!recheck){
  const same=x&&x.domain===c.epoch.domain&&x.continuous;
  const high=same?Math.max(c.high,x.after):c.high;
  return hold({...c,high,lost:c.lost||!same||(same&&x.before<c.high)},"latched-"+c.latch);
 }
 if(!x)return fault({...c,lost:true},"invalid-sample",x);
 if(c.lost||x.domain!==c.epoch.domain||!x.continuous)return hold({...c,lost:true},"continuity-lost");
 if(x.before<c.high)return fault({...c,lost:true},"monotonic-regression",x);
 const delta=x.after-c.epoch.tick0,local=add(c.epoch.local0,delta),wallLocal=add(c.epoch.local0,x.wall-c.epoch.wall0);
 if(local===null||wallLocal===null)return fault(c,"range-overflow",x);
 const cumulative=Math.abs(x.wall-c.epoch.wall0-delta);
 const inter=Math.abs(x.wall-c.last.wall-(x.after-c.last.tick));
 if(x.wall<c.last.wall-POLICY.toleranceMs||cumulative>POLICY.toleranceMs||inter>POLICY.toleranceMs)return fault(c,"wall-discontinuity",x);
 return ready({...c,latch:null},x,local,wallLocal,recheck?"explicit-same-domain-recheck":"device-wall+process-monotonic");
}
// Previous state must be replay-validated by the owner. No wall/monotonic APIs are called here.
// confirm is an explicit declaration bound to the exact sample and record sequence by the adapter.
export function stepClock(c,action){
 if(action.kind==="open")return open(c,sample(action.sample),action.confirm===true);
 if(action.kind==="observe")return observe(c,sample(action.sample),false);
 if(action.kind==="recheck"){
  if(action.confirm!==true||!c.latch)return hold(c,"recheck-not-authorized");
  return observe(c,sample(action.sample),true);
 }
 throw Error("clock-action");
}
// Conservative comparison of local estimates, NOT an uncertainty interval for actual UTC.
const crosses=(lo,hi,t)=>lo<t&&t<=hi;
const day=t=>Math.floor((t+540*60000)/DAY);
export function localBoundary(s,p,replayedRewardTimes){
 if(p.status!=="ready")return p.reason;
 const lo=p.lowerLocalMs,hi=p.upperLocalMs;
 if(s.lastCommandAtMs!==null&&lo<s.lastCommandAtMs)return "durable-floor";
 if(day(lo)!==day(hi))return "day-boundary";
 for(const x of Object.values(s.states)){
  if(lo<x.last||crosses(lo,hi,x.last+1))return "recall-order-boundary";
  if(crosses(lo,hi,x.due))return "due-boundary";
  if(Math.floor((lo-x.last)/DAY)!==Math.floor((hi-x.last)/DAY))return "fsrs-day-boundary";
 }
 if(s.session&&lo<s.session.startedAtMs)return "session-clock";
 if(s.pending&&(lo<s.pending.preparedAtMs||crosses(lo,hi,s.pending.preparedAtMs+300000)))return "attempt-ttl-boundary";
 let last=replayedRewardTimes;
 if(!last){
  last=new Map();
  const paid=new Set(s.world.ledger.filter(x=>x.kind==="reward").map(x=>x.sourceId));
  for(const j of s.world.journal)if(j.kind==="reward"&&paid.has(j.payload.eventId))last.set(j.payload.cardId,j.payload.occurredAtMs);
 }
 for(const t of last.values())if(lo<t||crosses(lo,hi,t+DAY))return "reward-window-boundary";
 return null;
}
