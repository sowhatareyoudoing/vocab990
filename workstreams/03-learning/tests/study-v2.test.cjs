'use strict';
const {uniform,simulate,benchmark}=require('../simulator/study-v2.cjs');
const {assert}=require('../simulator/model-v2.cjs');
function run(){
 let n=0;function t(name,f){f();n++}
 t('paired random deterministic',()=>{for(let i=0;i<4000;i++)assert(uniform(42,i,2,2)===uniform(42,i,2,2),'RNG');assert(uniform(42,1,0,2)!==uniform(42,1,1,2),'ordinal')});
 t('reproducible',()=>{const o={count:200,days:30,budget:50};assert(JSON.stringify(simulate(o))===JSON.stringify(simulate(o)),'repeat')});
 t('all 7 policies cap and cutoff',()=>{const b=benchmark({seeds:[42],truths:['power'],budgets:[50],days:20,count:200});assert(b.runs.length===7,'policies');for(const x of b.runs)assert(x.peak<=50&&x.introduced<=200&&x.verifiedCoverage<=1,'cap');for(const p of ['due-first','new-reserve'])assert(simulate({count:200,days:20,budget:50,policy:p}).daily.slice(-7).every(x=>x.added===0),'cutoff')});
 t('known ablation',()=>{const o={count:200,days:30,budget:500,algorithm:'legacy'};assert(simulate({...o,knownRecheck:false}).rechecks===0&&simulate({...o,knownRecheck:true}).rechecks===40,'known')});
 t('no encounter capacity',()=>{const x=simulate({count:4000,days:20,budget:0});assert(x.total===0&&x.newCount===0&&x.rechecks===0&&x.verifiedCoverage===0,'zero')});
 t('reserve not exceeding budget',()=>{const x=simulate({count:4000,days:120,budget:250,policy:'new-reserve'});assert(x.daily.every(d=>d.used<=250&&d.added<=40)&&x.daily.slice(-7).every(d=>d.added===0),'reserve')});
 t('simulation bounds',()=>{for(const truth of ['exponential','power']){const x=simulate({count:4000,days:60,budget:120,truth});assert(x.meanExpectedRecall>=0&&x.meanExpectedRecall<=1&&x.verifiedCoverage<=x.coverage&&x.total===x.reviewed+x.newCount,'bounds')}});
 return n;
}
if(require.main===module)console.log(run()+' groups PASS');
module.exports={run};
