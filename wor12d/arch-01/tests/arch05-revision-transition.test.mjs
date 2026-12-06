import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync,statSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {performance} from "node:perf_hooks";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";
import {openRevisionJournal,assertTransitionDelta} from "../src/arch05-revision/sqlite.mjs";
import {initial} from "../src/arch05-revision/transaction.mjs";
import {harness,change,T} from "./fixtures/arch05-revision-harness.mjs";
const oldRef="0f179062f0aa0ae0b89f79929f75d5330b264571";
const baseDir=new URL("../../../.arch05-b-baseline/",import.meta.url);
const oldPath=new URL("wor12d/arch-01/src/arch05-revision/sqlite.mjs",baseDir);
const baseline=await import(oldPath);
const opened=[];
function use(open,path,options){const d=open(path,options);opened.push(d);return d;}
function closeAll(){for(const d of opened.splice(0))d.close();}
const median=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)];
const round=x=>Math.round(x*1000)/1000;
test("ordinary mixed accepted command prefixes: stored delta equals each acknowledged transition; later recall preserves receipt",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"arch05-semantic-"));let now=T;
 try{
 const db=use(openRevisionJournal,join(dir,"s.db"),{mode:"create",clock:()=>now,checkpointEvery:8}),h=await harness(db),snapshots=[structuredClone(h.s)];
 const commit=async c=>{const result=await h.commit(c);assert.equal(result.status,"staged");snapshots.push(structuredClone(h.s));};
 const prep=async()=>{const previous=h.s.revision;await h.prep(); // each preparation below is explicitly recorded via separate operations instead
 assert.equal(h.s.revision,previous+1);snapshots.push(structuredClone(h.s));};
 await commit(h.make("start"));
 const card="crd_0000000000000001";
 await commit(h.make("expose",{cardId:card}));await prep();await commit(h.recall());
 const beforeCompat=h.s;
 const compatible=await h.revision([change(h.bytes(card),{card:{contentRevision:2},content:{displayNote:"normal revision note"}})]);
 await commit(compatible);const afterCompat=h.s;
 assert.deepEqual(afterCompat.states[card],{...beforeCompat.states[card],contentRevision:2});
 now+=600000;h.now=now;await prep();
 const unchanged=await h.revision([change(h.bytes(card),{},"UNCHANGED")]);await commit(unchanged);
 assert.equal(h.s.pending.cardId,card);await commit(h.recall("good"));assert.equal(h.s.world.credits,1);
 await commit(h.make("end"));
 const backup=await db.exportBackup(),b=JSON.parse(backup);
 assert.equal(snapshots.length,b.records.length+1);
 for(const [i,row] of b.records.entries()){
  const d=JSON.parse(row.payload),accepted=snapshots[i+1].commands.at(-1);
  assert.deepEqual(d.append.commands,[accepted]);
  assert.deepEqual(assertTransitionDelta(snapshots[i],accepted,row.previous,d),snapshots[i+1]);
 }
 // Bounded unit assertion of semantic equality, no rewritten DB/backup or hash chain.
 // Check a nonmatching ordinary intermediate learning-state value is rejected.
 const revisionRow=b.records[afterCompat.revision-1],d=JSON.parse(revisionRow.payload);
 const accepted=afterCompat.commands.at(-1);
 const mismatch=structuredClone(d);
 mismatch.states[card]={...h.s.states[card]};
 assert.notDeepEqual(mismatch.states[card],d.states[card]);
 assert.throws(()=>assertTransitionDelta(beforeCompat,accepted,revisionRow.previous,mismatch),/journal-transition-mismatch/);
 const anchor=await db.receipt(),restore=use(openRevisionJournal,join(dir,"restore.db"),{mode:"create",clock:()=>now});
 assert.deepEqual(await restore.restoreEmpty(backup,{anchor}),h.s);assert.equal(await restore.exportBackup(),backup);
 assert.equal((await restore.execute(0,compatible)).status,"duplicate");
 assert.deepEqual(await use(openRevisionJournal,join(dir,"s.db"),{anchor,clock:()=>now}).load(),h.s);
 }finally{closeAll();rmSync(dir,{recursive:true,force:true});}
});
test("exact previous B valid format502 history opens unchanged; measured actual SQLite I/O before/after",{timeout:240000},async()=>{
 assert.equal(execFileSync("git",["-C",fileURLToPath(baseDir),"rev-parse","HEAD"],{encoding:"utf8"}).trim(),oldRef);
 const dir=mkdtempSync(join(tmpdir(),"arch05-semantic-io-"));let now=T;
 try{
 const path=join(dir,"old.db"),db=use(baseline.openRevisionJournal,path,{mode:"create",clock:()=>now,checkpointEvery:128}),h=await harness(db);
 await h.doIt("start");await h.prep();const first=h.recall();await h.commit(first);
 await h.commit(await h.revision([change(h.bytes(first.event.cardId),{card:{contentRevision:2},content:{displayNote:"benchmark synthetic"}})]));
 now+=600000;h.now=now;await h.prep();await h.commit(h.recall("good"));
 await h.commit(await h.revision([change(h.bytes(first.event.cardId),{},"UNCHANGED")]));
 for(let i=0;i<9;i++){await h.prep();await h.commit(h.recall("good"));}
 await h.commit(h.world({kind:"build",instanceId:h.id("bld"),typeId:"research",x:0,z:0,turn:0}));
 const instanceId="bld_0000000000000003"; // original research, known free alternating footprints
 while(h.s.revision<128){const b=h.s.world.buildings.find(x=>x.instanceId===instanceId);await h.commit(h.world({kind:"move",instanceId,x:3,z:b.z===4?3:4}));}
 const expected=h.s,anchor=await db.receipt(),backup=await db.exportBackup(),sizes={backupBytes:Buffer.byteLength(backup),dbBytes:statSync(path).size};
 closeAll();
 const measures=[];
 for(const [name,open] of [["prior",baseline.openRevisionJournal],["strict",openRevisionJournal]]){
  const cold=[],load=[],exp=[],restore=[];
  for(let i=0;i<3;i++){
   let start=performance.now();const handle=use(open,path,{anchor,clock:()=>now});cold.push(performance.now()-start);
   start=performance.now();assert.deepEqual(await handle.load(),expected);load.push(performance.now()-start);
   start=performance.now();assert.equal(await handle.exportBackup(),backup);exp.push(performance.now()-start);
   const target=use(open,join(dir,name+i+".db"),{mode:"create",clock:()=>now});
   start=performance.now();assert.deepEqual(await target.restoreEmpty(backup,{anchor}),expected);restore.push(performance.now()-start);
   assert.equal(await target.exportBackup(),backup);closeAll();
  }
  measures.push({name,coldOpenMedianMs:round(median(cold)),loadMedianMs:round(median(load)),exportMedianMs:round(median(exp)),restoreMedianMs:round(median(restore))});
 }
 assert.deepEqual(await use(openRevisionJournal,path,{anchor,clock:()=>now}).load(),expected);
 console.log("ARCH05_SEMANTIC_IO "+JSON.stringify({commands:expected.revision,worldCommands:expected.world.revision,revisions:expected.revisions.length,recalls:expected.events.length,iterations:3,...sizes,measures}));
 }finally{closeAll();rmSync(dir,{recursive:true,force:true});}
});
