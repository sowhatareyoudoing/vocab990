import * as base from "./local-base.mjs";
import * as clock from "./recovery-adapter.mjs";
import {sample,stepClock} from "../alpha05-local-clock-01/clock.mjs";
export const slots=base.slots,equals=base.equals;
const assert=(v,m)=>{if(!v)throw Error(m)};
const hex=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,"0")).join("");
const validId=x=>typeof x==="string"&&/^[0-9a-f]{16}$/.test(x);
const unwrap=({safety,...r})=>r;
const pure=({slot,slotId,lineage,...r})=>r;
const wrap=(r,safety)=>({...r,safety});
export function validate(r,slot=r?.slot){
 assert(r&&r.safety&&Object.keys(r.safety).sort().join(",")==="generation,guard,lease,mode"&&r.safety.mode==="alpha07-native-review-v1"&&Number.isSafeInteger(r.safety.generation)&&r.safety.generation>=0,"safety-identity");
 base.validateRecord(unwrap(r),slot);
 assert(r.safety.lease===null||typeof r.safety.lease==="string"&&/^device-[0-9a-f]{32}$/.test(r.safety.lease),"lease");
 const g=r.safety.guard;
 assert(g===null||g&&Object.keys(g).sort().join(",")==="generation,id,kind,seq"&&validId(g.id)&&g.generation===r.safety.generation&&g.seq===r.journal.length&&["clock","command"].includes(g.kind),"observation-guard");
 return r;
}
export function fresh(slot){return validate(wrap(base.fresh(slot),{mode:"alpha07-native-review-v1",generation:0,guard:null,lease:null}));}
export function arm(r,kind){validate(r);assert(!r.safety.guard,"observation-unresolved");const generation=r.safety.generation+1;return validate(wrap(unwrap(r),{...r.safety,generation,guard:{id:hex(),generation,kind,seq:r.journal.length}}));}
export function release(r,out,retired=false){validate(r);assert(r.safety.guard,"guard-required");return validate(wrap(out,{...r.safety,generation:r.safety.generation+1,guard:null,lease:retired?null:r.safety.lease}));}
export function envelope(r,i){return base.envelope(unwrap(validate(r)),i);}
export function prior(r,e){return clock.readback(pure(unwrap(validate(r))),e);}
export function applyClock(r,kind,x,confirm=false){return base.clockAction(unwrap(validate(r)),kind,x,r.journal.length,confirm);}
export function admit(r,e,c,commit){
 validate(r);const first=stepClock(r.clock,{kind:"observe",sample:sample(c)});
 let used=false;
 // The callback is invoked at most once and only if actually needed.
 let out=base.transition(unwrap(r),e,c,()=>{used=true;return commit();});
 return {out,used,firstReady:first.status==="ready"};
}
export function follow(r,observations){let current=r;for(const x of observations)current=base.clockAction(current,"observe",x,current.journal.length,false).record;return current;}
export function view(r,observed){const v=base.viewRecord(unwrap(validate(r)),null,false,observed&&!r.safety.guard);return {...v,safetyGeneration:r.safety.generation,reservation:!!r.safety.guard,clockStatus:r.safety.guard?"hold":v.clockStatus,reason:r.safety.guard?"unresolved-observation":v.reason,plan:r.safety.guard?null:v.plan};}
const canonical=v=>v===null||typeof v!=="object"?JSON.stringify(v):Array.isArray(v)?"["+v.map(canonical).join(",")+"]":"{"+Object.keys(v).sort().map(k=>JSON.stringify(k)+":"+canonical(v[k])).join(",")+"}";
const hash=async x=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(canonical(x)))),v=>v.toString(16).padStart(2,"0")).join("");
const FORMAT="wor12d-alpha07-native-review-v1";
export async function backup(r){validate(r);const body={format:FORMAT,version:1,payload:structuredClone(r)};return JSON.stringify({...body,sha256:await hash(body)});}
export async function inspect(raw){assert(typeof raw==="string"&&raw.length<=4194304,"backup-size");const b=JSON.parse(raw);assert(b&&Object.keys(b).sort().join(",")==="format,payload,sha256,version"&&b.format===FORMAT&&b.version===1,"backup-format");const {sha256,...body}=b;assert(await hash(body)===sha256,"backup-digest");return validate(body.payload);}
export async function restore(raw){const r=await inspect(raw);return validate(wrap(base.forkRestore(unwrap(r)),structuredClone(r.safety)),"restored");}

export function recoverClock(r,x,y,yes){validate(r);return base.recoverRecord(unwrap(r),x,y,yes);}

export function claimLease(r,domain){validate(r);assert(r.safety.lease===null&&!r.safety.guard,"lease-already-held");return validate(wrap(unwrap(r),{...r.safety,generation:r.safety.generation+1,lease:domain}));}
