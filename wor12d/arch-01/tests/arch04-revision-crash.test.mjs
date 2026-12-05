import test from "node:test";import assert from "node:assert/strict";import {spawn} from "node:child_process";import {mkdtempSync,rmSync} from "node:fs";import {tmpdir} from "node:os";import {join} from "node:path";import {fileURLToPath} from "node:url";
import {openRevisionSqlite} from "../src/arch04-revision/sqlite.mjs";import {backup,validate} from "../src/arch04-revision/transaction.mjs";import {harness,change,T} from "./fixtures/arch04-revision-harness.mjs";import {decodeContent} from "../../learning/revision-manifest.mjs";
function killAt(path,mode,command,rev,now){
 return new Promise((resolve,reject)=>{const p=spawn(process.execPath,[fileURLToPath(new URL("./fixtures/arch04-revision-worker.mjs",import.meta.url)),path,mode],{stdio:["ignore","pipe","pipe"],windowsHide:true,env:{...process.env,NOW:String(now),REV:String(rev),COMMAND:JSON.stringify(command)}});let out="",err="",reached=false;const marker=mode==="before-commit"?"AFTER_WRITE\n":"AFTER_COMMIT\n";const timer=setTimeout(()=>p.kill("SIGKILL"),15000);p.stdout.on("data",d=>{out+=d;if(!reached&&out.includes(marker)){reached=true;p.kill("SIGKILL");}});p.stderr.on("data",d=>err+=d);p.on("error",e=>{clearTimeout(timer);reject(e);});p.on("close",(code,signal)=>{clearTimeout(timer);if(reached&&signal==="SIGKILL"&&code!==0)resolve();else reject(Error(JSON.stringify({out,err,code,signal})));});});
}

test("actual SQLite process kill before and after revision and subsequent recall COMMIT",{timeout:90000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),"arch04-revcrash-")),path=join(dir,"s.db");let now=T,db;const open=()=>openRevisionSqlite(path,{clock:()=>now});
 try{
 const h=harness();h.doIt("start");h.prep();const old=h.recall();h.commit(old);db=open();await db.restoreEmpty(backup(h.s));
 async function both(c){const before=h.s,rev=before.revision;db.close();db=null;await killAt(path,"before-commit",c,rev,now);db=open();assert.deepEqual(await db.load(),before);assert.equal(await db.readback(c),null);db.close();db=null;h.commit(c);await killAt(path,"after-commit",c,rev,now);db=open();assert.deepEqual(await db.load(),h.s);assert.equal((await db.readback(c)).status,"duplicate");assert.equal((await db.execute(rev,c)).status,"duplicate");}
 const card=old.event.cardId,b=h.s.cards.find(x=>decodeContent(x).card.cardId===card);
 await both(h.revision([change(b,{card:{contentRevision:2},content:{displayNote:"note"}})]));
 assert.equal(h.s.revisions.length,1);assert.equal(h.s.world.credits,1);assert.equal((await db.execute(0,old)).status,"duplicate");
 now+=600000;h.now=now;h.prep();await db.execute(h.s.revision-1,h.s.commands.at(-1).command);await both(h.recall("good"));assert.equal(h.s.world.credits,1);assert.equal(h.s.world.journal.length,2);
 const before=h.s.cards.find(x=>decodeContent(x).card.cardId===card);await both(h.revision([change(before,{card:{cardId:"crd_0000000000000064",senseId:"sen_0000000000000064",contentRevision:1},content:{cue:"replacement",answer:"new",acceptedAnswers:["new"]}},"MATERIAL","meaning")]));
 assert.equal(h.s.states[card],undefined);assert.equal(h.s.revisions[1].archive[0].state.reps,2);assert.equal(h.s.world.credits,1);validate(h.s);
 }finally{db?.close();rmSync(dir,{recursive:true,force:true});}
});
