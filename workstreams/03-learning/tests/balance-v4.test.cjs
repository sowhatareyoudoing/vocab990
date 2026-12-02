'use strict';
const {assert,DAY,step}=require('../simulator/model-v2.cjs');
const {config}=require('../simulator/capacity-v4.cjs');
const {targets,stagedLedger,proposal,orderCold,evaluateGate}=require('../simulator/balance-v4.cjs');
const {simulate,POLICIES}=require('../simulator/balance-study-v4.cjs');
const {simulate:old}=require('../simulator/capacity-study-v4.cjs');
function run(){
 const names=[],t=(n,f)=>{f();names.push(n)},eq=(a,b)=>assert(JSON.stringify(a)===JSON.stringify(b),'not equal');
 const now=Date.UTC(2026,0,1),cfg=config({dayStart:now,now,exam:now+14*DAY,budgetSeconds:1800,reviewSeconds:10,newSeconds:25});
 t('infeasible target explicit',()=>{const a=targets({remainingNew:3200,remainingAudit:800,daysLeft:120,budgetSeconds:300,reviewSeconds:10,newSeconds:25});assert(a.shortfall&&a.newLimit<a.newNeeded&&a.auditLimit<a.auditNeeded,'shortfall')});
 t('no last-day admission or zero-time target',()=>{const a={remainingNew:100,remainingAudit:50,budgetSeconds:1800,reviewSeconds:10,newSeconds:25};for(const b of [targets({...a,daysLeft:1}),targets({...a,daysLeft:20,budgetSeconds:0})])assert(b.newLimit===0&&b.auditLimit===0&&b.shortfall,'stop')});
 t('staged ledger does not mutate cold claim',()=>{const cold={known:true,seen:true,state:null,last:now-DAY,due:now};const raw=JSON.stringify(cold),a=stagedLedger([cold],cfg);assert(a.normal.every(x=>x===0),'cold excluded only forecast');eq(JSON.stringify(cold),raw);assert(proposal(a,cfg,1800,now,'audit').ok,'audit charged');assert(!proposal(a,cfg,0,now,'audit').ok,'no free audit')});
 t('active before balanced cold, each quota respected',()=>{const x=(id,isNew,isAudit)=>({c:{id,due:now},isNew,isAudit});const a=orderCold([x(0,true,false),x(1,false,true),x(2,false,false),x(3,true,false),x(4,false,true)],1,2);eq(a.map(y=>y.c.id),[2,0,1,4])});
 t('gate rejects zero new or hidden audit backlog',()=>{const b={newCount:10,netGain:20,newExpected:5,backlog:10,overdueP95:2,auditPending:2};assert(evaluateGate(b,b).pass,'equal');assert(!evaluateGate({...b,newCount:0},b).pass,'zero');assert(!evaluateGate({...b,auditPending:3},b).pass,'audit debt')});
 t('unchanged baseline and strict reserve metrics',()=>{for(const policy of ['fsrs6-due','reserve-only']){const o={policy,count:200,days:30,seed:401,budgetSeconds:300};const a=simulate(o),b=old(o);for(const k of Object.keys(b))if(!['version','daily'].includes(k))eq(a[k],b[k]);eq(a.daily.map(({audited,newNeeded,auditNeeded,shortfall,...d})=>d),b.daily)}});
 t('no study counterfactual exact',()=>{const a=simulate({count:200,days:30,budgetSeconds:0,policy:'balanced-reserve'});assert(a.total===0&&a.newExpected===0&&Math.abs(a.netGain)<1e-9&&a.auditPending===40&&a.newRemaining===160&&a.netGainPerHour===null,'zero counterfactual')});
 t('same opportunities and complete accounting',()=>{const a=POLICIES.map(policy=>simulate({count:200,days:30,budgetSeconds:300,seed:401,policy}));for(const x of a){eq(x.daily.map(d=>d.cap),a[0].daily.map(d=>d.cap));assert(x.daily.every(d=>d.used<=d.cap)&&x.auditPending+x.audits===40&&x.newRemaining+x.newCount===160&&x.activeBacklog+x.auditBacklog===x.backlog&&x.newVerified<=x.newCount&&x.newExpected<=x.newCount&&Math.abs(x.netGain-(x.recall*x.count-x.noStudyExpected))<1e-8,'accounting');assert(x.noStudyExpected===a[0].noStudyExpected,'matched counterfactual')}});
 t('staged audit never marks pending as complete',()=>{const a=simulate({count:4000,days:14,budgetSeconds:300,policy:'balanced-reserve'});assert(a.auditPending>0&&a.auditBacklog>0&&a.shortfallDays>0,'pending')});
 t('determinism',()=>{const o={count:200,days:30,seed:402,policy:'balanced-reserve'};eq(simulate(o),simulate(o))});
 return names;
}
if(require.main===module)console.log(JSON.stringify(run(),null,2));
module.exports={run};
