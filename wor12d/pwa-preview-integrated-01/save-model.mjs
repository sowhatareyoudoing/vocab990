import {initial,stage,plan,validate} from "../arch-01/src/core-loop/transaction.mjs";
import {FIXTURES} from "../arch-01/src/core-loop/content.mjs";
import {payload,aggregateCommand,checkNew,project,initialFixture} from "../alpha-world/adapter.mjs";
import assets from "../alpha-world/assets.json" with {type:"json"};
import fixture from "../lexicon/alpha01/fixture.json" with {type:"json"};
import {TERRAIN} from "../world-04/catalog.mjs";

export const PROFILE="wor12d-alpha02-save-synthetic-v1", CLOCK="virtual-ordinal-v1", LIMIT=64;
const T=1796439600000;
const ok=(v,m)=>{if(!v)throw Error(m)};
const exact=(v,ks)=>v!==null&&typeof v==="object"&&Object.getPrototypeOf(v)===Object.prototype&&Reflect.ownKeys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k)&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,k),"value")&&Object.getOwnPropertyDescriptor(v,k).enumerable);
const same=(a,b)=>Object.is(a,b)||(a!==null&&b!==null&&typeof a==="object"&&typeof b==="object"&&Array.isArray(a)===Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&same(a[k],b[k])));
const hex=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>v.toString(16).padStart(2,"0")).join("");
const instant=rev=>({event:T+rev*1000,accepted:T+rev*1000+20});
const cards=FIXTURES.map(c=>({id:c.cardId,prompt:c.prompt,answer:c.answer}));
ok(fixture.mode==="synthetic-test"&&fixture.releaseEligible===false&&same(fixture.records.filter(c=>c.promptKind==="recognition"),FIXTURES),"fixture-pin");
export function projection(s,receipt=null,duplicate=false){
 const w=project(s.world,assets), next=s.pending?.cardId??plan(s,instant(s.revision).accepted).next;
 const card=cards.find(c=>c.id===next),active=!!s.session;
 const phase=!active?"idle":!card?"complete":s.pending?"grade":s.exposed.includes(next)?"recall":"exposure";
 return {mode:"synthetic-durable-trial",profile:PROFILE,clock:CLOCK,utc:"untrusted-no-utc-evidence",persistence:"indexeddb-trial",revision:s.revision,worldRevision:w.worldRevision,credits:w.credits,
   cards:structuredClone(cards),world:{width:w.width,depth:w.depth,terrain:TERRAIN.slice(0,w.depth).map(row=>row.slice(0,w.width)),buildings:w.buildings.map(b=>({id:b.instanceId,type:b.typeId,level:b.level,x:b.x,z:b.z,turn:b.turn,model:b.assetId,pivot:b.pivot}))},
   practice:{active,phase,card:card?{id:card.id,prompt:card.prompt,answer:phase==="recall"?null:card.answer}:null,unaided:s.pending?.unaided===true},
   stats:{total:s.events.length,good:s.events.filter(e=>e.grade==="good").length,again:s.events.filter(e=>e.grade==="again").length},states:structuredClone(s.states),receipt:structuredClone(receipt),duplicate};
}
export function checkIntent(i){
 const shapes={start:["kind"],end:["kind"],cancel:["kind"],expose:["kind","cardId"],prepare:["kind","cardId","unaided"],grade:["kind","cardId","grade"],build:["kind"]};
 ok(i&&typeof i.kind==="string"&&Object.hasOwn(shapes,i.kind)&&exact(i,shapes[i.kind]),"intent-shape");
 if(Object.hasOwn(i,"cardId"))ok(cards.some(c=>c.id===i.cardId),"card-id");
 if(i.kind==="prepare")ok(typeof i.unaided==="boolean","unaided");
 if(i.kind==="grade")ok(["again","good"].includes(i.grade),"grade");
}

