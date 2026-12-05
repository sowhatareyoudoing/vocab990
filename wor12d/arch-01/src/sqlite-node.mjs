// Node-only SQLite spike. Never import into browser bundle; not a native Capacitor adapter.
import {DatabaseSync} from "node:sqlite";
import {validate} from "./world.mjs";
import {verifyCommit} from "./storage.mjs";
export function openSqlite(path) {
  const db=new DatabaseSync(path);
  db.exec("PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=1000; CREATE TABLE IF NOT EXISTS snapshot (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL)");
  const read=()=>{const row=db.prepare("SELECT payload FROM snapshot WHERE id=1").get();return row?validate(JSON.parse(row.payload)):null;};
  return {
    close:()=>db.close(),load:async()=>read(),
    commit:async(expected,next)=>{
      const value=structuredClone(next);verifyCommit(expected,value);
      db.exec("BEGIN IMMEDIATE");
      try {
        const current=read();
        if((current?.revision??null)!==expected) throw Error("revision-conflict");
        db.prepare("INSERT INTO snapshot(id,payload) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload").run(JSON.stringify(value));
        db.exec("COMMIT");
      }catch(e){db.exec("ROLLBACK");throw e;}
    }
  };
}
