import test from "node:test";import assert from "node:assert/strict";import {mkdtempSync,rmSync} from "node:fs";import {tmpdir} from "node:os";import {join} from "node:path";import {DatabaseSync} from "node:sqlite";
import {openGuardedSqlite} from "../src/storage-guard/sqlite.mjs";import {backup} from "../src/core-loop/transaction.mjs";import {harness,T} from "./fixtures/core-harness.mjs";
test("QA P1 missing record, missing marker, older valid snapshot fail closed",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"guard-"));try{const h=harness();h.start();h.prep();h.commit(h.recall());const old=h.s;h.learn();const current=h.s;
 for(const [name,mutate,pattern] of [["delete",d=>d.exec("DELETE FROM snapshot"),/missing-or-invalid-snapshot/],["marker",d=>d.exec("DELETE FROM guard"),/missing-or-invalid-marker/],["rollback",d=>d.prepare("UPDATE snapshot SET payload=?").run(JSON.stringify(old)),/snapshot-head-mismatch/]]){
  const p=join(dir,name+".db"),a=openGuardedSqlite(p);assert.equal(await a.load(),null);await a.restoreEmpty(backup(current));a.close();
  const raw=new DatabaseSync(p);mutate(raw);const after=raw.prepare("SELECT * FROM snapshot").all();raw.close();
  const b=openGuardedSqlite(p);try{for(const op of [()=>b.load(),()=>b.init(),()=>b.execute(current.revision,h.make("end")),()=>b.restoreEmpty(backup(old))])await assert.rejects(op,pattern);}finally{b.close();}
  const check=new DatabaseSync(p);assert.deepEqual(check.prepare("SELECT * FROM snapshot").all(),after);check.close();
 }
 const p=join(dir,"foreign.db"),raw=new DatabaseSync(p);raw.exec("CREATE TABLE snapshot(id INTEGER)");raw.close();assert.throws(()=>openGuardedSqlite(p),/foreign-or-damaged-db/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test("marker and snapshot atomic rollback, retry and reopen",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"guard-")),p=join(dir,"s.db");const h=harness();h.start();h.prep();const before=h.s,c=h.recall();try{
 const a=openGuardedSqlite(p,{clock:()=>T});await a.restoreEmpty(backup(before));a.close();
 const f=openGuardedSqlite(p,{clock:()=>T,afterPut(){throw Error("injected");}});await assert.rejects(f.execute(before.revision,c),/injected/);assert.deepEqual(await f.load(),before);f.close();
 const b=openGuardedSqlite(p,{clock:()=>T});h.commit(c);assert.deepEqual((await b.execute(before.revision,c)).snapshot,h.s);assert.equal((await b.execute(before.revision,c)).status,"duplicate");b.close();
 const n=openGuardedSqlite(p);assert.deepEqual(await n.load(),h.s);n.close();
 }finally{rmSync(dir,{recursive:true,force:true});}
});
