// Separate versioned synthetic partition. PR79 reservation protocol, PR78 recovery, PR71 world.
import * as clock from "./adapter.mjs";
import {sample,stepClock} from "../alpha05-local-clock-01/clock.mjs";
import {equals} from "../pwa-preview-integrated-01/save-model.mjs";
export {equals};
export const slots=Object.freeze(["primary","restored"]);
const assert=(v,m)=>{if(!v)throw Error(m)};
const hex=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,"0")).join("");
const validId=x=>typeof x==="string"&&/^[0-9a-f]{16}$/.test(x);
const pure=({slot,slotId,lineage,safety,...r})=>r;
const wrap=(r,p,safety=r.safety)=>({...p,slot:r.slot,slotId:r.slotId,lineage:r.lineage,safety});
export function validate(r,slot=r?.slot){
 assert(r&&slots.includes(slot)&&r.slot===slot&&validId(r.slotId)&&r.lineage===r.partition&&r.safety&&Object.keys(r.safety).sort().join(",")==="generation,guard,mode"&&r.safety.mode==="alpha07-local-domain-test-v2"&&Number.isSafeInteger(r.safety.generation)&&r.safety.generation>=0,"safety-identity");
 clock.validateRecord(pure(r));const g=r.safety.guard;
 assert(g===null||g&&Object.keys(g).sort().join(",")==="generation,id,kind,seq"&&validId(g.id)&&g.generation===r.safety.generation&&g.seq===r.journal.length&&["clock","command","recovery"].includes(g.kind),"observation-guard");return r;
}
export function fresh(slot){assert(slots.includes(slot),"slot");const p=hex();return validate({...clock.fresh(p),slot,slotId:hex(),lineage:p,safety:{mode:"alpha07-local-domain-test-v2",generation:0,guard:null}});}
export function arm(r,kind){validate(r);assert(!r.safety.guard,"observation-unresolved");const generation=r.safety.generation+1;return validate(wrap(r,pure(r),{...r.safety,generation,guard:{id:hex(),generation,kind,seq:r.journal.length}}));}
export function release(r,out){validate(r);assert(r.safety.guard,"guard-required");return validate(wrap(r,pure(out),{...r.safety,generation:r.safety.generation+1,guard:null}));}
export function envelope(r,i){return clock.envelope(pure(validate(r)),i,"cmd_"+hex());}
export function prior(r,e){return clock.readback(pure(validate(r)),e);}
const result=(r,o)=>({...o,record:wrap(r,o.record)});
export function applyClock(r,kind,x,confirm=false){validate(r);return result(r,clock.clockAction(pure(r),kind,x,{seq:r.journal.length,confirm}));}
export function admit(r,e,c,commit){
 validate(r);const first=stepClock(r.clock,{kind:"observe",sample:sample(c)});let used=false;
 const out=clock.transition(pure(r),e,c,first.status==="ready"?(used=true,commit()):null);
 return {out:result(r,out),used};
}
export function follow(r,observations){let p=pure(r);for(const x of observations)p=clock.clockAction(p,"observe",x,{seq:p.journal.length}).record;return wrap(r,p);}
export function applyRecovery(r,id,first,second,confirm){validate(r);assert(r.safety.guard?.kind==="recovery","recovery-reservation");const request=clock.recoveryRequest(pure(r),id,first,second,confirm);return {...result(r,clock.recover(pure(r),request)),request};}
export function recoveryPrior(r,request){return clock.readRecovery(pure(validate(r)),request);}
export function view(r,observed){const v=clock.view(pure(validate(r))),allowed=observed&&!r.safety.guard;return {...v,slot:r.slot,revision:r.snapshot.revision,seq:r.journal.length,session:structuredClone(r.snapshot.session),pending:structuredClone(r.snapshot.pending),exposed:structuredClone(r.snapshot.exposed),recalls:r.snapshot.events.length,safetyGeneration:r.safety.generation,reservation:!!r.safety.guard,clockStatus:allowed?v.clockStatus:"hold",reason:r.safety.guard?"unresolved-observation":allowed?v.reason:"fresh-observation-required",plan:allowed?v.plan:null};}
const canonical=v=>v===null||typeof v!=="object"?JSON.stringify(v):Array.isArray(v)?"["+v.map(canonical).join(",")+"]":"{"+Object.keys(v).sort().map(k=>JSON.stringify(k)+":"+canonical(v[k])).join(",")+"}";
const hash=async x=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(canonical(x)))),v=>v.toString(16).padStart(2,"0")).join("");
const FORMAT="wor12d-alpha07-local-domain-test";
export async function backup(r){validate(r);const body={format:FORMAT,version:2,payload:structuredClone(r)};return JSON.stringify({...body,sha256:await hash(body)});}
export async function inspect(raw){assert(typeof raw==="string"&&raw.length<=4194304,"backup-size");const b=JSON.parse(raw);assert(b&&Object.keys(b).sort().join(",")==="format,payload,sha256,version"&&b.format===FORMAT&&b.version===2,"backup-format");const {sha256,...body}=b;assert(await hash(body)===sha256,"backup-digest");return validate(body.payload);}
export async function restore(raw){const r=await inspect(raw);return validate({...structuredClone(r),slot:"restored",slotId:hex()},"restored");}
