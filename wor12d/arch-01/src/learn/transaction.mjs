import {stageRecall,planSession,estimatedRetention,POLICY} from "../../../learning/engine.mjs";
import {catalog as fixtureCatalog} from "../slice/content.mjs";
export const SOURCE="2cd6adec34af9036f5312ffe7f6365bcfeafebca";
export const CLOCK="fixed-UTC+09:00-v1";
const DAY=86400000,OFFSET=32400000,MAX=8640000000000000;
const ok=(p,m)=>{if(!p)throw Error(m);};
const time=t=>Number.isSafeInteger(t)&&t>=0&&t<=MAX;
const validId=x=>typeof x==="string"&&/^cmd_[0-9a-f]{16}$/.test(x);
const stable=v=>Array.isArray(v)?v.map(stable):v&&typeof v==="object"?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;
const eq=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
const exact=(v,keys)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
export const dayKey=t=>{ok(time(t),"invalid-now");return String(Math.floor((t+OFFSET)/DAY));};
export const dayLabel=t=>new Date(Number(dayKey(t))*DAY).toISOString().slice(0,10);
const clone=structuredClone;
function shape(c){
 const keys={start:["id","kind"],end:["id","kind"],expose:["id","kind","cardId"],prepare:["id","kind","cardId","unaided"],recall:["id","kind","attemptId","event"]};
 ok(c&&validId(c.id)&&Object.hasOwn(keys,c.kind)&&exact(c,keys[c.kind]),"command-shape");
 if(c.kind==="prepare")ok(typeof c.unaided==="boolean","attempt-declaration");
 if(c.kind==="recall")ok(validId(c.attemptId)&&c.event&&typeof c.event==="object","attempt-id");
}
// Test injection of alternate synthetic catalogs only; production runtime uses fixtureCatalog.
export function createKernel(cards=fixtureCatalog,catalogId="arch02-synthetic-two-v1"){
 const catalog=new Map([...cards].map(([k,v])=>[k,Object.freeze({...v})]));
 const pin={source:SOURCE,model:POLICY.model,policy:POLICY.id,catalog:catalogId,clock:CLOCK};
 const initial=()=>({schema:3,pin:{...pin},revision:0,lastAcceptedAtMs:null,commands:[],events:[],states:{},signals:[],days:{},exposed:[],session:null});
 function plan(s,now){
  ok(time(now)&&(s.lastAcceptedAtMs===null||now>=s.lastAcceptedAtMs),"clock-rollback");
  const day=s.days[dayKey(now)]||{attempts:0,newCards:0};
  const remaining=s.session?30-s.session.attempts:0;
  const p=planSession({catalog,states:new Map(Object.entries(s.states)),nowMs:now,attemptsToday:day.attempts,newToday:day.newCards,sessionLimit:remaining});
  return {...p,day,remainingSession:remaining,next:p.reviewCardIds[0]||p.newCardIds[0]||null};
 }
 function duplicate(s,c,now,activeCatalog=catalog){
  shape(c);ok(time(now),"invalid-now");
  const old=s.commands.find(x=>x.command.id===c.id);
  if(old)ok(eq(old.command,c),"command-id-conflict");
  if(c.kind==="recall"){
   const existingEvent=s.events.find(e=>e.eventId===c.event.eventId);
   if(existingEvent){
    const r=stageRecall({catalog:activeCatalog,event:c.event,previous:null,existingEvent,lastCommittedAtMs:s.events.at(-1)?.occurredAtMs??null,nowMs:now});
    ok(r.status==="duplicate"&&r.rewardEvent===null,"duplicate-contract");return true;
   }
   ok(!old,"missing-historical-event");
  }
  return !!old;
 }
 // Mutates only an unpublished draft; historical acceptedAt comes from committed log during replay.
 function apply(n,c,now){
  shape(c);ok(time(now)&&(n.lastAcceptedAtMs===null||now>=n.lastAcceptedAtMs),"clock-rollback");
  if(c.kind==="start"){ok(!n.session,"session-active");n.session={id:c.id,attempts:0,pending:null};}
  else {
   ok(n.session,"session-required");const q=n.session;
   if(c.kind==="end"){n.session=null;}
   else if(c.kind==="expose"){
    ok(!q.pending&&plan(n,now).next===c.cardId&&!Object.hasOwn(n.states,c.cardId)&&!n.exposed.includes(c.cardId),"exposure-ineligible");
    n.exposed.push(c.cardId);
   }else if(c.kind==="prepare"){
    ok(!q.pending&&plan(n,now).next===c.cardId,"attempt-ineligible");
    ok(n.exposed.includes(c.cardId),"exposure-required");
    q.pending={id:c.id,cardId:c.cardId,unaided:c.unaided,preparedAtMs:now};
   }else if(c.kind==="recall"){
    const e=c.event,prior=q.pending;
    ok(prior&&prior.id===c.attemptId&&prior.cardId===e.cardId,"attempt-required");
    ok(e.grade!=="good"||prior.unaided,"assisted-cannot-good");
    ok(time(e.occurredAtMs)&&e.occurredAtMs>=prior.preparedAtMs&&e.occurredAtMs<=now&&dayKey(e.occurredAtMs)===dayKey(now),"attempt-time");
    const p=plan(n,now);ok(p.reviewCardIds.includes(e.cardId)||p.newCardIds.includes(e.cardId),"budget-or-due");
    const previous=Object.hasOwn(n.states,e.cardId)?n.states[e.cardId]:null;
    const result=stageRecall({catalog,event:e,previous,existingEvent:null,lastCommittedAtMs:n.events.at(-1)?.occurredAtMs??null,nowMs:now});
    ok(result.status==="staged"&&result.rewardEvent,"stage-contract");
    n.events.push(result.event);n.states[e.cardId]=result.state;
    // Durable accepted event signal only. No currency grant, dispatch, or replay of WORLD effects.
    n.signals.push(result.rewardEvent);
    const key=dayKey(now),day=n.days[key]||(n.days[key]={attempts:0,newCards:0});
    day.attempts++;day.newCards+=Number(result.rewardEvent.attemptKind==="new");q.attempts++;q.pending=null;
    ok(day.attempts<=POLICY.reviewLimit&&day.newCards<=POLICY.newLimit&&q.attempts<=30,"budget-exceeded");
   }
  }
  n.commands.push({command:clone(c),acceptedAtMs:now});n.lastAcceptedAtMs=now;n.revision++;return n;
 }
 function validate(s){
  ok(s&&s.schema===3&&eq(s.pin,pin)&&Number.isSafeInteger(s.revision)&&Array.isArray(s.commands)&&s.commands.length===s.revision&&s.revision<=10000,"snapshot-invalid-or-pin");
  const n=initial(),ids=new Set(),eventIds=new Set();
  for(const x of s.commands){
   ok(exact(x,["command","acceptedAtMs"]),"journal-shape");const c=x.command;shape(c);
   ok(!ids.has(c.id),"command-id-conflict");ids.add(c.id);
   if(c.kind==="recall"){ok(!eventIds.has(c.event.eventId),"event-id-conflict");eventIds.add(c.event.eventId);}
   apply(n,c,x.acceptedAtMs);
  }
  ok(eq(n,s),"snapshot-projection-mismatch");return s;
 }
 function stage(s,c,expected,now){
  validate(s);
  if(duplicate(s,c,now))return {status:"duplicate",snapshot:s};
  ok(s.revision===expected,"revision-conflict");ok(s.revision<10000,"fixture-limit");
  return {status:"staged",snapshot:apply(clone(s),c,now)};
 }
 function readback(s,c,now){validate(s);return duplicate(s,c,now)?{status:"duplicate",snapshot:s}:null;}
 function backup(s){validate(s);return JSON.stringify({format:"wor12d-fsrs-synthetic",version:1,snapshot:s});}
 function parseBackup(raw){
  ok(typeof raw==="string"&&raw.length<=8000000,"backup-size");const b=JSON.parse(raw);
  ok(exact(b,["format","version","snapshot"])&&b.format==="wor12d-fsrs-synthetic"&&b.version===1,"backup-format");
  return clone(validate(b.snapshot));
 }
 return {initial,validate,stage,readback,plan,backup,parseBackup,historicalRetry:(s,c,now,active)=>{validate(s);return duplicate(s,c,now,active);}};
}
export const kernel=createKernel();
export const {initial,validate,stage,readback,plan,backup,parseBackup,historicalRetry}=kernel;
export {estimatedRetention,POLICY};
