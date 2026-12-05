import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {DatabaseSync} from "node:sqlite";
import {openSqlite} from "../src/sqlite-node.mjs";
import {initial,move} from "../src/world.mjs";
test("SQLite reopen, CAS conflict, corruption fail closed",async()=>{
  const dir=mkdtempSync(join(tmpdir(),"wor12d-"));const path=join(dir,"test.db");let a,b;
  try{
    a=openSqlite(path);assert.equal(await a.load(),null);await a.commit(null,initial());
    b=openSqlite(path);const s=await b.load();await a.commit(0,move(s,"hub",0,0));
    await assert.rejects(b.commit(0,move(s,"lab",1,1)),/revision-conflict/);
    b.close();b=null;a.close();a=null;
    a=openSqlite(path);assert.equal((await a.load()).buildings[0].x,0);
    const raw=new DatabaseSync(path);raw.exec("UPDATE snapshot SET payload='broken'");raw.close();
    await assert.rejects(a.load());await assert.rejects(a.commit(null,initial()));
    const verify=new DatabaseSync(path);assert.equal(verify.prepare("SELECT payload FROM snapshot").get().payload,"broken");verify.close();
  }finally{a?.close();b?.close();rmSync(dir,{recursive:true,force:true});}
});
