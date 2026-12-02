'use strict';
// Research policy: one-action marginal benefit, NOT optimal multi-step scheduling.
const {DAY,R,step,assert}=require('./model-v2.cjs');
const VERSION='0.4.0-alpha.1';
const prob=x=>Number.isFinite(x)&&x>=0&&x<=1;
const timestamp=x=>Number.isSafeInteger(x)&&x>=0&&x<=8640000000000000;
function reviewGain(state,now,exam){
 assert(timestamp(now)&&timestamp(exam)&&exam>=now&&state&&timestamp(state.last)&&state.last<=now,'time/state');
 assert(now-state.last>=DAY&&exam-now>=DAY,'intraday forecast not supported by day-floor core');
 const t=Math.floor((now-state.last)/DAY),h=Math.floor((exam-now)/DAY);
 const p=R(state.S,t),baseline=R(state.S,Math.floor((exam-state.last)/DAY));
 const good=step(state,3,t),again=step(state,1,t);
 // Conditional expectation of binary review result; does not assume success.
 const after=p*R(good.S,h)+(1-p)*R(again.S,h);
 return {p,baseline,after,gain:after-baseline};
}
function rank(candidates,{budgetSeconds,now,exam,backlogPenalty=0,uncertaintyPenalty=0}){
 assert(Array.isArray(candidates)&&candidates.length<=100000&&Number.isFinite(budgetSeconds)&&budgetSeconds>=0&&timestamp(now)&&timestamp(exam)&&exam>=now,'inputs');
 assert(Number.isFinite(backlogPenalty)&&backlogPenalty>=0&&Number.isFinite(uncertaintyPenalty)&&uncertaintyPenalty>=0,'penalty');
 const ids=new Set(),eligible=[],deferred=[];
 for(const c of candidates){
  assert(c&&typeof c.id==='string'&&c.id.length>0&&!ids.has(c.id)&&typeof c.unit==='string'&&c.unit.length>0,'candidate ID');ids.add(c.id);
  assert(['review','relearn','known_audit','new','transfer_probe'].includes(c.kind),'kind');
  assert(Number.isFinite(c.cost)&&c.cost>0&&c.cost<=600&&prob(c.risk)&&prob(c.uncertainty)&&typeof c.mandatory==='boolean'&&typeof c.feasible==='boolean'&&timestamp(c.waitSince)&&c.waitSince<=now,'candidate constraints');
  // New, audit and probe require explicit independently supplied forecasts; no fabricated cold-start R.
  const longReview=c.kind==='review'&&c.state&&timestamp(c.state.last)&&now-c.state.last>=DAY&&exam-now>=DAY;
  const g=longReview?reviewGain(c.state,now,exam):c.forecast;
  if(g===null||g===undefined||!c.feasible){deferred.push({id:c.id,reason:'forecast-or-opportunity-missing'});continue}
  assert(prob(g.baseline)&&prob(g.after),'forecast probability');
  const gain=g.after-g.baseline,score=gain/c.cost-backlogPenalty*c.risk-uncertaintyPenalty*c.uncertainty;
  if(!c.mandatory&&score<=0){deferred.push({id:c.id,reason:'nonpositive-marginal-score'});continue}
  eligible.push({...c,gain,score});
 }
 // Safety constraint: externally designated overdue/relearning cases ordered by age,
 // not all due cards. Mandatory designation itself requires validation.
 eligible.sort((a,b)=>Number(b.mandatory)-Number(a.mandatory)||(a.mandatory?a.waitSince-b.waitSince:0)||b.score-a.score||(a.id<b.id?-1:a.id>b.id?1:0));
 const units=new Set(),selected=[];let spent=0;
 for(const c of eligible){
  if(units.has(c.unit)){deferred.push({id:c.id,reason:'unit-already-selected'});continue}
  if(spent+c.cost>budgetSeconds){deferred.push({id:c.id,reason:'estimated-budget'});continue}
  units.add(c.unit);spent+=c.cost;selected.push({id:c.id,unit:c.unit,kind:c.kind,estimatedSeconds:c.cost,gain:c.gain,score:c.score,mandatory:c.mandatory});
 }
 const selectedIds=new Set(selected.map(x=>x.id));
 return {version:VERSION,selected,deferred,estimatedSeconds:spent,unservedMandatory:candidates.filter(x=>x.mandatory&&!selectedIds.has(x.id)).map(x=>x.id)};
}
module.exports={reviewGain,rank};
