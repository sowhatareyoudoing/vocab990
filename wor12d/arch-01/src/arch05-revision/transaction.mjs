import {stageBudgetedRecall,planGuarded,dayIndex,GUARD_VERSION} from "../../../learning/commit-guard.mjs";
import {POLICY,estimatedRetention} from "../../../learning/engine.mjs";
import {initial as initialWorld,stageReward,stageCommand,validateSnapshot as validateWorld,POLICY as WORLD_POLICY} from "../../../world-01/engine.mjs";
import {activeCatalog,genesisCards,applyRevision,PUBLIC_DER} from "./contract.mjs";
import {decodeContent} from "../../../learning/revision-manifest.mjs";
export const OFFSET=540,ATTEMPT_TTL=300000,MAX_COMMANDS=50000;
const DAY=86400000,MAX=8640000000000000;
const ok=(p,m)=>{if(!p)throw Error(m);};
const time=t=>Number.isSafeInteger(t)&&t>=0&&t<=MAX;
const id=(v,p)=>typeof v==="string"&&v.length===p.length+17&&new RegExp("^"+p+"_[0-9a-f]{16}$").test(v);
const exact=(v,keys)=>v!==null&&typeof v==="object"&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v))&&Reflect.ownKeys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k)&&Object.getOwnPropertyDescriptor(v,k).enumerable&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,k),"value"));
function eq(a,b){if(Object.is(a,b))return true;if(!a||!b||typeof a!=="object"||typeof b!=="object"||Array.isArray(a)!==Array.isArray(b))return false;if(Array.isArray(b))return a.length===b.length&&Reflect.ownKeys(a).length===a.length+1&&b.every((v,i)=>Object.hasOwn(a,i)&&eq(a[i],v));return exact(a,Object.keys(b))&&Object.keys(b).every(k=>eq(a[k],b[k]));}
const clone=structuredClone;
export const dayLabel=t=>new Date(dayIndex(t,OFFSET)*DAY).toISOString().slice(0,10);
const pin=Object.freeze({learn:"ea705c4587622bc591b5a39dea6d17ccc51fde3e",world:"7cb9e9352de32ba88c3711d02f11cfcc8dbe72e2",model:POLICY.model,policy:POLICY.id,guard:GUARD_VERSION,worldPolicy:WORLD_POLICY,catalog:"arch05-synthetic-revision-with-sibling-v1",wireSource:"2bc279516b07be4178c40fd9f3913f42a4da37bd",manifestSource:"dfa4ddcb35b6c96888e4cfd64612eec6874c6d7b",sidecarSource:"33dfe7b8aa342158bf979f27b4440be89356923d",trust:PUBLIC_DER,offsetMinutes:OFFSET,attemptTtlMs:ATTEMPT_TTL});
const initial=()=>({schema:6,cards:genesisCards(),usedCardIds:[...new Set(genesisCards().map(b=>decodeContent(b).card.cardId))].sort(),usedSenseIds:[...new Set(genesisCards().map(b=>decodeContent(b).card.senseId))].sort(),revisions:[],pin:{...pin},revision:0,lastCommandAtMs:null,lastCommittedAtMs:null,lastAcceptedAtMs:null,commands:[],events:[],states:{},audits:[],day:null,exposed:[],session:null,pending:null,world:initialWorld()});
function shape(c){
 const keys={start:["id","kind"],end:["id","kind"],cancel:["id","kind"],expose:["id","kind","cardId"],prepare:["id","kind","cardId","unaided"],recall:["id","kind","attemptId","event"],world:["id","kind","expectedWorldRevision","payload"],revision:["id","kind","manifest","approvals","evidenceBytes"]};
 ok(c&&id(c.id,"cmd")&&Object.hasOwn(keys,c.kind)&&exact(c,keys[c.kind]),"command-shape");
 if(c.kind==="prepare")ok(typeof c.unaided==="boolean","attempt-declaration");
 if(c.kind==="recall")ok(id(c.attemptId,"cmd")&&c.event&&typeof c.event==="object","attempt-id");
 if(c.kind==="world")ok(c.payload?.commandId===c.id&&Number.isSafeInteger(c.expectedWorldRevision)&&c.expectedWorldRevision>=0,"world-command-identity");
}
function clock(s,now){ok(time(now)&&(s.lastCommandAtMs===null||now>=s.lastCommandAtMs),"clock-rollback");}
function context(s,now){return {catalog:activeCatalog(s),states:new Map(Object.entries(s.states)),lastCommittedAtMs:s.lastCommittedAtMs,lastAcceptedAtMs:s.lastAcceptedAtMs,nowMs:now,offsetMinutes:OFFSET,day:s.day||{index:dayIndex(now,OFFSET),attempts:0,newCards:0},session:s.session};}
export function plan(s,now){
 clock(s,now);const today=dayIndex(now,OFFSET),day=s.day?.index===today?s.day:{index:today,attempts:0,newCards:0};
 if(!s.session)return {day,remainingSession:0,next:null,reviewCardIds:[],newCardIds:[]};
 const p=planGuarded(context(s,now));return {...p,day,remainingSession:30-s.session.attempts,next:p.reviewCardIds[0]??p.newCardIds[0]??null};
}
export function pendingIssue(s,now){
 if(!s.pending)return null;
 clock(s,now);if(dayIndex(s.pending.preparedAtMs,OFFSET)!==dayIndex(now,OFFSET))return "attempt-day-changed";
 if(now-s.pending.preparedAtMs>=ATTEMPT_TTL)return "attempt-expired";
 if(plan(s,now).next!==s.pending.cardId)return "attempt-priority-changed";
 return null;
}
// Historical retry is resolved BEFORE active session, time/order, budget and CAS checks.
function duplicate(s,c,now,catalogNow=activeCatalog(s)){
 shape(c);ok(time(now),"invalid-now");
 const old=s.commands.find(x=>x.command.id===c.id);
 if(old)ok(eq(old.command,c),"command-id-conflict");
 if(c.kind==="revision"){
  const prior=s.commands.find(x=>x.command.kind==="revision"&&x.command.manifest.decisionId===c.manifest?.decisionId);
  if(prior){ok(eq(prior.command,c),"decision-id-conflict");return true;}
 }
 if(c.kind==="recall"){
  const existingEvent=s.events.find(e=>e.eventId===c.event.eventId);
  if(existingEvent){
   const prior=s.commands.find(x=>x.command.kind==="recall"&&x.command.event.eventId===existingEvent.eventId);
   ok(prior&&prior.command.attemptId===c.attemptId,"attempt-id-conflict");
   ok(prior.command.id===c.id,"recall-command-alias");
   const p=stageBudgetedRecall({catalog:catalogNow,states:new Map(),event:c.event,existingEvent,lastCommittedAtMs:s.lastCommittedAtMs,nowMs:now});
   ok(p.status==="duplicate"&&p.rewardEvent===null,"duplicate-contract");
   // validate() has already checked exact journal-to-learning bijection.
   return true;
  }
  ok(!old,"missing-historical-event");
 }
 return !!old;
}
// Replay learning and expected WORLD entry sequence; validate authoritative WORLD once separately.
// Never call stageReward/stageCommand inside historical replay (would nest full WORLD replay).
function apply(n,c,now,priorJournalBoundary,replay=null){
 shape(c);clock(n,now);
 const worldStep=(kind,payload)=>{
  if(replay){replay.push({kind,payload:clone(payload)});return;}
  const w=kind==="reward"?stageReward(n.world,payload,n.world.revision):stageCommand(n.world,payload,c.expectedWorldRevision);
  ok(w.status==="staged","unexpected-world-duplicate");n.world=w.next;
 };
 if(c.kind==="revision"){applyRevision(n,c,now,priorJournalBoundary);}
 else if(c.kind==="world"){
  ok(c.expectedWorldRevision===(replay?replay.length:n.world.revision),"world-revision-conflict");
  worldStep("command",c.payload);
 }else if(c.kind==="start"){
  ok(!n.session,"session-active");n.session={id:"ses_"+c.id.slice(4),startedAtMs:now,attempts:0,closed:false};
 }else{
  ok(n.session,"session-required");
  if(c.kind==="end"){n.session=null;n.pending=null;}
  else if(c.kind==="cancel"){ok(n.pending,"no-pending-attempt");n.pending=null;}
  else if(c.kind==="expose"){
   ok(!n.pending&&plan(n,now).next===c.cardId&&!Object.hasOwn(n.states,c.cardId)&&!n.exposed.includes(c.cardId),"exposure-ineligible");n.exposed.push(c.cardId);
  }else if(c.kind==="prepare"){
   ok(!n.pending&&plan(n,now).next===c.cardId,"attempt-ineligible");ok(n.exposed.includes(c.cardId),"exposure-required");
   n.pending={id:c.id,cardId:c.cardId,unaided:c.unaided,preparedAtMs:now};
  }else if(c.kind==="recall"){
   const e=c.event,p=n.pending;ok(p&&p.id===c.attemptId&&p.cardId===e.cardId,"attempt-required");
   ok(e.grade!=="good"||p.unaided,"assisted-cannot-good");const issue=pendingIssue(n,now);ok(!issue,issue);
   ok(time(e.occurredAtMs)&&e.occurredAtMs>=p.preparedAtMs&&e.occurredAtMs<=now&&dayIndex(e.occurredAtMs,OFFSET)===dayIndex(now,OFFSET),"attempt-time");
   const result=stageBudgetedRecall({...context(n,now),event:e,existingEvent:null});
   ok(result.status==="staged"&&result.rewardEvent,"stage-contract");
   worldStep("reward",result.rewardEvent);
   n.events.push(result.event);n.states[e.cardId]=result.state;n.audits.push(result.audit);
   n.day=result.day;n.session=result.session;n.lastCommittedAtMs=result.lastCommittedAtMs;n.lastAcceptedAtMs=result.lastAcceptedAtMs;n.pending=null;
  }
 }
 n.commands.push({command:clone(c),acceptedAtMs:now});n.lastCommandAtMs=now;n.revision++;return n;
}
// Single accepted transition for the durable journal's sequential replay. The
// caller starts at genesis, checks row identity and boundaries, and validates
// the complete final projection. Never a replacement for stage() on live writes.
export function replayAcceptedTransition(s,row,priorJournalBoundary){
 ok(exact(row,["command","acceptedAtMs"]),"journal-shape");
 ok(typeof priorJournalBoundary==="string"&&/^[0-9a-f]{64}$/.test(priorJournalBoundary),"journal-boundary-history");
 // Replay only: previous entries and nested values are read-only inputs.
 // Copy every container that apply() or the persisted-delta replay mutates;
 // never share mutable top-level containers across the two projections.
 const n={...s,commands:s.commands.slice(),events:s.events.slice(),audits:s.audits.slice(),
  exposed:s.exposed.slice(),revisions:s.revisions.slice(),states:{...s.states},
  world:{...s.world,journal:s.world.journal.slice(),ledger:s.world.ledger.slice()}};
 return apply(n,row.command,row.acceptedAtMs,priorJournalBoundary);
}
export function validate(s,boundaries){
 ok(s&&s.schema===6&&eq(s.pin,pin)&&Number.isSafeInteger(s.revision)&&Array.isArray(s.commands)&&s.commands.length===s.revision&&s.revision<=MAX_COMMANDS,"snapshot-invalid-or-pin");
 ok(Array.isArray(boundaries)&&boundaries.length===s.revision&&boundaries.every(b=>typeof b==="string"&&/^[0-9a-f]{64}$/.test(b)),"journal-boundary-history");
 const n=initial(),ids=new Set(),events=new Set(),worldEntries=[];
 for(const x of s.commands){ok(exact(x,["command","acceptedAtMs"]),"journal-shape");const c=x.command;shape(c);ok(!ids.has(c.id),"command-id-conflict");ids.add(c.id);
  if(c.kind==="recall"){ok(!events.has(c.event.eventId),"event-id-conflict");events.add(c.event.eventId);}
  apply(n,c,x.acceptedAtMs,boundaries[n.revision],worldEntries);
 }
 // One full WORLD replay. Its own authoritative ledger, balances, geometry and receipt IDs are checked.
 n.world=validateWorld(s.world);ok(eq(n.world.journal,worldEntries),"world-journal-mismatch");
 ok(eq(s,n),"snapshot-projection-mismatch");return s;
}
export function stage(s,c,expected,now,boundaries,priorJournalBoundary){
 validate(s,boundaries);if(duplicate(s,c,now))return {status:"duplicate",snapshot:s};
 ok(s.revision===expected,"revision-conflict");ok(s.revision<MAX_COMMANDS,"fixture-limit");
 return {status:"staged",snapshot:apply(clone(s),c,now,priorJournalBoundary)};
}
export function readback(s,c,now,boundaries){validate(s,boundaries);return duplicate(s,c,now)?{status:"duplicate",snapshot:s}:null;}
export {initial,estimatedRetention,POLICY};
