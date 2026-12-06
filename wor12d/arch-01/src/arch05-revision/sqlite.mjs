// ARCH-05 B: separate synthetic format, A guarded journal + exact signed revision commands.
import {DatabaseSync} from "node:sqlite";
import {openSync,closeSync,statSync} from "node:fs";
import {createHash} from "node:crypto";
import {isDeepStrictEqual as eq} from "node:util";
import {initial,validate,stage,readback,replayAcceptedTransition} from "./transaction.mjs";
import {canonical} from "../../../learning/revision-manifest.mjs";
import {clockStatus} from "../clock-status.mjs";
const VERSION="arch05-guarded-revision-journal-v1",sha=s=>createHash("sha256").update(s,"utf8").digest("hex"),json=JSON.stringify;
const genesis=sha(json({version:VERSION,pin:initial().pin}));
const ok=(p,m)=>{if(!p)throw Error(m);};
const copy=structuredClone;
const FORMAT=502;
const NEW=Object.freeze({version:VERSION,status:"new"});
const markerFor=(head,cp)=>({version:VERSION,status:"initialized",head:{...head},checkpointDigest:cp.digest});
const schemaSQL=[
 "CREATE TABLE jguard (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL)",
 "CREATE TABLE jhead (id INTEGER PRIMARY KEY CHECK(id=1), ordinal INTEGER NOT NULL, boundary TEXT NOT NULL)",
 "CREATE TABLE jrows (ordinal INTEGER PRIMARY KEY, commandId TEXT NOT NULL UNIQUE, eventId TEXT UNIQUE, worldId TEXT UNIQUE, decisionId TEXT UNIQUE, previous TEXT NOT NULL, payload TEXT NOT NULL, digest TEXT NOT NULL)",
 "CREATE TABLE jcheckpoint (id INTEGER PRIMARY KEY CHECK(id=1), ordinal INTEGER NOT NULL, boundary TEXT NOT NULL, payload TEXT NOT NULL, digest TEXT NOT NULL)",
 "CREATE TABLE jpaid (cardId TEXT PRIMARY KEY, eventId TEXT NOT NULL UNIQUE, occurredAtMs INTEGER NOT NULL)"
];
const lists=["commands","events","audits","exposed","revisions"],worldLists=["journal","ledger"];
function delta(a,b){
 const fields={},append={},states={},statesDelete=[],world={},worldAppend={};
 for(const k of Object.keys(b))if(!lists.includes(k)&&!["world","states"].includes(k)&&!eq(a[k],b[k]))fields[k]=b[k];
 for(const k of lists){ok(b[k].length>=a[k].length,"history-shrink");if(b[k].length>a[k].length)append[k]=b[k].slice(a[k].length);}
 for(const k of Object.keys(b.states))if(!eq(a.states[k],b.states[k]))states[k]=b.states[k];
 for(const k of Object.keys(a.states))if(!Object.hasOwn(b.states,k))statesDelete.push(k);statesDelete.sort();
 for(const k of Object.keys(b.world))if(!worldLists.includes(k)&&!eq(a.world[k],b.world[k]))world[k]=b.world[k];
 for(const k of worldLists){ok(b.world[k].length>=a.world[k].length,"world-shrink");if(b.world[k].length>a.world[k].length)worldAppend[k]=b.world[k].slice(a.world[k].length);}
 return {fields,append,states,statesDelete,world,worldAppend};
}
// Compare the complete semantic delta (including all WORLD fields, ledger,
 // registry, receipt, archive and state deletions), not only a final projection.
 // Parsed JSON object key order is immaterial; array order and value types are not.
