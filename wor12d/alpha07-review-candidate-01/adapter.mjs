// Inactive browser-compatible candidate; no UTC authority or real-user store is installed.
import {core,FIXTURE,checkIntent,FIXTURES} from "../alpha05-core-01/fixtures.mjs";
import {payload,aggregateCommand,checkNew,project} from "../alpha-world/adapter.mjs";
import assets from "../alpha-world/assets.json" with {type:"json"};
import {TERRAIN} from "../world-04/catalog.mjs";
import {upgradeCommand} from "../alpha02-world-01/upgrade.mjs";
const {initial,stage,plan,validate}=core;
import {equals,LIMIT} from "../pwa-preview-integrated-01/save-model.mjs";
import {authorizeTime,POLICY as TIME_POLICY} from "../time-01/time-model.mjs";
export const PROFILE="wor12d-alpha05-core-synthetic-v1", CLOCK="bounded-evidence-candidate-v1";
const ok=(v,m)=>{if(!v)throw Error(m)}, copy=structuredClone;
const plain=(v,keys)=>v!==null&&typeof v==="object"&&Object.getPrototypeOf(v)===Object.prototype&&Reflect.ownKeys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k)&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,k),"value")&&Object.getOwnPropertyDescriptor(v,k).enumerable);
const hex=v=>typeof v==="string"&&/^[0-9a-f]{16}$/.test(v);
const cmd=v=>typeof v==="string"&&/^cmd_[0-9a-f]{16}$/.test(v);
const hold=reason=>({status:"hold",reason});
const allowed=new Set(["start","end","cancel","expose","prepare","grade","build","upgrade"]);
function intent(i){checkIntent(i);ok(allowed.has(i.kind),"unsupported-time-intent");}
function genesis(partition){ok(hex(partition),"partition");return {schema:1,profile:PROFILE,clock:CLOCK,fixture:FIXTURE,partition,snapshot:initial(),journal:[]};}
export const fresh=genesis;
function envelopeShape(r,e){
 ok(plain(e,["profile","partition","id","expectedRevision","expectedWorldRevision","attemptId","intent"])&&e.profile===PROFILE&&e.partition===r.partition&&cmd(e.id)&&Number.isSafeInteger(e.expectedRevision)&&e.expectedRevision>=0&&Number.isSafeInteger(e.expectedWorldRevision)&&e.expectedWorldRevision>=0,"envelope");
 intent(e.intent);ok(e.intent.kind==="grade"?cmd(e.attemptId):e.attemptId===null,"attempt-binding");
}
function previousTick(r,reading){const p=r.journal.at(-1)?.evidence.commit;return p&&p.domain===reading?.domain&&p.scope===reading?.scope?p.tickMs:null;}
function boundary(r,e){envelopeShape(r,e);ok(e.expectedRevision===r.snapshot.revision&&e.expectedWorldRevision===r.snapshot.world.revision,"revision-conflict");ok(r.snapshot.revision<LIMIT,"preview-limit");if(e.intent.kind==="grade")ok(r.snapshot.pending?.id===e.attemptId&&r.snapshot.pending.cardId===e.intent.cardId,"attempt-binding");}
function prior(r,e){envelopeShape(r,e);const row=r.journal.find(x=>x.envelope.id===e.id);if(!row)return null;ok(equals(row.envelope,e),"command-id-conflict");return {status:"duplicate",record:r,receipt:copy(row.receipt)};}
// Strip wall clock and extraneous host fields from durable evidence. Host must supply independently
// verified anchor and continuous reading; a Boolean or caller-created object is not authentication.
const readingData=r=>({domain:r.domain,scope:r.scope,continuous:r.continuous,tickMs:r.tickMs});
const anchorData=a=>({version:a.version,sourceId:a.sourceId,challengeId:a.challengeId,domain:a.domain,scope:a.scope,tickMs:a.tickMs,lowerUtcMs:a.lowerUtcMs,upperUtcMs:a.upperUtcMs});
function assess(r,a,reading,priorTick=null){if(a&&a.sourceId!=="synthetic-only")return hold("synthetic-evidence-only");return authorizeTime(a,reading,r.snapshot,priorTick);}
function summarize(p){return {lowerUtcMs:p.lowerUtcMs,upperUtcMs:p.upperUtcMs,nowMs:p.nowMs};}
function captured(r,e,a,reading){
 boundary(r,e);const p=assess(r,a,reading,previousTick(r,reading));
 if(p.status!=="eligible-time")return hold(p.reason);
 return {status:"captured",envelope:copy(e),anchor:anchorData(a),reading:readingData(reading),interval:summarize(p)};
}
function next(r,e,c,a,reading){
 boundary(r,e);
 if(!c||c.status!=="captured"||!equals(c.envelope,e))return hold("capture-binding");
 if(!a||!equals(c.anchor,anchorData(a)))return hold("anchor-changed");
 const checked=captured(r,e,a,c.reading);
 if(!equals(checked,c))return hold("capture-evidence");
 const p=assess(r,a,reading,c.reading.tickMs);
 if(p.status!=="eligible-time")return hold(p.reason);
 const event=c.interval.nowMs,accepted=p.nowMs;
 if(event>accepted)return hold("capture-order");
 const i=e.intent;
 let command={id:e.id,kind:i.kind};
 if(i.kind==="expose"||i.kind==="prepare")command.cardId=i.cardId;
 if(i.kind==="prepare")command.unaided=i.unaided;
 if(i.kind==="grade")command={id:e.id,kind:"recall",attemptId:e.attemptId,event:{eventId:"evt_"+e.id.slice(4),cardId:i.cardId,contentRevision:FIXTURES.find(x=>x.cardId===i.cardId).contentRevision,occurredAtMs:event,grade:i.grade}};
 if(i.kind==="build"){const p=payload({kind:"build",instanceId:"bld_"+e.id.slice(4),typeId:"research",x:0,z:0,turn:0},e.id);checkNew(r.snapshot.world,p);command=aggregateCommand(p,e.expectedWorldRevision);}
 if(i.kind==="upgrade"){command=upgradeCommand(i,e.id,e.expectedWorldRevision);checkNew(r.snapshot.world,command.payload);}
 // Core enforces actual session/day/TTL, due-first at both event and acceptance, FSRS & WORLD.
 const out=stage(r.snapshot,command,e.expectedRevision,accepted);
 ok(out.status==="staged","unexpected-domain-duplicate");
 const evidence={policy:TIME_POLICY.id,anchor:anchorData(a),capture:copy(c.reading),commit:readingData(reading),captureInterval:copy(c.interval),commitInterval:summarize(p)};
 const receipt={profile:PROFILE,clock:CLOCK,utc:"conditional-synthetic-not-attested",command:copy(command),acceptedAtMs:accepted,revision:out.snapshot.revision};
 const row={envelope:copy(e),evidence,receipt};
 return {status:"staged",record:{...r,snapshot:out.snapshot,journal:[...r.journal,row]},receipt:copy(receipt)};
}
// Complete semantic replay from immutable evidence; does NOT authenticate original source or detect whole rollback.
export function validateRecord(r){
 ok(plain(r,["schema","profile","clock","fixture","partition","snapshot","journal"])&&r.schema===1&&r.profile===PROFILE&&r.clock===CLOCK&&r.fixture===FIXTURE&&hex(r.partition)&&Array.isArray(r.journal)&&r.journal.length<=LIMIT&&r.snapshot?.revision===r.journal.length,"record-identity");
 validate(r.snapshot);let current=genesis(r.partition);
 for(const row of r.journal){
  ok(plain(row,["envelope","evidence","receipt"])&&row.evidence?.policy===TIME_POLICY.id,"evidence-row");
  const x=row.evidence,c=captured(current,row.envelope,x.anchor,x.capture);
  const out=next(current,row.envelope,c,x.anchor,x.commit);
  ok(out.status==="staged"&&equals(out.record.journal.at(-1),row),"evidence-replay");
  current=out.record;
 }
 ok(equals(current,r),"record-projection");return r;
}
export function envelope(r,i,id){validateRecord(r);intent(i);ok(cmd(id),"command-id");const e={profile:PROFILE,partition:r.partition,id,expectedRevision:r.snapshot.revision,expectedWorldRevision:r.snapshot.world.revision,attemptId:i.kind==="grade"?r.snapshot.pending?.id??null:null,intent:copy(i)};envelopeShape(r,e);return e;}
// Read-only exact lookup before any live-time or CAS check. No fake now.
export function readback(r,e){validateRecord(r);return prior(r,e);}
export function capture(r,e,a,reading){validateRecord(r);return prior(r,e)??captured(r,e,a,reading);}
export function transition(r,e,c,a,reading){validateRecord(r);const old=prior(r,e);if(old)return old;const out=next(r,e,c,a,reading);if(out.status==="staged")validateRecord(out.record);return out;}
// Read-only status. Stored due times may be shown as historical schedule, never as verified "due now" on HOLD.
export function view(r,a,reading){
 validateRecord(r);const p=assess(r,a,reading,previousTick(r,reading));
 const w=project(r.snapshot.world,assets);
 return {world:{width:w.width,depth:w.depth,terrain:TERRAIN.slice(0,w.depth).map(row=>row.slice(0,w.width)),buildings:w.buildings.map(b=>({id:b.instanceId,type:b.typeId,level:b.level,x:b.x,z:b.z,turn:b.turn,model:b.assetId,pivot:b.pivot}))},profile:PROFILE,utc:"conditional-synthetic-not-attested",revision:r.snapshot.revision,credits:r.snapshot.world.credits,states:copy(r.snapshot.states),time:p,plan:p.status==="eligible-time"?plan(r.snapshot,p.nowMs):null};
}
