import {fresh,validate as validateRecord,arm,release,envelope,prior,applyClock,admit,follow,applyRecovery,recoveryPrior,view,equals,backup,restore as restoreRecord,slots} from "./record.mjs";
export const DB_PREFIX="wor12d-alpha07-local-domain-v2-";
const STORE="trial",KEY="aggregate",VERSION=1;
const assert=(v,m)=>{if(!v)throw Error(m)};
const err=(code,cause)=>Object.assign(new Error(code+(cause?": "+cause.message:"")),{code});
const fail=e=>e?.code?e:err("HOLD",e);
// Only the exact local owner-test origin is authorized. No hosted origin has been approved.
export const LOCAL_ORIGIN="http://127.0.0.1:18771";
const HOSTED_ORIGINS=Object.freeze([]);
export function allowedOrigin(loc=location,secure=globalThis.isSecureContext){
 return secure===true&&loc.pathname==="/wor12d-alpha07-local-domain/"&&(loc.origin===LOCAL_ORIGIN||HOSTED_ORIGINS.includes(loc.origin));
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


export async function connect(slot,{create=false,restore=null,testOnly=false,afterPut}={}){
 assert(allowedOrigin()&&testOnly===true,"isolated synthetic only");
 assert(slots.includes(slot)&&!(create&&restore)&&(!create||slot==="primary"),"slot");
 const seed=restore?(assert(slot==="restored","restore-slot"),await restoreRecord(restore)):create?fresh(slot):null;
 const db=await openDb(slot,seed);let current,closed=false,busy=false,held=false,pending=null,observed=false,activeDomain=null;const issued=new Map();
 try{current=await read(db,slot);if(seed)assert(equals(current,seed),"creation-readback");}catch(e){db.close();throw seed?unconfirmed(e,{creation:seed}):fail(e);}
 db.onversionchange=()=>{closed=true;db.close();};db.onclose=()=>{closed=true;};
 const identity=v=>{assert(v.slotId===current.slotId&&v.lineage===current.lineage&&v.safety.generation>=current.safety.generation&&v.journal.length>=current.journal.length&&equals(v.journal.slice(0,current.journal.length),current.journal),"identity/history");};
 const head=v=>{identity(v);if(!equals(v,current))throw err("CONFLICT",Error("head-cas"));};
 const ready=()=>{if(closed||held||pending||current.safety.guard)throw err("HOLD",Error("unresolved-observation"));};
 const get=()=>view(current,observed&&!held&&!pending&&!closed);
 const exclusive=async fn=>{if(busy||closed)throw err("HOLD",Error("busy-or-closed"));busy=true;try{return await fn();}finally{busy=false;}};
 async function verify(){
  assert(pending,"no-pending");const actual=await read(db,slot);identity(actual);assert(equals(actual,pending.record),"exact-readback");
  const out=pending;current=actual;pending=null;held=false;
  if(out.domain!==undefined)activeDomain=out.domain;
  observed=out.observed===true&&!current.safety.guard;
  return {...get(),outcome:out.status??"ready",reason:out.reason??get().reason,receipt:out.receipt??null,duplicate:false,request:out.request??null};
 }
 async function commit(result){
  pending=structuredClone(result);try{return await verify();}catch(cause){held=true;observed=false;throw unconfirmed(cause,{phase:result.phase});}
 }
 async function reserve(kind){
  ready();observed=false;
  const result=await transact(db,"readwrite",v=>{validateRecord(v,slot);head(v);return {record:arm(v,kind),write:true,phase:"arm",observed:false};},{afterPut});
  await commit(result);return current.safety.guard.id;
 }
 async function finish(id,fn){
  try{
   const result=await transact(db,"readwrite",v=>{validateRecord(v,slot);head(v);assert(v.safety.guard?.id===id,"guard-id");const out=fn(v);return {...out,record:release(v,out.record),write:true,phase:"finish"};},{afterPut});
   return await commit(result);
  }catch(e){held=true;observed=false;throw e;}
 }
 function acquire(fn){try{return structuredClone(fn());}catch{return null;}}
 // Callbacks are invoked only AFTER a durable reservation. An external pre-sampled value
 // must not be submitted via this API. Use the reserved callback to collect a batch.
 const clockOp=(kind,reader,confirm=()=>false)=>exclusive(async()=>{
  ready();if(!["open","observe","recheck"].includes(kind)||typeof reader!=="function"||typeof confirm!=="function")throw err("REJECT",Error("clock-api"));
  if(kind!=="open"&&!activeDomain)throw err("REJECT",Error("fresh-domain-required"));
  const id=await reserve("clock"),x=acquire(reader),seq=current.journal.length;
  // Confirmation applies to exactly this sample and seq, never a later resample.
  let yes=false;try{yes=confirm(structuredClone(x),seq)===true;}catch{yes=false;}
  return finish(id,v=>{let s=x,domain=activeDomain;
   if(kind==="open"){if(x&&v.clock.domains.includes(x.domain))s={...x,continuous:false};else domain=x?.domain??null;}
   else if(x&&x.domain!==activeDomain)s={...x,continuous:false};
   const out=applyClock(v,kind,s,yes);return {...out,domain,observed:out.status==="ready"};});
 });
 // Acquire both samples and confirmation only after the durable reservation.
 // Reader may await the existing recovery observation period outside IDB.
 // A lifecycle interruption detected before finish must invalidate the pair.
 const recoverOp=(requestId,reader,confirm,isCurrent=()=>false)=>exclusive(async()=>{
  ready();assert(typeof requestId==="string"&&/^[0-9a-f]{16}$/.test(requestId)&&typeof reader==="function"&&typeof confirm==="function"&&typeof isCurrent==="function","recovery-api");
  if(current.journal.some(j=>j.action.kind==="recover"&&j.action.id===requestId))throw err("REJECT",Error("recovery-id-used; read existing request"));
  const id=await reserve("recovery");let pair;
  try{pair=structuredClone(await reader());}catch(e){held=true;observed=false;throw err("HOLD",Error("recovery-observation-unresolved"));}
  let yes=false;try{yes=confirm(structuredClone(pair),current.journal.length)===true;}catch{}
  return finish(id,v=>{
   let currentPair=false;try{currentPair=isCurrent(pair?.second?.domain)===true;}catch{}
   const second=currentPair?pair?.second:pair?.second?{...pair.second,continuous:false}:null;
   const out=applyRecovery(v,requestId,pair?.first??null,second,yes);
   return {...out,domain:out.status==="ready"?pair.second.domain:null,observed:false};
  });
 });
 async function exactRecovery(request){
  const actual=await read(db,slot);identity(actual);const old=recoveryPrior(actual,request);assert(old,"no-exact-recovery");
  if(!equals(actual,current))observed=false;current=actual;
  return {...get(),outcome:old.status,originalStatus:old.originalStatus,reason:old.reason,duplicate:true,request:structuredClone(request)};
 }
 function issue(i){ready();if(!observed||!activeDomain)throw err("REJECT",Error("fresh-observation-required"));const e=envelope(current,i);assert(issued.size<128,"issued-limit");issued.set(e.id,{e:structuredClone(e),generation:current.safety.generation});return e;}
 async function exactRetry(e){
  // Read-only and no time acquisition, even if a durable guard remains.
  const actual=await read(db,slot);identity(actual);const old=prior(actual,e);assert(old,"no-exact-receipt");
  if(!equals(actual,current))observed=false;current=actual;return {...get(),outcome:"duplicate",receipt:old.receipt,duplicate:true};
 }
 const execute=(e,reader,lazy)=>exclusive(async()=>{
  if(prior(current,e))return exactRetry(e);
  ready();const known=issued.get(e.id);if(!known||!equals(known.e,e)||known.generation!==current.safety.generation||!observed||!activeDomain)throw err("REJECT",Error("stale-or-unissued"));
  // CAS BEFORE acquisition. No observed input can be discarded by a stale command.
  const id=await reserve("command");
  const batch=acquire(reader); // {capture, commit?} collected after arm; commit may already have been observed
  const c=batch?.capture??null,hasCommit=!!batch&&Object.hasOwn(batch,"commit"),m=hasCommit?batch.commit:null;
  const result=await finish(id,v=>{
   const safe=x=>x&&x.domain!==activeDomain?{...x,continuous:false}:x;
   const {out,used}=admit(v,e,safe(c),()=>safe(hasCommit?m:acquire(lazy)));
   // PR74 intentionally skips admission observation after early capture HOLD. If a
   // commit sample was already taken, persist it as a separate clock-only row.
   let record=out.record;if(hasCommit&&!used)record=follow(record,[safe(m)]);
   return {...out,record,observed:out.status==="staged"||out.status==="ready"};
  });issued.delete(e.id);return result;
 });
 return Object.freeze({get,snapshot:()=>structuredClone(current),clock:clockOp,issue,execute,dispatch:(i,reader,lazy)=>execute(issue(i),reader,lazy),
  recover:recoverOp,retryRecovery:request=>exclusive(()=>exactRecovery(request)),
  retry:e=>exclusive(()=>exactRetry(e)),hasPending:()=>pending!==null,
  reconcile:()=>exclusive(async()=>{if(!pending)throw err("HOLD",Error("no-pending"));return verify();}),
  refresh:()=>exclusive(async()=>{if(pending||held)throw err("HOLD");const v=await read(db,slot);identity(v);current=v;observed=false;return get();}),
  backup:()=>exclusive(async()=>{if(pending)throw err("HOLD");const v=await read(db,slot);identity(v);current=v;observed=false;return backup(v);}),
  close:()=>{closed=true;db.close();}});
}