export function assertTransitionDelta(before,acceptedRow,priorJournalBoundary,storedDelta){
 const expected=replayAcceptedTransition(before,acceptedRow,priorJournalBoundary);
 ok(eq(storedDelta,delta(before,expected)),"journal-transition-mismatch");
 return expected;
}
function apply(s,d){
 ok(d&&Object.keys(d).length===6&&d.fields&&d.append&&d.states&&Array.isArray(d.statesDelete)&&d.world&&d.worldAppend,"delta-shape");
 for(const [k,v] of Object.entries(d.fields)){ok(Object.hasOwn(s,k)&&!lists.includes(k)&&!["world","states","schema","pin"].includes(k),"delta-field");s[k]=v;}
 for(const [k,v] of Object.entries(d.append)){ok(lists.includes(k)&&Array.isArray(v),"delta-list");s[k].push(...v);}
 for(const k of d.statesDelete){ok(/^crd_[0-9a-f]{16}$/.test(k)&&Object.hasOwn(s.states,k)&&!Object.hasOwn(d.states,k),"delta-state-delete");delete s.states[k];}
 for(const [k,v] of Object.entries(d.states)){ok(/^crd_[0-9a-f]{16}$/.test(k),"delta-state");s.states[k]=v;}
 for(const [k,v] of Object.entries(d.world)){ok(Object.hasOwn(s.world,k)&&!worldLists.includes(k)&&!["schema","policy"].includes(k),"delta-world");s.world[k]=v;}
 for(const [k,v] of Object.entries(d.worldAppend)){ok(worldLists.includes(k)&&Array.isArray(v),"delta-world-list");s.world[k].push(...v);}
 return s;
}
function index(s,row){
 const c=s.commands.at(-1).command;const event=c.kind==="recall"?c.event.eventId:null,receipt=c.kind==="world"?c.id:event;
 return {ordinal:s.revision,commandId:c.id,eventId:event,worldId:receipt,decisionId:c.kind==="revision"?c.manifest.decisionId:null};
}
function record(a,b,boundary){
 const d=delta(a,b),idx=index(b),payload=json(d),digest=sha(json([VERSION,boundary,idx,payload]));
 return {...idx,previous:boundary,payload,digest};
}
function paidIndex(s){const paid=new Map(),events=new Map(s.world.journal.filter(x=>x.kind==="reward").map(x=>[x.payload.eventId,x.payload]));for(const row of s.world.ledger)if(row.kind==="reward"){const e=events.get(row.sourceId);ok(e&&row.delta===1,"paid-index-oracle");paid.set(e.cardId,{cardId:e.cardId,eventId:e.eventId,occurredAtMs:e.occurredAtMs});}return [...paid.values()].sort((a,b)=>a.cardId<b.cardId?-1:a.cardId>b.cardId?1:0);}
function checkpoint(s,boundary){
 const payload=canonical(s);return {ordinal:s.revision,boundary,payload,digest:sha(json([VERSION,s.revision,boundary,payload]))};
}
function verified(bundle,{anchor=null}={}){
 ok(bundle&&bundle.version===VERSION&&Array.isArray(bundle.records)&&bundle.head&&bundle.checkpoint,"bundle-shape");
 const {records,head,checkpoint:cp}=bundle;ok(eq(bundle.marker,markerFor(head,cp)),"marker-head-mismatch");let s=copy(initial()),boundary=genesis,cpSeen=false;
 ok(Number.isSafeInteger(cp.ordinal)&&cp.ordinal>=0&&cp.ordinal<=records.length,"checkpoint-range");
 const seen=new Set(),events=new Set(),world=new Set(),decisions=new Set(),boundaries=[];
 function checkCP(){const expect=checkpoint(s,boundary);ok(eq(cp,expect),"checkpoint-mismatch");cpSeen=true;}
 if(cp.ordinal===0)checkCP();
 for(const row of records){
  const idx={ordinal:row.ordinal,commandId:row.commandId,eventId:row.eventId,worldId:row.worldId,decisionId:row.decisionId};
  ok(row.ordinal===s.revision+1&&row.previous===boundary&&row.digest===sha(json([VERSION,boundary,idx,row.payload])),"journal-chain");
  ok(!seen.has(row.commandId)&&(!row.eventId||!events.has(row.eventId))&&(!row.worldId||!world.has(row.worldId))&&(!row.decisionId||!decisions.has(row.decisionId)),"journal-unique");
  seen.add(row.commandId);if(row.eventId)events.add(row.eventId);if(row.worldId)world.add(row.worldId);if(row.decisionId)decisions.add(row.decisionId);boundaries.push(boundary);
  const prior=s.revision,d=JSON.parse(row.payload);
  // Exactly one accepted command per row. Re-derive from the already checked
  // prior state and actual chain boundary; later commands cannot mask a mismatch.
  ok(Array.isArray(d?.append?.commands)&&d.append.commands.length===1,"journal-command-count");
  const expected=assertTransitionDelta(s,d.append.commands[0],boundary,d);
  apply(s,d);ok(s.revision===prior+1&&eq(idx,index(s))&&s.commands.length===s.revision,"journal-index");
  ok(eq(s,expected),"journal-transition-projection");
  boundary=row.digest;if(cp.ordinal===s.revision)checkCP();
 }
 ok(cpSeen&&eq(head,{ordinal:s.revision,boundary}),"head-mismatch");
 if(anchor)ok(eq(head,anchor),"external-anchor-mismatch");
 validate(s,boundaries);ok(eq(bundle.paid,paidIndex(s)),"paid-index-mismatch");return {snapshot:s,head,marker:bundle.marker,boundaries};
}
export function openRevisionJournal(path,{mode="existing",clock=Date.now,afterWrite,checkpointEvery=128,anchor=null}={}){
 ok(Number.isSafeInteger(checkpointEvery)&&checkpointEvery>0,"checkpoint-interval");
 ok(["create","existing"].includes(mode)&&typeof path==="string"&&path!==":memory:","explicit-file-mode");
 ok(mode!=="create"||anchor===null,"create-with-anchor");
 // Exclusive create is never implied by init/load/reopen. Interrupted creation is retained for diagnosis.
 if(mode==="create"){closeSync(openSync(path,"wx",0o600));}
 else {ok(statSync(path).isFile(),"existing-file-required");}
 const db=new DatabaseSync(path);let cached=null,cachedVersion=null,observedVersion=null;
 const dataVersion=()=>db.prepare("PRAGMA data_version").get().data_version;
 function schema(){
  const actual=db.prepare("SELECT type,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%'").all().map(x=>[x.type,x.sql]).sort();
  ok(db.prepare("PRAGMA user_version").get().user_version===FORMAT&&eq(actual,schemaSQL.map(x=>["table",x]).sort()),"foreign-or-damaged-db");
 }
 try{
  db.exec("PRAGMA busy_timeout=5000; PRAGMA synchronous=FULL");
  if(mode==="create"){
   db.exec("PRAGMA journal_mode=WAL; BEGIN IMMEDIATE");
   try{db.exec(schemaSQL.join(";")+"; PRAGMA user_version="+FORMAT);db.prepare("INSERT INTO jguard VALUES(1,?)").run(json(NEW));schema();db.exec("COMMIT");}
   catch(e){db.exec("ROLLBACK");throw e;}
  }else{
   schema();ok(db.prepare("PRAGMA journal_mode").get().journal_mode==="wal","journal-mode-mismatch");
  }
 }catch(e){db.close();throw e;}
 const head=()=>db.prepare("SELECT ordinal,boundary FROM jhead WHERE id=1").get();
 const cpRow=()=>db.prepare("SELECT ordinal,boundary,payload,digest FROM jcheckpoint WHERE id=1").get();
 const marker=()=>{const row=db.prepare("SELECT payload FROM jguard WHERE id=1").get();ok(row&&typeof row.payload==="string","missing-marker");const m=JSON.parse(row.payload);ok(m&&m.version===VERSION&&["new","initialized"].includes(m.status),"invalid-marker");return m;};
 const writeMarker=(h,cp)=>{const m=markerFor(h,cp);ok(db.prepare("UPDATE jguard SET payload=? WHERE id=1").run(json(m)).changes===1,"missing-marker");return m;};
 const bundle=()=>{
  schema();const m=marker(),h=head(),cp=cpRow(),records=db.prepare("SELECT ordinal,commandId,eventId,worldId,decisionId,previous,payload,digest FROM jrows ORDER BY ordinal").all().map(x=>({...x}));const paid=db.prepare("SELECT cardId,eventId,occurredAtMs FROM jpaid ORDER BY cardId").all().map(x=>({...x}));
  if(m.status==="new"){ok(eq(m,NEW)&&!h&&!cp&&!records.length&&!paid.length,"unexpected-journal");return null;}
  ok(h&&cp,"missing-head-or-checkpoint");
  const b={version:VERSION,marker:m,head:{...h},checkpoint:{...cp},records,paid};ok(eq(m,markerFor(b.head,b.checkpoint)),"marker-head-mismatch");return b;
 };
 const full=()=>{const b=bundle();return b?verified(b):null;};
 const current=()=>{const h=head(),m=marker();if(!h){ok(!cached,"missing-head");return full();}if(cached&&cachedVersion===observedVersion&&eq({...h},cached.head)&&eq(m,cached.marker))return cached;return full();};
 const writeHead=h=>db.prepare("INSERT INTO jhead VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET ordinal=excluded.ordinal,boundary=excluded.boundary").run(h.ordinal,h.boundary);
 const writeCP=c=>db.prepare("INSERT INTO jcheckpoint VALUES(1,?,?,?,?) ON CONFLICT(id) DO UPDATE SET ordinal=excluded.ordinal,boundary=excluded.boundary,payload=excluded.payload,digest=excluded.digest").run(c.ordinal,c.boundary,c.payload,c.digest);
 const writeRow=r=>db.prepare("INSERT INTO jrows VALUES(?,?,?,?,?,?,?,?)").run(r.ordinal,r.commandId,r.eventId,r.worldId,r.decisionId,r.previous,r.payload,r.digest);
 const writePaid=p=>db.prepare("INSERT INTO jpaid VALUES(?,?,?) ON CONFLICT(cardId) DO UPDATE SET eventId=excluded.eventId,occurredAtMs=excluded.occurredAtMs").run(p.cardId,p.eventId,p.occurredAtMs);
 function tx(fn){db.exec("BEGIN IMMEDIATE");try{observedVersion=dataVersion();const result=fn();db.exec("COMMIT");return result;}catch(e){db.exec("ROLLBACK");cached=null;throw e;}}
 try{cached=tx(()=>full());cachedVersion=observedVersion;if(anchor)ok(cached&&eq(cached.head,anchor),"external-anchor-mismatch");}catch(e){db.close();throw e;}
 const update=v=>{cached=v;cachedVersion=observedVersion;return copy(v.snapshot);};
 return {
  close:()=>db.close(),
  init:async()=>update(tx(()=>{const old=current();if(old)return old;const s=initial(),h={ordinal:0,boundary:genesis};const cp=checkpoint(s,genesis);writeHead(h);writeCP(cp);const m=writeMarker(h,cp);afterWrite?.();return {snapshot:s,head:h,marker:m,boundaries:[]};})),
  load:async()=>{const v=tx(()=>full());if(!v)return null;return update(v);},
  receipt:async()=>{const v=tx(()=>current());return v?copy(v.head):null;},
  recoveryStatus:async()=>tx(()=>{const v=full();ok(v,"not-initialized");return {...clockStatus(v.snapshot,clock()),head:copy(v.head)};}),
  execute:async(expected,command)=>{
   const c=copy(command);const result=tx(()=>{
    const v=current();ok(v,"not-initialized");const out=stage(v.snapshot,c,expected,clock(),v.boundaries,v.head.boundary);if(out.status!=="staged")return {v,status:out.status};
    const row=record(v.snapshot,out.snapshot,v.head.boundary),h={ordinal:row.ordinal,boundary:row.digest};
    writeRow(row);if(c.kind==="recall"&&out.snapshot.world.ledger.length>v.snapshot.world.ledger.length){const e=out.snapshot.world.journal.at(-1).payload;writePaid({cardId:e.cardId,eventId:e.eventId,occurredAtMs:e.occurredAtMs});}if(h.ordinal%checkpointEvery===0)writeCP(checkpoint(out.snapshot,h.boundary));writeHead(h);const m=writeMarker(h,cpRow());afterWrite?.();
    return {v:{snapshot:out.snapshot,head:h,marker:m,boundaries:[...v.boundaries,v.head.boundary]},status:out.status};
   });return {status:result.status,snapshot:update(result.v)};
  },
  readback:async command=>{const v=tx(()=>full());ok(v,"not-initialized");cached=v;cachedVersion=observedVersion;return readback(copy(v.snapshot),copy(command),clock(),v.boundaries);},
  exportBackup:async()=>tx(()=>{const b=bundle();ok(b,"not-initialized");verified(b);return json(b);}),
  restoreEmpty:async (raw,{anchor:restoreAnchor=null}={})=>{ok(typeof raw==="string"&&raw.length<=128000000,"backup-size");const b=JSON.parse(raw),v=verified(b,{anchor:restoreAnchor});return update(tx(()=>{ok(!current(),"restore-target-not-empty");for(const row of b.records)writeRow(row);for(const p of b.paid)writePaid(p);writeCP(b.checkpoint);writeHead(v.head);writeMarker(v.head,b.checkpoint);afterWrite?.();return v;}));}
 };
}
