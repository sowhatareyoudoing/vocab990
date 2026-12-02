'use strict';
const {DAY,MIN,schedule,assert}=require('./model-v2.cjs');
const {uniform}=require('./study-v2.cjs');
const {plan,estimate}=require('./planner-v3.cjs');
function simulate({policy='adaptive',truth='power',seed=42,budgetSeconds=3600,count=4000,days=120,knownFraction=.2,newMax=40,reserveDays=7,retention=.9}={}){
 assert(['adaptive','due-first'].includes(policy)&&['power','exponential'].includes(truth),'scenario');
 for(const n of [seed,budgetSeconds,count,days,newMax,reserveDays])assert(Number.isSafeInteger(n)&&n>=0,'integer');
 assert(count>0&&count<=10000&&days>0&&days<=365&&budgetSeconds<=14400&&knownFraction>=0&&knownFraction<=1&&retention>=.8&&retention<=.97,'limits');
 const start=Date.UTC(2026,0,1),end=start+days*DAY,knownCount=Math.floor(count*knownFraction);
 const cards=Array.from({length:count},(_,id)=>({id,known:id<knownCount,introduced:id<knownCount,due:id<knownCount?start+(7+id%14)*DAY:Infinity,last:id<knownCount?start:null,strength:id<knownCount?15+30*uniform(seed,id,0,0):0,ability:.5+uniform(seed,id,0,1),attempts:0,m:null}));
 let newCount=0,rechecks=0,total=0,reviewed=0,correct=0,spentTotal=0,peakSeconds=0,backlogPeak=0,shortfallDays=0;
 const daily=[],reviewTimes=[],newTimes=[],recentOutcomes=[];
 function prob(c,at){if(c.last===null)return 0;const t=Math.max(0,at-c.last)/DAY/c.strength;return truth==='power'?1/(1+t):Math.exp(-t)}
 const due=at=>cards.filter(c=>c.due<=at).sort((a,b)=>a.due-b.due||a.id-b.id);
 function action(c,at,isNew){
   const pr=isNew?.65:prob(c,at),ok=uniform(seed,c.id,c.attempts,2)<pr;
   // Synthetic integer seconds, not actual VOCAB 990 measurements; includes exposure for new cards.
   const cost=(isNew?18:4)+Math.floor(uniform(seed,c.id,c.attempts,3)*(isNew?15:7))+(ok?0:5);
   return {ok,cost,pr};
 }
 for(let day=0;day<days;day++){
   const now=start+day*DAY,later=now+6*60*MIN;
   let used=0,added=0,sessionUsed=0,sessionCap=Math.floor(budgetSeconds*.7);
   function recall(c,base,isNew){
     const at=base+sessionUsed*1000,a=action(c,at,isNew);
     if(used+a.cost>budgetSeconds||sessionUsed+a.cost>sessionCap)return false;
     c.attempts++;used+=a.cost;sessionUsed+=a.cost;total++;spentTotal+=a.cost;
     if(isNew){newCount++;added++;newTimes.push(a.cost)}else{reviewed++;correct+=Number(a.ok);reviewTimes.push(a.cost);recentOutcomes.push(Number(!a.ok))}
     if(c.known){c.known=false;rechecks++}
     c.strength=isNew?(a.ok?3:1)*c.ability:a.ok?Math.min(3650,c.strength*(1+(.5+1.5*(1-a.pr))*c.ability)):Math.max(.5,c.strength*.22);
     c.last=at;c.introduced=true;c.m=schedule(c.m,a.ok?3:1,at,retention);c.due=c.m.due;
     return true;
   }
   const morningDue=due(now);let morningDone=0;
   for(const c of morningDue){if(!recall(c,now,false))break;morningDone++}
   // Estimate future work after the morning reviews; do not peek at simulated future outcomes.
   const at=now+sessionUsed*1000,remaining=count-knownCount-newCount;
   const futureDue=Array(7).fill(0);for(const c of cards){const d=Math.floor((c.due-now)/DAY)-1;if(d>=0&&d<7)futureDue[d]++}
   const activeDue=morningDue.length-morningDone;
   const pendingToday=Math.max(0,cards.filter(c=>c.due<=later).length-activeDue);
   const reviewSeconds=estimate(reviewTimes,8),newSeconds=estimate(newTimes,25);
   const recent=recentOutcomes.slice(-60),failureRate=(2+recent.reduce((a,b)=>a+b,0))/(10+recent.length);
   const proposal=plan({remaining,days:days-day,budgetSeconds,spentSeconds:used,dueNow:activeDue,pendingToday,sessionRemainingSeconds:sessionCap-sessionUsed,futureDue,newMax,reserveDays,reviewSeconds,newSeconds,failureRate});
   const learningDays=Math.max(0,days-day-reserveDays),need=learningDays?Math.min(newMax,Math.ceil(remaining/learningDays)):0;
   if(proposal.shortfall)shortfallDays++;
   const cap=policy==='adaptive'?proposal.newLimit:need;
   for(const c of cards){if(added>=cap)break;if(!c.introduced&&!recall(c,now,true))break}
   sessionUsed=0;sessionCap=budgetSeconds-used;
   for(const c of due(later)){if(!recall(c,later,false))break}
   const backlog=cards.filter(c=>c.due<=later+sessionUsed*1000).length;
   peakSeconds=Math.max(peakSeconds,used);backlogPeak=Math.max(backlogPeak,backlog);
   daily.push({day:day+1,usedSeconds:used,added,backlog,newLimit:cap,needed:proposal.needed,reason:proposal.reason,morningBacklog:activeDue,pendingToday});
 }
 const expected=cards.reduce((a,c)=>a+prob(c,end),0);
 return {policy,truth,seed,budgetSeconds,count,days,retention,newCount,rechecks,coverage:(knownCount+newCount)/count,attemptedCoverage:(newCount+rechecks)/count,meanExpectedRecall:expected/count,reviewAccuracy:reviewed?correct/reviewed:null,total,spentSeconds:spentTotal,peakSeconds,backlogPeak,preExamBacklog:daily[daily.length-1].backlog,shortfallDays,daily};
}
function benchmark(){
 const runs=[];for(const budgetSeconds of [1800,3600,7200])for(const truth of ['power','exponential'])for(const seed of [42,43,44])for(const policy of ['due-first','adaptive']){
  const {daily,...row}=simulate({budgetSeconds,truth,seed,policy});runs.push(row);
 }
 const groups=[];for(const budgetSeconds of [1800,3600,7200])for(const truth of ['power','exponential'])for(const policy of ['due-first','adaptive']){
  const a=runs.filter(x=>x.budgetSeconds===budgetSeconds&&x.truth===truth&&x.policy===policy),mean=k=>a.reduce((s,x)=>s+x[k],0)/a.length;
  groups.push({budgetSeconds,truth,policy,n:a.length,coverage:mean('coverage'),attemptedCoverage:mean('attemptedCoverage'),recall:mean('meanExpectedRecall'),backlog:mean('preExamBacklog'),minutes:mean('spentSeconds')/60,shortfallDays:mean('shortfallDays')});
 }
 return {version:'0.3.0',assumptions:{count:4000,days:120,knownFraction:.2,newMax:40,reserveDays:7,retention:.9,sessionTimes:'morning 70% cap; evening 6h later remaining budget; new morning only',cost:'synthetic 18-32s new or 4-10s review plus 5s failure; not measured',forecast:'heuristic 7-day future calendar bins + assumed 3 future reviews; morning backlog separate from intraday retries; not calibrated'},runs,groups};
}
if(require.main===module)console.log(JSON.stringify(benchmark(),null,2));
module.exports={simulate,benchmark};
