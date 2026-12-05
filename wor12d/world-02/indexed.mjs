// Independent Node research candidate, not a production store or drop-in API.
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {initial,validateSnapshot,normalizeCommand,normalizeEvent,transition,equal,POLICY} from './kernel.generated.mjs';
const VERSION=1, PIN='7cb9e9352de32ba88c3711d02f11cfcc8dbe72e2';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const genesis=hash({version:VERSION,pin:PIN,policy:POLICY});
const assert=(p,m)=>{if(!p)throw Error(m)};
const copy=structuredClone;
const validRev=n=>Number.isSafeInteger(n)&&n>=0&&!Object.is(n,-0);
const normalized=(kind,p)=>{assert(kind==='reward'||kind==='command','invalid-journal');return kind==='reward'?normalizeEvent(p):normalizeCommand(p)};
const key=(kind,p)=>kind==='reward'?p.eventId:p.commandId;
// Private verified process state. Never accept an unverified projection or expose mutable refs.
// Synchronous atomicity within this prototype only; durable CAS belongs to 01.
export function createIndexed(){
 let s=copy(initial()),boundary=genesis;
 const ids=new Map(),times=new Map();
 const projection=()=>copy({schema:s.schema,policy:s.policy,revision:s.revision,width:s.width,depth:s.depth,credits:s.credits,buildings:s.buildings});
 function apply(kind,payload,expected){
  assert(validRev(expected),'invalid-revision');
  const p=normalized(kind,payload),id=key(kind,p),old=ids.get(id);
  if(old!==undefined){assert(equal(p,s.journal[old-1].payload),'id-conflict');return {status:'duplicate',revision:s.revision,creditDelta:0};}
  assert(expected===s.revision,'stale-revision');
  // Same transition kernel, with isolated short buffers and at most one reward-time entry.
  const local=new Map();if(kind==='reward'&&times.has(p.cardId))local.set(p.cardId,times.get(p.cardId));
  const entry={kind,payload:p};
  const next=transition({...s,journal:[],ledger:[]},entry,true,local);
  const delta=next.credits-s.credits, nextBoundary=hash([boundary,next.revision,entry]);
  // No external callbacks, I/O or awaited operations in this commit section.
  s.journal.push(entry);if(next.ledger.length)s.ledger.push(next.ledger[0]);
  ids.set(id,next.revision);if(kind==='reward'&&delta)times.set(p.cardId,p.occurredAtMs);
  s={...next,journal:s.journal,ledger:s.ledger};boundary=nextBoundary;
  return {status:'staged',revision:s.revision,creditDelta:delta};
 }
 function checkpoint(){
  const body={version:VERSION,pin:PIN,policy:POLICY,revision:s.revision,boundary,projection:projection(),ids:[...ids],lastPaid:[...times],ledgerHash:hash(s.ledger)};
  return copy({...body,digest:hash(body)});
 }
 return Object.freeze({apply,projection,checkpoint,snapshot:()=>copy(s)});
}
// Full verification on restart: compare replayed authoritative records AND all persisted indices.
// Missing/corrupt checkpoint fails closed. Explicit rebuild is separate, never silent.
export function rebuild(journal){
 assert(Array.isArray(journal),'invalid-journal');const c=createIndexed();
 for(const row of journal){assert(row&&Object.keys(row).length===2&&Object.hasOwn(row,'kind')&&Object.hasOwn(row,'payload'),'invalid-journal');const result=c.apply(row.kind,row.payload,c.projection().revision);assert(result.status==='staged','duplicate-journal-id');}
 // Original full replay remains the correctness oracle. Reject any divergent candidate projection.
 validateSnapshot(c.snapshot());return c;
}
export function openVerified(snapshot,checkpoint){
 const verified=validateSnapshot(snapshot);
 assert(checkpoint&&typeof checkpoint==='object','missing-checkpoint');
 const c=rebuild(verified.journal);
 assert(isDeepStrictEqual(checkpoint,c.checkpoint()),'checkpoint-mismatch');
 assert(isDeepStrictEqual(verified,c.snapshot()),'snapshot-mismatch');return c;
}
