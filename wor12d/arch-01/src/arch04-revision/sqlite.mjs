// Node-only verification of SQLite transaction semantics. Not native Capacitor.
import {DatabaseSync} from "node:sqlite";
import {initial,validate,stage,parseBackup,readback} from "./transaction.mjs";
export function openRevisionSqlite(path,{afterPut,clock=Date.now}={}){
 const db=new DatabaseSync(path);db.exec("PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=2000; CREATE TABLE IF NOT EXISTS snapshot (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL)");
 const read=()=>{const row=db.prepare("SELECT payload FROM snapshot WHERE id=1").get();return row?validate(JSON.parse(row.payload)):null;};
 const put=s=>{validate(s);db.prepare("INSERT INTO snapshot(id,payload) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload").run(JSON.stringify(s));afterPut?.();};
 const tx=fn=>{db.exec("BEGIN IMMEDIATE");try{const r=fn(read());db.exec("COMMIT");return r;}catch(e){db.exec("ROLLBACK");throw e;}};
 return {close:()=>db.close(),load:async()=>read(),init:async()=>tx(s=>{if(s)return s;const n=initial();put(n);return n;}),execute:async(expected,command)=>{const c=structuredClone(command);return tx(s=>{if(!s)throw Error("not-initialized");const r=stage(s,c,expected,clock());if(r.status==="staged")put(r.snapshot);return r;});},readback:async command=>{const s=read();if(!s)throw Error("not-initialized");return readback(s,structuredClone(command),clock());},restoreEmpty:async raw=>{const n=parseBackup(raw);return tx(s=>{if(s!==null)throw Error("restore-target-not-empty");put(n);return n;});}};
}
