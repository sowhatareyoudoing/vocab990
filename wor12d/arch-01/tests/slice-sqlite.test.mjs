import test from "node:test";import assert from "node:assert/strict";import {mkdtempSync,rmSync} from "node:fs";import {tmpdir} from "node:os";import {join} from "node:path";import {openSliceSqlite} from "../src/slice/sqlite-node.mjs";import {backup} from "../src/slice/transaction.mjs";import {FIXTURES} from "../src/slice/content.mjs";
const recall={id:"cmd_0000000000000001",kind:"recall",event:{eventId:"evt_0000000000000001",cardId:FIXTURES[0].cardId,contentRevision:1,occurredAtMs:100,grade:"good"}};
const build={id:"cmd_0000000000000002",kind:"build",model:"research",x:0,z:0,turn:0};
test("SQLite transaction rollback after actual write, reopen, duplicate, restore",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"wor12d-slice-")),path=join(dir,"slice.sqlite"),opened=[];
 const open=(p=path,options)=>{const d=openSliceSqlite(p,options);opened.push(d);return d;};
 try{
 const a=open();await a.init();const b=open(path,{afterPut(){throw Error("injected-write-failure");}});
 await assert.rejects(b.execute(0,recall),/injected/);assert.equal((await a.load()).revision,0);
 const n=(await a.execute(0,recall)).snapshot;assert.equal(n.credits,1);
 await assert.rejects(b.execute(1,build),/injected/);assert.deepEqual(await a.load(),n);
 const c=open();assert.deepEqual(await c.load(),n);assert.equal((await c.execute(0,recall)).status,"duplicate");
 await assert.rejects(c.execute(0,build),/revision-conflict/);const final=(await c.execute(1,build)).snapshot;assert.equal(final.credits,0);assert.equal(final.world.buildings.length,7);
 const target=open(join(dir,"restore.sqlite"));assert.deepEqual(await target.restoreEmpty(backup(final)),final);await assert.rejects(target.restoreEmpty(backup(n)),/not-empty/);
 }finally{for(const d of opened)d.close();rmSync(dir,{recursive:true,force:true});}
});
