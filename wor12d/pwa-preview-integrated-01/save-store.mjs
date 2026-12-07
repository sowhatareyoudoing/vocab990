import {fresh,validateRecord,transition,viewRecord,envelope,equals,forkRestore,exportBackup,inspectBackup,slots} from "./save-model.mjs";
export const DB_PREFIX="wor12d-alpha02-integrate-v1-";
const STORE="trial",KEY="aggregate",VERSION=1;
const assert=(v,m)=>{if(!v)throw Error(m)};
const err=(code,cause)=>Object.assign(new Error(code+(cause?": "+cause.message:"")),{code});
const fail=e=>e?.code?e:err("HOLD",e);
export function allowedOrigin(loc=location){return isSecureContext&&loc.pathname==="/wor12d-alpha02-integrate/"&&loc.hostname!=="sowhatareyoudoing.github.io"&&loc.hostname!=="";}
function openDb(slot,seed=null){
 assert(slots.includes(slot),"slot-invalid");
 return new Promise((resolve,reject)=>{
  let r,missing=false,created=false,blocked=false,problem=null;
  try{r=indexedDB.open(DB_PREFIX+slot,VERSION);}catch(e){reject(fail(e));return;}
  r.onblocked=()=>{blocked=true;reject(err("HOLD",Error("db-blocked")));};
  r.onupgradeneeded=e=>{
   if(blocked||e.oldVersion!==0||!seed){missing=!blocked&&e.oldVersion===0&&!seed;try{r.transaction.abort();}catch{}return;}
   try{validateRecord(seed,slot);r.result.createObjectStore(STORE).add(structuredClone(seed),KEY);created=true;}catch(e){problem=e;try{r.transaction.abort();}catch{}}
  };
  r.onerror=()=>reject(missing&&!blocked&&r.error?.name==="AbortError"?err("ABSENT"):err("HOLD",problem||r.error||Error("open-failed")));
  r.onsuccess=()=>{const db=r.result;if(blocked){db.close();return;}if(seed&&!created){db.close();reject(err("EXISTS"));return;}if(db.version!==VERSION||db.objectStoreNames.length!==1||!db.objectStoreNames.contains(STORE)){db.close();reject(err("HOLD",Error("db-schema")));return;}resolve(db);};
 });
}
function transact(db,mode,fn,{afterPut}={}){
 return new Promise((resolve,reject)=>{
  let tx,output,problem;
  try{tx=mode==="readwrite"?db.transaction(STORE,mode,{durability:"strict"}):db.transaction(STORE,mode);}catch(e){reject(fail(e));return;}
  tx.oncomplete=()=>resolve(output);
  tx.onabort=()=>reject(problem||err("HOLD",tx.error||Error("transaction-aborted")));
  tx.onerror=()=>{};
  try{const s=tx.objectStore(STORE),r=s.get(KEY);r.onsuccess=()=>{
    try{const value=r.result;assert(value!==undefined,"record-missing");output=fn(value);
      if(output.write){s.put(output.record,KEY);afterPut?.(tx);}
    }catch(e){problem=fail(e);try{tx.abort();}catch{}}
  };}catch(e){problem=fail(e);try{tx.abort();}catch{reject(problem);}}
 });
}
const read=(db,slot)=>transact(db,"readonly",v=>({record:validateRecord(v,slot)})).then(x=>x.record);
export async function connect(slot,{create=false,restore=null,onHold=()=>{},afterPut}={}){
 assert(allowedOrigin(),"HOLD: isolated secure origin and exact route required");
 assert(slots.includes(slot),"slot-invalid");
 assert(!(create&&restore),"creation-mode");
 const seed=restore?(assert(slot==="restored","restore-slot"),forkRestore(await inspectBackup(restore))):create?fresh(slot):null;
 const db=await openDb(slot,seed);let current,closed=false,held=false,stale=false,busy=false;const issued=new Map();
 const hold=e=>{held=true;onHold(e);};
 db.onversionchange=()=>{closed=true;db.close();hold(err("HOLD",Error("version-change")));};
 db.onclose=()=>{closed=true;hold(err("HOLD",Error("connection-closed")));};
 try{current=await read(db,slot);if(seed)assert(equals(current,seed),"creation-readback");}catch(e){db.close();throw fail(e);}
 const identity=v=>{assert(v.slotId===current.slotId&&v.lineage===current.lineage,"slot-identity-changed");assert(v.snapshot.revision>=current.snapshot.revision,"revision-rollback");assert(equals(v.journal.slice(0,current.journal.length),current.journal),"history-divergence");};
 const healthy=()=>{if(held||closed)throw err("HOLD");};
 const issue=i=>{healthy();if(stale)throw err("CONFLICT");assert(issued.size<128,"issued-limit");const e=envelope(current,i);assert(!issued.has(e.id),"command-id-collision");issued.set(e.id,structuredClone(e));return e;};
 const exclusive=async fn=>{healthy();if(busy)throw err("CONFLICT");busy=true;try{return await fn();}catch(e){if(e.code==="CONFLICT")stale=true;else if(e.code!=="REJECT"){hold(fail(e));}throw e;}finally{busy=false;}};
 const execute=e=>exclusive(async()=>{
  const known=issued.get(e.id)||current.journal.find(x=>x.envelope.id===e.id)?.envelope;
  if(!known||!equals(known,e))throw err("REJECT",Error("unissued-or-conflicting-envelope"));
  const result=await transact(db,"readwrite",raw=>{
   const v=validateRecord(raw,slot);identity(v);
   const prior=v.journal.find(x=>x.envelope.id===e.id);
   if(!prior&&(stale||e.expectedRevision!==v.snapshot.revision))throw err("CONFLICT",Error("revision-conflict"));
   let next;try{next=transition(v,e);}catch(cause){throw err("REJECT",cause);}
   return {...next,write:!next.duplicate};
  },{afterPut});
  const actual=await read(db,slot);identity(actual);
  assert(actual.snapshot.revision>=result.record.snapshot.revision&&equals(actual.journal.slice(0,result.record.journal.length),result.record.journal),"commit-readback");
  const found=actual.journal.find(x=>x.envelope.id===e.id);assert(found&&equals(found.envelope,e)&&equals(found.receipt,result.receipt),"receipt-readback");
  current=actual;stale=false;issued.delete(e.id);return viewRecord(current,found.receipt,result.duplicate);
 });
 return Object.freeze({get:()=>viewRecord(current),snapshot:()=>structuredClone(current),issue,execute,dispatch:i=>execute(issue(i)),retryLast:()=>{healthy();const e=current.journal.at(-1)?.envelope;if(!e)throw err("REJECT",Error("no-receipt"));return execute(structuredClone(e));},
 refresh:()=>exclusive(async()=>{const v=await read(db,slot);identity(v);current=v;stale=false;return viewRecord(current);}),
 backup:()=>exclusive(async()=>{const v=await read(db,slot);identity(v);current=v;stale=false;return exportBackup(v);}),
 close:()=>{closed=true;db.close();}});
}
