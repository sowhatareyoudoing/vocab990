import test from "node:test";import assert from "node:assert/strict";import {mkdtempSync,rmSync} from "node:fs";import {tmpdir} from "node:os";import {join} from "node:path";import {openLearnSqlite} from "../src/learn/sqlite-node.mjs";import {catalog} from "../src/slice/content.mjs";import {backup} from "../src/learn/transaction.mjs";
test("SQLite FSRS rollback, competing writers, readback, restart and empty restore",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"learn-")),path=join(dir,"learn.sqlite"),opened=[];const clock=()=>1000000;
 const open=(p=path,opt={})=>{const d=openLearnSqlite(p,{clock,...opt});opened.push(d);return d;};
 const cardId=catalog.keys().next().value,cmd=(i,kind,fields={})=>({id:"cmd_"+String(i).padStart(16,"0"),kind,...fields});
 try{
 const a=open();await a.init();await a.execute(0,cmd(1,"start"));await a.execute(1,cmd(2,"expose",{cardId}));const prep=cmd(3,"prepare",{cardId,unaided:true});await a.execute(2,prep);
 const recall=cmd(4,"recall",{attemptId:prep.id,event:{eventId:"evt_0000000000000001",cardId,contentRevision:1,occurredAtMs:clock(),grade:"good"}});
 const b=open(path,{afterPut(){throw Error("injected");}});const before=await a.load();await assert.rejects(b.execute(3,recall),/injected/);assert.deepEqual(await a.load(),before);assert.equal(await a.readback(recall),null);
 const c=open();const n=(await c.execute(3,recall)).snapshot;assert.equal(n.events.length,1);assert.equal(n.signals.length,1);assert.equal((await a.readback(recall)).status,"duplicate");
 assert.equal((await a.execute(3,recall)).status,"duplicate");await assert.rejects(a.execute(3,cmd(5,"end")),/revision-conflict/);
 const fresh=open();assert.deepEqual(await fresh.load(),n);const target=open(join(dir,"restore.sqlite"));assert.deepEqual(await target.restoreEmpty(backup(n)),n);await assert.rejects(target.restoreEmpty(backup(before)),/not-empty/);
 }finally{for(const d of opened)d.close();rmSync(dir,{recursive:true,force:true});}
});
