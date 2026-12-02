'use strict';
const {assert}=require('./model-v2.cjs');
const VERSION='0.3.0';
const num=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
const integer=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
// Estimates are provisional, not calibrated learner measurements. Only bounded positive-duration observations.
function estimate(samples,prior){
 assert(Array.isArray(samples)&&samples.length<=100000&&num(prior,1,300),'invalid observations');
 const recent=samples.slice(-60);assert(recent.every(x=>num(x,1,300)),'duration range');
 return (10*prior+recent.reduce((a,b)=>a+b,0))/(10+recent.length);
}
function plan({remaining,days,budgetSeconds,spentSeconds=0,dueNow=0,pendingToday=0,sessionRemainingSeconds=budgetSeconds-spentSeconds,futureDue=[],newMax=40,reserveDays=7,reviewSeconds=8,newSeconds=25,failureRate=.2}){
 for(const n of [remaining,days,dueNow,pendingToday,newMax,reserveDays])assert(integer(n,0,1000000),'invalid count');
 assert(num(budgetSeconds,0,86400)&&num(spentSeconds,0,budgetSeconds)&&num(sessionRemainingSeconds,0,budgetSeconds-spentSeconds)&&num(reviewSeconds,1,300)&&num(newSeconds,1,300)&&num(failureRate,0,1),'invalid capacity');
 assert(Array.isArray(futureDue)&&futureDue.length<=7&&futureDue.every(x=>integer(x,0,1000000)),'invalid future due');
 const available=budgetSeconds-spentSeconds,learningDays=Math.max(0,days-reserveDays);
 const needed=learningDays?Math.ceil(remaining/learningDays):(remaining?null:0);
 const retryFactor=1+Math.min(1,failureRate*1.5);
 const reviewCost=reviewSeconds*retryFactor;
 const todayReserve=(dueNow+pendingToday)*reviewCost;
 // Scheduled future load + safety margin; forecast only existing next-due dates, not exact future memory trajectories.
 const futureAverage=futureDue.length?futureDue.reduce((s,x)=>s+x,0)/futureDue.length:0;
 const headroom=Math.max(0,budgetSeconds*.85-futureAverage*reviewCost);
 // Each new card reserves an assumed 3 further review encounters over forecast horizon.
 const forecastLimit=Math.floor(headroom*Math.max(1,futureDue.length)/(3*reviewCost));
 const todayLimit=Math.floor(Math.min(sessionRemainingSeconds,Math.max(0,available-todayReserve-available*.1))/newSeconds);
 const newLimit=learningDays&&dueNow===0?Math.min(remaining,newMax,needed,forecastLimit,todayLimit):0;
 const reason=remaining===0?'complete':learningDays===0?'exam-reserve':dueNow>0?'due-backlog':newLimit<(needed??Infinity)?'capacity-shortfall':'within-estimate';
 return {newLimit,needed,learningDays,todayLimit,forecastLimit,todayReserve:Math.ceil(todayReserve),futureAverage,shortfall:remaining>0&&(needed===null||newLimit<needed),reason};
}
module.exports={VERSION,estimate,plan};
