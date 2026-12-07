import {fresh,validateRecord,transition,capture,viewRecord,envelope,equals,forkRestore,exportBackup,inspectBackup,slots} from "./time-record.mjs";
export const DB_PREFIX="wor12d-alpha03-conditional-time-v1-";
const STORE="trial",KEY="aggregate",VERSION=1;
const assert=(v,m)=>{if(!v)throw Error(m)};
const err=(code,cause)=>Object.assign(new Error(code+(cause?": "+cause.message:"")),{code});
const fail=e=>e?.code?e:err("HOLD",e);
// Only the exact local owner-test origin is authorized. No hosted origin has been approved.
export const LOCAL_ORIGIN="http://127.0.0.1:18764";
const HOSTED_ORIGINS=Object.freeze([]);
export function allowedOrigin(loc=location,secure=globalThis.isSecureContext){
 return secure===true&&loc.pathname==="/wor12d-alpha03-integrate/"&&(loc.origin===LOCAL_ORIGIN||HOSTED_ORIGINS.includes(loc.origin));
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
export async function connect(slot,{create=false,restore=null,onHold=()=>{},afterPut,clock=null,testOnly=false}={}){
 assert(allowedOrigin(),"HOLD: isolated secure origin and exact route required");
 assert(slots.includes(slot),"slot-invalid");
 assert(!(create&&restore),"creation-mode");
 assert(!(create||restore)||testOnly===true&&typeof clock==="function","test-only-creation");
 const seed=restore?(assert(slot==="restored","restore-slot"),forkRestore(await inspectBackup(restore))):create?fresh(slot):null;
 const db=await openDb(slot,seed);let current,closed=false,held=false,stale=false,busy=false,pending=null;const issued=new Map();
 const hold=e=>{held=true;onHold(e);};
 const highest=new Map();
 function evidence(phase){
  if(!testOnly||typeof clock!=="function")return {anchor:null,reading:null};
  const e=clock(phase)??{},x=e.reading;
  if(x&&typeof x.domain==="string"&&typeof x.scope==="string"&&Number.isSafeInteger(x.tickMs)&&x.continuous===true){
   const k=JSON.stringify([x.domain,x.scope]),old=highest.get(k);
   if(old!==undefined&&x.tickMs<old)return {anchor:e.anchor,reading:{...x,continuous:false},hostReason:"host-monotonic-regression"};
   highest.set(k,x.tickMs);
  }
  return {anchor:e.anchor??null,reading:x??null};
 }
 function render(rec=null,dup=false){let ev;try{ev=evidence("view");}catch{ev={};}const v=viewRecord(current,rec,dup,ev);if(ev.hostReason)return {...v,time:{status:"hold",reason:ev.hostReason},plan:null};return v;}
 db.onversionchange=()=>{closed=true;db.close();hold(err("HOLD",Error("version-change")));};
 db.onclose=()=>{closed=true;hold(err("HOLD",Error("connection-closed")));};
 try{current=await read(db,slot);if(seed)assert(equals(current,seed),"creation-readback");}catch(e){db.close();throw seed?unconfirmed(e,{creation:structuredClone(seed)}):fail(e);}
 const identity=v=>{assert(v.slotId===current.slotId&&v.lineage===current.lineage,"slot-identity-changed");assert(v.snapshot.revision>=current.snapshot.revision,"revision-rollback");assert(equals(v.journal.slice(0,current.journal.length),current.journal),"history-divergence");};
 const healthy=()=>{if(held||closed||pending)throw err("HOLD");};
 const issue=i=>{healthy();if(stale)throw err("CONFLICT");assert(issued.size<128,"issued-limit");const e=envelope(current,i);assert(!issued.has(e.id),"command-id-collision");issued.set(e.id,structuredClone(e));return e;};
 const exclusive=async fn=>{healthy();if(busy)throw err("CONFLICT");busy=true;try{return await fn();}catch(e){if(e.code==="CONFLICT")stale=true;else if(e.code!=="REJECT"&&e.code!=="TIME_HOLD"){hold(fail(e));}throw e;}finally{busy=false;}};
 const execute=e=>exclusive(async()=>{
  const known=issued.get(e.id)||current.journal.find(x=>x.envelope.id===e.id)?.envelope;
  if(!known||!equals(known,e))throw err("REJECT",Error("unissued-or-conflicting-envelope"));
  // Capture at intent receipt, before entering the authoritative transaction. Old receipt lookup still wins.
  let captured=null,captureReason=null;
  if(!current.journal.some(x=>x.envelope.id===e.id)){
   try{const ev=evidence("capture");captured=capture(current,e,ev.anchor,ev.reading);captureReason=ev.hostReason??(captured.status==="hold"?captured.reason:null);}catch(cause){captureReason=cause.message;}
  }
  const result=await transact(db,"readwrite",raw=>{
   const v=validateRecord(raw,slot);identity(v);
   const prior=v.journal.find(x=>x.envelope.id===e.id);
   if(!prior&&(stale||e.expectedRevision!==v.snapshot.revision||e.expectedWorldRevision!==v.snapshot.world.revision))throw err("CONFLICT",Error("revision-conflict"));
   if(!prior&&captureReason)return {timeHold:captureReason,write:false};
   let next;try{const ev=prior?{}:evidence("commit");if(ev.hostReason)return {timeHold:ev.hostReason,write:false};next=transition(v,e,captured,ev.anchor??null,ev.reading??null);}catch(cause){throw err("REJECT",cause);}
   if(next.status==="hold")return {timeHold:next.reason,write:false};
   return {...next,write:!next.duplicate};
  },{afterPut});
  if(result.timeHold){issued.delete(e.id);throw err("TIME_HOLD",Error(result.timeHold));}
  // oncomplete already fired. Retain the exact candidate and original envelope before readback.
  pending={envelope:structuredClone(e),result:structuredClone(result)};
  try{return await verifyPending();}catch(cause){throw unconfirmed(cause,{commandId:e.id});}
 });
 async function verifyPending(){
  assert(pending,"no-pending-confirmation");const {envelope:e,result}=pending;
  const actual=await read(db,slot);identity(actual);
  assert(actual.snapshot.revision>=result.record.snapshot.revision&&equals(actual.journal.slice(0,result.record.journal.length),result.record.journal),"commit-readback");
  const found=actual.journal.find(x=>x.envelope.id===e.id);assert(found&&equals(found.envelope,e)&&equals(found.receipt,result.receipt),"receipt-readback");
  current=actual;stale=false;issued.delete(e.id);pending=null;held=false;return render(found.receipt,result.duplicate);
 }
 async function reconcile(){
  if(!pending||closed||busy)throw err("HOLD",Error("read-only-confirmation-unavailable"));
  busy=true;try{return await verifyPending();}catch(cause){const e=unconfirmed(cause,{commandId:pending.envelope.id});hold(e);throw e;}finally{busy=false;}
 }
 const api=Object.freeze({get:()=>render(current.journal.at(-1)?.receipt??null),snapshot:()=>structuredClone(current),issue,execute,dispatch:i=>execute(issue(i)),hasPending:()=>pending!==null,reconcile,retryLast:()=>{healthy();const e=current.journal.at(-1)?.envelope;if(!e)throw err("REJECT",Error("no-receipt"));return execute(structuredClone(e));},
 refresh:()=>exclusive(async()=>{const v=await read(db,slot);identity(v);current=v;stale=false;return render(current.journal.at(-1)?.receipt??null);}),
 backup:()=>exclusive(async()=>{const v=await read(db,slot);identity(v);current=v;stale=false;return exportBackup(v);}),
 close:()=>{closed=true;db.close();}});
 return api;
}
// Read-only reopening only. Verify the exact attempted seed and its history prefix, never create.
export async function verifyCreation(seed,options={}){
 validateRecord(seed,seed.slot);
 const a=await connect(seed.slot,{onHold:options.onHold,clock:options.clock,testOnly:options.testOnly});
 try{const v=a.snapshot();assert(v.slotId===seed.slotId&&v.lineage===seed.lineage&&v.snapshot.revision>=seed.snapshot.revision&&equals(v.journal.slice(0,seed.journal.length),seed.journal),"creation-identity-or-history");return a;}
 catch(e){a.close();throw unconfirmed(e,{creation:structuredClone(seed)});}
}
// End of safety coordinator.
