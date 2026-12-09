// Pure synthetic-only integration candidate. Never import into production entry points.
import {core,FIXTURE,FIXTURES,checkIntent} from "../alpha05-core-01/fixtures.mjs";
import {equals} from "../pwa-preview-integrated-01/save-model.mjs";
import {POLICY,freshClock,sample,stepClock,localBoundary} from "../alpha05-local-clock-01/clock.mjs";
import {RECOVERY,proposeRecovery} from "./recovery.mjs";
import {payload,aggregateCommand,checkNew,project} from "../alpha-world/adapter.mjs";
import assets from "../alpha-world/assets.json" with {type:"json"};
import {TERRAIN} from "../world-04/catalog.mjs";
import {upgradeCommand} from "../alpha02-world-01/upgrade.mjs";
export const PROFILE="wor12d-alpha07-local-world-test-v1";
const LIMIT=512,COMMAND_LIMIT=64,copy=structuredClone;
const ok=(v,m)=>{if(!v)throw Error(m)};
const hex=v=>typeof v==="string"&&/^[0-9a-f]{16}$/.test(v);
const cmd=v=>typeof v==="string"&&/^cmd_[0-9a-f]{16}$/.test(v);
const exact=(v,ks)=>v&&Object.getPrototypeOf(v)===Object.prototype&&Reflect.ownKeys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k)&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,k),"value")&&Object.getOwnPropertyDescriptor(v,k).enumerable);
const allowed=new Set(["start","end","cancel","expose","prepare","grade","build","upgrade"]);
function intent(i){checkIntent(i);ok(allowed.has(i.kind),"unsupported-local-intent");}
export function fresh(partition){
 ok(hex(partition),"partition");
 return {schema:1,profile:PROFILE,policy:POLICY.id,utcVerified:false,syntheticOnly:true,fixture:FIXTURE,partition,rewardUniverse:"local-test:"+partition,clock:freshClock(),snapshot:core.initial(),journal:[]};
}
function envelopeShape(r,e){
 ok(exact(e,["profile","partition","id","seq","revision","worldRevision","attemptId","intent"])&&e.profile===PROFILE&&e.partition===r.partition&&cmd(e.id)&&[e.seq,e.revision,e.worldRevision].every(n=>Number.isSafeInteger(n)&&n>=0),"envelope");
 intent(e.intent);ok(e.intent.kind==="grade"?cmd(e.attemptId):e.attemptId===null,"attempt-binding");
}
function prior(r,e){
 envelopeShape(r,e);const old=r.journal.find(x=>x.receipt?.command.id===e.id);
 if(!old)return null;ok(equals(old.action.envelope,e),"command-id-conflict");
 return {status:"duplicate",record:r,receipt:copy(old.receipt),write:false};
}
function append(r,action,clock,snapshot,status,reason=null,receipt=null){
 ok(r.journal.length<LIMIT,"journal-limit");
 const row={action:copy(action),status,reason,clockEvidence:{epoch:copy(clock.epoch),last:copy(clock.last),latch:clock.latch,lost:clock.lost},receipt:copy(receipt)};
 return {status,reason,record:{...r,clock,snapshot,journal:[...r.journal,row]},receipt:copy(receipt),write:true};
}
function recoveryShape(r,a){
 ok(exact(a,["kind","version","partition","id","seq","revision","worldRevision","first","second","confirm"])&&a.kind==="recover"&&a.version===RECOVERY&&a.partition===r.partition&&hex(a.id)&&[a.seq,a.revision,a.worldRevision].every(n=>Number.isSafeInteger(n)&&n>=0)&&typeof a.confirm==="boolean"&&equals(a.first,sample(a.first))&&equals(a.second,sample(a.second)),"recovery-shape");
}
function recoveryPrior(r,a){
 recoveryShape(r,a);const old=r.journal.find(j=>j.action.kind==="recover"&&j.action.id===a.id);
 if(!old)return null;ok(equals(old.action,a),"recovery-id-conflict");
 return {status:"duplicate-recovery",originalStatus:old.status,reason:old.reason,record:r,receipt:null,write:false};
}
function apply(r,a){
 if(a.kind==="recover"){
  recoveryShape(r,a);ok(!recoveryPrior(r,a),"duplicate-recovery-journal");
  ok(a.seq===r.journal.length&&a.revision===r.snapshot.revision&&a.worldRevision===r.snapshot.world.revision,"recovery-cas");
  const p=proposeRecovery(r,a);
  return append(r,a,p.clock,r.snapshot,p.status,p.reason??null);
 }
 if(a.kind!=="admit"){
  ok(exact(a,["kind","seq","sample","confirm"])&&["open","observe","recheck"].includes(a.kind)&&typeof a.confirm==="boolean"&&a.seq===r.journal.length,"clock-cas");
  const p=stepClock(r.clock,a);
  return append(r,a,p.clock,r.snapshot,p.status,p.reason??null);
 }
 ok(exact(a,["kind","envelope","capture","commit"]),"admit-action");
 const e=a.envelope;envelopeShape(r,e);
 ok(e.seq===r.journal.length&&e.revision===r.snapshot.revision&&e.worldRevision===r.snapshot.world.revision,"revision-conflict");
 ok(r.snapshot.revision<COMMAND_LIMIT,"command-limit");
 const i=e.intent,s=r.snapshot;
 const first=stepClock(r.clock,{kind:"observe",sample:a.capture});
 const stop=(p,reason,status="hold")=>append(r,a,p.clock,s,status,reason);
 if(first.status!=="ready")return stop(first,first.reason);
 // Persist capture and admission observations together even when the learning command is denied.
 const second=stepClock(first.clock,{kind:"observe",sample:a.commit});
 if(second.status!=="ready")return stop(second,second.reason);
 const boundary=localBoundary(s,first)??localBoundary(s,second);
 if(boundary)return stop(second,boundary);
 if(first.localMs>second.localMs)return stop(second,"capture-order");
 let c={id:e.id,kind:i.kind};
 if(i.kind==="expose"||i.kind==="prepare")c.cardId=i.cardId;
 if(i.kind==="prepare")c.unaided=i.unaided;
 if(i.kind==="grade"){
  if(s.pending?.id!==e.attemptId||s.pending.cardId!==i.cardId)return stop(second,"attempt-binding","reject");
  const prep=r.journal.find(x=>x.receipt?.command.id===e.attemptId);
  if(prep?.action.commit.domain!==a.capture.domain)return stop(second,"attempt-domain","reject");
  c={id:e.id,kind:"recall",attemptId:e.attemptId,event:{eventId:"evt_"+e.id.slice(4),cardId:i.cardId,contentRevision:FIXTURES.find(x=>x.cardId===i.cardId).contentRevision,occurredAtMs:first.localMs,grade:i.grade}};
 }
 // World intent uses the exact existing ALPHA05 fixed research placement and upgrade contract.
 try{
  if(i.kind==="build"){const p=payload({kind:"build",instanceId:"bld_"+e.id.slice(4),typeId:"research",x:0,z:0,turn:0},e.id);checkNew(s.world,p);c=aggregateCommand(p,e.worldRevision);}
  if(i.kind==="upgrade"){c=upgradeCommand(i,e.id,e.worldRevision);checkNew(s.world,c.payload);}
 }catch(error){return stop(second,error.message,"reject");}
 // Existing core enforces due-first, TTL, day, quotas, actual FSRS and original paid/zero rule.
 // Local reward admission is inseparable from local clock admission and isolated universe.
 let out;try{out=core.stage(s,c,e.revision,second.localMs);}catch(error){return stop(second,error.message,"reject");}
 ok(out.status==="staged","unexpected-duplicate");
 const receipt={profile:PROFILE,policy:POLICY.id,utcVerified:false,syntheticOnly:true,rewardUniverse:r.rewardUniverse,command:copy(c),acceptedAtMs:second.localMs,revision:out.snapshot.revision,localEvidence:{captureLocalMs:first.localMs,commitLocalMs:second.localMs,captureRange:[first.lowerLocalMs,first.upperLocalMs],commitRange:[second.lowerLocalMs,second.upperLocalMs],domain:a.capture.domain},creditDelta:out.snapshot.world.credits-s.world.credits};
 return append(r,a,second.clock,out.snapshot,"staged",null,receipt);
}
export function validateRecord(r){
 ok(r&&r.profile===PROFILE&&r.policy===POLICY.id&&r.utcVerified===false&&r.syntheticOnly===true&&r.fixture===FIXTURE&&hex(r.partition)&&Array.isArray(r.journal)&&r.journal.length<=LIMIT,"record-identity");
 core.validate(r.snapshot);let current=fresh(r.partition);
 for(const row of r.journal){
  ok(exact(row,["action","status","reason","clockEvidence","receipt"]),"journal-shape");
  if(row.action.kind==="admit"){
   ok(!prior(current,row.action.envelope),"duplicate-journal");
   // A rejected intent ID cannot be recycled to create a new event.
   ok(!current.journal.some(x=>x.action.kind==="admit"&&x.action.envelope.id===row.action.envelope.id),"reused-intent");
  }
  const out=apply(current,row.action);ok(equals(out.record.journal.at(-1),row),"journal-replay");current=out.record;
 }
 ok(equals(current,r),"record-projection");return r;
}
function checked(out){validateRecord(out.record);return out;}
export function clockAction(r,kind,x,{seq,confirm=false}={}){
 validateRecord(r);return checked(apply(r,{kind,seq,sample:sample(x),confirm}));
}
// Prepare exact two-sample recovery request; confirmation is an explicit
// declaration by the host after displaying these samples, not proof of UTC.
export function recoveryRequest(r,id,first,second,confirm=false){
 validateRecord(r);const a={kind:"recover",version:RECOVERY,partition:r.partition,id,seq:r.journal.length,revision:r.snapshot.revision,worldRevision:r.snapshot.world.revision,first:sample(first),second:sample(second),confirm};
 recoveryShape(r,a);return a;
}
export function readRecovery(r,a){validateRecord(r);return recoveryPrior(r,a);}
export function recover(r,a){
 validateRecord(r);const old=recoveryPrior(r,a);if(old)return old;
 return checked(apply(r,a));
}
export function envelope(r,i,id){
 validateRecord(r);intent(i);ok(cmd(id),"command-id");
 const e={profile:PROFILE,partition:r.partition,id,seq:r.journal.length,revision:r.snapshot.revision,worldRevision:r.snapshot.world.revision,attemptId:i.kind==="grade"?r.snapshot.pending?.id??null:null,intent:copy(i)};
 envelopeShape(r,e);return e;
}
export function readback(r,e){validateRecord(r);return prior(r,e);}
export function transition(r,e,captureSample,commitSample){
 validateRecord(r);const old=prior(r,e);if(old)return old;
 ok(!r.journal.some(x=>x.action.kind==="admit"&&x.action.envelope.id===e.id),"reused-intent");
 return checked(apply(r,{kind:"admit",envelope:copy(e),capture:sample(captureSample),commit:sample(commitSample)}));
}
// Plan from last admitted clock observation only; host must first submit a fresh observation.
export function view(r){
 validateRecord(r);const p=r.journal.at(-1),c=r.clock;
 const boundary=c.last?localBoundary(r.snapshot,{status:"ready",lowerLocalMs:c.last.lowerLocalMs,upperLocalMs:c.last.upperLocalMs}):"no-observation";
 const usable=c.last&&!c.latch&&!c.lost&&!boundary&&["ready","staged"].includes(p?.status);
 const w=project(r.snapshot.world,assets);
 return {world:{width:w.width,depth:w.depth,terrain:TERRAIN.slice(0,w.depth).map(row=>row.slice(0,w.width)),buildings:w.buildings.map(b=>({id:b.instanceId,type:b.typeId,level:b.level,x:b.x,z:b.z,turn:b.turn,model:b.assetId,pivot:b.pivot}))},profile:PROFILE,utcVerified:false,syntheticOnly:true,clockStatus:usable?"local-ready":"hold",reason:usable?null:c.latch??p?.reason??boundary??"clock-not-ready",localMs:c.last?.local??null,plan:usable?core.plan(r.snapshot,c.last.local):null,credits:r.snapshot.world.credits,states:copy(r.snapshot.states)};
}
