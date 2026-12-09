import * as time from "./recovery-adapter.mjs";
import {stepClock,sample} from "../alpha05-local-clock-01/clock.mjs";
import {equals} from "../pwa-preview-integrated-01/save-model.mjs";
export {equals};
export const slots=Object.freeze(["primary","restored"]);
const ok=(x,m)=>{if(!x)throw Error(m)};
const hex=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>v.toString(16).padStart(2,"0")).join("");
const validId=x=>typeof x==="string"&&/^[0-9a-f]{16}$/.test(x);
const unwrap=({slot,slotId,lineage,...r})=>r;
export function fresh(slot){ok(slots.includes(slot),"slot");const partition=hex();return {slot,slotId:hex(),lineage:partition,...time.fresh(partition)};}
export function validateRecord(r,slot=r?.slot){ok(r&&slots.includes(slot)&&r.slot===slot&&validId(r.slotId)&&r.lineage===r.partition,"record-slot");time.validateRecord(unwrap(r));return r;}
export function envelope(r,i){validateRecord(r);return time.envelope(unwrap(r),i,"cmd_"+hex());}
const wrap=(r,out)=>({...out,record:validateRecord({slot:r.slot,slotId:r.slotId,lineage:r.lineage,...out.record}),duplicate:out.status==="duplicate"});
export function clockAction(r,kind,x,seq,confirm=false){validateRecord(r);return wrap(r,time.clockAction(unwrap(r),kind,x,{seq,confirm}));}
export function transition(r,e,c,admit){validateRecord(r);const old=time.readback(unwrap(r),e);if(old)return wrap(r,old);
 const first=stepClock(r.clock,{kind:"observe",sample:sample(c)});
 // Sample commit only if the capture is eligible for the second observation.
 return wrap(r,time.transition(unwrap(r),e,c,first.status==="ready"?admit():null));}
export function viewRecord(r,receipt=null,duplicate=false,observed=false){validateRecord(r);const v=time.view(unwrap(r));return {...v,clockStatus:observed?v.clockStatus:"hold",reason:observed?v.reason:"fresh-observation-required",plan:observed?v.plan:null,slot:r.slot,revision:r.snapshot.revision,seq:r.journal.length,receipt:structuredClone(receipt),duplicate,session:structuredClone(r.snapshot.session),pending:structuredClone(r.snapshot.pending),exposed:structuredClone(r.snapshot.exposed),recalls:r.snapshot.events.length};}
export function forkRestore(r){validateRecord(r);return validateRecord({...structuredClone(r),slot:"restored",slotId:hex()},"restored");}
const canonical=v=>v===null||typeof v!=="object"?JSON.stringify(v):Array.isArray(v)?"["+v.map(canonical).join(",")+"]":"{"+Object.keys(v).sort().map(k=>JSON.stringify(k)+":"+canonical(v[k])).join(",")+"}";
const digest=async v=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(canonical(v)))),x=>x.toString(16).padStart(2,"0")).join("");
const FORMAT="wor12d-alpha05-local-integrate-trial",MAX=4*1024*1024;
export async function exportBackup(r){validateRecord(r);const b={format:FORMAT,version:1,payload:structuredClone(r)};return JSON.stringify({...b,sha256:await digest(b)});}
export async function inspectBackup(raw){ok(typeof raw==="string"&&raw.length<=MAX,"backup-size");const b=JSON.parse(raw);ok(b&&Object.keys(b).sort().join(",")==="format,payload,sha256,version"&&b.format===FORMAT&&b.version===1,"backup-format");const {sha256,...body}=b;ok(typeof sha256==="string"&&await digest(body)===sha256,"backup-digest");return structuredClone(validateRecord(b.payload));}

export function recoverRecord(r,first,second,confirm){validateRecord(r);const a=time.recoveryRequest(unwrap(r),hex(),first,second,confirm),out=time.recover(unwrap(r),a);return wrap(r,out);}
