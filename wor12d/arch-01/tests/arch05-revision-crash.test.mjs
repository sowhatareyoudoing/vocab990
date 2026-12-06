import test from "node:test";import assert from "node:assert/strict";import {spawn} from "node:child_process";import {mkdtempSync,rmSync} from "node:fs";import {tmpdir} from "node:os";import {join} from "node:path";import {fileURLToPath} from "node:url";
import {openRevisionJournal} from "../src/arch05-revision/sqlite.mjs";import {harness,change,T} from "./fixtures/arch05-revision-harness.mjs";
function killAt(path,mode,command,rev,now){
 return new Promise((resolve,reject)=>{const p=spawn(process.execPath,[fileURLToPath(new URL("./fixtures/arch05-revision-worker.mjs",import.meta.url)),path,mode],{stdio:["ignore","pipe","pipe"],windowsHide:true,env:{...process.env,NOW:String(now),REV:String(rev),COMMAND:JSON.stringify(command)}});let out="",err="",reached=false;const marker=mode==="before-commit"?"AFTER_WRITE\n":"AFTER_COMMIT\n";const timer=setTimeout(()=>p.kill("SIGKILL"),15000);p.stdout.on("data",d=>{out+=d;if(!reached&&out.includes(marker)){reached=true;p.kill("SIGKILL");}});p.stderr.on("data",d=>err+=d);p.on("error",e=>{clearTimeout(timer);reject(e);});p.on("close",(code,signal)=>{clearTimeout(timer);if(reached&&signal==="SIGKILL"&&code!==0)resolve();else reject(Error(JSON.stringify({out,err,code,signal})));});});
}


test("actual guarded journal process kill before/after UNCHANGED, compatible, recall and material commit",{timeout:120000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),"arch05-b-crash-")),p=join(dir,"db");let now=T,db;const open=(mode="existing")=>openRevisionJournal(p,{mode,clock:()=>now,checkpointEvery:1});
 try{
 db=open("create");let h=await harness(db);await h.doIt("start");await h.prep();const first=h.recall();await h.commit(first);const card=first.event.cardId;
 // Keep helper bound to a proxy whose active DB changes across process deaths.
 const proxy={execute:(...args)=>db.execute(...args),receipt:(...args)=>db.receipt(...args),init:(...args)=>db.init(...args)};
 // Original ID generator continues; build commands with h while DB is open, then rebind committed snapshot after crash.
 async function both(c){const before=await db.load(),rev=before.revision,backup=await db.exportBackup();db.close();db=null;await killAt(p,"before-commit",c,rev,now);db=open();assert.deepEqual(await db.load(),before);assert.equal(await db.exportBackup(),backup);assert.equal(await db.readback(c),null);db.close();db=null;await killAt(p,"after-commit",c,rev,now);db=open();const after=await db.load();assert.equal(after.revision,rev+1);assert.equal((await db.readback(c)).status,"duplicate");assert.deepEqual((await db.execute(rev,c)).snapshot,after);h.s=after;return after;}
 const u=await h.revision([change(h.bytes(card),{},"UNCHANGED")]);await both(u);
 // helper was bound to the original closed handle; use authoritative current head for signing and proxy for preparation.
 const compat=await h.revision([change(h.bytes(card),{card:{contentRevision:2},content:{displayNote:"note"}})],(await db.receipt()).boundary);await both(compat);
 now+=600000;h.now=now;const prep=h.make("prepare",{cardId:card,unaided:true});h.s=(await proxy.execute(h.s.revision,prep)).snapshot;await both(h.recall("good"));
 const s1=change(h.bytes(card),{card:{cardId:"crd_0000000000000064",senseId:"sen_0000000000000064",contentRevision:1},content:{cue:"new cue",answer:"new",acceptedAnswers:["new"]}},"MATERIAL","meaning");
 const s2=change(h.bytes("crd_0000000000000100"),{card:{cardId:"crd_0000000000000065",senseId:"sen_0000000000000064",contentRevision:1},content:{cue:"new production",answer:"new",acceptedAnswers:["new"]}},"MATERIAL","meaning");
 const m=await h.revision([s1,s2],(await db.receipt()).boundary);const end=await both(m);assert.equal(end.states[card],undefined);assert.equal(end.world.credits,1);assert.equal(end.world.journal.length,2);assert.equal(end.revisions.length,3);assert.equal((await db.execute(0,first)).status,"duplicate");
 }finally{db?.close();rmSync(dir,{recursive:true,force:true});}
});
