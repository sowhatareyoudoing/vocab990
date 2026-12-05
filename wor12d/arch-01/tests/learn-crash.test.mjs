import test from "node:test";
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {DatabaseSync} from "node:sqlite";
import {openLearnSqlite} from "../src/learn/sqlite-node.mjs";
import {catalog} from "../src/slice/content.mjs";
import {stage} from "../src/learn/transaction.mjs";
const clock=()=>1000000;
const cmd=(i,kind,fields={})=>({id:"cmd_"+String(i).padStart(16,"0"),kind,...fields});
async function seed(path){
 const db=openLearnSqlite(path,{clock}),cardId=catalog.keys().next().value;
 try{
 await db.init();await db.execute(0,cmd(1,"start"));await db.execute(1,cmd(2,"expose",{cardId}));const prep=cmd(3,"prepare",{cardId,unaided:true});await db.execute(2,prep);
 const recall=cmd(4,"recall",{attemptId:prep.id,event:{eventId:"evt_0000000000000001",cardId,contentRevision:1,occurredAtMs:clock(),grade:"good"}});
 return {before:await db.load(),recall};
 }finally{db.close();}
}
function terminateAt(path,mode,recall){
 return new Promise((resolve,reject)=>{
  const child=spawn(process.execPath,[fileURLToPath(new URL("./fixtures/learn-crash-worker.mjs",import.meta.url)),path,mode],{stdio:["ignore","pipe","pipe"],windowsHide:true,env:{...process.env,WOR12D_CRASH_COMMAND:JSON.stringify(recall)}});
  let out="",err="",reached=false,timedOut=false;
  const marker=mode==="before-commit"?"AFTER_PUT\n":"AFTER_COMMIT\n";
  const timer=setTimeout(()=>{timedOut=true;child.kill("SIGKILL");},15000);
  child.stdout.on("data",d=>{out+=d.toString();if(!reached&&out.includes(marker)){reached=true;child.kill("SIGKILL");}});
  child.stderr.on("data",d=>{err+=d.toString();});
  child.on("error",e=>{clearTimeout(timer);reject(e);});
  child.on("close",(code,signal)=>{clearTimeout(timer);if(timedOut||!reached||code===0||signal!=="SIGKILL")reject(Error("child did not terminate at required boundary: "+JSON.stringify({mode,code,signal,timedOut,out,err})));else resolve();});
 });
}
test("actual SQLite process kill before commit and after commit before acknowledgement",{timeout:40000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),"learn-crash-"));
 try{
  const path=join(dir,"learn.sqlite"),{before,recall}=await seed(path);
  await terminateAt(path,"before-commit",recall);
  const a=openLearnSqlite(path,{clock});
  try{assert.deepEqual(await a.load(),before);assert.equal(await a.readback(recall),null);}finally{a.close();}
  const expected=stage(before,recall,3,clock()).snapshot;
  await terminateAt(path,"after-commit",recall);
  const b=openLearnSqlite(path,{clock});
  try{
   assert.deepEqual(await b.load(),expected);
   assert.equal((await b.readback(recall)).status,"duplicate");
   assert.equal((await b.execute(3,recall)).status,"duplicate");
   const saved=await b.load();assert.equal(saved.events.length,1);assert.equal(saved.signals.length,1);assert.deepEqual(saved,expected);
  }finally{b.close();}
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test("corrupt SQLite record is not absence; init and execute do not overwrite",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"learn-corrupt-")),path=join(dir,"learn.sqlite");
 try{
  const {before,recall}=await seed(path),bad=JSON.stringify({...before,revision:999});
  const raw=new DatabaseSync(path);try{raw.prepare("UPDATE snapshot SET payload=? WHERE id=1").run(bad);}finally{raw.close();}
  const db=openLearnSqlite(path,{clock});
  try{await assert.rejects(db.load(),/snapshot-invalid/);await assert.rejects(db.init(),/snapshot-invalid/);await assert.rejects(db.execute(3,recall),/snapshot-invalid/);await assert.rejects(db.readback(recall),/snapshot-invalid/);}finally{db.close();}
  const check=new DatabaseSync(path);try{assert.equal(check.prepare("SELECT payload FROM snapshot WHERE id=1").get().payload,bad);}finally{check.close();}
 }finally{rmSync(dir,{recursive:true,force:true});}
});
