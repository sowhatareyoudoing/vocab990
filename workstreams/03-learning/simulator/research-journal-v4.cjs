'use strict';
// Independent synthetic research journal. No storage, production IDs or UI integration.
const {assert,DAY,R,schedule}=require('./model-v2.cjs');
const VERSION='0.4.0-alpha.1',FORMAT='VOCAB990_RESEARCH_JOURNAL';
const MODES=Object.freeze(['orthographic_semantic','auditory_semantic','productive_form']);
const plain=x=>x!==null&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype;
function fields(x,k){assert(plain(x)&&Object.keys(x).sort().join('|')===k.slice().sort().join('|'),'unexpected fields')}
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(x);
const time=x=>Number.isSafeInteger(x)&&x>=0&&x<=8640000000000000;
const int=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
const copy=x=>JSON.parse(JSON.stringify(x));
const key=(sense,mode)=>sense+'|'+mode;
function createJournal(catalog,{retention=.9,auditDelayDays=1}={}){
 assert(Array.isArray(catalog)&&catalog.length>0&&catalog.length<=20000&&catalog.every(x=>typeof x==='string'&&/^fixture-[0-9]{6}-s[0-9]{2}$/.test(x))&&new Set(catalog).size===catalog.length,'synthetic sense catalog');
 assert(Number.isFinite(retention)&&retention>=.8&&retention<=.97&&int(auditDelayDays,1,30),'configuration');
 const ids=new Set(catalog),config={version:VERSION,model:'fsrs6-core-v0.2.0',policy:'research-only-v1',retention,auditDelayDays,catalog:[...catalog].sort()};
 const entries=[],seen=new Map(),states=new Map(),known=new Map(),observed=new Map(),undo=new Map();let last=-1;
 const current=k=>states.get(k)??null;
 function normalize(e){
  const base=['eventId','kind','at','sessionId'];assert(plain(e)&&id(e.eventId)&&id(e.sessionId)&&time(e.at),'event identity');
  if(e.kind==='undo'){fields(e,[...base,'targetId']);assert(id(e.targetId),'target');return {eventId:e.eventId,kind:e.kind,at:e.at,sessionId:e.sessionId,targetId:e.targetId}}
  if(e.kind==='known_claim'){fields(e,[...base,'senseId']);assert(ids.has(e.senseId),'sense');return {eventId:e.eventId,kind:e.kind,at:e.at,sessionId:e.sessionId,senseId:e.senseId}}
  assert(e.kind==='observation','kind');
  fields(e,[...base,'senseId','modality','task','assessment','correct','attempted','hintUsed','revealedBeforeResponse','feedbackShown','responseMode','latencyMs','activeMs','confidence','errorType','reason','plannedDue']);
  assert(ids.has(e.senseId)&&MODES.includes(e.modality),'learning unit');
  assert(['free_recall','recognition','context_probe','exposure'].includes(e.task)&&['objective','self','none'].includes(e.assessment),'task/assessment');
  assert(['attempted','hintUsed','revealedBeforeResponse','feedbackShown'].every(k=>typeof e[k]==='boolean'),'flags');
  assert(e.correct===null||typeof e.correct==='boolean','correctness');
  assert(e.assessment==='none'?e.correct===null:typeof e.correct==='boolean'&&e.attempted,'assessment contract');
  assert(e.task!=='exposure'||(e.assessment==='none'&&!e.attempted),'exposure is not recall');
  assert(['typed','spoken','mental','choice','none'].includes(e.responseMode),'response mode');
  assert(e.task==='exposure'?e.responseMode==='none':e.responseMode!=='none','response mode/task');
  assert(e.task!=='free_recall'||e.responseMode!=='choice','choice is not free recall');
  assert(e.assessment!=='objective'||['typed','spoken','choice'].includes(e.responseMode),'objective source requires observable response');
  assert(e.latencyMs===null||int(e.latencyMs,1,300000),'latency');assert(e.activeMs===null||int(e.activeMs,1,600000),'active time');
  assert(e.latencyMs===null||e.activeMs===null||e.latencyMs<=e.activeMs,'timing order');
  assert(e.confidence===null||int(e.confidence,1,4),'confidence');
  assert(e.errorType===null||['meaning','form','sound','collocation','other'].includes(e.errorType),'error type');
  assert(e.correct!==true||e.errorType===null,'success error');
  assert(['new','review','relearn','known_audit','transfer_probe','exposure','delayed_test'].includes(e.reason),'reason');
  assert(e.plannedDue===null||time(e.plannedDue),'planned due');
  return {eventId:e.eventId,kind:e.kind,at:e.at,sessionId:e.sessionId,senseId:e.senseId,modality:e.modality,task:e.task,assessment:e.assessment,correct:e.correct,attempted:e.attempted,hintUsed:e.hintUsed,revealedBeforeResponse:e.revealedBeforeResponse,feedbackShown:e.feedbackShown,responseMode:e.responseMode,latencyMs:e.latencyMs,activeMs:e.activeMs,confidence:e.confidence,errorType:e.errorType,reason:e.reason,plannedDue:e.plannedDue};
 }
 function append(input,revision){
  const e=normalize(input),raw=JSON.stringify(e);
  if(seen.has(e.eventId)){assert(seen.get(e.eventId)===raw,'ID conflict');return {duplicate:true,revision:entries.length}}
  assert(revision===entries.length&&entries.length<200000&&e.at>=last,'revision/time/limit');
  let derived=null;
  if(e.kind==='undo'){
   const target=entries[entries.length-1];assert(target&&target.event.kind!=='undo'&&target.event.eventId===e.targetId&&target.event.sessionId===e.sessionId,'only last action same session');
   const prev=undo.get(e.targetId);
   if(prev.k!==null){if(prev.state===null)states.delete(prev.k);else states.set(prev.k,prev.state);if(prev.observed===null)observed.delete(prev.k);else observed.set(prev.k,prev.observed)}
   if(prev.known===null)known.delete(prev.sense);else known.set(prev.sense,prev.known);
  }else{
   const k=e.kind==='observation'?key(e.senseId,e.modality):null,prev=k===null?null:current(k),prior=known.get(e.senseId)??null;
   let next=prev,kn=prior;const lastObserved=k===null?null:observed.get(k)??null;
   if(e.kind==='known_claim'){
    // Claim never creates memory evidence or erases prior observed state.
    if(prior===null||prior.status==='unverified')kn={status:'unverified',firstPass:null,verifiedAt:null};
   }else{
    const eligible=e.task==='free_recall'&&e.assessment!=='none'&&e.attempted&&!e.hintUsed&&!e.revealedBeforeResponse;
    // Pure held-out test is logged, not fed to scheduling; any feedback during a probe
    // makes it an intervention and must be tracked separately in study design.
    const grade=eligible&&e.reason!=='delayed_test'?(e.correct?3:1):null;
    const predicted=prev===null?null:R(prev.S,Math.floor((e.at-prev.last)/DAY));
    if(grade!==null)next=schedule(prev,grade,e.at,retention);
    derived={model:config.model,policy:config.policy,retention,preR:predicted,grade,eligibleRecall:eligible,priorDue:prev?.due??null,assessment:e.assessment};
    // Objective result is caller-supplied; no actual grader implemented.
    // Verification is specifically orthographic, never evidence of all modalities.
    if(prior&&e.modality==='orthographic_semantic'&&eligible&&e.assessment==='objective'&&e.reason==='known_audit'){
      if(!e.correct)kn={status:'needs_learning',firstPass:null,verifiedAt:null};
      else if(prior.firstPass===null)kn={status:'diagnostic_pass',firstPass:e.at,verifiedAt:null};
      else if(lastObserved!==null&&e.at-prior.firstPass>=auditDelayDays*DAY&&e.at-lastObserved>=auditDelayDays*DAY)kn={status:'verified_orthographic',firstPass:prior.firstPass,verifiedAt:e.at};
    }
    if(prior&&e.modality==='orthographic_semantic'&&eligible&&!e.correct&&e.reason!=='delayed_test')kn={status:'needs_learning',firstPass:null,verifiedAt:null};
   }
   undo.set(e.eventId,{k,state:prev,sense:e.senseId,known:prior,observed:lastObserved});
   if(k!==null)observed.set(k,e.at);
   if(k!==null&&next!==prev)states.set(k,Object.freeze(next));
   if(kn!==prior&&kn!==null)known.set(e.senseId,Object.freeze(kn));
  }
  entries.push({event:e,derived});seen.set(e.eventId,raw);last=e.at;return {duplicate:false,revision:entries.length,derived:copy(derived)};
 }
 const exportLog=()=>({format:FORMAT,config:copy(config),revision:entries.length,events:entries.map(x=>copy(x.event))});
 return {append,export:exportLog,revision:()=>entries.length,get:(s,m)=>copy(current(key(s,m))),known:s=>copy(known.get(s)??null),records:()=>copy(entries),state:()=>({lastObserved:Object.fromEntries([...observed].sort(([a],[b])=>a.localeCompare(b))),memory:Object.fromEntries([...states].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,copy(v)])),known:Object.fromEntries([...known].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,copy(v)]))})};
}
function restore(snapshot,catalog,options){
 fields(snapshot,['format','config','revision','events']);assert(snapshot.format===FORMAT&&Array.isArray(snapshot.events)&&snapshot.events.length<=200000&&snapshot.revision===snapshot.events.length,'snapshot');
 const j=createJournal(catalog,options),cfg=snapshot.config;
 fields(cfg,['version','model','policy','retention','auditDelayDays','catalog']);
 for(const k of Object.keys(j.export().config))assert(JSON.stringify(cfg[k])===JSON.stringify(j.export().config[k]),'config mismatch');
 for(const e of snapshot.events)assert(!j.append(e,j.revision()).duplicate,'duplicate replay');return j;
}
module.exports={VERSION,MODES,createJournal,restore};
