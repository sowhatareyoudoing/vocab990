import test from "node:test";import assert from "node:assert/strict";import {chromium,webkit} from "../arch-01/node_modules/playwright/index.mjs";import {serve} from "./server.mjs";
const T=1796439600000,DAY=86400000,DB="wor12d-alpha05-local-safety-v1-";
const R=(t,domain="A",wall=T+t)=>({domain,continuous:true,wall,before:t,after:t});
const read=(p,slot="primary")=>p.evaluate(n=>new Promise((resolve,reject)=>{const q=indexedDB.open(n,1);q.onerror=()=>reject(q.error);q.onsuccess=()=>{const d=q.result,t=d.transaction("trial","readonly"),r=t.objectStore("trial").get("aggregate");t.oncomplete=()=>{d.close();resolve(r.result)};t.onabort=()=>{d.close();reject(t.error)};};}),DB+slot);
async function run(engine,name){
 const {server,url}=await serve();let b;
 try{b=await engine.launch();
 // Independent synthetic profiles for each fault scenario.
 async function scenario(fn){const c=await b.newContext();try{const p=await c.newPage();await p.goto(url);await p.waitForFunction(()=>window.safetyTest);await p.evaluate(async()=>{window.a=await safetyTest.connect("primary",{create:true,testOnly:true});window.calls=0});await fn(p,c);}finally{await c.close();}}
 const clock=(p,kind,s,yes=false)=>p.evaluate(({kind,s,yes})=>a.clock(kind,()=>{calls++;return s},()=>yes),{kind,s,yes});
 const cmd=(p,i,c,m)=>p.evaluate(({i,c,m})=>a.dispatch(i,()=>{calls++;return {capture:c,commit:m}},()=>{throw Error("unexpected lazy")}),{i,c,m});
 const open=p=>clock(p,"open",R(0),true);
 const start=p=>cmd(p,{kind:"start"},R(10),R(30));
 await scenario(async(p,c)=>{
  await open(p);await start(p);const initial=await read(p);
  const card=await p.evaluate(()=>a.get().plan.next);await cmd(p,{kind:"expose",cardId:card},R(100),R(120));await cmd(p,{kind:"prepare",cardId:card,unaided:true},R(130),R(150));
  await cmd(p,{kind:"grade",cardId:card,grade:"again"},R(1000),R(1020));const paid=await read(p);assert.equal(paid.snapshot.world.credits,1);assert.equal(paid.snapshot.states[card].due,T+601000);
  const out=await cmd(p,{kind:"end"},R(2000,"A",T+30*DAY),R(0,"B",T+2000));assert.equal(out.outcome,"hold");const held=await read(p);assert.deepEqual(held.snapshot,paid.snapshot);assert.equal(held.journal.length,paid.journal.length+2);assert.equal(held.clock.latch,"wall-discontinuity");assert.equal(held.clock.lost,true);assert.equal(held.safety.guard,null);
  const retry=paid.journal.findLast(x=>x.receipt).action.envelope;const calls=await p.evaluate(()=>window.calls);const dup=await p.evaluate(e=>a.retry(e),retry);assert.equal(dup.duplicate,true);assert.equal(await p.evaluate(()=>window.calls),calls);assert.deepEqual(await read(p),held);
  const reject=await clock(p,"recheck",R(3000),true);assert.equal(reject.reason,"continuity-lost");const end=await read(p);assert.equal(end.clock.lost,true);assert.deepEqual(end.snapshot,paid.snapshot);
  await p.reload();await p.waitForFunction(()=>window.safetyTest);await p.evaluate(async()=>{window.a=await safetyTest.connect("primary",{testOnly:true});window.calls=0});assert.equal(await p.evaluate(()=>a.get().plan),null);assert.deepEqual(await read(p),end);
  const raw=await p.evaluate(()=>a.backup());await p.evaluate(async raw=>{const restored=await safetyTest.connect("restored",{testOnly:true,restore:raw});restored.close()},raw);assert.deepEqual((await read(p,"restored")).clock,end.clock);assert.deepEqual((await read(p,"restored")).snapshot,end.snapshot);
 });
 await scenario(async(p)=>{
  await open(p);await start(p);const before=await read(p);
  // No commit sample was acquired: do not invent one or invoke lazy callback.
  const count=await p.evaluate(()=>calls);
  const out=await p.evaluate(()=>a.dispatch({kind:"end"},()=>{calls++;return {capture:{domain:"A",continuous:true,wall:0,before:100,after:100}}},()=>{calls+=100;return null}));
  assert.equal(out.outcome,"hold");assert.equal(await p.evaluate(()=>calls),count+1);const after=await read(p);assert.equal(after.journal.length,before.journal.length+1);assert.deepEqual(after.snapshot,before.snapshot);assert.equal(after.clock.latch,"wall-discontinuity");
 });
 await scenario(async(p,c)=>{
  await open(p);await start(p);const old=await read(p);
  const other=await c.newPage();await other.goto(url);await other.waitForFunction(()=>window.safetyTest);await other.evaluate(async()=>{window.a=await safetyTest.connect("primary",{testOnly:true});window.calls=0});
  // Second page supersedes the old head; stale caller never gets a sample callback.
  await clock(other,"open",R(0,"B",T+1000),false);const newHead=await read(p);
  const count=await p.evaluate(()=>calls);const error=await p.evaluate(async()=>{try{await a.dispatch({kind:"end"},()=>{calls++;return {capture:{domain:"A",continuous:true,wall:0,before:200,after:200}}});return "accepted"}catch(e){return e.code??e.message}});assert.equal(error,"CONFLICT");assert.equal(await p.evaluate(()=>calls),count);assert.deepEqual(await read(p),newHead);
  await p.evaluate(()=>a.refresh());assert.equal(await p.evaluate(()=>a.get().plan),null);
  // Already observed loss in a guarded clock-only operation is never ignored.
  await clock(p,"observe",R(200,"A",T+DAY));const lost=await read(p);assert.equal(lost.clock.lost,true);assert.deepEqual(lost.snapshot,old.snapshot);assert.equal(lost.safety.guard,null);
  await other.close();
 });
 await scenario(async(p)=>{
  await open(p);await start(p);const before=await read(p);
  // Simulate renderer/process death after acquisition: final IDB write aborts.
  const error=await p.evaluate(async()=>{try{await a.clock("observe",()=>{calls++;const put=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const x=put.apply(this,args);this.transaction.abort();return x};return {domain:"A",continuous:false,wall:0,before:100,after:100}});return "accepted"}catch(e){return e.code??e.message}});assert.equal(error,"ABORTED");const guard=await read(p);assert(guard.safety.guard);assert.deepEqual(guard.snapshot,before.snapshot);
  await p.reload();await p.waitForFunction(()=>window.safetyTest);await p.evaluate(async()=>{window.a=await safetyTest.connect("primary",{testOnly:true});window.calls=0});assert.equal(await p.evaluate(()=>a.get().reason),"unresolved-observation");const denied=await p.evaluate(async()=>{try{await a.clock("open",()=>{calls++;return null},()=>true);return "accepted"}catch(e){return e.code}});assert.equal(denied,"HOLD");assert.equal(await p.evaluate(()=>calls),0);assert.deepEqual(await read(p),guard);
  const e=before.journal.findLast(x=>x.receipt).action.envelope;assert.equal((await p.evaluate(e=>a.retry(e),e)).duplicate,true);assert.deepEqual(await read(p),guard);
 });
 await scenario(async(p)=>{
  await open(p);const before=await read(p);
  // Failed reservation readback: no observation callback may run.
  await p.evaluate(()=>{const put=IDBObjectStore.prototype.put,get=IDBObjectStore.prototype.get;let armed=false;IDBObjectStore.prototype.put=function(...args){const v=put.apply(this,args),tx=this.transaction,done=tx.oncomplete;tx.oncomplete=function(e){armed=true;return done.call(this,e)};return v};IDBObjectStore.prototype.get=function(...args){if(armed&&this.transaction.mode==="readonly"){armed=false;throw new DOMException("arm readback","UnknownError")}return get.apply(this,args)}});
  const n=await p.evaluate(()=>calls);const code=await p.evaluate(async()=>{try{await a.clock("observe",()=>{calls++;return null});return "accepted"}catch(e){return e.code}});assert.equal(code,"COMMIT_UNCONFIRMED");assert.equal(await p.evaluate(()=>calls),n);const guard=await read(p);assert(guard.safety.guard);assert.deepEqual(guard.snapshot,before.snapshot);assert.deepEqual(guard.journal,before.journal);
  await p.evaluate(()=>a.reconcile());assert.equal(await p.evaluate(()=>a.get().reason),"unresolved-observation");assert.deepEqual(await read(p),guard);assert.equal(await p.evaluate(()=>calls),n);
 });
 await scenario(async(p)=>{
  await open(p);await start(p);const before=await read(p);
  // Fault the readback of the final transaction, not reservation.
  const error=await p.evaluate(async()=>{try{await a.clock("observe",()=>{calls++;const put=IDBObjectStore.prototype.put,get=IDBObjectStore.prototype.get;let armed=false;IDBObjectStore.prototype.put=function(...args){const v=put.apply(this,args),tx=this.transaction,done=tx.oncomplete;tx.oncomplete=function(e){armed=true;return done.call(this,e)};return v};IDBObjectStore.prototype.get=function(...args){if(armed&&this.transaction.mode==="readonly"){armed=false;throw new DOMException("readback","UnknownError")}return get.apply(this,args)};return {domain:"A",continuous:true,wall:0,before:100,after:100}});return "accepted"}catch(e){return e.code}});assert.equal(error,"COMMIT_UNCONFIRMED");const persisted=await read(p);assert.equal(persisted.clock.latch,"wall-discontinuity");assert.deepEqual(persisted.snapshot,before.snapshot);assert.equal(persisted.safety.guard,null);assert(await p.evaluate(()=>a.hasPending()));
  const count=await p.evaluate(()=>calls);await p.evaluate(()=>a.reconcile());assert.deepEqual(await read(p),persisted);assert.equal(await p.evaluate(()=>calls),count);assert.equal(await p.evaluate(()=>a.get().plan),null);
 });
 console.log("ALPHA05_LOCAL_SAFETY_PASS "+JSON.stringify({engine:name,earlyHoldObservedCommit:true,lazyNotSampled:true,armReadbackHold:true,staleBeforeSample:true,lossPersisted:true,crashReopenHold:true,readbackRecovery:true,exactRetryReadOnly:true,restoreAudit:true,paidPolicy:true}));
 }finally{await b?.close();await new Promise(r=>server.close(r));}
}
test("Chromium targeted safety delta",{timeout:180000},()=>run(chromium,"chromium"));test("WebKit targeted safety delta",{timeout:180000},()=>run(webkit,"webkit"));
