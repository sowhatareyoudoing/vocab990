'use strict';
// Pure evidence checks: archived runs are NOT newly executed trials.
const {assert}=require('../simulator/model-v2.cjs');
const {evaluateGate}=require('../simulator/balance-v4.cjs');
const V4_FILES=Object.freeze([
 ['results-v4-30min.json',16],['results-v4-60min.json',16],
 ['capacity-results-v4-30min.json',16],['capacity-results-v4-60min.json',16],['capacity-results-v4-stress.json',8],
 ['balance-results-v4-30min.json',16],['balance-results-v4-60min.json',16],
 ['guard-results-v4-30min.json',16],['guard-results-v4-60min.json',16]
]);
const key=(r)=>JSON.stringify([r.seed,r.truth,r.budgetSeconds,r.attendance,r.count,r.days]);
function auditArchive(read){
 let runs=0,blocks=0,full=0,zeroNew=0,capPass=0,guardPass={};
 for(const [name,n] of V4_FILES){
  const x=read(name);assert(Array.isArray(x.runs)&&x.runs.length===n&&Array.isArray(x.assumptions.policies)&&x.assumptions.policies.length===4,'archive count '+name);
  const sets=new Map(),ids=new Set();
  for(const r of x.runs){
   const k=key(r),id=k+'|'+r.policy;
   assert(x.assumptions.policies.includes(r.policy)&&!ids.has(id),'policy duplicate '+name);ids.add(id);
   assert(Number.isFinite(r.spentSeconds)&&r.spentSeconds>=0&&r.spentSeconds<=r.availableSeconds&&r.peakSeconds<=r.budgetSeconds,'budget '+name);
   assert(Number.isFinite(r.recall)&&r.recall>=0&&r.recall<=1&&r.coverage>=0&&r.coverage<=1&&r.verifiedCount<=r.count,'range '+name);
   if(r.auditPending!==undefined){
    assert(r.auditPending+r.audits===Math.floor(r.count*x.assumptions.knownFraction)&&r.newRemaining+r.newCount===r.count-Math.floor(r.count*x.assumptions.knownFraction),'obligation accounting '+name);
    assert(r.activeBacklog+r.auditBacklog===r.backlog&&r.newExpected<=r.newCount+1e-8&&r.newVerified<=r.newCount,'retention accounting '+name);
    assert(Math.abs(r.netGain-(r.recall*r.count-r.noStudyExpected))<1e-8,'net gain '+name);
   }
   const a=sets.get(k)||[];a.push(r);sets.set(k,a);runs++;capPass++;full+=Number(r.coverage===1);zeroNew+=Number(r.newCount===0);
  }
  for(const a of sets.values()){
   assert(a.length===4&&new Set(a.map(y=>y.policy)).size===4,'matched block '+name);
   assert(a.every(y=>y.availableSeconds===a[0].availableSeconds&&y.missed===a[0].missed&&y.noStudyExpected===a[0].noStudyExpected),'matched opportunity '+name);blocks++;
  }
  if(name.startsWith('guard-')){
   assert(x.gates.length===12,'guard gates count');
   const by=new Map(x.gates.map(g=>[JSON.stringify([g.seed,g.truth,g.budgetSeconds,g.policy]),g]));
   assert(by.size===12,'duplicate gates');
   for(const r of x.runs.filter(y=>y.policy!=='fsrs6-due')){
    const b=x.runs.find(y=>key(y)===key(r)&&y.policy==='fsrs6-due'),base=evaluateGate(r,b);
    const checks={...base.checks,auditDeadline:r.auditDeadlineBreaches<=b.auditDeadlineBreaches,absoluteAuditDelay:r.auditDeadlineBreaches===0};
    const g=by.get(JSON.stringify([r.seed,r.truth,r.budgetSeconds,r.policy]));
    assert(g&&JSON.stringify(checks)===JSON.stringify(g.checks)&&g.pass===Object.values(checks).every(Boolean),'gate recompute '+name);
    guardPass[r.policy]=(guardPass[r.policy]||0)+Number(g.pass);
   }
  }
 }
 assert(runs===136&&blocks===34&&full===0,'archive aggregate');
 assert(guardPass['reserve-only']===4&&guardPass['age-guard']===1&&guardPass['age-reserve']===0,'policy decisions');
 return {archiveV4Runs:runs,matchedBlocks:blocks,capPass,fullCoverage:full,zeroNew,guardPass};
}
function reproduce(read,simulate){
 const pairs=[['guard-results-v4-30min.json','mixture',501],['guard-results-v4-60min.json','power',502]];
 const results=[];
 for(const [file,truth,seed] of pairs){
  const old=read(file).runs.find(x=>x.policy==='fsrs6-due'&&x.truth===truth&&x.seed===seed);
  assert(old,'replay row');
  const {daily,...row}=simulate({policy:old.policy,truth:old.truth,seed:old.seed,count:old.count,days:old.days,budgetSeconds:old.budgetSeconds,attendance:old.attendance});
  // Same keys, exact values; runtime math differences require investigation, not tolerance widening.
  assert(Object.keys(row).length===Object.keys(old).length&&Object.keys(old).every(k=>Object.is(row[k],old[k])),'exact replay '+file);
  results.push({file,truth,seed,policy:old.policy,recall:row.recall,netGain:row.netGain});
 }
 return results;
}
module.exports={auditArchive,reproduce,V4_FILES};
