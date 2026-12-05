import test from "node:test";import assert from "node:assert/strict";import {spawn} from "node:child_process";import {mkdtempSync,rmSync} from "node:fs";import {tmpdir} from "node:os";import {join} from "node:path";import {fileURLToPath} from "node:url";import {DatabaseSync} from "node:sqlite";
import {openCoreSqlite} from "../src/core-loop/sqlite-node.mjs";import {stage,backup} from "../src/core-loop/transaction.mjs";import {harness,T} from "./fixtures/core-harness.mjs";
function terminateAt(path,mode,command,revision,now){
 return new Promise((resolve,reject)=>{
  const child=spawn(process.execPath,[fileURLToPath(new URL("./fixtures/core-crash-worker.mjs",import.meta.url)),path,mode],{stdio:["ignore","pipe","pipe"],windowsHide:true,env:{...process.env,WOR12D_CRASH_COMMAND:JSON.stringify(command),WOR12D_CRASH_REV:String(revision),WOR12D_CRASH_NOW:String(now)}});
  let out="",err="",reached=false,timedOut=false;
  const marker=mode==="before-commit"?"AFTER_PUT\n":"AFTER_COMMIT\n";
  const timer=setTimeout(()=>{timedOut=true;child.kill("SIGKILL");},15000);
  child.stdout.on("data",d=>{out+=d.toString();if(!reached&&out.includes(marker)){reached=true;child.kill("SIGKILL");}});
  child.stderr.on("data",d=>{err+=d.toString();});
  child.on("error",e=>{clearTimeout(timer);reject(e);});
  child.on("close",(code,signal)=>{clearTimeout(timer);if(timedOut||!reached||code===0||signal!=="SIGKILL")reject(Error("child did not terminate at required boundary: "+JSON.stringify({mode,code,signal,timedOut,out,err})));else resolve();});
 });
}

async function seed(path,s){const db=openCoreSqlite(path,{clock:()=>T});try{await db.restoreEmpty(backup(s));}finally{db.close();}}
test("actual Node SQLite SIGKILL before and after COMMIT for reward AND construction",{timeout:90000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),"core-crash-"));
 try{
  const h=harness();h.start();h.prep();const recall=h.recall();const beforeRecall=h.s;
  h.commit(recall);for(let i=1;i<10;i++)h.learn();const build=h.world({kind:"build",instanceId:h.id("bld"),typeId:"research",x:0,z:0,turn:0});
  for(const [label,before,c] of [["reward",beforeRecall,recall],["build",h.s,build]]){
   const path=join(dir,label+".sqlite");await seed(path,before);
   const clock=()=>T;
   await terminateAt(path,"before-commit",c,before.revision,T);
   const a=openCoreSqlite(path,{clock});try{assert.deepEqual(await a.load(),before);assert.equal(await a.readback(c),null);}finally{a.close();}
   const expected=stage(before,c,before.revision,T).snapshot;
   await terminateAt(path,"after-commit",c,before.revision,T);
   const b=openCoreSqlite(path,{clock});try{assert.deepEqual(await b.load(),expected);assert.equal((await b.readback(c)).status,"duplicate");assert.equal((await b.execute(before.revision,c)).status,"duplicate");assert.deepEqual(await b.load(),expected);}finally{b.close();}
  }
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test("SQLite fault injection, CAS, backup, corruption fail closed for aggregate",{timeout:30000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),"core-fault-")),path=join(dir,"state.sqlite"),opened=[];const clock=()=>T;
 const open=(p=path,opts={})=>{const db=openCoreSqlite(p,{clock,...opts});opened.push(db);return db;};
 try{
 const h=harness();h.start();h.prep();const c=h.recall(),before=h.s;const a=open();await a.restoreEmpty(backup(before));
 const f=open(path,{afterPut(){throw Error("injected");}});await assert.rejects(f.execute(before.revision,c),/injected/);assert.deepEqual(await a.load(),before);assert.equal(await a.readback(c),null);
 const b=open();const one=(await b.execute(before.revision,c)).snapshot;assert.equal(one.world.credits,1);await assert.rejects(a.execute(before.revision,h.make("end")),/revision-conflict/);assert.equal((await a.execute(before.revision,c)).status,"duplicate");
 const target=open(join(dir,"restore.sqlite"));assert.deepEqual(await target.restoreEmpty(backup(one)),one);await assert.rejects(target.restoreEmpty(backup(before)),/not-empty/);
 const bad=JSON.stringify({...one,revision:999});const raw=new DatabaseSync(path);try{raw.prepare("UPDATE snapshot SET payload=? WHERE id=1").run(bad);}finally{raw.close();}
 await assert.rejects(a.load(),/snapshot-invalid/);await assert.rejects(a.init(),/snapshot-invalid/);await assert.rejects(a.execute(before.revision,c),/snapshot-invalid/);await assert.rejects(a.readback(c),/snapshot-invalid/);
 const check=new DatabaseSync(path);try{assert.equal(check.prepare("SELECT payload FROM snapshot WHERE id=1").get().payload,bad);}finally{check.close();}
 }finally{for(const d of opened)d.close();rmSync(dir,{recursive:true,force:true});}
});
