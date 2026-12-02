'use strict';
// Planning heuristics, not evidence-based universal thresholds.
const {assert,DAY}=require('./model-v2.cjs');
const {config,project,add,ledger,newLoad,check}=require('./capacity-v4.cjs');
const int=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
function targets({remainingNew,remainingAudit,daysLeft,budgetSeconds,reviewSeconds,newSeconds,newMax=40}){
 assert(int(remainingNew,0,10000)&&int(remainingAudit,0,10000)&&int(daysLeft,0,365)&&int(newMax,0,10000)&&Number.isFinite(budgetSeconds)&&budgetSeconds>=0&&Number.isFinite(reviewSeconds)&&reviewSeconds>0&&Number.isFinite(newSeconds)&&newSeconds>0,'targets');
 const days=Math.max(0,daysLeft-1);
 const newNeeded=days?Math.ceil(remainingNew/days):null;
 const auditNeeded=days?Math.ceil(remainingAudit/days):null;
 const newLimit=days?Math.min(remainingNew,newMax,newNeeded,Math.floor(budgetSeconds*.35/newSeconds)):0;
 const auditLimit=days?Math.min(remainingAudit,Math.max(0,auditNeeded),Math.floor(budgetSeconds*.20/reviewSeconds)):0;
 return {newNeeded,auditNeeded,newLimit,auditLimit,shortfall:remainingNew>0&&(newNeeded===null||newLimit<newNeeded)||remainingAudit>0&&(auditNeeded===null||auditLimit<auditNeeded)};
}
// Cold audits are obligations, not scheduled active-state reviews until actually attempted.
// Staging never modifies their original due date or counts as a completed review.
function stagedLedger(cards,cfg){return ledger(cards.filter(c=>c.state!==null),cfg)}
function proposal(load,cfg,remaining,at,kind){
 assert(kind==='new'||kind==='audit','kind');
 const cost=kind==='new'?cfg.newSeconds:cfg.reviewSeconds;
 const p=check(add(load,newLoad({...cfg,newSeconds:cost},at)),cfg,remaining);
 return p;
}
function orderCold(candidates,newLimit,auditLimit){
 assert(int(newLimit,0,10000)&&int(auditLimit,0,10000),'limits');
 const active=candidates.filter(x=>!x.isNew&&!x.isAudit).sort((a,b)=>a.c.due-b.c.due||a.c.id-b.c.id);
 const fresh=candidates.filter(x=>x.isNew).sort((a,b)=>a.c.id-b.c.id);
 const audit=candidates.filter(x=>x.isAudit).sort((a,b)=>a.c.due-b.c.due||a.c.id-b.c.id);
 // Interleave admission attempts by relative progress toward today's provisional targets.
 const out=active.slice();let n=0,k=0;
 // Keep more than quota candidates only in active reviews; each cold attempt may be denied.
 // Cold entries have identical model forecasts within kind, so a denial can skip that kind for this session.
 while(n<Math.min(newLimit,fresh.length)||k<Math.min(auditLimit,audit.length)){
  if(n<Math.min(newLimit,fresh.length)&&(k>=Math.min(auditLimit,audit.length)||n/Math.max(1,newLimit)<=k/Math.max(1,auditLimit)))out.push(fresh[n++]);
  else out.push(audit[k++]);
 }
 return out;
}
function evaluateGate(candidate,baseline){
 const finite=x=>Number.isFinite(x);
 for(const r of [candidate,baseline])assert(r&&['newCount','netGain','newExpected','backlog','overdueP95','auditPending'].every(k=>finite(r[k])),'gate input');
 const checks={newProgress:candidate.newCount>0,netGain:candidate.netGain>=baseline.netGain-Math.abs(baseline.netGain)*.02,newRetention:candidate.newExpected>=baseline.newExpected*.9,totalBacklog:candidate.backlog<=baseline.backlog,overdueTail:candidate.overdueP95<=baseline.overdueP95+1,auditPending:candidate.auditPending<=baseline.auditPending};
 return {pass:Object.values(checks).every(Boolean),checks};
}
module.exports={targets,stagedLedger,proposal,orderCold,evaluateGate};
