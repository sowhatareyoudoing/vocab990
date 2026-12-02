'use strict';
const {simulate,value,POLICIES}=require('../simulator/horizon-study-v4.cjs');
const {assert}=require('../simulator/model-v2.cjs');
function run(){
 const names=[];const t=(n,f)=>{f();names.push(n)},eq=(a,b)=>assert(JSON.stringify(a)===JSON.stringify(b),'repro');
 t('finite one/two-step forecasts',()=>{for(const s of [null,{D:5,S:2}])for(const h of [1,7,8,120])for(const lookahead of [true,false])assert(Number.isFinite(value(s,1,h,{lookahead})),'finite')});
 t('same seeded opportunity caps',()=>{const o={count:200,days:30,budgetSeconds:300,seed:101};const a=POLICIES.map(policy=>simulate({...o,policy}));for(const x of a)eq(x.daily.map(y=>y.cap),a[0].daily.map(y=>y.cap))});
 t('all policy budgets and counts',()=>{for(const policy of POLICIES){const x=simulate({count:200,days:30,budgetSeconds:300,policy});assert(x.daily.every(d=>d.used<=d.cap&&d.added<=40)&&x.coverage<=1&&x.attemptedCoverage<=1&&x.verifiedCount<=200&&x.recall>=0&&x.recall<=1,'limits');assert(x.daily.at(-1).added===0,'cutoff')}});
 t('zero capacity or zero attendance',()=>{for(const policy of POLICIES){const a=simulate({count:100,days:10,budgetSeconds:0,policy}),b=simulate({count:100,days:10,attendance:0,policy});assert(a.total===0&&b.total===0&&a.verifiedCount===0&&b.predN===0,'zero')}});
 t('deterministic replay',()=>{const o={count:200,days:30,budgetSeconds:300,policy:'lookahead',truth:'mixture'};eq(simulate(o),simulate(o))});
 t('metrics bounds',()=>{for(const policy of POLICIES){const x=simulate({count:100,days:30,budgetSeconds:600,policy});assert(x.predN>0&&x.brier>=0&&x.brier<=1&&x.logLoss>=0&&x.calibrationECE>=0&&x.calibrationECE<=1,'metrics')}});
 t('sub-day exam horizon falls back without synthetic forecast',()=>{for(const policy of ['marginal','lookahead']){const x=simulate({count:100,days:5,budgetSeconds:300,policy});assert(x.unsupportedHorizonFallbacks===1,'fallback')}});
 t('4000-card stress',()=>{const x=simulate({count:4000,days:10,budgetSeconds:1800,policy:'lookahead'});assert(x.count===4000&&x.daily.every(d=>d.used<=d.cap),'stress')});
 return names;
}
if(require.main===module)console.log(JSON.stringify(run(),null,2));
module.exports={run};
