'use strict';
const {DAY,MIN,assert,step}=require('../simulator/model-v2.cjs');
const {config,project,ledger,add,newLoad,check,admit,rankDue}=require('../simulator/capacity-v4.cjs');
const {simulate,POLICIES}=require('../simulator/capacity-study-v4.cjs');
const {simulate:old}=require('../simulator/horizon-study-v4.cjs');
function run(){
 const names=[];const t=(n,f)=>{f();names.push(n)},eq=(a,b)=>assert(JSON.stringify(a)===JSON.stringify(b),'different');
 const now=Date.UTC(2026,0,1),cfg=config({dayStart:now,now,exam:now+20*DAY,budgetSeconds:100,reviewSeconds:10,newSeconds:25});
 t('future idle not banked',()=>{const a=ledger([],cfg);a.normal[2]=1000;assert(!check(a,cfg,100).ok,'overload')});
 t('new load includes today and future',()=>{const a=newLoad(cfg,now);assert(a.normal[0]>=25&&a.stress[0]>25&&a.normal.slice(1).some(x=>x>0),'reservation')});
 t('stress raises reserve and blocks overload',()=>{const a=ledger([],cfg);a.stress[0]=1000;assert(!check(a,cfg,100).ok,'stress')});
 t('zero cap rejects new',()=>{assert(!admit(ledger([],cfg),cfg,0,now).ok,'zero')});
 t('deadline truncation',()=>{const c=config({...cfg,exam:now+2*DAY});assert(newLoad(c,now).normal.length===2,'exam')});
 t('existing load no mutation and carry',()=>{const c={seen:true,last:now-DAY,due:now,state:step(null,3,0)},raw=JSON.stringify(c),a=project(c,cfg);assert(a.normal[0]>0&&a.stress[0]>0&&a.stress[1]>0,'project');eq(JSON.stringify(c),raw);const b=add(a,a);assert(b.normal[0]===2*a.normal[0],'addition')});
 t('urgency first',()=>{assert(rankDue({state:null,due:now,last:now-DAY},now).urgent,'cold');assert(rankDue({state:step(null,3,0),due:now-2*DAY,last:now-3*DAY},now).urgent,'age');assert(!rankDue({state:step(null,3,0),due:now,last:now-DAY},now).urgent,'regular')});
 t('baseline reproduces previous exact metrics',()=>{const o={count:200,days:30,seed:201,budgetSeconds:300,policy:'fsrs6-due'};const a=simulate(o),b=old(o);for(const k of Object.keys(b))if(!['version','daily'].includes(k))eq(a[k],b[k]);eq(a.daily.map(({deniedNew,...d})=>d),b.daily)});
 t('equal opportunity and caps across four arms',()=>{const a=POLICIES.map(policy=>simulate({count:200,days:30,budgetSeconds:300,seed:201,policy}));for(const x of a){eq(x.daily.map(y=>y.cap),a[0].daily.map(y=>y.cap));assert(x.daily.every(d=>d.used<=d.cap&&d.added<=40)&&x.spentSeconds<=x.availableSeconds&&x.coverage<=1&&x.verifiedCount<=200,'limits')}});
 t('no forced admissions with zero capacity',()=>{for(const policy of POLICIES)assert(simulate({count:100,days:5,budgetSeconds:0,policy}).total===0,'zero')});
 t('deterministic replay',()=>{const o={count:200,days:20,seed:202,budgetSeconds:500,policy:'reserve-risk'};eq(simulate(o),simulate(o))});
 t('4000 card bounded load',()=>{const a=simulate({count:4000,days:14,budgetSeconds:1800,policy:'reserve-risk'});assert(a.count===4000&&a.forecastChecks>0&&a.spentSeconds<=a.availableSeconds,'stress')});
 return names;
}
if(require.main===module)console.log(JSON.stringify(run(),null,2));
module.exports={run};
