'use strict';
const a=require('node:assert/strict'),{collect}=require('./storage-telemetry.cjs');
async function run(){
 const groups=[],t=async(n,f)=>{await f();groups.push(n)};
 const good=()=>({estimate:async()=>({usage:123,quota:456}),persisted:async()=>false,persist:async()=>false});
 await t('measured false permission is a valid result',async()=>{const x=await collect(good);a.deepEqual(x,{status:'COMPLETE',estimate:{status:'MEASURED',value:{usage:123,quota:456}},persisted:{status:'MEASURED',value:false},persist:{status:'MEASURED',value:false}})});
 await t('estimate rejection retained; other probes still run',async()=>{const x=await collect(()=>({...good(),estimate:async()=>{throw new TypeError('fixture estimate failed')}}));a.deepEqual(x.estimate,{status:'REJECTED',errorName:'TypeError',errorMessage:'fixture estimate failed'});a.equal(x.persist.status,'MEASURED');a.equal(x.status,'INCOMPLETE')});
 await t('persisted and persist errors recorded separately',async()=>{const x=await collect(()=>({...good(),persisted(){throw Error('fixture sync failure')},persist:async()=>{throw Error('fixture async failure')}}));a.equal(x.estimate.status,'MEASURED');a.equal(x.persisted.errorMessage,'fixture sync failure');a.equal(x.persist.errorMessage,'fixture async failure');a.equal(x.status,'INCOMPLETE')});
 await t('missing storage or method explicitly unsupported',async()=>{for(const getter of [()=>undefined,()=>({})]){const x=await collect(getter);a.equal(x.status,'INCOMPLETE');for(const key of ['estimate','persisted','persist'])a.equal(x[key].status,'UNSUPPORTED')}});
 await t('throwing storage getter is not an IndexedDB result',async()=>{const x=await collect(()=>{throw new TypeError('storage getter')});a.equal(x.status,'INCOMPLETE');a.equal(x.estimate.errorMessage,'storage getter')});
 await t('invalid return types never become fake zero metrics',async()=>{for(const value of [null,{}, {usage:-1,quota:1},{usage:NaN,quota:0},{usage:1,quota:Infinity}]){const x=await collect(()=>({...good(),estimate:async()=>value,persisted:async()=>0}));a.equal(x.estimate.status,'INVALID_RESULT');a.equal(x.persisted.status,'INVALID_RESULT')}});
 await t('hung estimate has bounded diagnostic time',async()=>{const x=await collect(()=>({...good(),estimate:()=>new Promise(()=>{})}),5);a.equal(x.estimate.status,'TIMEOUT');a.equal(x.persist.status,'MEASURED')});
 await t('native method receiver preserved',async()=>{const storage={usage:1,estimate(){return Promise.resolve({usage:this.usage,quota:10})},persisted(){return this===storage},persist(){return this===storage}};const x=await collect(()=>storage);a.equal(x.status,'COMPLETE');a.equal(x.estimate.value.usage,1);a.equal(x.persist.value,true)});
 return {groups};
}
if(require.main===module)run().then(x=>console.log(JSON.stringify({node:process.version,...x},null,2))).catch(e=>{console.error(e);process.exitCode=1});
module.exports={run};
