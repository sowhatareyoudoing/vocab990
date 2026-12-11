import {stageBudgetedRecall,planGuarded,dayIndex,GUARD_VERSION} from "../../../learning/commit-guard.mjs";
import {POLICY,estimatedRetention,planSession} from "../../../learning/engine.mjs";
import {initial as initialWorld,stageReward,stageCommand,validateSnapshot as validateWorld,POLICY as WORLD_POLICY} from "../../../world-01/engine.mjs";
import {catalog as fixtureCatalog,FIXTURES} from "./content.mjs";
import {allowedTrialCommand,checkNew,validateTrialLayout} from "../../../alpha-world/adapter.mjs";
export const OFFSET=540,ATTEMPT_TTL=300000,MAX_COMMANDS=50000;
const DAY=86400000,MAX=8640000000000000;
const ok=(p,m)=>{if(!p)throw Error(m);};
const time=t=>Number.isSafeInteger(t)&&t>=0&&t<=MAX;
const id=(v,p)=>typeof v==="string"&&v.length===p.length+17&&new RegExp("^"+p+"_[0-9a-f]{16}$").test(v);
const exact=(v,keys)=>v!==null&&typeof v==="object"&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v))&&Reflect.ownKeys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k)&&Object.getOwnPropertyDescriptor(v,k).enumerable&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,k),"value"));
function eq(a,b){if(Object.is(a,b))return true;if(!a||!b||typeof a!=="object"||typeof b!=="object"||Array.isArray(a)!==Array.isArray(b))return false;if(Array.isArray(b))return a.length===b.length&&Reflect.ownKeys(a).length===a.length+1&&b.every((v,i)=>Object.hasOwn(a,i)&&eq(a[i],v));return exact(a,Object.keys(b))&&Object.keys(b).every(k=>eq(a[k],b[k]));}
const clone=structuredClone;
export const dayLabel=t=>new Date(dayIndex(t,OFFSET)*DAY).toISOString().slice(0,10);
import {buildCatalog} from "../../../core/domain.mjs";
function makeCore(activeCatalog,catalogPin,trialLayout=false,allowExpansion=false){
const pin=Object.freeze({learn:"ea705c4587622bc591b5a39dea6d17ccc51fde3e",world:"7cb9e9352de32ba88c3711d02f11cfcc8dbe72e2",model:POLICY.model,policy:POLICY.id,guard:GUARD_VERSION,worldPolicy:WORLD_POLICY,catalog:catalogPin,offsetMinutes:OFFSET,attemptTtlMs:ATTEMPT_TTL});
const catalog=new Map(activeCatalog);
const initial=()=>({schema:4,pin:{...pin},revision:0,lastCommandAtMs:null,lastCommittedAtMs:null,lastAcceptedAtMs:null,commands:[],events:[],states:{},audits:[],day:null,exposed:[],session:null,pending:null,world:initialWorld()});
function shape(c){
 const keys={start:["id","kind"],end:["id","kind"],cancel:["id","kind"],expose:["id","kind","cardId"],prepare:["id","kind","cardId","unaided"],recall:["id","kind","attemptId","event"],world:["id","kind","expectedWorldRevision","payload"]};
 ok(c&&id(c.id,"cmd")&&Object.hasOwn(keys,c.kind)&&exact(c,keys[c.kind]),"command-shape");
 if(c.kind==="prepare")ok(typeof c.unaided==="boolean","attempt-declaration");
 if(c.kind==="recall")ok(id(c.attemptId,"cmd")&&c.event&&typeof c.event==="object","attempt-id");
 if(c.kind==="world")ok(c.payload?.commandId===c.id&&Number.isSafeInteger(c.expectedWorldRevision)&&c.expectedWorldRevision>=0,"world-command-identity");
}
function clock(s,now){ok(time(now)&&(s.lastCommandAtMs===null||now>=s.lastCommandAtMs),"clock-rollback");}
function context(s,now,active=catalog){return {catalog:active,states:new Map(Object.entries(s.states)),lastCommittedAtMs:s.lastCommittedAtMs,lastAcceptedAtMs:s.lastAcceptedAtMs,nowMs:now,offsetMinutes:OFFSET,day:s.day||{index:dayIndex(now,OFFSET),attempts:0,newCards:0},session:s.session};}
function plan(s,now,active=catalog){
 clock(s,now);const today=dayIndex(now,OFFSET),day=s.day?.index===today?s.day:{index:today,attempts:0,newCards:0};
 if(!s.session)return {day,remainingSession:0,next:null,reviewCardIds:[],newCardIds:[]};
 const p=planGuarded(context(s,now,active));return {...p,day,remainingSession:30-s.session.attempts,next:p.reviewCardIds[0]??p.newCardIds[0]??null};
}
function previewPlan(s,now){
 clock(s,now);
 if(s.session)return plan(s,now);
 const today=dayIndex(now,OFFSET);
 const counters=s.day?.index===today?s.day:{attempts:0,newCards:0};
 return planSession({catalog,states:new Map(Object.entries(s.states)),nowMs:now,
  attemptsToday:counters.attempts,newToday:counters.newCards});
}
function pendingIssue(s,now,active=catalog){
 if(!s.pending)return null;
 clock(s,now);if(dayIndex(s.pending.preparedAtMs,OFFSET)!==dayIndex(now,OFFSET))return "attempt-day-changed";
 if(now-s.pending.preparedAtMs>=ATTEMPT_TTL)return "attempt-expired";
 if(plan(s,now,active).next!==s.pending.cardId)return "attempt-priority-changed";
 return null;
}
// Historical retry is resolved BEFORE active session, time/order, budget and CAS checks.
function duplicate(s,c,now,activeCatalog=catalog){
 shape(c);ok(time(now),"invalid-now");
 const old=s.commands.find(x=>x.command.id===c.id);
 if(old)ok(eq(old.command,c),"command-id-conflict");
 if(c.kind==="recall"){
  const existingEvent=s.events.find(e=>e.eventId===c.event.eventId);
  if(existingEvent){
   const prior=s.commands.find(x=>x.command.kind==="recall"&&x.command.event.eventId===existingEvent.eventId);
   ok(prior&&prior.command.attemptId===c.attemptId,"attempt-id-conflict");
   ok(prior.command.id===c.id,"recall-command-alias");
   const p=stageBudgetedRecall({catalog:activeCatalog,states:new Map(),event:c.event,existingEvent,lastCommittedAtMs:s.lastCommittedAtMs,nowMs:now});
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
function apply(n,c,now,replay=null){
 shape(c);clock(n,now);
 const worldStep=(kind,payload)=>{
  if(replay){replay.push({kind,payload:clone(payload)});return;}
  const w=kind==="reward"?stageReward(n.world,payload,n.world.revision):stageCommand(n.world,payload,c.expectedWorldRevision);
  ok(w.status==="staged","unexpected-world-duplicate");n.world=w.next;
 };
 if(c.kind==="world"){
  ok(c.expectedWorldRevision===(replay?replay.length:n.world.revision),"world-revision-conflict");
  if(trialLayout){
   const p=c.payload;
   ok(allowedTrialCommand(p,allowExpansion),"unsupported-trial-world-command");
   if(!replay)checkNew(n.world,p,allowExpansion);
  }
  worldStep("command",c.payload);
  if(trialLayout&&!replay)validateTrialLayout(n.world,allowExpansion);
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
function validate(s,beforeCommand){
 ok(s&&s.schema===4&&eq(s.pin,pin)&&Number.isSafeInteger(s.revision)&&Array.isArray(s.commands)&&s.commands.length===s.revision&&s.revision<=MAX_COMMANDS,"snapshot-invalid-or-pin");
 const n=initial(),ids=new Set(),events=new Set(),worldEntries=[];
 const world=validateWorld(s.world);
 if(trialLayout)validateTrialLayout(world,allowExpansion);
 let paidRows=0;
 const paidTimes=new Map();
 for(const x of s.commands){ok(exact(x,["command","acceptedAtMs"]),"journal-shape");const c=x.command;shape(c);ok(!ids.has(c.id),"command-id-conflict");ids.add(c.id);
  if(c.kind==="recall"){ok(!events.has(c.event.eventId),"event-id-conflict");events.add(c.event.eventId);}
  if(beforeCommand){
   while(paidRows<world.ledger.length&&world.ledger[paidRows].revision<=worldEntries.length){
    const ledger=world.ledger[paidRows++];
    if(ledger.kind==="reward"){
     const reward=worldEntries[ledger.revision-1];
     ok(reward?.kind==="reward"&&reward.payload.eventId===ledger.sourceId,"clock-reward-prefix");
     paidTimes.set(reward.payload.cardId,reward.payload.occurredAtMs);
    }
   }
   beforeCommand({
    revision:n.revision,lastCommandAtMs:n.lastCommandAtMs,session:n.session,pending:n.pending,states:n.states
   },x,paidTimes);
  }
  apply(n,c,x.acceptedAtMs,worldEntries);
 }
 // One full WORLD replay. Its own authoritative ledger, balances, geometry and receipt IDs are checked.
 n.world=world;ok(eq(n.world.journal,worldEntries),"world-journal-mismatch");
 ok(eq(s,n),"snapshot-projection-mismatch");return s;
}
function stage(s,c,expected,now){
 validate(s);if(duplicate(s,c,now))return {status:"duplicate",snapshot:s};
 ok(s.revision===expected,"revision-conflict");ok(s.revision<MAX_COMMANDS,"fixture-limit");
 return {status:"staged",snapshot:apply(clone(s),c,now)};
}
function stageDeviceActions(s,commands,now){
 validate(s);
 ok(Array.isArray(commands)&&commands.length>=1&&commands.length<=2,"device-command-count");
 const next=clone(s);
 for(const command of commands){
  ok(!duplicate(next,command,now),"duplicate-device-command");
  ok(next.revision<MAX_COMMANDS,"fixture-limit");
  apply(next,command,now);
 }
 return next;
}
function readback(s,c,now){validate(s);return duplicate(s,c,now)?{status:"duplicate",snapshot:s}:null;}
function historicalRetry(s,c,now,active){validate(s);return duplicate(s,c,now,active);}
function backup(s){validate(s);return JSON.stringify({format:"wor12d-core-loop-synthetic",version:1,snapshot:s});}
function parseBackup(raw){ok(typeof raw==="string"&&raw.length<=32000000,"backup-size");const b=JSON.parse(raw);ok(exact(b,["format","version","snapshot"])&&b.format==="wor12d-core-loop-synthetic"&&b.version===1,"backup-format");return clone(validate(b.snapshot));}
return Object.freeze({initial,plan,previewPlan,pendingIssue,validate,stage,stageDeviceActions,readback,historicalRetry,backup,parseBackup});

}
const legacy=makeCore(fixtureCatalog,"arch03-synthetic-12-v1");
export const {initial,plan,pendingIssue,validate,stage,readback,historicalRetry,backup,parseBackup}=legacy;
export {estimatedRetention,POLICY};
// Only the bounded ALPHA04 synthetic namespace is accepted. Real lexical IDs are rejected.
export function createSyntheticCore(descriptors){
 const map=buildCatalog(descriptors);ok(map.size>0&&map.size<=10,"synthetic-count");
 for(const c of map.values())ok(c.contentRevision===1&&[c.lexemeId,c.senseId,c.cardId].every(v=>/^(lex|sen|crd)_fa0400000001[0-9a-f]{4}$/.test(v)),"synthetic-runtime-namespace");
 const pin="alpha04-learning-test-v1:"+JSON.stringify([...map.values()].sort((a,b)=>a.cardId.localeCompare(b.cardId)).map(c=>[c.lexemeId,c.senseId,c.cardId,c.promptKind,c.contentRevision]));
 return makeCore(map,pin);
}

// ALPHA05 bounded synthetic content injection. The original factory/default remain unchanged.
export function createSyntheticAlpha05Core(rows){
 ok(Array.isArray(rows)&&rows.length===10,"alpha05-count");
 const fields=["lexemeId","senseId","cardId","promptKind","contentRevision","prompt","answer","status"];
 const descriptors=rows.map(r=>{
  ok(exact(r,fields)&&r.status==="SYNTHETIC_TEST"&&r.contentRevision===1&&typeof r.prompt==="string"&&r.prompt.length>0&&r.prompt.length<=160&&typeof r.answer==="string"&&r.answer.length>0&&r.answer.length<=160,"alpha05-content");
  ok([r.lexemeId,r.senseId,r.cardId].every(v=>typeof v==="string"&&/^(lex|sen|crd)_fa0500000001[0-9a-f]{4}$/.test(v)),"alpha05-namespace");
  const {prompt,answer,status,...c}=r;return c;
 });
 const map=buildCatalog(descriptors);
 // Canonical full content (including cue and answer), bound into every snapshot.
 const contentPin="alpha05-synthetic-content-v1:"+JSON.stringify([...rows].sort((a,b)=>a.cardId.localeCompare(b.cardId)).map(r=>fields.map(k=>r[k])));
 return makeCore(map,contentPin);
}

/** Isolated QA actor. Only the exact, non-activated PR80 bytes can supply a catalog. */
function coreForTrial(trial,allowExpansion=false) {
  const descriptors=trial.bindings().map(({lexemeId,senseId,cardId,promptKind,contentRevision})=>
    ({lexemeId,senseId,cardId,promptKind,contentRevision}));
  return {trial,core:makeCore(buildCatalog(descriptors),trial.profile+":"+trial.packageSha256,true,allowExpansion)};
}
export async function openPr80Simulation(bytes, externalHosting=false) {
  const {openTrial, ADMISSION, PROFILE} = await import("../../../lexicon/alpha07-lex-support/trial-bridge.mjs");
  const trial = await openTrial(bytes, {
    admission: ADMISSION, profile: PROFILE, mode: "internal-non-user-test",
    userRecords: false, externalHosting
  });
  return coreForTrial(trial);
}

export async function openLocalSupplement(name,pilotBytes) {
  if(import.meta.env?.MODE!=="device-review" || import.meta.env.VITE_DEVICE_REVIEW_ORIGIN ||
      location.origin!=="http://127.0.0.1:18772")throw Error("supplement-local-only");
  const {openLocalCatalog}=await import("../../../alpha07-review-candidate-01/supplement.mjs");
  const base=name==="beta"?(await openPr80Simulation(pilotBytes)).trial:null;
  const trial=await openLocalCatalog(name,base);
  return coreForTrial(trial,name==="beta");
}
