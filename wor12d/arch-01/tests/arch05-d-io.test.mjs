import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync,statSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";
import {performance} from "node:perf_hooks";
import {openRevisionJournal} from "../src/arch05-revision/sqlite.mjs";
import {plan} from "../src/arch05-revision/transaction.mjs";
import {harness,change,T} from "./fixtures/arch05-revision-harness.mjs";
const oldRef="09eb7057a9ee99b19295c1fab8aaa2ee2ec31b76",base=new URL("../../../.arch05-c-baseline/",import.meta.url);
const baseline=await import(new URL("wor12d/arch-01/src/arch05-revision/sqlite.mjs",base));
const ms=()=>performance.now(),round=n=>Math.round(n*1000)/1000,median=a=>{const b=a.slice().sort((a,b)=>a-b);return round(b[Math.floor(b.length/2)]);};
test("D actual mixed 1000-command history, exact C vs D I/O and backup parity",{timeout:900000},async()=>{
 assert.equal(execFileSync("git",["-C",fileURLToPath(base),"rev-parse","HEAD"],{encoding:"utf8"}).trim(),oldRef);
 const dir=mkdtempSync(join(tmpdir(),"arch05-d-bench-"));let now=T,db;const handles=[];
 const open=(factory,path,options)=>{const h=factory(path,options);handles.push(h);return h;};
 const closeAll=()=>{for(const d of handles.splice(0))d.close();};
 try{
 const path=join(dir,"mixed.db");db=open(openRevisionJournal,path,{mode:"create",clock:()=>now,checkpointEvery:128});
 const h=await harness(db),writes=[];const commit=h.commit;
 // Real commands only; use a deterministic synthetic clock, no inserted credits.
 await h.doIt("start");await h.prep();const first=h.recall("again");await commit(first);
 await commit(await h.revision([change(h.bytes(first.event.cardId),{card:{contentRevision:2},content:{displayNote:"D benchmark synthetic"}})]));
 now+=600000;h.now=now;await h.prep();await commit(h.recall("good"));
 await commit(await h.revision([change(h.bytes(first.event.cardId),{},"UNCHANGED")]));
 for(let i=0;i<9;i++){await h.prep();await commit(h.recall("good"));}
 await commit(h.world({kind:"build",instanceId:h.id("bld"),typeId:"research",x:0,z:0,turn:0}));
 const original="bld_0000000000000003";let days=1;
 while(h.s.revision<1000){
  if(!plan(h.s,now).next){
   if(h.s.session)await h.doIt("end");
   now+=86400000;h.now=now;days++;await h.doIt("start");continue;
  }
  await h.prep();const c=h.recall(h.s.events.length%4===0?"again":"good"),begin=ms();await commit(c);writes.push(ms()-begin);
  if(h.s.events.length%5===0){const b=h.s.world.buildings.find(x=>x.instanceId===original);await commit(h.world({kind:"move",instanceId:original,x:3,z:b.z===4?3:4}));}
 }
 const expected=h.s,anchor=await db.receipt(),raw=await db.exportBackup(),size=statSync(path).size;closeAll();
 const measures=[];let priorOutput;
 for(const [version,factory] of [["C",baseline.openRevisionJournal],["D",openRevisionJournal]]){
  const samples={cold:[],load:[],receipt:[],readback:[],export:[],restore:[],write:[]};let output;
  for(let i=0;i<3;i++){
   let start=ms();const source=open(factory,path,{anchor,clock:()=>now});samples.cold.push(ms()-start);
   start=ms();assert.deepEqual(await source.load(),expected);samples.load.push(ms()-start);
   start=ms();assert.deepEqual(await source.receipt(),anchor);samples.receipt.push(ms()-start);
   start=ms();assert.equal((await source.readback(first)).status,"duplicate");samples.readback.push(ms()-start);
   start=ms();assert.equal(await source.exportBackup(),raw);samples.export.push(ms()-start);
   const target=open(factory,join(dir,version+i+".db"),{mode:"create",clock:()=>now});
   start=ms();assert.deepEqual(await target.restoreEmpty(raw,{anchor}),expected);samples.restore.push(ms()-start);
   assert.equal(await target.exportBackup(),raw);
   const b=expected.world.buildings.find(x=>x.instanceId===original),id="cmd_0000000000fffffe",c={id,kind:"world",expectedWorldRevision:expected.world.revision,payload:{commandId:id,kind:"move",instanceId:original,x:3,z:b.z===4?3:4}};
   start=ms();const n=await target.execute(expected.revision,c);samples.write.push(ms()-start);assert.equal(n.status,"staged");assert.equal(n.snapshot.revision,expected.revision+1);
   const result={snapshot:n.snapshot,receipt:await target.receipt(),backup:await target.exportBackup()};if(output)assert.deepEqual(result,output);output=result;
   closeAll();
  }
  measures.push({version,...Object.fromEntries(Object.entries(samples).map(([k,v])=>[k+"MedianMs",median(v)]))});
  if(version==="C")priorOutput=output;else assert.deepEqual(output,priorOutput);
 }
 console.log("ARCH05_D_IO "+JSON.stringify({commands:expected.revision,recalls:expected.events.length,days,worldCommands:expected.world.revision,paid:expected.world.ledger.filter(x=>x.kind==="reward").length,zero:expected.events.length-expected.world.ledger.filter(x=>x.kind==="reward").length,revisions:expected.revisions.length,dbBytes:size,backupBytes:Buffer.byteLength(raw),iterations:3,recallWriteTailMedianMs:median(writes.slice(-30)),measures}));
 }finally{closeAll();rmSync(dir,{recursive:true,force:true});}
});
