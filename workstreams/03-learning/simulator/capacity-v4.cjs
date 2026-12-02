'use strict';
// Synthetic planning forecast, not a calibrated probability or guaranteed capacity.
const {DAY,MIN,R,step,interval,assert}=require('./model-v2.cjs');
const finite=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
const epoch=x=>Number.isSafeInteger(x)&&x>=0&&x<=8640000000000000;
function config({dayStart,now,exam,budgetSeconds,reviewSeconds,newSeconds,retention=.9,horizon=14,futureFraction=.8,stressWeight=.25,carryFraction=.25}){
 assert(epoch(dayStart)&&epoch(now)&&epoch(exam)&&dayStart<=now&&now<dayStart+DAY&&exam>now,'time');
 assert(Number.isSafeInteger(horizon)&&horizon>=1&&horizon<=30&&finite(budgetSeconds,0,14400)&&finite(reviewSeconds,1,600)&&finite(newSeconds,1,600)&&finite(retention,.8,.97)&&finite(futureFraction,0,1)&&finite(stressWeight,0,1)&&finite(carryFraction,0,1),'configuration');
 return {dayStart,now,exam,budgetSeconds,reviewSeconds,newSeconds,retention,horizon:Math.min(horizon,Math.ceil((exam-dayStart)/DAY)),futureFraction,stressWeight,carryFraction};
}
function empty(cfg){return {normal:Array(cfg.horizon).fill(0),stress:Array(cfg.horizon).fill(0)}}
function projectPath(card,cfg,stress=false,initialFailure=false){
 const a=Array(cfg.horizon).fill(0),end=Math.min(cfg.exam,cfg.dayStart+cfg.horizon*DAY);
 let state=card.state,last=card.last,due=card.due,first=true;
 if(due===Infinity)return a;
 assert(epoch(due)&& (last===null||epoch(last)&&last<=cfg.now),'card time');
 if(state!==null)assert(last!==null,'state without observation');
 // One deterministic normal trajectory and one first-review lapse shock, not a probability distribution.
 while(due<end){
  const at=Math.max(cfg.now,due),d=Math.floor((at-cfg.dayStart)/DAY);
  if(d>=a.length||at>=end)break;
  const elapsed=last===null?0:Math.max(0,Math.floor((at-last)/DAY));
  const fail=stress&&first&&!initialFailure;
  // Stress case includes one failed encounter and a retry at next day. Subsequent successes are assumptions.
  a[d]+=cfg.reviewSeconds*(stress?1.25:1.1);
  state=step(state,fail?1:3,elapsed);last=at;
  due=at+(fail?DAY:interval(state.S,cfg.retention)*DAY);
  first=false;
 }
 return a;
}
function project(card,cfg){return {normal:projectPath(card,cfg),stress:projectPath(card,cfg,true)}}
function add(a,b){assert(a.normal.length===b.normal.length,'horizon');return {normal:a.normal.map((x,i)=>x+b.normal[i]),stress:a.stress.map((x,i)=>x+b.stress[i])}}
function ledger(cards,cfg){let a=empty(cfg);for(const c of cards)if(c.seen&&c.due!==Infinity)a=add(a,project(c,cfg));return a}
function newLoad(cfg,at){
 assert(epoch(at)&&at>=cfg.now&&at<cfg.dayStart+DAY&&at<cfg.exam,'admission time');
 const good=step(null,3,0),again=step(null,1,0);
 const normal=projectPath({state:good,last:at,due:at+interval(good.S,cfg.retention)*DAY},{...cfg,now:at});
 const stress=projectPath({state:again,last:at,due:at+10*MIN},{...cfg,now:at},true,true);
 normal[0]+=cfg.newSeconds;stress[0]+=cfg.newSeconds;
 return {normal,stress};
}
function check(load,cfg,remaining){
 assert(finite(remaining,0,cfg.budgetSeconds),'remaining budget');
 assert(load.normal.length===cfg.horizon&&load.stress.length===cfg.horizon&&[...load.normal,...load.stress].every(x=>Number.isFinite(x)&&x>=0),'load');
 let queue=0,normalQueue=0,peak=0,ok=true;const days=[];
 for(let i=0;i<cfg.horizon;i++){
  const cap=i===0?remaining:cfg.budgetSeconds*cfg.futureFraction;
  // Unlike a cumulative budget, idle time today cannot pay for tomorrow's arrivals.
  const expected=load.normal[i]+cfg.stressWeight*Math.max(0,load.stress[i]-load.normal[i]);
  queue=Math.max(0,queue+expected-cap);normalQueue=Math.max(0,normalQueue+load.normal[i]-cap);
  if(queue>cap*cfg.carryFraction+1e-8)ok=false;
  peak=Math.max(peak,queue);days.push({day:i,cap,normal:load.normal[i],stress:load.stress[i],reserved:expected,carry:queue});
 }
 return {ok:ok&&queue<=1e-8&&normalQueue<=1e-8,peakCarry:peak,endCarry:queue,days};
}
function admit(load,cfg,remaining,at){return check(add(load,newLoad(cfg,at)),cfg,remaining)}
function rankDue(card,now){
 if(card.state===null||now-card.due>=2*DAY||now-card.last<DAY)return {urgent:true,risk:1};
 return {urgent:false,risk:1-R(card.state.S,Math.floor((now-card.last)/DAY))};
}
module.exports={config,project,ledger,add,newLoad,check,admit,rankDue};
