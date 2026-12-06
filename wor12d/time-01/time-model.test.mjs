import test from 'node:test';
import assert from 'node:assert/strict';
import {anchorFromVerified,project,authorizeTime,POLICY} from './time-model.mjs';
import {review} from '../learning/engine.mjs';
const T=Date.parse('2026-12-05T03:00:00Z'),DAY=86400000;
const reading=(tickMs=1000,wallUtcMs=T,domain='process-A',scope='process',continuous=true)=>({tickMs,wallUtcMs,domain,scope,continuous});
const mk=(r=reading(),lo=T,hi=lo+100)=>anchorFromVerified({sourceId:'synthetic-source',challengeId:'challenge-A',domain:r.domain,scope:r.scope,receivedTickMs:r.tickMs,lowerUtcMs:lo,upperUtcMs:hi},r,'challenge-A');
const snapshot=(fields={})=>({revision:1,lastCommandAtMs:T-1000,states:{},session:null,pending:null,world:{ledger:[],journal:[]},...fields});
test('independent interval ignores wall jumps, including thirty-day forward/backward and invalid wall',()=>{
 const a=mk(),s=snapshot(),base=authorizeTime(a,reading(61000,T+60000),s);
 assert.equal(base.status,'eligible-time');assert.ok(base.nowMs<=T+60000);
 for(const [wall,flag] of [[T+30*DAY,'ahead'],[T-DAY,'behind'],[NaN,'invalid']]){
  const p=authorizeTime(a,reading(61000,wall),s);assert.equal(p.status,'eligible-time');assert.equal(p.nowMs,base.nowMs);assert.equal(p.upperUtcMs,base.upperUtcMs);assert.equal(p.wallStatus,flag);
 }
 assert.deepEqual(s,snapshot());
});
test('offline continuous process, expiry, uncertainty, sleep evidence and monotonic regression',()=>{
 const a=mk(),s=snapshot();
 const p=authorizeTime(a,reading(1000+2*DAY,T+2*DAY),s);assert.equal(p.status,'eligible-time');assert.ok(p.nowMs<=T+2*DAY&&p.upperUtcMs>=T+2*DAY);
 assert.equal(project(a,reading(1000+POLICY.maxAgeMs+1)).reason,'anchor-expired');
 const wide=mk(reading(),T,T+29999);assert.equal(project(wide,reading(2000)).reason,'uncertainty-limit');
 assert.equal(project(a,reading(999)).reason,'monotonic-regression');
 assert.equal(project(a,reading(2000),2001).reason,'monotonic-regression');
 assert.equal(project(a,reading(2000,T,'process-A','process',false)).reason,'continuity-unverified');
 assert.equal(project(a,reading(1000,T,'process-A','verified-boot')).reason,'continuity-lost');
});
test('process restart/reboot with plausible or larger tick cannot reuse old anchor; fresh evidence resumes',()=>{
 const a=mk(),s=snapshot(),reboot=reading(999999,T+DAY,'process-B');
 assert.equal(authorizeTime(a,reboot,s).reason,'continuity-lost');
 assert.equal(authorizeTime(null,reboot,s).reason,'no-anchor');
 const fresh=mk(reboot,T+DAY,T+DAY+100);assert.equal(authorizeTime(fresh,reboot,s).status,'eligible-time');
 const boot=reading(1234,T,'boot-A','verified-boot'),ba=mk(boot);
 assert.equal(project(ba,reading(5000,T,'boot-B','verified-boot')).reason,'continuity-lost');
});
test('already erroneous future floor preserved; trusted now alone cannot repair history',()=>{
 const a=mk(),s=snapshot({lastCommandAtMs:T+30*DAY});const before=structuredClone(s);
 assert.equal(authorizeTime(a,reading(1000,T+30*DAY),s).reason,'durable-floor');
 const r=reading(1000,T+30*DAY,'process-B'),fresh=mk(r,T+30*DAY,T+30*DAY+100);
 assert.equal(authorizeTime(fresh,r,s).status,'eligible-time');assert.deepEqual(s,before);
});
test('uncertainty crossing fixed learning day, due, elapsed day, attempt TTL or paid window holds',()=>{
 const r=reading(),a=mk(r,T,T+100),s=snapshot();
 const midnight=Date.parse('2026-12-05T15:00:00Z');
 assert.equal(authorizeTime(mk(r,midnight-50,midnight+50),r,s).reason,'day-boundary');
 const card='crd_0000000000000001';
 assert.equal(authorizeTime(a,r,snapshot({states:{[card]:{last:T-600000,due:T+50}}})).reason,'due-boundary');
 assert.equal(authorizeTime(a,r,snapshot({states:{[card]:{last:T-DAY+50,due:T-100}}})).reason,'fsrs-day-boundary');
 assert.equal(authorizeTime(a,r,snapshot({pending:{preparedAtMs:T-300000+50}})).reason,'attempt-ttl-boundary');
 const eventId='evt_0000000000000001',world={ledger:[{kind:'reward',sourceId:eventId}],journal:[{kind:'reward',payload:{eventId,cardId:card,occurredAtMs:T-DAY+50}}]};
 assert.equal(authorizeTime(a,r,snapshot({world})).reason,'reward-window-boundary');
 assert.equal(authorizeTime(a,r,snapshot({world:{...world,ledger:[]}})).status,'eligible-time');
});
test('ordinary eligible review keeps pinned FSRS memory math and interval at both bounded endpoints',()=>{
 const cardId='crd_0000000000000001',first={cardId,contentRevision:1,eventId:'evt_0000000000000001',occurredAtMs:T-DAY-1000,grade:'good'};
 const previous=review(null,first);
 const t=previous.due+10000,r=reading(1000,t),p=authorizeTime(mk(r,t,t+100),r,snapshot({lastCommandAtMs:previous.last,states:{[cardId]:previous}}));
 assert.equal(p.status,'eligible-time');const next={...first,eventId:'evt_0000000000000002',grade:'good'};
 const x=review(previous,{...next,occurredAtMs:p.nowMs}),y=review(previous,{...next,occurredAtMs:p.upperUtcMs});
 assert.deepEqual({...x,last:0,due:x.due-x.last},{...y,last:0,due:y.due-y.last});
});
test('sample binding and integer/range checks fail closed; no network or authority is simulated as verified',()=>{
 const r=reading(),s={sourceId:'synthetic-source',challengeId:'challenge-A',domain:r.domain,scope:r.scope,receivedTickMs:r.tickMs,lowerUtcMs:T,upperUtcMs:T+100};
 assert.throws(()=>anchorFromVerified(s,r,'other'),/sample-challenge/);
 assert.throws(()=>anchorFromVerified({...s,receivedTickMs:999},r,'challenge-A'),/sample-domain/);
 assert.throws(()=>anchorFromVerified({...s,upperUtcMs:T-1},r,'challenge-A'),/sample-interval/);
 assert.throws(()=>anchorFromVerified(s,reading(1000,T,'process-A','process',false),'challenge-A'),/continuity-required/);
 const a=mk(r,8640000000000000-1,8640000000000000);assert.equal(project(a,r).reason,'utc-overflow');
 assert.equal(authorizeTime(mk(),r,{revision:1}).reason,'projection-invalid');
});
