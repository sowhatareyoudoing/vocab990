'use strict';
const {assert,DAY,W,R,step,interval,schedule}=require('../simulator/model-v2.cjs');
const {FSRS6Algorithm,FSRS6_DEFAULT_WEIGHTS,FSRS6_MODEL_BOUNDS}=require('./reference/fsrs6-oracle.cjs');
const old=require('../simulator/engine.cjs');
function run(){
 const oracle=new FSRS6Algorithm([...FSRS6_DEFAULT_WEIGHTS],true,FSRS6_MODEL_BOUNDS);
 assert(JSON.stringify(W)===JSON.stringify(FSRS6_DEFAULT_WEIGHTS),'weights differ');
 let states=0,curves=0,intervals=0,oldDifferent=0,maxError=0,firstMismatch=null;
 const eq=(x,y,label)=>{const error=Math.abs(x-y);maxError=Math.max(maxError,error);assert(error<=1e-7,label+': '+x+' != '+y)};
 const compare=(p,g,t)=>{const a=step(p,g,t),b=oracle.next_state(p?{difficulty:p.D,stability:p.S}:null,t,g);
  eq(a.D,b.difficulty,'D');eq(a.S,b.stability,'S');states++;
  if(p&&t>0&&g===1){const v=old.memory({...p,last:0},g,t*DAY);
    if(Math.abs(v.S-b.stability)>1e-6){oldDifferent++;if(!firstMismatch)firstMismatch={previous:p,grade:g,elapsedDays:t,old:v.S,official:b.stability,corrected:a.S}}}
  return a;
 };
 for(let g=1;g<=4;g++)compare(null,g,0);
 for(const D of [1,3,5,7,10])for(const S of [.001,.01,.212,1,2,10,60,365,36500])for(const t of [0,1,2,7,30,365,3650])for(let g=1;g<=4;g++)compare({D,S},g,t);
 for(const S of [.001,.01,.212,1,2,10,60,365,36500]){for(const t of [0,1,2,7,30,365,3650]){eq(R(S,t),oracle.forgetting_curve(t,S),'R');curves++}for(const r of [.8,.85,.9,.93,.95,.97,1]){assert(interval(S,r)===oracle.next_interval(S,r),'I');intervals++}}
 let seed=42;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<100;i++){let p=null;for(let j=0;j<30;j++)p=compare(p,1+Math.floor(rnd()*4),j===0?0:Math.floor(rnd()*120))}
 assert(oldDifferent>0,'historical mismatch not reproduced');
 const now=Date.UTC(2026,0,1);assert(schedule(null,1,now).due===now+600000,'lapse policy');assert(schedule(null,3,now).due>now,'new interval');
 const invalid=[()=>step({D:NaN,S:1},3,1),()=>step(null,0,0),()=>step(null,3,-1),()=>schedule({D:5,S:2,last:now},3,now-1),()=>schedule(null,3,now,1),()=>R(0,1)];
 for(const f of invalid){let failed=false;try{f()}catch{failed=true}assert(failed,'invalid accepted')}
 return {states,curves,intervals,invalid:invalid.length,appPolicyChecks:2,oldDifferent,maxError,firstMismatch};
}
if(require.main===module)console.log(JSON.stringify(run(),null,2));
module.exports={run};
