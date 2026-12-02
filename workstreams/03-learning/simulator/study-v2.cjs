'use strict';
const {DAY,MIN,schedule,assert}=require('./model-v2.cjs');
const {legacy}=require('./engine.cjs');
const VERSION='0.2.0';
function uniform(seed,id,ordinal,stream){
  let x=(seed^Math.imul(id+1,0x9e3779b1)^Math.imul(ordinal+1,0x85ebca6b)^Math.imul(stream+1,0xc2b2ae35))>>>0;
  x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return ((x^(x>>>16))>>>0)/4294967296;
}
function simulate({algorithm='fsrs',policy='due-first',knownRecheck=true,retention=.9,count=4000,days=120,budget=250,newMax=40,seed=42,truth='exponential',knownFraction=.2,reserveDays=7}={}){
  assert(['fsrs','legacy'].includes(algorithm)&&['due-first','new-reserve'].includes(policy)&&['exponential','power'].includes(truth),'scenario');
  for(const n of [count,days,budget,newMax,seed,reserveDays])assert(Number.isSafeInteger(n)&&n>=0,'integer');
  assert(count>0&&count<=10000&&days>0&&days<=365&&budget<=10000&&knownFraction>=0&&knownFraction<=1&&retention>=.8&&retention<=.97,'range');
  const start=Date.UTC(2026,0,1),end=start+days*DAY,knownCount=Math.floor(count*knownFraction);
  const cards=Array.from({length:count},(_,id)=>({id,known:id<knownCount,introduced:id<knownCount,initialKnown:id<knownCount,due:id<knownCount&&knownRecheck?start+(7+id%14)*DAY:Infinity,last:id<knownCount?start:null,strength:id<knownCount?15+30*uniform(seed,id,0,0):0,ability:.5+uniform(seed,id,0,1),attempts:0,m:null,l:null}));
  function prob(c,now){if(c.last===null)return 0;const t=Math.max(0,now-c.last)/DAY/c.strength;return truth==='exponential'?Math.exp(-t):1/(1+t)}
  let total=0,reviewed=0,correct=0,newCount=0,rechecks=0,failures=0,peak=0,backlogPeak=0;const daily=[];
  for(let day=0;day<days;day++){
    const now=start+day*DAY,later=now+30*MIN;
    let used=0,added=0;
    function recall(c,at,isNew){
      const pr=isNew?.65:prob(c,at),ok=uniform(seed,c.id,c.attempts++,2)<pr;
      if(isNew){newCount++;added++}else{reviewed++;correct+=Number(ok)}
      if(c.known){rechecks++;c.known=false}
      if(!ok)failures++;
      c.strength=isNew?(ok?3:1)*c.ability:ok?Math.min(3650,c.strength*(1+(.5+1.5*(1-pr))*c.ability)):Math.max(.5,c.strength*.22);
      c.last=at;c.introduced=true;
      if(algorithm==='fsrs'){c.m=schedule(c.m,ok?3:1,at,retention);c.due=c.m.due}else{c.l=legacy(c.l,ok,at);c.due=c.l.due}
      total++;used++;
    }
    const remaining=count-knownCount-newCount,learningDays=Math.max(0,days-day-reserveDays);
    const need=learningDays?Math.min(newMax,Math.ceil(remaining/learningDays)):0;
    const due=at=>cards.filter(c=>c.due<=at).sort((a,b)=>a.due-b.due||a.id-b.id);
    // Reserve at most 20% of encounters for planned new cards; use remaining capacity on due reviews.
    // Overdue cards are retained. New reserve is an experimental policy, not a recommendation.
    const reserved=policy==='new-reserve'?Math.min(need,Math.floor(budget*.2)):0;
    for(const c of due(now)){if(used>=budget-reserved)break;recall(c,now,false)}
    for(const c of cards){if(used>=budget||added>=need)break;if(!c.introduced)recall(c,now,true)}
    for(const c of due(later)){if(used>=budget)break;recall(c,later,false)}
    const backlog=cards.filter(c=>c.due<=later).length;
    backlogPeak=Math.max(backlogPeak,backlog);peak=Math.max(peak,used);daily.push({day:day+1,used,added,backlog});
  }
  const expected=cards.reduce((s,c)=>s+prob(c,end),0),introduced=knownCount+newCount;
  const examBacklog=cards.filter(c=>c.due<=end).length;
  const preExamBacklog=daily[daily.length-1].backlog;
  return {version:VERSION,algorithm,policy,knownRecheck,retention:algorithm==='fsrs'?retention:null,truth,seed,count,days,budget,newMax,knownCount,introduced,newCount,rechecks,total,reviewed,correct,failures,peak,backlogPeak,examBacklog,preExamBacklog,meanExpectedRecall:expected/count,expectedRecallAmongIntroduced:introduced?expected/introduced:null,reviewAccuracy:reviewed?correct/reviewed:null,coverage:introduced/count,verifiedCoverage:(newCount+rechecks)/count,daily};
}
const policies=[
 {name:'legacy-original',algorithm:'legacy',policy:'due-first',knownRecheck:false},
 {name:'legacy-recheck',algorithm:'legacy',policy:'due-first',knownRecheck:true},
 ...[.85,.9,.93,.95].map(retention=>({name:'fsrs-'+retention,algorithm:'fsrs',policy:'due-first',knownRecheck:true,retention})),
 {name:'fsrs-.9-reserve',algorithm:'fsrs',policy:'new-reserve',knownRecheck:true,retention:.9}
];
function benchmark({seeds=[42,43,44],truths=['exponential','power'],budgets=[250,500],days=120,count=4000,newMax=40}={}){
 const runs=[];
 for(const budget of budgets)for(const truth of truths)for(const seed of seeds)for(const {name,...p} of policies){
   const {daily,...summary}=simulate({...p,seed,truth,budget,days,count,newMax});runs.push({name,...summary});
 }
 const groups=[];
 for(const budget of budgets)for(const truth of truths)for(const {name} of policies){
   const rows=runs.filter(x=>x.budget===budget&&x.truth===truth&&x.name===name),n=rows.length;
   const mean=k=>rows.reduce((s,x)=>s+x[k],0)/n;
   groups.push({budget,truth,name,n,coverage:mean('coverage'),verifiedCoverage:mean('verifiedCoverage'),recall:mean('meanExpectedRecall'),encounters:mean('total'),backlog:mean('preExamBacklog'),examBacklog:mean('examBacklog'),fullCoverageRuns:rows.filter(x=>x.introduced===x.count).length,capacityFeasibleRuns:rows.filter(x=>x.introduced===x.count&&x.preExamBacklog===0).length});
 }
 return {version:VERSION,assumptions:{seeds,truths,budgets,days,count,newMax,knownFraction:.2,reserveDays:7,pairedRandom:'card ID + encounter ordinal + seed + stream; schedules still differ',units:'encounters, not minutes'},runs,groups};
}
if(require.main===module)console.log(JSON.stringify(benchmark(),null,2));
module.exports={VERSION,uniform,simulate,benchmark,policies};
