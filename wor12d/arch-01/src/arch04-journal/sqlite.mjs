// Node-only durable journal candidate. Existing actual core-loop engine remains the oracle.
import {DatabaseSync} from "node:sqlite";
import {createHash} from "node:crypto";
import {isDeepStrictEqual as eq} from "node:util";
import {initial,validate,stage,readback} from "../core-loop/transaction.mjs";
const VERSION="arch04-journal-v2",sha=s=>createHash("sha256").update(s,"utf8").digest("hex"),json=JSON.stringify;
const genesis=sha(json({version:VERSION,pin:initial().pin}));
const ok=(p,m)=>{if(!p)throw Error(m);};
const copy=structuredClone;
const lists=["commands","events","audits","exposed"],worldLists=["journal","ledger"];
function delta(a,b){
 const fields={},append={},states={},world={},worldAppend={};
 for(const k of Object.keys(b))if(!lists.includes(k)&&!["world","states"].includes(k)&&!eq(a[k],b[k]))fields[k]=b[k];
 for(const k of lists){ok(b[k].length>=a[k].length,"history-shrink");if(b[k].length>a[k].length)append[k]=b[k].slice(a[k].length);}
 for(const k of Object.keys(b.states))if(!eq(a.states[k],b.states[k]))states[k]=b.states[k];
 for(const k of Object.keys(b.world))if(!worldLists.includes(k)&&!eq(a.world[k],b.world[k]))world[k]=b.world[k];
 for(const k of worldLists){ok(b.world[k].length>=a.world[k].length,"world-shrink");if(b.world[k].length>a.world[k].length)worldAppend[k]=b.world[k].slice(a.world[k].length);}
 return {fields,append,states,world,worldAppend};
}
function apply(s,d){
 ok(d&&Object.keys(d).length===5&&d.fields&&d.append&&d.states&&d.world&&d.worldAppend,"delta-shape");
 for(const [k,v] of Object.entries(d.fields)){ok(Object.hasOwn(s,k)&&!lists.includes(k)&&!["world","states","schema","pin"].includes(k),"delta-field");s[k]=v;}
 for(const [k,v] of Object.entries(d.append)){ok(lists.includes(k)&&Array.isArray(v),"delta-list");s[k].push(...v);}
 for(const [k,v] of Object.entries(d.states)){ok(/^crd_[0-9a-f]{16}$/.test(k),"delta-state");s.states[k]=v;}
 for(const [k,v] of Object.entries(d.world)){ok(Object.hasOwn(s.world,k)&&!worldLists.includes(k)&&!["schema","policy"].includes(k),"delta-world");s.world[k]=v;}
 for(const [k,v] of Object.entries(d.worldAppend)){ok(worldLists.includes(k)&&Array.isArray(v),"delta-world-list");s.world[k].push(...v);}
 return s;
}
function index(s,row){
 const c=s.commands.at(-1).command;const event=c.kind==="recall"?c.event.eventId:null,receipt=c.kind==="world"?c.id:event;
 return {ordinal:s.revision,commandId:c.id,eventId:event,worldId:receipt};
}
function record(a,b,boundary){
 const d=delta(a,b),idx=index(b),payload=json(d),digest=sha(json([VERSION,boundary,idx,payload]));
 return {...idx,previous:boundary,payload,digest};
}
function paidIndex(s){const paid=new Map(),events=new Map(s.world.journal.filter(x=>x.kind==="reward").map(x=>[x.payload.eventId,x.payload]));for(const row of s.world.ledger)if(row.kind==="reward"){const e=events.get(row.sourceId);ok(e&&row.delta===1,"paid-index-oracle");paid.set(e.cardId,{cardId:e.cardId,eventId:e.eventId,occurredAtMs:e.occurredAtMs});}return [...paid.values()].sort((a,b)=>a.cardId<b.cardId?-1:a.cardId>b.cardId?1:0);}
function checkpoint(s,boundary){
 const payload=json(s);return {ordinal:s.revision,boundary,payload,digest:sha(json([VERSION,s.revision,boundary,payload]))};
}
function verified(bundle,{anchor=null}={}){
 ok(bundle&&bundle.version===VERSION&&Array.isArray(bundle.records)&&bundle.head&&bundle.checkpoint,"bundle-shape");
 const {records,head,checkpoint:cp}=bundle;let s=copy(initial()),boundary=genesis,cpSeen=false;
 ok(Number.isSafeInteger(cp.ordinal)&&cp.ordinal>=0&&cp.ordinal<=records.length,"checkpoint-range");
 const seen=new Set(),events=new Set(),world=new Set();
 function checkCP(){const expect=checkpoint(s,boundary);ok(eq(cp,expect),"checkpoint-mismatch");cpSeen=true;}
 if(cp.ordinal===0)checkCP();
 for(const row of records){
  const idx={ordinal:row.ordinal,commandId:row.commandId,eventId:row.eventId,worldId:row.worldId};
  ok(row.ordinal===s.revision+1&&row.previous===boundary&&row.digest===sha(json([VERSION,boundary,idx,row.payload])),"journal-chain");
  ok(!seen.has(row.commandId)&&(!row.eventId||!events.has(row.eventId))&&(!row.worldId||!world.has(row.worldId)),"journal-unique");
  seen.add(row.commandId);if(row.eventId)events.add(row.eventId);if(row.worldId)world.add(row.worldId);
  const prior=s.revision;apply(s,JSON.parse(row.payload));ok(s.revision===prior+1&&eq(idx,index(s))&&s.commands.length===s.revision,"journal-index");
  boundary=row.digest;if(cp.ordinal===s.revision)checkCP();
 }
 ok(cpSeen&&eq(head,{ordinal:s.revision,boundary}),"head-mismatch");
 if(anchor)ok(eq(head,anchor),"external-anchor-mismatch");
 validate(s);ok(eq(bundle.paid,paidIndex(s)),"paid-index-mismatch");return {snapshot:s,head};
}
export function openJournal(path,{clock=Date.now,afterWrite,checkpointEvery=128,anchor=null}={}){
 ok(Number.isSafeInteger(checkpointEvery)&&checkpointEvery>0,"checkpoint-interval");
 const db=new DatabaseSync(path);let cached=null,cachedVersion=null,observedVersion=null;
 const dataVersion=()=>db.prepare("PRAGMA data_version").get().data_version;
 try{ok(!db.prepare("SELECT name FROM sqlite_master WHERE type=\'table\' AND name=\'snapshot\'").get(),"foreign-snapshot-db");db.exec("PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS jhead (id INTEGER PRIMARY KEY CHECK(id=1), ordinal INTEGER NOT NULL, boundary TEXT NOT NULL); CREATE TABLE IF NOT EXISTS jrows (ordinal INTEGER PRIMARY KEY, commandId TEXT NOT NULL UNIQUE, eventId TEXT UNIQUE, worldId TEXT UNIQUE, previous TEXT NOT NULL, payload TEXT NOT NULL, digest TEXT NOT NULL); CREATE TABLE IF NOT EXISTS jcheckpoint (id INTEGER PRIMARY KEY CHECK(id=1), ordinal INTEGER NOT NULL, boundary TEXT NOT NULL, payload TEXT NOT NULL, digest TEXT NOT NULL); CREATE TABLE IF NOT EXISTS jpaid (cardId TEXT PRIMARY KEY, eventId TEXT NOT NULL UNIQUE, occurredAtMs INTEGER NOT NULL)");}
 catch(e){db.close();throw e;}
 const head=()=>db.prepare("SELECT ordinal,boundary FROM jhead WHERE id=1").get();
 const bundle=()=>{const h=head(),cp=db.prepare("SELECT ordinal,boundary,payload,digest FROM jcheckpoint WHERE id=1").get(),records=db.prepare("SELECT ordinal,commandId,eventId,worldId,previous,payload,digest FROM jrows ORDER BY ordinal").all().map(x=>({...x}));const paid=db.prepare("SELECT cardId,eventId,occurredAtMs FROM jpaid ORDER BY cardId").all().map(x=>({...x}));if(!h){ok(!cp&&!records.length&&!paid.length,"missing-head");return null;}return {version:VERSION,head:{...h},checkpoint:cp?{...cp}:null,records,paid};};
 const full=()=>{const b=bundle();return b?verified(b):null;};
 const current=()=>{const h=head();if(!h){ok(!cached,"missing-head");return full();}if(cached&&cachedVersion===observedVersion&&eq({...h},cached.head))return cached;return full();};
 const writeHead=h=>db.prepare("INSERT INTO jhead VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET ordinal=excluded.ordinal,boundary=excluded.boundary").run(h.ordinal,h.boundary);
 const writeCP=c=>db.prepare("INSERT INTO jcheckpoint VALUES(1,?,?,?,?) ON CONFLICT(id) DO UPDATE SET ordinal=excluded.ordinal,boundary=excluded.boundary,payload=excluded.payload,digest=excluded.digest").run(c.ordinal,c.boundary,c.payload,c.digest);
 const writeRow=r=>db.prepare("INSERT INTO jrows VALUES(?,?,?,?,?,?,?)").run(r.ordinal,r.commandId,r.eventId,r.worldId,r.previous,r.payload,r.digest);
 const writePaid=p=>db.prepare("INSERT INTO jpaid VALUES(?,?,?) ON CONFLICT(cardId) DO UPDATE SET eventId=excluded.eventId,occurredAtMs=excluded.occurredAtMs").run(p.cardId,p.eventId,p.occurredAtMs);
 function tx(fn){db.exec("BEGIN IMMEDIATE");try{observedVersion=dataVersion();const result=fn();db.exec("COMMIT");return result;}catch(e){db.exec("ROLLBACK");cached=null;throw e;}}
 try{cached=tx(()=>full());cachedVersion=observedVersion;if(anchor)ok(cached&&eq(cached.head,anchor),"external-anchor-mismatch");}catch(e){db.close();throw e;}
 const update=v=>{cached=v;cachedVersion=observedVersion;return copy(v.snapshot);};
 return {
  close:()=>db.close(),
  init:async()=>update(tx(()=>{const old=current();if(old)return old;const s=initial(),h={ordinal:0,boundary:genesis};writeHead(h);writeCP(checkpoint(s,genesis));return {snapshot:s,head:h};})),
  load:async()=>{const v=tx(()=>full());if(!v)return null;return update(v);},
  receipt:async()=>{const v=tx(()=>current());return v?copy(v.head):null;},
  execute:async(expected,command)=>{
   const c=copy(command);const result=tx(()=>{
    const v=current();ok(v,"not-initialized");const out=stage(v.snapshot,c,expected,clock());if(out.status!=="staged")return {v,status:out.status};
    const row=record(v.snapshot,out.snapshot,v.head.boundary),h={ordinal:row.ordinal,boundary:row.digest};
    writeRow(row);if(c.kind==="recall"&&out.snapshot.world.ledger.length>v.snapshot.world.ledger.length){const e=out.snapshot.world.journal.at(-1).payload;writePaid({cardId:e.cardId,eventId:e.eventId,occurredAtMs:e.occurredAtMs});}if(h.ordinal%checkpointEvery===0)writeCP(checkpoint(out.snapshot,h.boundary));writeHead(h);afterWrite?.();
    return {v:{snapshot:out.snapshot,head:h},status:out.status};
   });return {status:result.status,snapshot:update(result.v)};
  },
  readback:async command=>{const v=tx(()=>full());ok(v,"not-initialized");cached=v;cachedVersion=observedVersion;return readback(copy(v.snapshot),copy(command),clock());},
  exportBackup:async()=>tx(()=>{const b=bundle();ok(b,"not-initialized");verified(b);return json(b);}),
  restoreEmpty:async raw=>{ok(typeof raw==="string"&&raw.length<=128000000,"backup-size");const b=JSON.parse(raw),v=verified(b);return update(tx(()=>{ok(!current(),"restore-target-not-empty");for(const row of b.records)writeRow(row);for(const p of b.paid)writePaid(p);writeCP(b.checkpoint);writeHead(v.head);afterWrite?.();return v;}));}
 };
}
