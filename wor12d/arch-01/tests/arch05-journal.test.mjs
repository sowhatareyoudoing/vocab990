import test from "node:test";import assert from "node:assert/strict";import {mkdtempSync,rmSync,existsSync} from "node:fs";import {tmpdir} from "node:os";import {join} from "node:path";import {DatabaseSync} from "node:sqlite";
import {openJournal} from "../src/arch05-journal/sqlite.mjs";
import {openCoreSqlite} from "../src/core-loop/sqlite-node.mjs";
import {harness,T} from "./fixtures/core-harness.mjs";
const mutate=(p,fn)=>{const d=new DatabaseSync(p);try{return fn(d);}finally{d.close();}};
const read=p=>mutate(p,d=>Object.fromEntries(["jguard","jhead","jcheckpoint","jrows","jpaid"].map(t=>[t,d.prepare("SELECT * FROM "+t).all()])));
test("explicit creation, missing/undefined marker and every persisted component fail closed, prior coherent rollback needs retained anchor",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"arch05-guard-"));const opened=[];const open=(p,o={})=>{const d=openJournal(p,{clock:()=>T,checkpointEvery:1,...o});opened.push(d);return d;};
 try{
 const missing=join(dir,"missing.db");assert.throws(()=>open(missing),/ENOENT/);assert.equal(existsSync(missing),false);
 const p=join(dir,"source.db"),a=open(p,{mode:"create"});assert.equal(await a.load(),null);assert.throws(()=>open(p,{mode:"create"}),/EEXIST/);await a.init();
 const h=harness();h.start();h.prep();h.commit(h.recall());for(const x of h.s.commands)await a.execute((await a.receipt()).ordinal,x.command);
 const old=await a.exportBackup(),oldHead=await a.receipt();h.learn();for(const x of h.s.commands.slice(oldHead.ordinal))await a.execute((await a.receipt()).ordinal,x.command);const latest=await a.exportBackup(),latestHead=await a.receipt();
 for(const [name,damage,pattern] of [
 ["marker",d=>d.exec("DELETE FROM jguard"),/missing-marker/],
 ["undefined",d=>d.exec("UPDATE jguard SET payload='undefined'"),/JSON|Unexpected/],
 ["head",d=>d.exec("DELETE FROM jhead"),/missing-head/],
 ["checkpoint",d=>d.exec("DELETE FROM jcheckpoint"),/missing-head-or-checkpoint/],
 ["rows",d=>d.exec("DELETE FROM jrows"),/checkpoint-range|head-mismatch/],
 ["paid",d=>d.exec("DELETE FROM jpaid"),/paid-index-mismatch/],
 ["old-head",d=>{const b=JSON.parse(old);d.prepare("UPDATE jhead SET ordinal=?,boundary=?").run(b.head.ordinal,b.head.boundary);},/marker-head-mismatch/],
 ["all-data",d=>d.exec("DELETE FROM jhead;DELETE FROM jrows;DELETE FROM jcheckpoint;DELETE FROM jpaid"),/missing-head/],
 ["schema",d=>d.exec("DROP TABLE jpaid;CREATE TABLE jpaid(cardId TEXT,eventId TEXT,occurredAtMs INTEGER)"),/foreign-or-damaged-db/]
 ]){
 const q=join(dir,name+".db"),b=open(q,{mode:"create"});await b.restoreEmpty(latest,{anchor:latestHead});mutate(q,damage);const damaged=read(q);
 for(const op of [()=>b.load(),()=>b.init(),()=>b.execute(h.s.revision,h.make("end")),()=>b.restoreEmpty(old)])await assert.rejects(op,pattern);
 assert.throws(()=>open(q),pattern);assert.deepEqual(read(q),damaged);
 }
 const q=join(dir,"rollback.db"),b=open(q,{mode:"create"});await b.restoreEmpty(old,{anchor:oldHead});assert.throws(()=>open(q,{anchor:latestHead}),/external-anchor-mismatch/);
 const target=open(join(dir,"restore.db"),{mode:"create"});await assert.rejects(target.restoreEmpty(old,{anchor:latestHead}),/external-anchor-mismatch/);assert.equal(await target.load(),null);assert.deepEqual(await target.restoreEmpty(latest,{anchor:latestHead}),h.s);await assert.rejects(target.restoreEmpty(old),/not-empty/);
 const bad=JSON.parse(latest);bad.records.pop();const invalid=open(join(dir,"invalid.db"),{mode:"create"});await assert.rejects(invalid.restoreEmpty(JSON.stringify(bad)),/checkpoint-range|head-mismatch/);assert.equal(await invalid.load(),null);
 const legacy=join(dir,"legacy.db"),legacyDb=openCoreSqlite(legacy,{clock:()=>T});await legacyDb.init();await legacyDb.execute(0,h.s.commands[0].command);const before=await legacyDb.load();assert.throws(()=>open(legacy),/foreign-or-damaged-db/);assert.throws(()=>open(legacy,{mode:"create"}),/EEXIST/);assert.deepEqual(await legacyDb.load(),before);legacyDb.close();
 }finally{for(const d of opened)d.close();rmSync(dir,{recursive:true,force:true});}
});
test("marker/head/rows/paid/checkpoint atomic initialization, restore and command rollback, concurrent CAS",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"arch05-cas-"));const opened=[];const open=(p,o={})=>{const d=openJournal(p,{clock:()=>T,checkpointEvery:1,...o});opened.push(d);return d;};
 try{
 const p=join(dir,"state.db"),fault=open(p,{mode:"create",afterWrite(){throw Error("injected");}});await assert.rejects(fault.init(),/injected/);assert.equal(await fault.load(),null);
 const a=open(p);await a.init();const h=harness();h.start();h.prep();for(const x of h.s.commands)await a.execute((await a.receipt()).ordinal,x.command);const before=h.s,c=h.recall(),rev=before.revision;
 await assert.rejects(fault.execute(rev,c),/injected/);assert.deepEqual(await a.load(),before);assert.equal(await a.readback(c),null);
 const b=open(p),end=h.make("end");const race=await Promise.allSettled([a.execute(rev,c),b.execute(rev,end)]);assert.equal(race[0].status,"fulfilled");assert.equal(race[1].status,"rejected");h.commit(c);assert.deepEqual(await b.load(),h.s);assert.equal((await b.execute(rev,c)).status,"duplicate");
 const raw=await a.exportBackup(),anchor=await a.receipt(),q=join(dir,"target.db"),f=open(q,{mode:"create",afterWrite(){throw Error("injected");}});await assert.rejects(f.restoreEmpty(raw,{anchor}),/injected/);assert.equal(await f.load(),null);const t=open(q);assert.deepEqual(await t.restoreEmpty(raw,{anchor}),h.s);
 }finally{for(const d of opened)d.close();rmSync(dir,{recursive:true,force:true});}
});
