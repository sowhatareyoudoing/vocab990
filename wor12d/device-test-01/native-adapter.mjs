import {Capacitor,registerPlugin} from "@capacitor/core";
import fixture from "../lexicon/alpha01/fixture.json" with {type:"json"};
import {MODELS,initialProjection} from "./projection.mjs";
import {TERRAIN} from "./vendor/world-04/catalog.mjs";
const native=registerPlugin("DeviceTrialDomain"),partition="device-trial-synthetic-v1";
const assert=(p,m)=>{if(!p)throw Error(m);};
const int=n=>Number.isSafeInteger(n)&&n>=0;
export const available=Capacitor.isNativePlatform()&&Capacitor.isPluginAvailable("DeviceTrialDomain");
export const cards=Object.freeze(fixture.records.filter(c=>c.promptKind==="recognition").map(c=>Object.freeze({id:c.cardId,prompt:c.prompt,answer:c.answer})));
export function empty(status="loading"){const w=initialProjection();return {status,mode:"unrecorded",raw:null,cards,world:w,credits:null,stats:{total:null,good:null,again:null},practice:{active:false,phase:"idle",card:null,unaided:false}};}
function project(v){
 assert(v.partition===partition&&v.profile===partition&&v.time==="virtual-ordinal-v1"&&v.utc==="untrusted-no-utc-evidence","partition/time");
 if(v.status==="fresh")return {...empty("fresh"),raw:v};
 assert(v.status==="ready"&&v.time==="virtual-ordinal-v1"&&int(v.revision)&&v.head.ordinal===v.revision&&/^[0-9a-f]{64}$/.test(v.head.boundary)&&int(v.events),"native state");
 const w=v.world;assert(w.width===8&&w.depth===7&&int(w.credits)&&int(w.worldRevision)&&Array.isArray(w.buildings),"native world");
 const buildings=w.buildings.map(b=>{assert(MODELS[b.assetId]?.type===b.typeId&&MODELS[b.assetId]?.level===b.level&&Array.isArray(b.pivot)&&b.pivot.length===3&&b.pivot.every(Number.isFinite),"native appearance");return {id:b.instanceId,type:b.typeId,level:b.level,x:b.x,z:b.z,turn:b.turn,model:b.assetId,pivot:b.pivot};});
 const states=Object.values(v.states);assert(states.every(s=>int(s.reps)&&int(s.agains)&&s.agains<=s.reps),"native statistics");
 const total=states.reduce((n,s)=>n+s.reps,0),again=states.reduce((n,s)=>n+s.agains,0);assert(total===v.events,"event count mismatch");
 const next=v.next,active=!!v.session,phase=!active?"idle":!next?"complete":v.pending?"grade":v.exposed?"recall":"exposure";
 const c=next?{id:next.cardId,prompt:next.prompt,answer:phase==="recall"?null:next.answer}:null;
 return {status:"ready",mode:"native-authoritative",raw:v,cards,world:{width:w.width,depth:w.depth,terrain:TERRAIN.slice(0,w.depth).map(row=>row.slice(0,w.width)),buildings},credits:w.credits,stats:{total,again,good:total-again},practice:{active,phase,card:c,unaided:v.pending?.unaided===true}};
}
let pending=null,latest=null,current=empty();
function accept(v){const next=project(v);current=next;latest=v.latest??null;return next;}
function id(){return "cmd_"+Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,"0")).join("");}
async function sendPending(){assert(pending,"no pending command");const e=pending,v=await native.execute({intent:JSON.stringify(e)});assert(v.receipt?.command?.id===e.id&&v.receipt?.head?.ordinal===e.expectedRevision+1,"receipt mismatch");const next=accept(v);pending=null;return next;}
export const adapter={
 get pending(){return !!pending;},get retryable(){return !!pending||!!latest;},
 async get(){assert(available,"Native unavailable");return accept(await native.read());},
 async create(){assert(available&&!pending&&current.status==="fresh","create unavailable");return accept(await native.create());},
 async dispatch(intent){
  assert(available&&!pending&&current.status==="ready","record HOLD");
  const v=current.raw;let kind=intent.kind,data={};
  if(kind==="grade"){assert(v.pending?.cardId===intent.cardId,"attempt mismatch");kind="recall";data={attemptId:v.pending.id,cardId:intent.cardId,grade:intent.grade};}
  else if(kind==="prepare")data={cardId:intent.cardId,unaided:intent.unaided};
  else if(kind==="expose")data={cardId:intent.cardId};
  else if(kind==="build")data={expectedWorldRevision:v.world.worldRevision};
  else assert(["start","end","cancel"].includes(kind),"unsupported intent");
  pending={id:id(),kind,data,expectedRevision:v.revision,expectedBoundary:v.head.boundary};
  return sendPending();
 },
 async retry(){assert(available,"Native unavailable");if(pending)return sendPending();assert(latest,"no receipt");const e=latest,v=await native.lookup({intent:JSON.stringify(e)});assert(v.duplicate===true&&v.receipt?.command?.id===e.id&&v.receipt?.head?.ordinal===e.expectedRevision+1,"lookup receipt mismatch");return accept(v);},
 async backup(){assert(available&&!pending&&current.status==="ready","backup HOLD");const v=await native.backup();assert(v.partition===partition&&v.profile===partition&&v.time==="virtual-ordinal-v1"&&typeof v.backup==="string","backup format");const b=JSON.parse(v.backup);assert(b.profile===partition&&b.clock==="virtual-ordinal-v1"&&b.utc==="untrusted-no-utc-evidence"&&b.format===502,"backup profile");return v.backup;}
};
