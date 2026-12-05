import test from "node:test";import assert from "node:assert/strict";import {spawn} from "node:child_process";import {mkdtempSync,rmSync} from "node:fs";import {tmpdir} from "node:os";import {join} from "node:path";import {fileURLToPath} from "node:url";import {DatabaseSync} from "node:sqlite";
import {openJournal} from "../src/arch05-journal/sqlite.mjs";import {harness,T} from "./fixtures/core-harness.mjs";
function killAt(path,mode,command,rev,now){
 return new Promise((resolve,reject)=>{const p=spawn(process.execPath,[fileURLToPath(new URL("./fixtures/arch05-journal-worker.mjs",import.meta.url)),path,mode],{stdio:["ignore","pipe","pipe"],windowsHide:true,env:{...process.env,NOW:String(now),REV:String(rev),COMMAND:JSON.stringify(command)}});let out="",err="",reached=false;const marker=mode==="before-commit"?"AFTER_WRITE\n":"AFTER_COMMIT\n";const timer=setTimeout(()=>p.kill("SIGKILL"),15000);p.stdout.on("data",d=>{out+=d;if(!reached&&out.includes(marker)){reached=true;p.kill("SIGKILL");}});p.stderr.on("data",d=>err+=d);p.on("error",e=>{clearTimeout(timer);reject(e);});p.on("close",(code,signal)=>{clearTimeout(timer);if(reached&&signal==="SIGKILL"&&code!==0)resolve();else reject(Error(JSON.stringify({out,err,code,signal})));});});
}
test("actual SIGKILL before/after commit paid and zero recall, construction, checkpoint and last-paid index",{timeout:90000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),"arch04-jcrash-")),path=join(dir,"s.db");let now=T;const open=(mode="existing")=>openJournal(path,{mode,clock:()=>now,checkpointEvery:1});let db;
 try{const h=harness();db=open("create");await db.init();h.start();h.prep();
 for(const row of h.s.commands)await db.execute((await db.receipt()).ordinal,row.command);
 async function both(c){const before=h.s,rev=before.revision;db.close();db=null;await killAt(path,"before-commit",c,rev,now);db=open();assert.deepEqual(await db.load(),before);assert.equal(await db.readback(c),null);db.close();db=null;h.commit(c);await killAt(path,"after-commit",c,rev,now);db=open();assert.deepEqual(await db.load(),h.s);assert.equal((await db.readback(c)).status,"duplicate");assert.equal((await db.execute(rev,c)).status,"duplicate");}
 await both(h.recall("again"));now=T+600000;h.now=now;h.prep();const pending=h.s.commands.at(-1).command;await db.execute((await db.receipt()).ordinal,pending);await both(h.recall("good"));assert.equal(h.s.world.journal.length,2);assert.equal(h.s.world.ledger.length,1);
 for(let i=0;i<9;i++){const rev=h.s.revision;h.learn("good");for(const row of h.s.commands.slice(rev))await db.execute((await db.receipt()).ordinal,row.command);}
 await both(h.world({kind:"build",instanceId:h.id("bld"),typeId:"research",x:0,z:0,turn:0}));assert.equal(h.s.world.credits,0);assert.equal(h.s.world.buildings.length,7);
 const backup=JSON.parse(await db.exportBackup());assert.equal(backup.paid.length,10);assert.equal(backup.checkpoint.ordinal,h.s.revision);
 const bad=structuredClone(backup);bad.paid.pop();const target=openJournal(join(dir,"bad.db"),{mode:"create"});try{await assert.rejects(target.restoreEmpty(JSON.stringify(bad)),/paid-index-mismatch/);}finally{target.close();}
 const raw=new DatabaseSync(path);raw.exec("DELETE FROM jpaid WHERE cardId=(SELECT MIN(cardId) FROM jpaid)");raw.close();await assert.rejects(db.execute(h.s.revision,h.make("end")),/paid-index-mismatch/);
 }finally{db?.close();rmSync(dir,{recursive:true,force:true});}
});
