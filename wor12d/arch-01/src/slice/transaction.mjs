import {validateRecall} from "../../../core/domain.mjs";
import {catalog} from "./content.mjs";
import {initial as seedWorld,footprint,MODELS} from "../integration/domain.mjs";
const clone=structuredClone, int=Number.isSafeInteger;
const require=(ok,msg)=>{if(!ok)throw Error(msg);};
const exact=(v,keys)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const stable=v=>Array.isArray(v)?v.map(stable):v&&typeof v==="object"?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;
const eq=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
const idOk=id=>typeof id==="string"&&/^cmd_[0-9a-f]{16}$/.test(id);
export function initial(){const w=seedWorld();return {schema:2,revision:0,commands:[],recalls:[],scheduler:{},ledger:[],credits:0,world:{width:w.width,depth:w.depth,buildings:w.buildings.map(b=>({...b,id:"bld_"+b.id}))}};}
export function checkWorld(w){
 require(int(w.width)&&int(w.depth)&&w.width>=1&&w.depth>=1&&w.width<=32&&w.depth<=32,"board-size");
 const ids=new Set(),cells=new Set();
 for(const b of w.buildings){
  require(typeof b.id==="string"&&/^bld_[a-z0-9_]{1,64}$/.test(b.id)&&!ids.has(b.id)&&int(b.x)&&int(b.z),"building-id-or-anchor");ids.add(b.id);
  const [x,z]=footprint(b.model,b.turn);require(b.x>=0&&b.z>=0&&b.x+x<=w.width&&b.z+z<=w.depth,"out-of-bounds");
  for(let i=b.x;i<b.x+x;i++)for(let j=b.z;j<b.z+z;j++){const k=i+","+j;require(!cells.has(k),"occupied");cells.add(k);}
 }return w;
}
// Explicit test adapters; neither FSRS nor approved WORLD economy.
export const fixturePorts=Object.freeze({
 schedule(previous,event){require(!previous||event.occurredAtMs>previous.lastAtMs,"non-monotonic-card-time");
  const dueAtMs=event.occurredAtMs+(event.grade==="good"?86400000:60000);
  require(int(dueAtMs)&&dueAtMs<=8640000000000000,"due-overflow");return {algorithm:"TEST_ONLY_NOT_FSRS",lastAtMs:event.occurredAtMs,dueAtMs,count:(previous?.count||0)+1};},
 reward(event){return event.grade==="good"?1:0;},
 world(world,command){const w=clone(world);
  if(command.kind==="build"){require(Object.hasOwn(MODELS,command.model),"unknown-model");w.buildings.push({id:"bld_"+command.id.slice(4),model:command.model,x:command.x,z:command.z,turn:command.turn});}
  else if(command.kind==="place"){const b=w.buildings.find(x=>x.id===command.buildingId);require(b,"unknown-building");Object.assign(b,{x:command.x,z:command.z,turn:command.turn});}
  else if(command.kind==="resize"){w.width=command.width;w.depth=command.depth;}
  else throw Error("unknown-command");
  return {world:checkWorld(w),cost:command.kind==="build"?1:0};}
});
function shape(c){
 require(c&&idOk(c.id),"command-id");
 const keys={recall:["id","kind","event"],build:["id","kind","model","x","z","turn"],place:["id","kind","buildingId","x","z","turn"],resize:["id","kind","width","depth"]};
 require(Object.hasOwn(keys,c.kind)&&exact(c,keys[c.kind]),"command-shape");
}
function apply(s,c,ports){
 shape(c);const n=clone(s);
 if(c.kind==="recall"){
  const e=validateRecall(c.event,catalog);require(!n.recalls.some(x=>x.eventId===e.eventId),"event-id-conflict");
  n.scheduler[e.cardId]=ports.schedule(n.scheduler[e.cardId]||null,e);
  n.recalls.push(e);const amount=ports.reward(e);require(int(amount)&&amount>=0,"reward-invalid");
  if(amount)n.ledger.push({id:c.id,source:e.eventId,delta:amount});
  n.credits+=amount;
 }else{
  const result=ports.world(n.world,c);require(int(result.cost)&&result.cost>=0&&result.cost<=n.credits,"insufficient-credits");
  n.world=result.world;if(result.cost)n.ledger.push({id:c.id,source:c.id,delta:-result.cost});n.credits-=result.cost;
 }
 require(int(n.credits)&&n.credits>=0,"credit-overflow");checkWorld(n.world);
 n.commands.push(clone(c));n.revision++;return n;
}
// Replay is a deliberately bounded prototype integrity check; production uses versioned adapters and checkpoint strategy.
export function validate(s,ports=fixturePorts){
 require(s&&s.schema===2&&int(s.revision)&&Array.isArray(s.commands)&&s.commands.length===s.revision&&s.revision<=10000,"snapshot-invalid");
 let n=initial();const ids=new Set();
 for(const c of s.commands){shape(c);require(!ids.has(c.id),"command-id-conflict");ids.add(c.id);n=apply(n,c,ports);}
 require(eq(n,s),"snapshot-projection-mismatch");return s;
}
export function stage(s,command,expected,ports=fixturePorts){
 validate(s,ports);shape(command);
 const prior=s.commands.find(c=>c.id===command.id);
 if(prior){require(eq(prior,command),"command-id-conflict");return {status:"duplicate",snapshot:s};}
 if(command.kind==="recall"){
  const e=validateRecall(command.event,catalog),old=s.recalls.find(x=>x.eventId===e.eventId);
  if(old){require(eq(old,e),"event-id-conflict");return {status:"duplicate",snapshot:s};}
 }
 require(expected===s.revision,"revision-conflict");
 require(s.revision<10000,"fixture-limit");return {status:"staged",snapshot:apply(s,command,ports)};
}
export function backup(s){validate(s);return JSON.stringify({format:"wor12d-synthetic-backup",version:2,snapshot:s});}
export function parseBackup(raw){
 require(typeof raw==="string"&&raw.length<=8_000_000,"backup-size");const b=JSON.parse(raw);
 require(exact(b,["format","version","snapshot"])&&b.format==="wor12d-synthetic-backup"&&[1,2].includes(b.version),"backup-format");
 // v1 envelope migration only; same schema-2 payload. Unknown snapshot schemas fail closed.
 return clone(validate(b.snapshot));
}
