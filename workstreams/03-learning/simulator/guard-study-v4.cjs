'use strict';
// Synthetic policy experiment only. Common opportunities, cost generator and budget across arms.
const m6=require('./model-v2.cjs'),m7=require('./fsrs7-eval.cjs');
const capacity=require('./capacity-v4.cjs');
const balance=require('./balance-v4.cjs');
const guard=require('./guard-v4.cjs');
const {uniform}=require('./study-v2.cjs');
const {DAY,assert}=m6,VERSION='0.4.0-alpha.5',POLICIES=['fsrs6-due','reserve-only','age-guard','age-reserve'];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const predict6=(s,t)=>m6.R(s.S,Math.max(0,Math.floor(t)));
const step6=(s,g,t)=>m6.step(s,g,Math.max(0,Math.floor(t)));
function distribution(s,t,p){
 const q=s?predict6(s,t):p;
 return [[step6(s,3,t),q],[step6(s,1,t),1-q]];
}
function expect(dist,fn){return dist.reduce((v,[s,p])=>v+p*fn(s),0)}
// Conditional one-step and two-step counterfactual, NOT full global horizon optimization.
// Future follow-up is hypothetical and shared by both arms, not guaranteed admission.
function value(s,elapsed,horizon,{lookahead=false,cold='new'}={}){
 assert(Number.isFinite(elapsed)&&elapsed>=0&&Number.isFinite(horizon)&&horizon>=1,'time');
 const prior=cold==='known'?.7:.65; // explicit synthetic prior, not calibrated
 const noAction=dt=>s?predict6(s,elapsed+dt):cold==='known'?.7*Math.exp(-dt/30):0;
 const after=distribution(s,elapsed,prior);
 const single=expect(after,x=>predict6(x,horizon))-noAction(horizon);
 if(!lookahead||horizon<8)return single;
 const gap=7;
 const withNext=expect(after,x=>expect(distribution(x,gap,prior),y=>predict6(y,horizon-gap)));
 // Delayed-only arm gets the same possible future encounter; no access to truth model.
 const later=expect(distribution(s,elapsed+gap,s?prior:noAction(gap)),y=>predict6(y,horizon-gap));
 // For unintroduced cards, later initial exposure uses the same initial-recall prior.
 const laterNew=!s&&cold==='new'?expect(distribution(null,0,prior),y=>predict6(y,horizon-gap)):later;
 return .5*single+.5*(withNext-laterNew);
}
function simulate({policy='fsrs6-due',truth='power',seed=501,count=4000,days=120,budgetSeconds=3600,attendance=.9,knownFraction=.2,newMax=40,retention=.9}={}){
 assert(POLICIES.includes(policy)&&['power','mixture'].includes(truth),'policy/truth');
 for(const x of [seed,count,days,budgetSeconds,newMax])assert(Number.isSafeInteger(x)&&x>=0,'integer');
 assert(count>0&&count<=10000&&days>=2&&days<=365&&budgetSeconds<=14400&&attendance>=0&&attendance<=1&&knownFraction>=0&&knownFraction<=1&&retention>=.8&&retention<=.97,'limits');
 const start=Date.UTC(2026,0,1),exam=start+days*DAY,knownCount=Math.floor(count*knownFraction);
 const model7=false,utility=false,staged=false,balanced=false,age=policy==='age-guard'||policy==='age-reserve',reservation=policy==='reserve-only'||policy==='age-reserve',riskOrder=false;
 const cards=Array.from({length:count},(_,id)=>({id,known:id<knownCount,seen:id<knownCount,attempts:0,
  ability:.5+uniform(seed,id,0,0),strength:id<knownCount?15+30*uniform(seed,id,0,1):0,
  fast:id<knownCount?.6+uniform(seed,id,0,4):0,last:id<knownCount?start:null,
  due:id<knownCount?start+(7+id%14)*DAY:Infinity,state:null,firstPass:null,verified:false,dayAttempts:0}));
 let lateAudits=0,maxAuditDelay=0,lateAuditDays=0,maxPendingLate=0,forecastDeadlineMissDays=0,hardShortfallDays=0,estimatedShortfallDays=0,deniedAuditDays=0,shortfallDays=0,deniedNewDays=0,forecastChecks=0,postAdmissionOverloads=0,unsupportedHorizonFallbacks=0,spent=0,newCount=0,audits=0,verifiedCount=0,total=0,peak=0,missed=0,availableTotal=0,peakBacklog=0,reviewed=0,correct=0,logLoss=0,brier=0,predN=0;
 const bins=Array.from({length:10},()=>({n:0,p:0,y:0}));
 const daily=[],recent={new:[],review:[]};
 function probability(c,at){if(c.last===null)return 0;const t=Math.max(0,at-c.last)/DAY;
  return truth==='power'?1/(1+t/c.strength):.28*Math.exp(-t/c.fast)+.72/(1+t/c.strength)}
 const noStudyExpected=cards.reduce((sum,c)=>sum+probability(c,exam),0);
 function costEstimate(k){const a=recent[k];return (10*(k==='new'?27:10)+a.reduce((s,x)=>s+x,0))/(10+a.length)}
 function observeCost(k,x){recent[k].push(x);if(recent[k].length>60)recent[k].shift()}
 function backlog(at){return cards.filter(c=>c.due<=at).length}
 function assess(c,p,ok){const q=clamp(p,1e-6,1-1e-6),y=Number(ok);predN++;logLoss-=y*Math.log(q)+(1-y)*Math.log(1-q);brier+=(q-y)**2;const b=bins[Math.min(9,Math.floor(q*10))];b.n++;b.p+=q;b.y+=y}
 for(let day=0;day<days;day++){
  const now=start+day*DAY;for(const c of cards)c.dayAttempts=0;
  const attends=uniform(seed,10001,day,7)<attendance;
  const cap=attends?Math.floor(budgetSeconds*(.8+.2*uniform(seed,10001,day,8))):0;
  if(!attends)missed++;availableTotal+=cap;
  let used=0,added=0,auditedToday=0,auditSpent=0,deniedToday=false,deniedAudit=false,forecastMiss=false;
  const goal=guard.goalStatus({remainingNew:count-knownCount-newCount,remainingAudit:knownCount-audits,daysLeft:days-day,nominalSeconds:budgetSeconds,attendance,newSeconds:Math.max(18,costEstimate('new')),reviewSeconds:Math.max(4,costEstimate('review')),newMax});
  if(goal.provablyInsufficient)hardShortfallDays++;if(goal.estimatedShortfall)estimatedShortfallDays++;
  const initialDebt=guard.overdue(cards,now);
  const auditBudget=guard.auditService({cap,reviewSeconds:costEstimate('review'),pending:knownCount-audits,daysLeft:days-day,dueCount:initialDebt.count,lateCount:initialDebt.late});
  const target=balance.targets({remainingNew:count-knownCount-newCount,remainingAudit:knownCount-audits,daysLeft:days-day,budgetSeconds:cap,reviewSeconds:costEstimate('review'),newSeconds:costEstimate('new'),newMax});
  const newLimit=age?target.newLimit:newMax,auditLimit=staged?target.auditLimit:knownCount;
  for(let session=0;session<2;session++){
   const base=now+session*6*3600000,sessionCap=session===0?Math.floor(cap*.7):cap-used;
   let sessionSpent=0,forecast=null,cfg=null,auditLaneBlocked=false;
   let candidates=[];const horizon=(exam-base)/DAY,rankUtility=utility&&horizon>=1;
   if(utility&&!rankUtility)unsupportedHorizonFallbacks++;
   const coldNew=rankUtility?value(null,0,horizon,{lookahead:policy==='lookahead',cold:'new'}):null;
   for(const c of cards){
    const isNew=!c.seen,isAudit=c.known&&!c.state;
    if(isNew&&(session!==0||days-day<2||newLimit===0))continue;
    if(staged&&isAudit&&(session!==0||auditLimit===0))continue;
    if(!isNew&&c.due>base&&(!rankUtility||c.state===null||base-c.last<DAY||c.due>base+7*DAY))continue;
    const mandatory=!isNew&&c.due<=base&&(c.state===null||base-c.due>=7*DAY||base-c.last<DAY);
    const kind=isNew?'new':'review',cost=costEstimate(kind);
    let score=0;
    if(rankUtility&&!mandatory){
     const h=horizon,elapsed=c.last===null?0:Math.max(0,(base-c.last)/DAY);
     // Do not pretend the day-floor model forecasts intraday retrieval.
     if(isNew)score=coldNew/cost;
     else if(c.state&&elapsed>=1)score=value(c.state,elapsed,h,{lookahead:policy==='lookahead'})/cost;
     else if(c.due<=base)score=0;
     else continue;
     if(score<=0&&!isNew&&c.due>base)continue;
    }
    const risk=riskOrder&&!isNew?capacity.rankDue(c,base):null;
    candidates.push({c,isNew,isAudit,mandatory,score,risk});
   }
   candidates.sort((a,b)=>rankUtility?(Number(b.mandatory)-Number(a.mandatory)||(a.mandatory?a.c.due-b.c.due:0)||b.score-a.score||a.c.id-b.c.id):(Number(a.isNew)-Number(b.isNew)||(riskOrder&&!a.isNew&&!b.isNew?(Number(b.risk.urgent)-Number(a.risk.urgent)||(a.risk.urgent?a.c.due-b.c.due:b.risk.risk-a.risk.risk)):0)||a.c.due-b.c.due||a.c.id-b.c.id));
   if(staged){
    if(balanced)candidates=balance.orderCold(candidates,newLimit,auditLimit);
    else candidates.sort((a,b)=>Number(a.isNew)-Number(b.isNew)||Number(a.isAudit)-Number(b.isAudit)||a.c.due-b.c.due||a.c.id-b.c.id);
   }
   if(age)candidates=guard.order(candidates);
   for(const x of candidates){
    const c=x.c;if(x.isNew&&added>=newLimit)continue;
    if(age&&x.isAudit&&(auditLaneBlocked||auditSpent>=auditBudget))continue;
    if(staged&&x.isAudit&&auditedToday>=auditLimit)continue;
    const coldAdmission=reservation&&(x.isNew||staged&&x.isAudit);
    const at=base+sessionSpent*1000;
    if(age&&x.isNew){
     if(deniedToday)continue;
     const debt=guard.overdue(cards,at);
     if(debt.late>0||debt.activeLate>0){deniedToday=true;deniedNewDays++;continue}
    }
    if(coldAdmission){
     if(x.isNew?deniedToday:deniedAudit)continue;
     if(forecast===null){cfg=capacity.config({dayStart:now,now:at,exam,budgetSeconds,reviewSeconds:costEstimate('review'),newSeconds:costEstimate('new'),retention});
      if(age){const f=guard.forecast(cards,cfg,Math.max(0,auditBudget-auditSpent));forecast=f.load;if(f.deadlineMiss>0){forecastMiss=true;deniedToday=true;deniedNewDays++;continue}}
      else forecast=capacity.ledger(cards,cfg);
     }
     forecastChecks++;
     const proposal=staged?balance.proposal(forecast,cfg,cap-used,at,x.isNew?'new':'audit'):capacity.admit(forecast,cfg,cap-used,at);
     if(!proposal.ok){if(x.isNew){deniedToday=true;deniedNewDays++}else{deniedAudit=true;deniedAuditDays++}continue}
    }
    const pr=x.isNew?.65:probability(c,at);
    const ok=uniform(seed,c.id,c.attempts,2)<pr;
    const fatigue=1+.2*used/Math.max(1,cap);
    const duration=Math.ceil(((x.isNew?18:4)+Math.floor(uniform(seed,c.id,c.attempts,3)*(x.isNew?15:7))+(ok?0:5))*fatigue);
    // Actual generated duration enforces cap; failed fit consumes nothing, stop session rather than cherry-pick cheap outcomes.
    if(age&&x.isAudit&&auditSpent+duration>auditBudget){auditLaneBlocked=true;continue}
    if(sessionSpent+duration>sessionCap||used+duration>cap)break;
    const elapsed=c.last===null?0:Math.max(0,(at-c.last)/DAY);
    if(c.state!==null&&elapsed>=1){assess(c,model7?m7.recall(c.state,elapsed):predict6(c.state,elapsed),ok)}
    sessionSpent+=duration;used+=duration;spent+=duration;total++;observeCost(x.isNew?'new':'review',duration);
    if(x.isNew){newCount++;added++}else{reviewed++;correct+=Number(ok)}
    if(x.isAudit){audits++;auditedToday++;auditSpent+=duration;const delay=Math.max(0,(at-c.due)/DAY);maxAuditDelay=Math.max(maxAuditDelay,delay);if(delay>=guard.AUDIT_LAG)lateAudits++}
    // Independent true memory dynamics, with heterogeneous learning and fast/slow forgetting.
    c.strength=x.isNew?(ok?3:1)*c.ability:ok?Math.min(3650,c.strength*(1+(.5+1.5*(1-pr))*c.ability)):Math.max(.5,c.strength*.22);
    c.fast=ok?Math.min(10,Math.max(.05,c.fast*1.2+.2*c.ability)):Math.max(.025,c.fast*.5+.05);
    // Two correct unaided synthetic observations separated by >=24h since latest observation.
    if(!ok){c.firstPass=null;if(c.verified){c.verified=false;verifiedCount--}}
    else if(!c.verified){if(c.firstPass===null)c.firstPass=at;else if(elapsed>=1&&at-c.firstPass>=DAY){c.verified=true;verifiedCount++}}
    c.seen=true;c.attempts++;c.dayAttempts++;c.last=at;
    if(model7){c.state=m7.step(c.state,ok?3:1,elapsed);c.due=at+(ok?Math.max(DAY,Math.round(m7.interval(c.state,retention)*DAY)):600000)}
    else{c.state=step6(c.state,ok?3:1,elapsed);c.due=at+(ok?m6.interval(c.state.S,retention)*DAY:600000)}
    if(coldAdmission){forecast=capacity.add(forecast,capacity.project(c,{...cfg,now:at}));if(!capacity.check(forecast,cfg,cap-used).ok){postAdmissionOverloads++;if(!deniedToday){deniedToday=true;deniedNewDays++}if(staged&&!deniedAudit){deniedAudit=true;deniedAuditDays++}}}
    // Shared limit: at most two encounters/day, one per session; lapse due kept if unserved.
   }
  }
  const due=backlog(now+DAY-1);peak=Math.max(peak,used);peakBacklog=Math.max(peakBacklog,due);assert(used<=cap,'cap exceeded');
  const shortfall=(target.newNeeded===null?count-knownCount-newCount>0:added<target.newNeeded)||(target.auditNeeded===null?knownCount-audits>0:auditedToday<target.auditNeeded);
  if(shortfall)shortfallDays++;
  const debt=guard.overdue(cards,now+DAY-1);if(debt.late>0)lateAuditDays++;maxPendingLate=Math.max(maxPendingLate,debt.late);if(forecastMiss)forecastDeadlineMissDays++;
  daily.push({day:day+1,cap,used,added,backlog:due,deniedNew:deniedToday,audited:auditedToday,newNeeded:target.newNeeded,auditNeeded:target.auditNeeded,shortfall,auditSpent,auditBudget,latePending:debt.late,goal:goal.status});
 }
 const expected=cards.reduce((s,c)=>s+probability(c,exam),0),newExpected=cards.filter(c=>!c.known).reduce((s,c)=>s+probability(c,exam),0),knownExpected=expected-newExpected,netGain=expected-noStudyExpected;
 const finalDebt=guard.overdue(cards,exam);maxAuditDelay=Math.max(maxAuditDelay,finalDebt.oldest);
 const auditDeadlineBreaches=lateAudits+finalDebt.late;
 const auditPending=knownCount-audits,newRemaining=count-knownCount-newCount,newVerified=cards.filter(c=>!c.known&&c.verified).length;
 const overdue=cards.filter(c=>c.due<=exam),ages=overdue.map(c=>(exam-c.due)/DAY).sort((a,b)=>a-b);
 const cal=predN?bins.reduce((s,b)=>s+(b.n?b.n*Math.abs(b.p/b.n-b.y/b.n):0),0)/predN:null;
 return {version:VERSION,policy,truth,seed,count,days,budgetSeconds,attendance,availableSeconds:availableTotal,spentSeconds:spent,peakSeconds:peak,total,newCount,audits,verifiedCount,attemptedCoverage:(newCount+audits)/count,coverage:(knownCount+newCount)/count,recall:expected/count,expectedPerHour:spent?expected/(spent/3600):null,reviewAccuracy:reviewed?correct/reviewed:null,missed,deniedNewDays,deniedAuditDays,shortfallDays,hardShortfallDays,estimatedShortfallDays,lateAuditDays,maxPendingLate,auditDeadlineBreaches,maxAuditDelay,forecastDeadlineMissDays,auditPending,newRemaining,newVerified,newExpected,knownExpected,noStudyExpected,netGain,netGainPerHour:spent?netGain/(spent/3600):null,newExpectedPerHour:spent?newExpected/(spent/3600):null,forecastChecks,postAdmissionOverloads,unsupportedHorizonFallbacks,backlog:overdue.length,activeBacklog:overdue.filter(c=>c.state!==null).length,auditBacklog:overdue.filter(c=>c.state===null).length,peakBacklog,overdueP95:ages.length?ages[Math.ceil(.95*ages.length)-1]:0,predN,logLoss:predN?logLoss/predN:null,brier:predN?brier/predN:null,calibrationECE:cal,daily};
}
function benchmark({seeds=[501,502],budgets=[1800,3600],truths=['power','mixture'],days=120,count=4000,policies=POLICIES,attendance=.9}={}){
 const runs=[];
 for(const budgetSeconds of budgets)for(const truth of truths)for(const seed of seeds)for(const policy of policies){const {daily,...row}=simulate({policy,truth,seed,count,days,budgetSeconds,attendance});runs.push(row)}
 const groups=[];
 for(const budgetSeconds of budgets)for(const truth of truths)for(const policy of policies){
  const a=runs.filter(x=>x.budgetSeconds===budgetSeconds&&x.truth===truth&&x.policy===policy),mean=k=>a.reduce((s,x)=>s+x[k],0)/a.length;
  groups.push({budgetSeconds,truth,policy,n:a.length,recall:mean('recall'),coverage:mean('coverage'),verified:mean('verifiedCount')/count,backlog:mean('backlog'),overdueP95:mean('overdueP95'),newCount:mean('newCount'),newExpected:mean('newExpected'),newVerified:mean('newVerified'),auditPending:mean('auditPending'),activeBacklog:mean('activeBacklog'),auditBacklog:mean('auditBacklog'),netGain:mean('netGain'),netGainPerHour:mean('netGainPerHour'),newExpectedPerHour:mean('newExpectedPerHour'),shortfallDays:mean('shortfallDays'),hardShortfallDays:mean('hardShortfallDays'),estimatedShortfallDays:mean('estimatedShortfallDays'),auditDeadlineBreaches:mean('auditDeadlineBreaches'),maxAuditDelay:mean('maxAuditDelay'),lateAuditDays:mean('lateAuditDays'),forecastDeadlineMissDays:mean('forecastDeadlineMissDays'),deniedNewDays:mean('deniedNewDays'),postAdmissionOverloads:mean('postAdmissionOverloads'),minutes:mean('spentSeconds')/60,expectedPerHour:mean('expectedPerHour'),logLoss:mean('logLoss'),brier:mean('brier')});
 }
 const gates=runs.filter(x=>x.policy!=='fsrs6-due').map(x=>{const b=runs.find(y=>y.policy==='fsrs6-due'&&y.seed===x.seed&&y.budgetSeconds===x.budgetSeconds&&y.truth===x.truth);const g=balance.evaluateGate(x,b);const checks={...g.checks,auditDeadline:x.auditDeadlineBreaches<=b.auditDeadlineBreaches,absoluteAuditDelay:x.auditDeadlineBreaches===0};return {policy:x.policy,budgetSeconds:x.budgetSeconds,truth:x.truth,seed:x.seed,pass:Object.values(checks).every(Boolean),checks}});
 return {version:VERSION,gates,assumptions:{seeds,budgets,truths,days,count,attendance,policies,retention:.9,knownFraction:.2,newMax:40,session:'same 2/day, morning 70%, evening remaining; no new last day',cost:'hypothetical durations, within-day fatigue, missed sessions and reduced daily capacity',reservation:'age-reserve forecasts active reviews plus pending first diagnostics distributed within dedicated future service lane; reject new if projected deadline miss or alpha3 capacity check fails',staging:'age policies first audit lane oldest-first both sessions, daily cap min(25% actual budget (50% if audit >=7d late), max(due count, remaining/days) * cost*1.25), then active reviews, then new morning; block new if audit >=7d late or active >=2d late; new cap 35%; no hard deadline guarantee',metrics:'new expected retained items, counterfactual no-study baseline with identical initial synthetic state, net gain and per hour; pending audits counted separately and in overdue backlog when due',gates:'per-seed alpha4 six checks plus audit deadline breaches no worse than baseline and zero breaches; engineering screening only; fixed before primary benchmark',goal:'optimistic lower bound on first-pass cost and upper bound on new count ignore future reviews; forecast feasibility NOT established',forecast:'uncalibrated deterministic scenarios; no future truth used; actual cap enforced separately',evaluation:'model prediction metrics on policy-selected observations, not held-out comparison'},runs,groups};
}
if(require.main===module)console.log(JSON.stringify(benchmark(),null,2));
module.exports={simulate,benchmark,POLICIES};
