import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import {stageReward,validateSnapshot} from '../world-01/engine.mjs';
import {openVerified} from './indexed.mjs';
import {fixture,reward} from './fixture.mjs';
const time=fn=>{const t=performance.now(),v=fn();return [performance.now()-t,v]};
const med=a=>+a.sort((x,y)=>x-y)[Math.floor(a.length/2)].toFixed(4);
for(const n of [1000,10000,50000]){
 const {c,s,counts}=fixture(n),checkpoint=c.checkpoint(),first=s.journal[0].payload;
 const fresh=i=>reward(1000000+i,1000000+i);
 const ref=[],fast=[],dupRef=[],dupFast=[],reload=[],exportMs=[];
 stageReward(s,fresh(0),n);c.apply('reward',fresh(0),n);
 for(let i=1;i<=5;i++){
  let t,x;[t,x]=time(()=>stageReward(s,fresh(i),n));ref.push(t);assert.equal(x.creditDelta,1);
  [t,x]=time(()=>c.apply('reward',fresh(i),n+i));fast.push(t);assert.equal(x.creditDelta,1);
  [t,x]=time(()=>stageReward(s,first,0));dupRef.push(t);assert.equal(x.status,'duplicate');
  [t,x]=time(()=>c.apply('reward',first,0));dupFast.push(t);assert.equal(x.status,'duplicate');
 }
 for(let i=0;i<3;i++){let t,x;[t,x]=time(()=>openVerified(s,checkpoint));reload.push(t);assert.equal(x.projection().credits,s.credits);[t,x]=time(()=>c.checkpoint());exportMs.push(t);assert.equal(x.revision,n+6);}
 validateSnapshot(c.snapshot());
 console.log('WORLD02_BENCH '+JSON.stringify({n,counts,baselineStageMs:med(ref),indexedStageMs:med(fast),baselineDuplicateMs:med(dupRef),indexedDuplicateMs:med(dupFast),verifiedReloadMs:med(reload),checkpointExportMs:med(exportMs),snapshotBytes:Buffer.byteLength(JSON.stringify(s)),checkpointBytes:Buffer.byteLength(JSON.stringify(checkpoint))}));
}
