import test from "node:test";import assert from "node:assert/strict";import {chromium,webkit} from "playwright";
for(const [name,engine] of Object.entries({chromium,webkit}))test(name+" actual IDB marker rejects missing/undefined/older record",{timeout:90000},async()=>{
 const b=await engine.launch();try{const p=await b.newPage();await p.goto("http://127.0.0.1:5173/");
 const result=await p.evaluate(async()=>{
 const {openStore}=await import("/src/storage-guard/store.mjs"),{backup,initial,stage,plan}=await import("/src/core-loop/transaction.mjs");let s=initial(),seq=0;const t=Date.parse("2026-12-05T00:00:00+09:00");
 const id=p=>p+"_"+(++seq).toString(16).padStart(16,"0"),put=(kind,fields={})=>{const c={id:id("cmd"),kind,...fields};s=stage(s,c,s.revision,t).snapshot;return c;};put("start");
 function recall(){const cardId=plan(s,t).next;put("expose",{cardId});const p=put("prepare",{cardId,unaided:true});put("recall",{attemptId:p.id,event:{eventId:id("evt"),cardId,contentRevision:1,occurredAtMs:t,grade:"good"}});}
 recall();const old=s;recall();const current=s;const outputs=[];
 for(const mode of ["delete","undefined","rollback","marker"]){
 const name="guard-"+mode+"-"+Math.random(),a=await openStore(name);await a.restoreEmpty(backup(current));a.close();
 await new Promise((res,rej)=>{const q=indexedDB.open(name,1);q.onerror=()=>rej(q.error);q.onsuccess=()=>{const d=q.result,tx=d.transaction(["snapshot","guard"],"readwrite");const o=tx.objectStore("snapshot");if(mode==="delete")o.delete("state");if(mode==="undefined")o.put(undefined,"state");if(mode==="rollback")o.put(old,"state");if(mode==="marker")tx.objectStore("guard").delete("head");tx.oncomplete=()=>{d.close();res();};tx.onabort=()=>rej(tx.error);};});
 const x=await openStore(name);let errors=[];for(const op of [()=>x.load(),()=>x.init(),()=>x.restoreEmpty(backup(old))])try{await op();errors.push("accepted");}catch(e){errors.push(e.message);}x.close();outputs.push({mode,errors});
 }
 return outputs;
 });
 for(const r of result){assert.equal(r.errors.length,3);assert.ok(r.errors.every(e=>e!=="accepted"),JSON.stringify(r));if(r.mode==="rollback")assert.ok(r.errors.every(e=>e==="snapshot-head-mismatch"));}console.log("ARCH04_GUARD",name,JSON.stringify(result));
 }finally{await b.close();}
});
