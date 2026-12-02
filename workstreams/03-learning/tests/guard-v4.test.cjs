'use strict';
const {assert,DAY}=require('../simulator/model-v2.cjs');
const {config}=require('../simulator/capacity-v4.cjs');
const {auditService,overdue,order,forecast,goalStatus}=require('../simulator/guard-v4.cjs');
const {simulate,POLICIES}=require('../simulator/guard-study-v4.cjs');
const {simulate:old}=require('../simulator/balance-study-v4.cjs');
function run(){
 const names=[],t=(n,f)=>{f();names.push(n)},eq=(a,b)=>assert(JSON.stringify(a)===JSON.stringify(b),'not equal');
 const now=Date.UTC(2026,0,1),cfg=config({dayStart:now,now,exam:now+14*DAY,budgetSeconds:1800,reviewSeconds:10,newSeconds:25});
 const cold=(id,due)=>({id,known:true,seen:true,state:null,last:now-10*DAY,due});
 t('first-pass bound never claims feasibility',()=>{const a=goalStatus({remainingNew:3200,remainingAudit:800,daysLeft:5,nominalSeconds:1800,attendance:.9,newSeconds:25,reviewSeconds:10});assert(a.provablyInsufficient&&a.optimisticNewUpper<=160,'bound');const b=goalStatus({remainingNew:1,remainingAudit:1,daysLeft:30,nominalSeconds:3600,attendance:.9,newSeconds:25,reviewSeconds:10});assert(b.status==='not-established','no guarantee')});
 t('zero time and last day',()=>{const a=goalStatus({remainingNew:1,remainingAudit:0,daysLeft:1,nominalSeconds:3600,attendance:1,newSeconds:25,reviewSeconds:10});assert(a.provablyInsufficient&&a.optimisticNewUpper===0,'cutoff');assert(auditService({cap:0,reviewSeconds:10,pending:100,daysLeft:10})===0,'zero')});
 t('audit lane bounded',()=>{assert(auditService({cap:100,reviewSeconds:10,pending:1000,daysLeft:1})===25,'cap')});
 t('audit lane responds to real debt and escalates',()=>{const a={cap:1000,reviewSeconds:10,pending:100,daysLeft:100,dueCount:60};assert(auditService(a)===250&&auditService({...a,lateCount:1})===500,'pressure')});
 t('audit age uses original date',()=>{const a=overdue([cold(1,now-7*DAY),cold(2,now+DAY)],now);assert(a.late===1&&a.oldest===7&&a.count===1,'age')});
 t('audit FIFO before active and new',()=>{const c=(id,isNew,isAudit,due)=>({c:{id,due},isNew,isAudit});eq(order([c(0,true,false,Infinity),c(1,false,false,now),c(2,false,true,now),c(3,false,true,now-DAY)]).map(x=>x.c.id),[3,2,1,0])});
 t('forecast includes obligations without mutation',()=>{const cards=[cold(0,now),cold(1,now+DAY)],raw=JSON.stringify(cards),f=forecast(cards,cfg,25);assert(f.assigned.reduce((a,b)=>a+b,0)===2&&f.load.normal.some(x=>x>0)&&f.deadlineMiss===0,'assigned');eq(JSON.stringify(cards),raw)});
 t('forecast detects missed deadline',()=>{const f=forecast([cold(0,now-7*DAY)],{...cfg,budgetSeconds:0},0);assert(f.deadlineMiss===1&&f.unplaced===1,'miss')});
 t('exact deadline is a breach in forecast',()=>{const f=forecast([cold(0,now-7*DAY)],cfg,25);assert(f.deadlineMiss===1,'same boundary as observed')});
 t('baseline and reserve metrics unchanged',()=>{for(const policy of ['fsrs6-due','reserve-only']){const o={policy,count:200,days:30,seed:501,budgetSeconds:300};const a=simulate(o),b=old(o);for(const k of Object.keys(b))if(!['version','daily'].includes(k))eq(a[k],b[k]);eq(a.daily.map(({auditSpent,auditBudget,latePending,goal,...d})=>d),b.daily)}});
 t('equal opportunity and full debt accounting',()=>{const a=POLICIES.map(policy=>simulate({count:200,days:30,budgetSeconds:300,seed:501,policy}));for(const x of a){eq(x.daily.map(d=>d.cap),a[0].daily.map(d=>d.cap));assert(x.daily.every(d=>d.used<=d.cap)&&x.auditPending+x.audits===40&&x.newRemaining+x.newCount===160&&x.activeBacklog+x.auditBacklog===x.backlog,'accounting');if(x.policy.startsWith('age-'))assert(x.daily.every(d=>d.auditSpent<=d.auditBudget+1e-9),'lane')}}); 
 t('no capacity reports breach rather than fabricated completion',()=>{const a=simulate({count:100,days:40,budgetSeconds:0,policy:'age-reserve'});assert(a.total===0&&a.auditPending===20&&a.auditDeadlineBreaches===20&&a.hardShortfallDays===40,'no capacity')});
 t('4000 stress reproducible',()=>{const o={count:4000,days:14,budgetSeconds:300,policy:'age-reserve'};const a=simulate(o);assert(a.spentSeconds<=a.availableSeconds&&a.auditPending>0,'stress');eq(a,simulate(o))});
 return names;
}
if(require.main===module)console.log(JSON.stringify(run(),null,2));
module.exports={run};
