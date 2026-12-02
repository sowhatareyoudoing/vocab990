'use strict';
const {step,recall,interval,bounds,weights}=require('../simulator/fsrs7-eval.cjs');
const {assert}=require('../simulator/model-v2.cjs');
function run(){
 let transitions=0,curves=0,intervals=0,saturated=0,maxResidual=0;
 const times=[0,1/86400,1/1440,10/1440,.1,.5,1,7,30,365,3650];
 for(let g=1;g<=4;g++){
  const initial=step(null,g,0);assert(initial.stability===weights[g-1],'initial slow');assert(Math.abs(initial.stabilityFast-initial.stability*.8)<1e-7,'initial fast');
 }
 for(const s of [.0001,.01,.1,1,10,100,36500])for(const f of [.0001,.01,.1,1,10,100,36500])for(const d of [1,5,10]){
  const v={stability:s,stabilityFast:f,difficulty:d};let prev=1;
  for(const t of times){const p=recall(v,t);assert(p>0&&p<1&&p<=prev+1e-12,'monotonic curve');prev=p;curves++;for(let g=1;g<=4;g++){const x=step(v,g,t);assert(x.stability>=bounds.sMin&&x.stabilityFast>=bounds.stabilityFastMin&&x.difficulty>=1,'bounds');transitions++}}
  for(const target of [.8,.85,.9,.93,.97]){const i=interval(v,target),p=recall(v,i);assert(Number.isFinite(i)&&i>=0&&i<=bounds.sMax,'interval bounds');if(i>=bounds.sMax-1e-6&&p>target){saturated++;continue}const err=Math.abs(p-target);maxResidual=Math.max(maxResidual,err);assert(err<=.001001,'interval residual');intervals++}
 }
 const x=step(null,3,0);assert(recall(x,1/144)<recall(x,0),'fractional time distinguished');
 let rejects=0;for(const f of [()=>step(x,0,0),()=>step(x,3,-1),()=>recall({...x,stability:0},1),()=>interval(x,1)]){try{f()}catch{rejects++}}assert(rejects===4,'invalid inputs');
 return {transitions,curves,intervals,saturated,maxResidual,rejects};
}
if(require.main===module)console.log(JSON.stringify(run(),null,2));
module.exports={run};
