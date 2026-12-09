// Versioned, inactive recovery rule; all times remain learner/device reported.
import {POLICY,sample,valid,localBoundary} from "../alpha05-local-clock-01/clock.mjs";
export const RECOVERY="local-recovery-v1",STABLE_MS=10000;
const hold=(clock,reason)=>({status:"hold",clock,reason,utcVerified:false});
const abs=Math.abs;
// Find the first fault of the currently latched episode. A known forward jump
// cannot be accepted just by confirming the still-advanced wall value.
function faultEvidence(r){
 let i=r.journal.length-1;
 while(i>=0&&r.journal[i].clockEvidence.latch!==null)i--;
 const row=r.journal[i+1];
 if(row?.reason!=="wall-discontinuity")return null;
 const e=row.clockEvidence.epoch,last=row.clockEvidence.last;
 if(!e||!last)return null;
 const a=row.action;
 const inputs=a.kind==="admit"?[a.capture,a.commit]:[a.sample];
 for(const x of inputs){
  if(!x||x.domain!==e.domain||!x.continuous||x.after<last.tick)continue;
  const expected=e.wall0+(x.after-e.tick0),delta=x.wall-expected;
  const inter=x.wall-last.wall-(x.after-last.tick);
  if(abs(delta)>POLICY.toleranceMs||abs(inter)>POLICY.toleranceMs||x.wall<last.wall-POLICY.toleranceMs)
   return {wall:x.wall,tick:x.after,direction:delta>POLICY.toleranceMs?"forward":delta< -POLICY.toleranceMs?"backward":null,seq:i+1};
 }
 return null;
}
export function proposeRecovery(r,a){
 const c=r.clock,stop=reason=>hold(c,reason);
 if(c.latch!=="wall-discontinuity"||!c.lost||!c.epoch||!c.last)return stop("recovery-ineligible");
 const fault=faultEvidence(r);if(!fault?.direction)return stop("fault-evidence-ambiguous");
 if(a.confirm!==true)return stop("recovery-confirmation-required");
 const x=sample(a.first),y=sample(a.second);
 if(!x||!y||!x.continuous||!y.continuous||x.domain!==y.domain||c.domains.includes(x.domain))return stop("recovery-domain");
 // Use a newly generated recovery domain, not a generation already observed
 // in any prior action (including refused opens or recovery attempts).
 if(r.journal.some(j=>[j.action.first,j.action.second,j.action.sample,j.action.capture,j.action.commit].some(s=>s?.domain===x.domain)))return stop("recovery-domain-reuse");
 const dt=y.after-x.after,dw=y.wall-x.wall;
 if(y.before<x.after||dt<STABLE_MS||dw<0||abs(dw-dt)>POLICY.toleranceMs)return stop("recovery-stability");
 const g0=x.wall-c.last.wall,g1=y.wall-c.last.wall;
 if(g0<0||g1<0)return stop("recovery-backward");
 if(g1>POLICY.autoGapMs)return stop("recovery-gap-limit");
 // The guard retains the old domain's high-water tick while a fault is latched.
 const knownElapsed=Math.max(fault.tick,c.high??fault.tick)-c.last.tick;
 if(g0+POLICY.toleranceMs<knownElapsed)return stop("recovery-known-elapsed");
 if(fault.direction==="forward"&&(x.wall>=fault.wall||y.wall>=fault.wall))return stop("recovery-forward-not-corrected");
 if(fault.direction==="backward"&&(x.wall<=fault.wall||y.wall<=fault.wall))return stop("recovery-backward-not-corrected");
 // Do not reset the local clock or adjust old timestamps. Apply exactly the
 // declared device gap from the last good observation; no min/max/clamping.
 const l0=c.last.local+g0,l1=l0+dt,w1=c.last.local+g1;
 const width=Math.max(x.after-x.before,y.after-y.before);
 const lo=Math.min(l1,w1)-width,hi=Math.max(l1,w1)+width;
 if(![l0,l1,w1,lo,hi].every(valid))return stop("recovery-range");
 const b=localBoundary(r.snapshot,{status:"ready",lowerLocalMs:lo,upperLocalMs:hi});
 if(b)return stop("recovery-"+b);
 const source="learner-declared-recovery-gap";
 const clock={...c,epoch:{domain:x.domain,wall0:x.wall,tick0:x.after,local0:l0,source,gapMs:g0},last:{domain:y.domain,wall:y.wall,tick:y.after,local:l1,lowerLocalMs:lo,upperLocalMs:hi,source,gapMs:g1},high:y.after,latch:null,lost:false,domains:[...c.domains,x.domain]};
 return {status:"ready",clock,utcVerified:false};
}
