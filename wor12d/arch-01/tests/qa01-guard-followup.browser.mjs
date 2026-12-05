import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
for(const [name,engine] of Object.entries({chromium,webkit})){
 test(name+' QA01 guard actual IDB CAS and aborted two-store write',{timeout:90000},async()=>{
  const browser=await engine.launch();
  try{
   const p=await browser.newPage();await p.goto('http://127.0.0.1:5173/');
   const result=await p.evaluate(async()=>{
    const {openStore}=await import('/src/storage-guard/store.mjs');
    const {initial,stage,plan,backup}=await import('/src/core-loop/transaction.mjs');
    const t=Date.parse('2026-12-05T00:00:00+09:00'),clock=()=>t;
    let seq=0,s=initial();const id=p=>p+'_'+(++seq).toString(16).padStart(16,'0');
    const cmd=(kind,fields={})=>({id:id('cmd'),kind,...fields});
    const apply=c=>{s=stage(s,c,s.revision,t).snapshot;return c;};
    apply(cmd('start'));const cardId=plan(s,t).next;apply(cmd('expose',{cardId}));
    const prep=apply(cmd('prepare',{cardId,unaided:true}));
    const recall=cmd('recall',{attemptId:prep.id,event:{eventId:id('evt'),cardId,contentRevision:1,occurredAtMs:t,grade:'good'}}),end=cmd('end');
    const n='qa01-guard-'+crypto.randomUUID(),a=await openStore(n,{clock}),b=await openStore(n,{clock}),f=await openStore(n,{clock,afterPut:tx=>tx.abort()});
    try{
     await a.restoreEmpty(backup(s));let faultRejected=false;
     try{await f.execute(s.revision,recall);}catch{faultRejected=true;}
     const unchanged=JSON.stringify(await b.load())===JSON.stringify(s);
     const noReceipt=(await b.readback(recall))===null;
     const race=await Promise.allSettled([a.execute(s.revision,recall),b.execute(s.revision,end)]);
     const committed=await a.load();const winner=race[0].status==='fulfilled'?recall:end;
     const retry=await b.execute(s.revision,winner);
     const stable=JSON.stringify(await b.load())===JSON.stringify(committed);
     return {faultRejected,unchanged,noReceipt,race:race.map(x=>x.status),revision:committed.revision,prior:s.revision,events:committed.events.length,credits:committed.world.credits,retry:retry.status,stable};
    }finally{a.close();b.close();f.close();}
   });
   console.log('QA01_IDB_GUARD_CAS '+name+' '+JSON.stringify(result));
   assert.equal(result.faultRejected,true);assert.equal(result.unchanged,true);assert.equal(result.noReceipt,true);
   assert.equal(result.race.filter(x=>x==='fulfilled').length,1);assert.equal(result.race.filter(x=>x==='rejected').length,1);
   assert.equal(result.revision,result.prior+1);assert.equal(result.credits,result.events);
   assert.equal(result.events,result.race[0]==='fulfilled'?1:0);
   assert.equal(result.retry,'duplicate');assert.equal(result.stable,true);
  }finally{await browser.close();}
 });
}
