import {DatabaseSync} from "node:sqlite";
import {initial,validate,stage,parseBackup,readback} from "../core-loop/transaction.mjs";
import {NEW,head,inspect} from "./head.mjs";
export function openGuardedSqlite(path,{afterPut,clock=Date.now}={}){
 const db=new DatabaseSync(path);
 function tx(fn){db.exec("BEGIN IMMEDIATE");try{const r=fn();db.exec("COMMIT");return r;}catch(e){db.exec("ROLLBACK");throw e;}}
 try{db.exec("PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000");tx(()=>{
  const tables=db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map(x=>x.name);
  const version=db.prepare("PRAGMA user_version").get().user_version;
  if(version===0&&tables.length===0){db.exec("CREATE TABLE snapshot (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL); CREATE TABLE guard (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL); PRAGMA user_version=1");db.prepare("INSERT INTO guard VALUES(1,?)").run(JSON.stringify(NEW));}
  else if(version!==1||JSON.stringify(tables)!==JSON.stringify(["guard","snapshot"]))throw Error("foreign-or-damaged-db");
 });}catch(e){db.close();throw e;}
 const read=()=>{const row=db.prepare("SELECT payload FROM snapshot WHERE id=1").get(),marker=db.prepare("SELECT payload FROM guard WHERE id=1").get();return inspect(marker&&JSON.parse(marker.payload),!!row,row&&JSON.parse(row.payload),validate);};
 const put=s=>{validate(s);db.prepare("INSERT INTO snapshot VALUES(1,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload").run(JSON.stringify(s));db.prepare("UPDATE guard SET payload=? WHERE id=1").run(JSON.stringify(head(s)));afterPut?.();};
 return {close:()=>db.close(),load:async()=>tx(read),init:async()=>tx(()=>{const s=read();if(s)return s;const n=initial();put(n);return n;}),execute:async(expected,command)=>{const c=structuredClone(command);return tx(()=>{const s=read();if(!s)throw Error("not-initialized");const r=stage(s,c,expected,clock());if(r.status==="staged")put(r.snapshot);return r;});},readback:async command=>tx(()=>{const s=read();if(!s)throw Error("not-initialized");return readback(s,structuredClone(command),clock());}),restoreEmpty:async raw=>{const n=parseBackup(raw);return tx(()=>{if(read()!==null)throw Error("restore-target-not-empty");put(n);return n;});}};
}
