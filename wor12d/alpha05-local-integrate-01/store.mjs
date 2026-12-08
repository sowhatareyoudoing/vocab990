import {fresh,validateRecord,transition,clockAction,viewRecord,envelope,equals,forkRestore,exportBackup,inspectBackup,slots} from "./record.mjs";
export const DB_PREFIX="wor12d-alpha05-local-integrate-v1-";
const STORE="trial",KEY="aggregate",VERSION=1;
const assert=(v,m)=>{if(!v)throw Error(m)};
const err=(code,cause)=>Object.assign(new Error(code+(cause?": "+cause.message:"")),{code});
const fail=e=>e?.code?e:err("HOLD",e);
// Only the exact local owner-test origin is authorized. No hosted origin has been approved.
export const LOCAL_ORIGIN="http://127.0.0.1:18768";
const HOSTED_ORIGINS=Object.freeze([]);
export function allowedOrigin(loc=location,secure=globalThis.isSecureContext){
 return secure===true&&loc.pathname==="/wor12d-alpha05-local-integrate/"&&(loc.origin===LOCAL_ORIGIN||HOSTED_ORIGINS.includes(loc.origin));
}
const unconfirmed=(cause,details)=>Object.assign(err("COMMIT_UNCONFIRMED",cause),details);
const aborted=cause=>err("ABORTED",cause);
function openDb(slot,seed=null){
 assert(slots.includes(slot),"slot-invalid");
 return new Promise((resolve,reject)=>{
  let r,missing=false,created=false,blocked=false,problem=null,upgradeAborted=false;
  try{r=indexedDB.open(DB_PREFIX+slot,VERSION);}catch(e){reject(fail(e));return;}
  r.onblocked=()=>{blocked=true;reject(err("HOLD",Error("db-blocked")));};
  r.onupgradeneeded=e=>{
   r.transaction.addEventListener("abort",()=>{upgradeAborted=true;});
   if(blocked||e.oldVersion!==0||!seed){missing=!blocked&&e.oldVersion===0&&!seed;try{r.transaction.abort();}catch{}return;}
   try{validateRecord(seed,slot);r.result.createObjectStore(STORE).add(structuredClone(seed),KEY);created=true;}catch(e){problem=e;try{r.transaction.abort();}catch{}}
  };
  r.onerror=()=>{const cause=problem||r.error||Error("open-failed");
   reject(missing&&!blocked&&r.error?.name==="AbortError"?err("ABSENT"):seed&&upgradeAborted?aborted(cause):seed&&created?unconfirmed(cause,{creation:structuredClone(seed)}):err("HOLD",cause));
  };
  r.onsuccess=()=>{const db=r.result;if(blocked){db.close();return;}if(seed&&!created){db.close();reject(err("EXISTS"));return;}if(db.version!==VERSION||db.objectStoreNames.length!==1||!db.objectStoreNames.contains(STORE)){db.close();reject(seed&&created?unconfirmed(Error("db-schema"),{creation:structuredClone(seed)}):err("HOLD",Error("db-schema")));return;}resolve(db);};
 });
}
function transact(db,mode,fn,{afterPut}={}){
 return new Promise((resolve,reject)=>{
  let tx,output,problem;
  try{tx=mode==="readwrite"?db.transaction(STORE,mode,{durability:"strict"}):db.transaction(STORE,mode);}catch(e){reject(fail(e));return;}
  tx.oncomplete=()=>resolve(output);
  tx.onabort=()=>reject(problem?.code==="REJECT"||problem?.code==="CONFLICT"?problem:mode==="readwrite"?aborted(problem||tx.error||Error("transaction-aborted")):problem||err("HOLD",tx.error||Error("transaction-aborted")));
  tx.onerror=()=>{};
  try{const s=tx.objectStore(STORE),r=s.get(KEY);r.onsuccess=()=>{
    try{const value=r.result;assert(value!==undefined,"record-missing");output=fn(value);
      if(output.write){s.put(output.record,KEY);afterPut?.(tx);}
    }catch(e){problem=fail(e);try{tx.abort();}catch{}}
  };}catch(e){problem=fail(e);try{tx.abort();}catch{reject(mode==="readwrite"?err("HOLD",Error("transaction-state-unknown")):problem);}}
 });
}
const read=(db,slot)=>transact(db,"readonly",v=>({record:validateRecord(v,slot)})).then(x=>x.record);

