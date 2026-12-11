import {makeSampler} from "../native-host.mjs";
import {freshClock,stepClock,localBoundary,POLICY} from "../../alpha05-local-clock-01/clock.mjs";
import {maxBytes} from "../manual-backup.mjs";
const profile="device-qa-1";
const maxEntries=4096;
const lockProtocol="web-lock-v1";
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function requireState(value,reason){if(!value)throw Error(reason)}
const uuid=id=>typeof id==="string"&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id);
const fields=(value,keys)=>value&&Object.getPrototypeOf(value)===Object.prototype&&
  Reflect.ownKeys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key));
export function committedReservation(record){
  const g=record?.guard;
  const last=record?.entries?.at(-1);
  return g?.phase==="staged" && uuid(g.id) && Number.isSafeInteger(g.baseRevision) &&
    g.baseRevision>=0 && last?.reservation===g.id &&
    last.commands.length>0 && g.baseRevision+last.commands.length===record.snapshot.revision;
}
function unsubmittedReservation(record){
  const guard=record?.guard;
  return fields(guard,["id","phase","baseRevision","protocol"])&&guard.protocol===lockProtocol&&
    guard.phase==="reserved"&&uuid(guard.id)&&guard.baseRevision===record.snapshot.revision&&
    !record.entries.some(entry=>entry.reservation===guard.id);
}
export function validateDevice(core,record){
  requireState(fields(record,["profile","entries","guard","snapshot"])&&record.profile===profile&&
    Array.isArray(record.entries)&&record.entries.length<=maxEntries,"기기 기록 형식");
  let clock=freshClock(),entryIndex=0,commandIndex=0,acceptedAtMs=null,commandCount=0;
  for(const entry of record.entries){
    requireState(fields(entry,["action","commands"])||
      (fields(entry,["action","commands","reservation"])&&uuid(entry.reservation)),"시각 기록 항목 형식");
    const action=entry.action;
    requireState(fields(action,["kind","sample","confirm"])&&["open","observe"].includes(action.kind)&&
      typeof action.confirm==="boolean"&&(action.kind==="open"||!action.confirm)&&
      fields(action.sample,["domain","wall","before","after","continuous"]),"시각 표본 형식");
    requireState(Array.isArray(entry.commands)&&entry.commands.length<=2&&entry.commands.length>0,"명령 수");
    commandCount+=entry.commands.length;
  }
  requireState(commandCount===record.snapshot?.revision,"원장 명령 수 불일치");
  core.validate(record.snapshot,(prefix,row,paidTimes)=>{
    const entry=record.entries[entryIndex],command=entry.commands[commandIndex];
    if(commandIndex===0){
      const result=stepClock(clock,entry.action);
      requireState(result.status==="ready"&&!localBoundary(prefix,result,paidTimes),"시각 증거 불일치");
      acceptedAtMs=result.localMs;
      clock=result.clock;
    }
    requireState(equal(command,row.command)&&row.acceptedAtMs===acceptedAtMs,"원장 명령 불일치");
    if(command.kind==="recall")requireState(command.event.occurredAtMs===acceptedAtMs,"회상 시각");
    if(++commandIndex===entry.commands.length){entryIndex++;commandIndex=0;}
  });
  const guard=record.guard;
  requireState(guard===null||uuid(guard)||
    (guard?.phase==="reserved"&&uuid(guard.id)&&guard.baseRevision===record.snapshot.revision)||
    committedReservation(record),"저장 예약 증거 불일치");
  return clock;
}
export function deviceStore(db,core,key){
  const locks=navigator.locks;
  const lockName="wor12d-device-write:"+key;
  const visible=()=>document.visibilityState==="visible";
  const newSampler=()=>makeSampler({wall:()=>Date.now(),mono:()=>performance.now(),
    newDomain:()=>"device-"+crypto.randomUUID().replaceAll("-",""),visible});
  let sampler=newSampler(),retiredDomain=null;
  const retire=()=>sampler.invalidate("lifecycle");
  document.addEventListener("visibilitychange",()=>{if(document.hidden)retire()});
  window.addEventListener("pagehide",retire);
  document.addEventListener("freeze",retire);
  window.addEventListener("pageshow",e=>{if(e.persisted)retire()});
  const read=()=>new Promise((resolve,reject)=>{
    const r=db.transaction("profiles").objectStore("profiles").get(key);
    r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
  });
  async function swap(previous,next,beforeWrite=()=>true){
    const tx=db.transaction("profiles","readwrite");
    const store=tx.objectStore("profiles");
    const complete=new Promise((resolve,reject)=>{
      tx.oncomplete=resolve;
      tx.onabort=()=>reject(Error("저장 충돌 · 다시 열어 주세요"));
    });
    const check=store.get(key);
    check.onsuccess=()=>{
      if(!equal(previous,check.result)||!beforeWrite()){tx.abort();return}
      if(previous===undefined)store.add(next,key);else store.put(next,key);
    };
    await complete;
    requireState(equal(await read(),next),"저장 결과 확인 필요");
  }
  async function commit(current,commands){
    if(!locks)return commitRecord(current,commands,false);
    return locks.request(lockName,{ifAvailable:true},lock=>{
      requireState(lock,"다른 창에서 기록을 저장하고 있습니다. 다시 열어 주세요.");
      return commitRecord(current,commands,true);
    });
  }
  async function commitRecord(current,commands,hasLock){
    const previous=await read();
    if(previous===undefined) {
      requireState(!current && !commands.length,"기록 누락");
      const record={profile,entries:[],guard:null,snapshot:core.initial()};
      await swap(undefined,record);
      return record.snapshot;
    }
    const clock=validateDevice(core,previous);
    requireState(previous.guard===null && equal(current,previous.snapshot),"미확정 저장 또는 다른 창의 변경");
    const required=commands.some(command=>command.kind==="prepare")?2:1;
    requireState(previous.entries.length+required<=maxEntries,
      "이 시험 슬롯의 용량에 도달했습니다. 저장한 기록은 백업할 수 있습니다.");
    requireState(visible(),"앱으로 돌아온 뒤 다시 시도해 주세요.");
    if(sampler.status().reason==="lifecycle"){
      // The previous execution domain remains retired. Only its last durable
      // wall/monotonic pair may support a short handoff in this document.
      const retired=sampler.status().domain;
      if(clock.last?.domain===retired)retiredDomain=retired;
      sampler.dispose();
      sampler=newSampler();
    }
    const live=sampler, domain=live.status().domain;
    requireState(live.status().continuous,"시각 세션 종료 · 다시 열어 주세요");
    const opening=clock.epoch?.domain!==domain;
    const shortHandoff=reading=>{
      if(!reading||!clock.last||clock.last.domain!==retiredDomain)return false;
      const elapsed=reading.after-clock.last.tick,wallGap=reading.wall-clock.last.wall;
      return elapsed>=0&&elapsed<=300000&&wallGap>=0&&wallGap<=300000&&
        Math.abs(elapsed-wallGap)<=POLICY.toleranceMs;
    };
    const confirmed=opening&&!shortHandoff({after:Math.floor(performance.now()),wall:Date.now()});
    if(confirmed&&!confirm("내부 시험에 이 기기의 시각을 사용합니다. 날짜와 시각이 정확합니까?"))throw Error("기기 시각 확인 보류");
    const guard={id:crypto.randomUUID(),phase:"reserved",baseRevision:current.revision};
    if(hasLock)guard.protocol=lockProtocol;
    const reserved={...previous,guard};
    await swap(previous,reserved,()=>live.status().continuous&&visible());
    const reading=live.read();
    if(live.status().reason==="lifecycle"||(opening&&!confirmed&&!shortHandoff(reading))){
      // No command was submitted. CAS restores exactly the prior journal.
      await swap(reserved,previous);
      throw Error("기기 시각을 다시 확인해야 합니다. 앱을 다시 열어 주세요.");
    }
    let staged;
    try {
      const action={kind:opening?"open":"observe",sample:reading,confirm:confirmed};
      const result=stepClock(clock,action);
      requireState(result.status==="ready",result.reason);
      requireState(!localBoundary(current,result),"복습 경계 재확인 필요 · 다시 열어 주세요");
      let state=current;
      for(const command of commands){
        if(command.kind==="recall")command.event.occurredAtMs=result.localMs;
        state=core.stage(state,command,state.revision,result.localMs).snapshot;
      }
      staged={...reserved,guard:{...guard,phase:"staged"},snapshot:state,
        entries:[...previous.entries,{action,commands,reservation:guard.id}]};
      validateDevice(core,staged);
      requireState(live.status().continuous,"시각 연속성 손실");
    } catch(error){await swap(reserved,previous);throw error}
    // From this point a failed readback cannot tell us whether the transaction committed.
    await swap(reserved,staged,()=>live.status().continuous&&visible());
    requireState(live.status().continuous,"저장 후 재확인 필요");
    await swap(staged,{...staged,guard:null},()=>live.status().continuous&&visible());
    retiredDomain=null;
    return staged.snapshot;
  }
  async function reconcileRecord(expected,hasLock){
    const previous=await read();
    validateDevice(core,previous);
    requireState(equal(previous,expected)&&(committedReservation(previous)||hasLock&&unsubmittedReservation(previous)),
      "확인 가능한 저장 증거가 없습니다. 앱을 다시 열어 주세요.");
    const confirmed={...previous,guard:null};
    await swap(previous,confirmed);
    return confirmed;
  }
  function reconcile(expected){
    if(!locks)return reconcileRecord(expected,false);
    return locks.request(lockName,{ifAvailable:true},lock=>lock?reconcileRecord(expected,true):null);
  }
  const canDiscardReservation=record=>Boolean(locks&&unsubmittedReservation(record));
  return {read,commit,reconcile,canDiscardReservation};
}
async function digestRecord(record){
  const bytes=new TextEncoder().encode(JSON.stringify(record));
  requireState(bytes.length<=maxBytes-96,"백업 크기 제한");
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),v=>v.toString(16).padStart(2,"0")).join("");
}
export async function packDevice(core,record){
  validateDevice(core,record);
  return JSON.stringify({record,digest:await digestRecord(record)});
}
export async function unpackDevice(core,raw){
  if(new TextEncoder().encode(raw).length>maxBytes)throw Error("백업 크기 제한");
  const {record,digest}=JSON.parse(raw);
  requireState(await digestRecord(record)===digest,"기기 백업 검증 실패");
  validateDevice(core,record);
  return record;
}
