'use strict';
// Experimental age-aware audit service and conditional capacity forecast.
// Deadlines are obligations, NOT guarantees; insufficient capacity is reported.
const {DAY,assert}=require('./model-v2.cjs');
const capacity=require('./capacity-v4.cjs');
const AUDIT_LAG=7;
function auditService({cap,reviewSeconds,pending,daysLeft,dueCount=0,lateCount=0}){
 assert(Number.isFinite(cap)&&cap>=0&&Number.isFinite(reviewSeconds)&&reviewSeconds>0&&Number.isSafeInteger(pending)&&pending>=0&&Number.isSafeInteger(daysLeft)&&daysLeft>=1&&Number.isSafeInteger(dueCount)&&dueCount>=0&&dueCount<=pending&&Number.isSafeInteger(lateCount)&&lateCount>=0&&lateCount<=dueCount,'audit budget');
 // Use actual due demand; escalate lane when the delay threshold is breached.
 return Math.min(cap*(lateCount>0?.5:.25),Math.max(Math.ceil(pending/daysLeft),dueCount)*reviewSeconds*1.25);
}
function overdue(cards,now){
 let count=0,oldest=0,late=0,activeLate=0;
 for(const c of cards){
  if(c.due>now)continue;
  const age=(now-c.due)/DAY;
  if(c.known&&c.state===null){count++;oldest=Math.max(oldest,age);if(age>=AUDIT_LAG)late++}
  else if(c.state!==null&&age>=2)activeLate++;
 }
 return {count,oldest,late,activeLate};
}
function order(candidates){
 return candidates.slice().sort((a,b)=>{
  const lane=x=>x.isAudit?0:x.isNew?2:1;
  return lane(a)-lane(b)||a.c.due-b.c.due||a.c.id-b.c.id;
 });
}
// Reserve pending first diagnostics across days up to the seven-day lag threshold.
// Virtual due times live only in forecast; actual original due dates are immutable.
function forecast(cards,cfg,remainingAuditSeconds){
 assert(Number.isFinite(remainingAuditSeconds)&&remainingAuditSeconds>=0,'audit remaining');
 let load=capacity.ledger(cards.filter(c=>c.state!==null),cfg);
 const cold=cards.filter(c=>c.known&&c.state===null).sort((a,b)=>a.due-b.due||a.id-b.id);
 const daily=Array(cfg.horizon).fill(Math.floor(cfg.budgetSeconds*cfg.futureFraction*.25/(cfg.reviewSeconds*1.25)));
 daily[0]=Math.floor(remainingAuditSeconds/(cfg.reviewSeconds*1.25));
 const assigned=Array(cfg.horizon).fill(0);
 let unplaced=0,deadlineMiss=0;
 const end=Math.min(cfg.exam,cfg.dayStart+cfg.horizon*DAY);
 for(const c of cold){
  if(c.due>=end)continue;
  let day=Math.max(0,Math.floor((c.due-cfg.dayStart)/DAY));
  while(day<cfg.horizon&&daily[day]<=assigned[day])day++;
  const deadline=Math.min(c.due+AUDIT_LAG*DAY,cfg.exam);
  if(day>=cfg.horizon){unplaced++;if(deadline<=end)deadlineMiss++;continue}
  const at=Math.max(cfg.now,c.due,cfg.dayStart+day*DAY);
  if(at>=end){unplaced++;if(deadline<=end)deadlineMiss++;continue}
  if(at>=deadline)deadlineMiss++;
  assigned[day]++;
  load=capacity.add(load,capacity.project({...c,due:at},cfg));
 }
 return {load,deadlineMiss,unplaced,assigned};
}
function goalStatus({remainingNew,remainingAudit,daysLeft,nominalSeconds,attendance,newSeconds,reviewSeconds,newMax=40}){
 assert([remainingNew,remainingAudit,daysLeft,newMax].every(x=>Number.isSafeInteger(x)&&x>=0)&&Number.isFinite(nominalSeconds)&&nominalSeconds>=0&&Number.isFinite(attendance)&&attendance>=0&&attendance<=1&&Number.isFinite(newSeconds)&&newSeconds>=18&&Number.isFinite(reviewSeconds)&&reviewSeconds>=4,'goal inputs');
 const newDays=Math.max(0,daysLeft-1);
 // Optimistic hard upper bound from action-cost floors, full attendance and maximum nominal time.
 // Audit first attempts are charged; subsequent reviews are ignored, so feasibility is NOT established.
 const upper=Math.min(remainingNew,newDays*newMax,Math.max(0,Math.floor((daysLeft*nominalSeconds-remainingAudit*4)/18)),Math.floor(newDays*nominalSeconds/18));
 const estimatedSeconds=daysLeft*nominalSeconds*attendance*.9;
 const estimatedUpper=Math.min(remainingNew,newDays*newMax,Math.max(0,Math.floor((estimatedSeconds-remainingAudit*reviewSeconds)/newSeconds)));
 const minSeconds=remainingNew*18+remainingAudit*4;
 const impossible=upper<remainingNew||minSeconds>daysLeft*nominalSeconds;
 return {optimisticNewUpper:upper,estimatedFirstPassUpper:estimatedUpper,firstPassMinSeconds:minSeconds,provablyInsufficient:impossible,estimatedShortfall:estimatedUpper<remainingNew||remainingNew*newSeconds+remainingAudit*reviewSeconds>estimatedSeconds,
 status:impossible?'insufficient-even-without-reviews':estimatedUpper<remainingNew||remainingNew*newSeconds+remainingAudit*reviewSeconds>estimatedSeconds?'estimated-first-pass-shortfall':'not-established'};
}
module.exports={AUDIT_LAG,auditService,overdue,order,forecast,goalStatus};