export async function connect(slot,{create=false,restore=null,onHold=()=>{},afterPut,source,testOnly=false}={}){
 assert(allowedOrigin(),"HOLD: isolated secure origin and exact route required");
 assert(testOnly===true&&typeof source==="function","synthetic-source-only");
 assert(slots.includes(slot)&&!(create&&restore),"slot-invalid");
 assert(!create||slot==="primary","creation-primary-only");
 const seed=restore?(assert(slot==="restored","restore-slot"),forkRestore(await inspectBackup(restore))):create?fresh(slot):null;
 const db=await openDb(slot,seed);let current,closed=false,held=false,stale=false,busy=false,pending=null,observed=false,activeDomain=null;const issued=new Map();
 const hold=e=>{held=true;observed=false;onHold(e);};
 const lastReceipt=()=>current.journal.findLast(x=>x.receipt)?.receipt??null;
 const render=(rec=lastReceipt(),dup=false)=>viewRecord(current,rec,dup,observed&&!held&&!stale&&!pending);
 db.onversionchange=()=>{closed=true;db.close();hold(err("HOLD",Error("version-change")));};
 db.onclose=()=>{closed=true;hold(err("HOLD",Error("connection-closed")));};
 try{current=await read(db,slot);if(seed)assert(equals(current,seed),"creation-readback");}catch(e){db.close();throw seed?unconfirmed(e,{creation:structuredClone(seed)}):fail(e);}
 const identity=v=>{assert(v.slotId===current.slotId&&v.lineage===current.lineage,"slot-identity-changed");assert(v.snapshot.revision>=current.snapshot.revision&&v.journal.length>=current.journal.length,"revision-rollback");assert(equals(v.journal.slice(0,current.journal.length),current.journal),"history-divergence");};
 const healthy=()=>{if(held||closed||pending)throw err("HOLD");if(stale)throw err("CONFLICT");};
 const exclusive=async fn=>{healthy();if(busy)throw err("CONFLICT");busy=true;try{return await fn();}catch(e){if(e.code==="CONFLICT"){stale=true;observed=false;}else if(e.code!=="REJECT"){hold(fail(e));}throw e;}finally{busy=false;}};
 const sameHead=v=>{if(v.journal.length!==current.journal.length||v.snapshot.revision!==current.snapshot.revision||v.snapshot.world.revision!==current.snapshot.world.revision)throw err("CONFLICT",Error("clock-sequence-cas"));};
 const cloneSample=phase=>{try{return structuredClone(source(phase));}catch{return null;}};
 // A clock-only action is a write, including a refused open or observed discontinuity.
 const clock= (kind,x,seq,confirm=false)=>exclusive(async()=>{
  const candidate=structuredClone(x);
  const result=await transact(db,"readwrite",raw=>{const v=validateRecord(raw,slot);identity(v);sameHead(v);if(seq!==v.journal.length)throw err("CONFLICT",Error("confirmation-seq"));if(kind!=="open"&&!activeDomain)throw err("REJECT",Error("new-domain-open-required"));if(kind!=="open"&&candidate?.domain!==activeDomain&&candidate?.domain!==undefined)throw err("REJECT",Error("host-domain-mismatch"));return clockAction(v,kind,candidate,seq,confirm);},{afterPut});
  return confirmResult(result,null,kind==="open"&&candidate?.domain&&!current.clock.domains.includes(candidate.domain)?candidate.domain:null);
 });
 const issue=i=>{healthy();assert(issued.size<128,"issued-limit");let e;try{e=envelope(current,i);}catch(cause){throw err("REJECT",cause);}issued.set(e.id,structuredClone(e));return e;};
 const execute=e=>exclusive(async()=>{
  const known=issued.get(e.id)||current.journal.find(x=>x.receipt&&x.action.envelope?.id===e.id)?.action.envelope;
  if(!known||!equals(known,e))throw err("REJECT",Error("unissued-or-conflicting-envelope"));
  // For a known duplicate no capture or commit sample is taken.
  const historical=current.journal.some(x=>x.receipt&&x.action.envelope?.id===e.id);if(!historical&&(!activeDomain||!observed))throw err("REJECT",Error("new-observation-required"));const capture=historical?null:cloneSample("capture");
  const result=await transact(db,"readwrite",raw=>{
   const v=validateRecord(raw,slot);identity(v);
   const prior=v.journal.find(x=>x.receipt&&x.action.envelope?.id===e.id);
   if(!prior){sameHead(v);if(!activeDomain||!observed)throw err("REJECT",Error("new-observation-required"));if(e.seq!==v.journal.length||e.revision!==v.snapshot.revision||e.worldRevision!==v.snapshot.world.revision)throw err("CONFLICT",Error("clock-sequence-cas"));}
   try{return transition(v,e,capture&&capture.domain!==activeDomain?{...capture,continuous:false}:capture,()=>{const x=cloneSample("commit");return x&&x.domain!==activeDomain?{...x,continuous:false}:x;});}catch(cause){throw err("REJECT",cause);}
  },{afterPut});
  return confirmResult(result,e);
 });
 async function confirmResult(result,e,newDomain=null){
  // Always retain exact candidate prefix, including clock-only rows, after oncomplete.
  pending={result:structuredClone(result),envelope:structuredClone(e),newDomain};
  try{return await verifyPending();}catch(cause){throw unconfirmed(cause,{commandId:e?.id??null});}
 }
 async function verifyPending(){
  assert(pending,"no-pending-confirmation");const {result,envelope:e,newDomain}=pending;
  const actual=await read(db,slot);identity(actual);
  assert(actual.journal.length>=result.record.journal.length&&equals(actual.journal.slice(0,result.record.journal.length),result.record.journal),"commit-readback");
  if(e){const found=actual.journal.find(x=>x.action.envelope?.id===e.id);assert(found&&equals(found.action.envelope,e)&&equals(found.receipt,result.receipt),"receipt-readback");issued.delete(e.id);}
  if(result.duplicate&&actual.journal.length!==current.journal.length)observed=false;current=actual;pending=null;held=false;stale=false;if(newDomain)activeDomain=newDomain;
  // If another tab appended a row before readback, require a new observation.
  if(!result.duplicate)observed=actual.journal.length===result.record.journal.length&&!!activeDomain;
  return {...render(result.receipt,result.duplicate),outcome:result.status,outcomeReason:result.reason??null};
 }
 async function reconcile(){if(!pending||closed||busy)throw err("HOLD",Error("read-only-confirmation-unavailable"));busy=true;try{return await verifyPending();}catch(cause){const e=unconfirmed(cause,{commandId:pending.envelope?.id??null});hold(e);throw e;}finally{busy=false;}}
 const api=Object.freeze({get:()=>render(),snapshot:()=>structuredClone(current),clock,issue,execute,dispatch:i=>execute(issue(i)),hasPending:()=>pending!==null,reconcile,
 retryLast:()=>{healthy();const e=current.journal.findLast(x=>x.receipt)?.action.envelope;if(!e)throw err("REJECT",Error("no-receipt"));return execute(structuredClone(e));},
 refresh:async()=>{if(held||closed||pending||busy)throw err("HOLD");busy=true;try{const v=await read(db,slot);identity(v);current=v;stale=false;observed=false;return render();}catch(e){hold(fail(e));throw e;}finally{busy=false;}},
 backup:()=>exclusive(async()=>{const v=await read(db,slot);identity(v);if(v.journal.length!==current.journal.length)observed=false;current=v;return exportBackup(v);}),
 close:()=>{closed=true;db.close();}});
 return api;
}
export async function verifyCreation(seed,options={}){
 validateRecord(seed,seed.slot);const a=await connect(seed.slot,options);
 try{const v=a.snapshot();assert(v.slotId===seed.slotId&&v.lineage===seed.lineage&&equals(v.journal.slice(0,seed.journal.length),seed.journal),"creation-identity-or-history");return a;}
 catch(e){a.close();throw unconfirmed(e,{creation:structuredClone(seed)});}
}
