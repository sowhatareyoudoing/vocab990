import test from "node:test";import assert from "node:assert/strict";import {mkdtempSync,rmSync,statSync} from "node:fs";import {tmpdir} from "node:os";import {join} from "node:path";import {DatabaseSync} from "node:sqlite";import {performance} from "node:perf_hooks";
import {openJournal} from "../src/arch04-journal/sqlite.mjs";
import {openCoreSqlite} from "../src/core-loop/sqlite-node.mjs";
import {harness,T} from "./fixtures/core-harness.mjs";
test("append journal, checkpoint, concurrent CAS, rollback, exact backup and external anchor",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"arch04-journal-")),p=join(dir,"a.db"),opened=[];const clock=()=>T;
 const open=(p,opts={})=>{const d=openJournal(p,{clock,checkpointEvery:4,...opts});opened.push(d);return d;};
 try{
 const h=harness();h.start();for(let i=0;i<10;i++)h.learn();const build=h.world({kind:"build",instanceId:h.id("bld"),typeId:"research",x:0,z:0,turn:0});h.commit(build);
 const a=open(p);await a.init();for(const row of h.s.commands){const r=await a.execute(row.command.kind==="start"?0:(await a.receipt()).ordinal,row.command);assert.equal(r.status,"staged");}
 assert.deepEqual(await a.load(),h.s);const receipt=await a.receipt();const b=open(p,{anchor:receipt});
 const move=h.world({kind:"move",instanceId:"bld_0000000000000003",x:3,z:3});
 const fault=open(p,{afterWrite(){throw Error("injected");}});await assert.rejects(fault.execute(h.s.revision,move),/injected/);assert.deepEqual(await b.load(),h.s);assert.equal(await b.readback(move),null);
 const rev=h.s.revision;h.commit(move);assert.deepEqual((await a.execute(rev,move)).snapshot,h.s);assert.equal((await b.execute(rev,move)).status,"duplicate");
 await assert.rejects(b.execute(rev,h.make("end")),/revision-conflict/);
 const backup=await a.exportBackup(),target=open(join(dir,"restore.db"));assert.deepEqual(await target.restoreEmpty(backup),h.s);await assert.rejects(target.restoreEmpty(backup),/not-empty/);
 assert.throws(()=>openJournal(p,{anchor:receipt}),/external-anchor-mismatch/);
 const tamper=JSON.parse(backup);tamper.records.pop();await assert.rejects(open(join(dir,"bad.db")).restoreEmpty(JSON.stringify(tamper)),/checkpoint-range|head-mismatch/);
 const raw=new DatabaseSync(p);try{raw.prepare("UPDATE jrows SET payload=? WHERE ordinal=1").run("{}");}finally{raw.close();}
 await assert.rejects(a.execute(h.s.revision,h.make("end")),/journal-chain/);await assert.rejects(a.load(),/journal-chain/);assert.throws(()=>openJournal(p),/journal-chain/);
 }finally{for(const d of opened)d.close();rmSync(dir,{recursive:true,force:true});}
});
test("missing head is corruption, not empty",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"arch04-head-")),p=join(dir,"a.db");try{const a=openJournal(p);await a.init();a.close();const raw=new DatabaseSync(p);raw.exec("DELETE FROM jhead");raw.close();assert.throws(()=>openJournal(p),/missing-head/);}finally{rmSync(dir,{recursive:true,force:true});}
});
test("actual SQLite end-to-end comparison, same mixed history, no fake currency",{timeout:240000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),"arch04-perf-"));try{
 const h=harness();h.start();for(let i=0;i<10;i++)h.learn();h.commit(h.world({kind:"build",instanceId:h.id("bld"),typeId:"research",x:0,z:0,turn:0}));
 for(let i=0;i<1024;i++)h.commit(h.world({kind:"move",instanceId:"bld_0000000000000003",x:3,z:i%2?4:3}));
 const runs=[];
 for(const [name,open] of [["snapshot",openCoreSqlite],["journal",openJournal]]){
 const p=join(dir,name+".db"),d=open(p,{clock:()=>T});await d.init();const times=[];let rev=0;
 for(const row of h.s.commands){const t=performance.now();await d.execute(rev++,row.command);times.push(performance.now()-t);}
 assert.deepEqual(await d.load(),h.s);const wal=statSync(p+"-wal",{throwIfNoEntry:false})?.size??0;d.close();const start=performance.now(),fresh=open(p,{clock:()=>T});assert.deepEqual(await fresh.load(),h.s);const reopen=performance.now()-start;fresh.close();
 const sorted=times.slice(-128).sort((a,b)=>a-b);runs.push({name,commands:rev,last128MedianMs:+sorted[64].toFixed(3),last128P95Ms:+sorted[Math.ceil(sorted.length*.95)-1].toFixed(3),totalMs:+times.reduce((a,b)=>a+b,0).toFixed(2),reopenAndLoadMs:+reopen.toFixed(2),walBytes:wal,dbBytes:statSync(p).size});
 }
 console.log("ARCH04_SQLITE_IO "+JSON.stringify(runs));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
