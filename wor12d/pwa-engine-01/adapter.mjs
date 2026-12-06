import {initial,stage,plan,validate} from "../arch-01/src/core-loop/transaction.mjs";
import {FIXTURES} from "../arch-01/src/core-loop/content.mjs";
import {payload,aggregateCommand,checkNew,project,initialFixture} from "../alpha-world/adapter.mjs";
import assets from "../alpha-world/assets.json" with {type:"json"};
import fixture from "../lexicon/alpha01/fixture.json" with {type:"json"};
import {TERRAIN} from "../world-04/catalog.mjs";

export const PROFILE="pwa-preview-memory-v1", CLOCK="virtual-ordinal-v1", LIMIT=64;
const T=1796439600000;
const ok=(v,m)=>{if(!v)throw Error(m)};
const exact=(v,ks)=>v!==null&&typeof v==="object"&&Object.getPrototypeOf(v)===Object.prototype&&Reflect.ownKeys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k)&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,k),"value")&&Object.getOwnPropertyDescriptor(v,k).enumerable);
const same=(a,b)=>Object.is(a,b)||(a!==null&&b!==null&&typeof a==="object"&&typeof b==="object"&&Array.isArray(a)===Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&same(a[k],b[k])));
const hex=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>v.toString(16).padStart(2,"0")).join("");
const instant=rev=>({event:T+rev*1000,accepted:T+rev*1000+20});
const cards=FIXTURES.map(c=>({id:c.cardId,prompt:c.prompt,answer:c.answer}));
ok(fixture.mode==="synthetic-test"&&fixture.releaseEligible===false&&same(fixture.records.filter(c=>c.promptKind==="recognition"),FIXTURES),"fixture-pin");
function projection(s,receipt=null,duplicate=false){
 const w=project(s.world,assets), next=s.pending?.cardId??plan(s,instant(s.revision).accepted).next;
 const card=cards.find(c=>c.id===next),active=!!s.session;
 const phase=!active?"idle":!card?"complete":s.pending?"grade":s.exposed.includes(next)?"recall":"exposure";
 return {mode:"synthetic-memory-only",profile:PROFILE,clock:CLOCK,utc:"untrusted-no-utc-evidence",persistence:"none",revision:s.revision,worldRevision:w.worldRevision,credits:w.credits,
   cards:structuredClone(cards),world:{width:w.width,depth:w.depth,terrain:TERRAIN.slice(0,w.depth).map(row=>row.slice(0,w.width)),buildings:w.buildings.map(b=>({id:b.instanceId,type:b.typeId,level:b.level,x:b.x,z:b.z,turn:b.turn,model:b.assetId,pivot:b.pivot}))},
   practice:{active,phase,card:card?{id:card.id,prompt:card.prompt,answer:phase==="recall"?null:card.answer}:null,unaided:s.pending?.unaided===true},
   stats:{total:s.events.length,good:s.events.filter(e=>e.grade==="good").length,again:s.events.filter(e=>e.grade==="again").length},states:structuredClone(s.states),receipt:structuredClone(receipt),duplicate};
}
function checkIntent(i){
 const shapes={start:["kind"],end:["kind"],cancel:["kind"],expose:["kind","cardId"],prepare:["kind","cardId","unaided"],grade:["kind","cardId","grade"],build:["kind"]};
 ok(i&&typeof i.kind==="string"&&Object.hasOwn(shapes,i.kind)&&exact(i,shapes[i.kind]),"intent-shape");
 if(Object.hasOwn(i,"cardId"))ok(cards.some(c=>c.id===i.cardId),"card-id");
 if(i.kind==="prepare")ok(typeof i.unaided==="boolean","unaided");
 if(i.kind==="grade")ok(["again","good"].includes(i.grade),"grade");
}
export function createPwaAdapter(){
 let s=initial();const instance=hex(),issued=new Map();let last=null,sequence=0;
 ok(same(project(s.world,assets),initialFixture(assets)),"genesis-world");
 const get=()=>projection(s);
 function issue(intent){
  checkIntent(intent);ok(issued.size<128,"preview-issued-limit");
  // Opaque per-instance command ID; callers cannot supply price, time, FSRS state or command ID.
  const id="cmd_"+hex();ok(!issued.has(id),"command-id-collision");
  const e={profile:PROFILE,instance,id,expectedRevision:s.revision,intent:structuredClone(intent)};
  issued.set(id,{envelope:structuredClone(e),receipt:null});return e;
 }
 function execute(e){
  ok(exact(e,["profile","instance","id","expectedRevision","intent"])&&e.profile===PROFILE&&e.instance===instance,"preview-envelope");
  const item=issued.get(e.id);ok(item&&same(e,item.envelope),"command-id-conflict");
  // Historical exact retry precedes CAS and command cap; no new reward or time sample.
  if(item.receipt)return projection(s,item.receipt,true);
  ok(e.expectedRevision===s.revision,"revision-conflict");ok(s.revision<LIMIT,"preview-limit");
  const i=e.intent;checkIntent(i);const p=projection(s).practice, c={id:e.id,kind:i.kind}, now=instant(s.revision);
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
  const out=stage(s,command,e.expectedRevision,now.accepted);
  ok(out.status==="staged"&&out.snapshot.revision===s.revision+1,"stage");
  validate(out.snapshot);
  const receipt={profile:PROFILE,clock:CLOCK,utc:"untrusted-no-utc-evidence",command:structuredClone(command),acceptedAtMs:now.accepted,revision:out.snapshot.revision};
  const result=projection(out.snapshot,receipt);
  // All validation and projection succeed before the only in-memory commit point.
  s=out.snapshot;item.receipt=receipt;last=structuredClone(e);sequence++;
  return result;
 }
 return Object.freeze({get,issue,execute,dispatch:i=>execute(issue(i)),retryLast:()=>{ok(last,"no-receipt");return execute(structuredClone(last));}});
}