// New durable record schema; aggregate snapshot and exact command receipts share one IDB value.
export const FIXTURE="bd6e8b67c9549289e2ae09dd311a4ee8127b0490", SCHEMA=1;
export const slots=Object.freeze(["primary","restored"]);
const idOk=v=>typeof v==="string"&&/^[0-9a-f]{16}$/.test(v);
export function envelope(record,intent){checkIntent(intent);return {profile:PROFILE,lineage:record.lineage,id:"cmd_"+hex(),expectedRevision:record.snapshot.revision,intent:structuredClone(intent)};}
function checkEnvelope(e,record){
 ok(exact(e,["profile","lineage","id","expectedRevision","intent"])&&e.profile===PROFILE&&e.lineage===record.lineage&&typeof e.id==="string"&&/^cmd_[0-9a-f]{16}$/.test(e.id)&&Number.isSafeInteger(e.expectedRevision)&&e.expectedRevision>=0,"envelope-invalid");
 checkIntent(e.intent);
}
function receipt(c,i){return {profile:PROFILE,clock:CLOCK,utc:"untrusted-no-utc-evidence",command:structuredClone(c),acceptedAtMs:instant(i).accepted,revision:i+1};}
function commandMatches(e,c,i){
 const k=e.intent.kind,v=e.intent;ok(c.id===e.id,"journal-id");
 if(k==="grade"){ok(c.kind==="recall"&&same(c.event,{eventId:"evt_"+e.id.slice(4),cardId:v.cardId,contentRevision:1,occurredAtMs:instant(i).event,grade:v.grade}),"journal-grade");}
 else if(k==="build"){const q=payload({kind:"build",instanceId:"bld_"+e.id.slice(4),typeId:"research",x:0,z:0,turn:0},e.id);ok(same(c,aggregateCommand(q,c.expectedWorldRevision)),"journal-build");}
 else {const expected={id:e.id,kind:k};if(k==="expose"||k==="prepare")expected.cardId=v.cardId;if(k==="prepare")expected.unaided=v.unaided;ok(same(c,expected),"journal-intent");}
}
export function fresh(slot="primary"){
 ok(slots.includes(slot),"slot-invalid");const s=initial();ok(same(project(s.world,assets),initialFixture(assets)),"genesis-world");
 return {schema:SCHEMA,profile:PROFILE,clock:CLOCK,fixture:FIXTURE,slot,slotId:hex(),lineage:hex(),snapshot:s,journal:[]};
}
export function validateRecord(r,slot=r?.slot){
 ok(exact(r,["schema","profile","clock","fixture","slot","slotId","lineage","snapshot","journal"])&&r.schema===SCHEMA&&r.profile===PROFILE&&r.clock===CLOCK&&r.fixture===FIXTURE&&slots.includes(slot)&&r.slot===slot&&idOk(r.slotId)&&idOk(r.lineage),"record-identity");
 ok(r.snapshot&&Number.isSafeInteger(r.snapshot.revision)&&r.snapshot.revision>=0&&r.snapshot.revision<=LIMIT&&Array.isArray(r.journal)&&r.journal.length===r.snapshot.revision,"record-revision");
 validate(r.snapshot);
 const ids=new Set();
 for(let i=0;i<r.journal.length;i++){const x=r.journal[i],j=r.snapshot.commands[i];ok(exact(x,["envelope","receipt"]),"journal-shape");checkEnvelope(x.envelope,r);ok(x.envelope.expectedRevision===i&&!ids.has(x.envelope.id),"journal-order");ids.add(x.envelope.id);ok(j.acceptedAtMs===instant(i).accepted,"virtual-clock");commandMatches(x.envelope,j.command,i);ok(same(x.receipt,receipt(j.command,i)),"receipt-integrity");}
 return r;
}
export function viewRecord(r,rec=null,duplicate=false){return {...projection(r.snapshot,rec,duplicate),slot:r.slot,slotId:r.slotId};}
export function transition(r,e){
 validateRecord(r);checkEnvelope(e,r);
 const old=r.journal.find(x=>x.envelope.id===e.id);if(old){ok(same(e,old.envelope),"command-id-conflict");return {record:r,receipt:old.receipt,duplicate:true};}
 const s=r.snapshot;ok(e.expectedRevision===s.revision,"revision-conflict");ok(s.revision<LIMIT,"preview-limit");
 const i=e.intent,p=projection(s).practice,c={id:e.id,kind:i.kind},now=instant(s.revision);
 let command=c;
 switch(i.kind){
 case "start":ok(!p.active,"session-active");break;
 case "end":ok(p.active,"session-required");break;
 case "cancel":ok(!!s.pending,"no-pending-attempt");break;
 case "expose":ok(p.phase==="exposure"&&p.card.id===i.cardId,"stale-exposure");command={...c,cardId:i.cardId};break;
 case "prepare":ok(p.phase==="recall"&&p.card.id===i.cardId,"stale-attempt");command={...c,cardId:i.cardId,unaided:i.unaided};break;
 case "grade":ok(p.phase==="grade"&&s.pending.cardId===i.cardId&&(i.grade!=="good"||s.pending.unaided),"invalid-grade");command={id:e.id,kind:"recall",attemptId:s.pending.id,event:{eventId:"evt_"+e.id.slice(4),cardId:i.cardId,contentRevision:1,occurredAtMs:now.event,grade:i.grade}};break;
 case "build":{const q=payload({kind:"build",instanceId:"bld_"+e.id.slice(4),typeId:"research",x:0,z:0,turn:0},e.id);checkNew(s.world,q);command=aggregateCommand(q,s.world.revision);break;}
 default:throw Error("unsupported-intent");
 }
 const out=stage(s,command,e.expectedRevision,now.accepted);ok(out.status==="staged"&&out.snapshot.revision===s.revision+1,"stage");
 const rec=receipt(command,s.revision),next={...r,snapshot:out.snapshot,journal:[...r.journal,{envelope:structuredClone(e),receipt:rec}]};validateRecord(next);return {record:next,receipt:rec,duplicate:false};
}
export function forkRestore(r){validateRecord(r);return validateRecord({...structuredClone(r),slot:"restored",slotId:hex()},"restored");}
export const equals=same;
const canonical=v=>v===null||typeof v!=="object"?JSON.stringify(v):Array.isArray(v)?"["+v.map(canonical).join(",")+"]":"{"+Object.keys(v).sort().map(k=>JSON.stringify(k)+":"+canonical(v[k])).join(",")+"}";
const digest=async v=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(canonical(v)))),x=>x.toString(16).padStart(2,"0")).join("");
const FORMAT="wor12d-alpha02-save-trial",MAX_BACKUP=4*1024*1024;
export async function exportBackup(r){validateRecord(r);const body={format:FORMAT,version:1,payload:structuredClone(r)};return JSON.stringify({...body,sha256:await digest(body)});}
export async function inspectBackup(raw){ok(typeof raw==="string"&&raw.length<=MAX_BACKUP,"backup-size");const b=JSON.parse(raw);ok(exact(b,["format","version","payload","sha256"])&&b.format===FORMAT&&b.version===1&&typeof b.sha256==="string"&&/^[0-9a-f]{64}$/.test(b.sha256),"backup-format");const {sha256,...body}=b;ok(await digest(body)===sha256,"backup-digest");return structuredClone(validateRecord(b.payload));}
