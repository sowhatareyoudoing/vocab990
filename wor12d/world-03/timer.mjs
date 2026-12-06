// Pure transaction proposal, verified snapshot/trusted coordinator required, no persistence.
import {duration} from './model.mjs';
const fail=(ok,why)=>{if(!ok)throw Error(why)};
const int=n=>Number.isSafeInteger(n)&&n>=0&&!Object.is(n,-0);
const id=(v,p)=>typeof v==='string'&&new RegExp('^'+p+'_[0-9a-f]{16}$').test(v);
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const add=(a,b)=>{fail(int(a)&&int(b)&&int(a+b),'range');return a+b};
const request=(r,keys)=>{fail(r&&Object.keys(r).length===keys.length&&keys.every(k=>Object.hasOwn(r,k)),'request');return Object.fromEntries(keys.map(k=>[k,r[k]]))};
export function initial(credits=0){fail(int(credits),'credits');return {revision:0,credits,lastTime:0,jobs:[],receipts:[],completed:[]};}
function existing(s,r){const x=s.receipts.find(v=>v.request.commandId===r.commandId);if(x){fail(eq(x.request,r),'id-conflict');return {status:'duplicate',next:s,delta:0};}}
function begin(s,r,ctx){fail(ctx&&ctx.expectedRevision===s.revision,'stale');fail(ctx.time&&['authority','verified-monotonic'].includes(ctx.time.kind)&&int(ctx.time.ms)&&ctx.time.ms>=s.lastTime,'clock-hold');return structuredClone(s);}
function commit(n,r,t,delta){n.revision=add(n.revision,1);n.lastTime=t;n.receipts.push({request:r,revision:n.revision,delta});return {status:'staged',next:n,delta};}
export function start(s,input,ctx){
 const r=request(input,['commandId','jobId','targetId','quoteId']);fail(id(r.commandId,'cmd')&&id(r.jobId,'job')&&id(r.targetId,'bld')&&id(r.quoteId,'qte'),'id');
 const old=existing(s,r);if(old)return old;
 const n=begin(s,r,ctx),q=ctx.quote;
 fail(!s.jobs.some(j=>j.jobId===r.jobId),'job-alias');
 fail(!s.jobs.some(j=>j.targetId===r.targetId&&j.status==='running'),'target-reserved');
 fail(s.jobs.filter(j=>j.status==='running').length<3,'capacity');
 fail(q&&q.quoteId===r.quoteId&&q.targetId===r.targetId&&q.eligible===true&&int(q.cost)&&q.cost>0&&int(q.minutes)&&q.minutes>0&&typeof ctx.premium==='boolean','quote');
 fail(s.credits>=q.cost,'funds');
 const ms=duration({minutes:q.minutes,kind:'build'},ctx.premium)*60000;fail(int(ms),'duration');
 n.credits-=q.cost;n.jobs.push({jobId:r.jobId,targetId:r.targetId,quoteId:r.quoteId,cost:q.cost,premium:ctx.premium,startedAt:ctx.time.ms,dueAt:add(ctx.time.ms,ms),status:'running'});
 return commit(n,r,ctx.time.ms,-q.cost);
}
export function finish(s,input,ctx){
 const r=request(input,['commandId','jobId']);fail(id(r.jobId,'job')&&r.commandId==='finish:'+r.jobId,'finish-id');
 const old=existing(s,r);if(old)return old;
 const n=begin(s,r,ctx),j=n.jobs.find(j=>j.jobId===r.jobId);
 fail(j&&j.status==='running','unknown-or-completed');fail(ctx.time.ms>=j.dueAt,'not-due');
 j.status='completed';n.completed.push(j.jobId);return commit(n,r,ctx.time.ms,0);
}
