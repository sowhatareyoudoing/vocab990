import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {openJournal} from '../src/arch05-journal/sqlite.mjs';
import {harness,T} from './fixtures/core-harness.mjs';
const tables=['jguard','jhead','jcheckpoint','jrows','jpaid'];
const raw=(p,fn)=>{const d=new DatabaseSync(p);try{return fn(d);}finally{d.close();}};
const dump=p=>raw(p,d=>Object.fromEntries(tables.map(t=>[t,d.prepare('SELECT * FROM '+t+' ORDER BY 1').all()])));
const hash=s=>createHash('sha256').update(s,'utf8').digest('hex');
async function withFiles(fn){
 const dir=mkdtempSync(join(tmpdir(),'qa-arch05-a-')),handles=[];
 const open=(name,options={})=>{const d=openJournal(join(dir,name),{clock:()=>T,checkpointEvery:2,...options});handles.push(d);return d;};
 try{await fn({dir,open});}finally{for(const d of handles)d.close();rmSync(dir,{recursive:true,force:true});}
}
async function history(open,name,grade){
 const h=harness();h.start();h.prep();h.commit(h.recall(grade));h.end();
 const d=open(name,{mode:'create'});await d.init();
 for(const x of h.s.commands)await d.execute((await d.receipt()).ordinal,x.command);
 assert.deepEqual(await d.load(),h.s);
 return {snapshot:h.s,bundle:JSON.parse(await d.exportBackup()),anchor:await d.receipt(),end:h.make('start'),recall:h.s.commands.find(x=>x.command.kind==='recall').command};
}
function replaceRows(d,b){
 d.exec('DELETE FROM jrows');
 const stmt=d.prepare('INSERT INTO jrows VALUES(?,?,?,?,?,?,?)');
 for(const r of b.records)stmt.run(r.ordinal,r.commandId,r.eventId,r.worldId,r.previous,r.payload,r.digest);
}
async function rejectNoWrite(db,p,call,pattern){
 const before=dump(p);await assert.rejects(call,pattern);assert.deepEqual(dump(p),before);
}
test('QA01 P1-02: real same-revision divergent valid journal cannot replace rows under surviving original marker/head',async()=>withFiles(async({dir,open})=>{
 const a=await history(open,'good.db','good'),b=await history(open,'again.db','again');
 assert.equal(a.snapshot.revision,b.snapshot.revision);assert.equal(a.snapshot.world.credits,b.snapshot.world.credits);
 assert.deepEqual(a.snapshot.commands.at(-1).command,b.snapshot.commands.at(-1).command);
 assert.notEqual(a.anchor.boundary,b.anchor.boundary);
 const name='mixed.db',p=join(dir,name),db=open(name,{mode:'create'});
 await db.restoreEmpty(JSON.stringify(a.bundle),{anchor:a.anchor});
 raw(p,d=>replaceRows(d,b.bundle));
 // First call hits a previously warm handle; no load/reopen before write attempt.
 await rejectNoWrite(db,p,()=>db.execute(a.anchor.ordinal,a.end),/checkpoint-mismatch|head-mismatch/);
 for(const op of [()=>db.receipt(),()=>db.readback(a.recall),()=>db.load(),()=>db.init(),()=>db.exportBackup(),()=>db.restoreEmpty(JSON.stringify(a.bundle))])
  await rejectNoWrite(db,p,op,/checkpoint-mismatch|head-mismatch/);
 assert.throws(()=>open(name),/checkpoint-mismatch|head-mismatch/);
 console.log('QA_A_DIVERGENT '+JSON.stringify({ordinal:a.anchor.ordinal,credits:a.snapshot.world.credits,good:a.anchor.boundary,again:b.anchor.boundary,operationsRejected:7}));
}));
test('QA01 warm cache: checkpoint payload, paid index value, and hash-bound command index mismatch fail closed without prior load',async()=>withFiles(async({dir,open})=>{
 const a=await history(open,'source.db','good');
 const cases=[
  ['checkpoint-payload',d=>d.exec("UPDATE jcheckpoint SET payload='{}'"),/checkpoint-mismatch/],
  ['paid-value',d=>d.exec("UPDATE jpaid SET occurredAtMs=occurredAtMs+1"),/paid-index-mismatch/],
  ['row-index',d=>d.exec("UPDATE jrows SET commandId='cmd_ffffffffffffffff' WHERE ordinal=1"),/journal-chain/],
  ['marker-digest',d=>{const m=structuredClone(a.bundle.marker);m.checkpointDigest='0'.repeat(64);d.prepare('UPDATE jguard SET payload=?').run(JSON.stringify(m));},/marker-head-mismatch/]
 ];
 for(const [name,damage,pattern] of cases){
  const p=join(dir,name),db=open(name,{mode:'create'});await db.restoreEmpty(JSON.stringify(a.bundle));raw(p,damage);
  await rejectNoWrite(db,p,()=>db.execute(a.anchor.ordinal,a.end),pattern);
  await rejectNoWrite(db,p,()=>db.receipt(),pattern);
  assert.throws(()=>open(name),pattern);
 }
 console.log('QA_A_WARM_FAULTS '+JSON.stringify(cases.map(x=>x[0])));
}));
test('QA01 exact independently retained anchor distinguishes coherent alternate history at same ordinal; unanchored limitation',async()=>withFiles(async({dir,open})=>{
 const a=await history(open,'good.db','good'),b=await history(open,'again.db','again');
 const target=open('target.db',{mode:'create'}),p=join(dir,'target.db');
 await rejectNoWrite(target,p,()=>target.restoreEmpty(JSON.stringify(b.bundle),{anchor:a.anchor}),/external-anchor-mismatch/);
 assert.equal(await target.load(),null);
 await target.restoreEmpty(JSON.stringify(b.bundle));
 const before=dump(p);assert.throws(()=>open('target.db',{anchor:a.anchor}),/external-anchor-mismatch/);assert.deepEqual(dump(p),before);
 const unanchored=open('target.db');assert.deepEqual(await unanchored.load(),b.snapshot);
 const anchored=open('target.db',{anchor:b.anchor});assert.deepEqual(await anchored.load(),b.snapshot);
 console.log('QA_A_ANCHOR '+JSON.stringify({sameOrdinal:a.anchor.ordinal===b.anchor.ordinal,distinctBoundary:a.anchor.boundary!==b.anchor.boundary,unanchoredAccepts:true,wrongAnchorRejects:true}));
}));
test('QA01 rehashed command index still fails semantic index verification',async()=>withFiles(async({dir,open})=>{
 const a=await history(open,'source.db','good'),b=structuredClone(a.bundle);
 b.records[0].commandId='cmd_ffffffffffffffff';
 let previous=b.records[0].previous;
 for(const row of b.records){
  row.previous=previous;
  const idx={ordinal:row.ordinal,commandId:row.commandId,eventId:row.eventId,worldId:row.worldId};
  row.digest=hash(JSON.stringify([b.version,previous,idx,row.payload]));previous=row.digest;
 }
 b.head.boundary=previous;b.marker.head=structuredClone(b.head);
 const cp=b.checkpoint;cp.boundary=b.records[cp.ordinal-1].digest;cp.digest=hash(JSON.stringify([b.version,cp.ordinal,cp.boundary,cp.payload]));b.marker.checkpointDigest=cp.digest;
 const db=open('target.db',{mode:'create'}),p=join(dir,'target.db');
 await rejectNoWrite(db,p,()=>db.restoreEmpty(JSON.stringify(b)),/journal-index/);
 assert.equal(await db.load(),null);
 console.log('QA_A_REHASH_INDEX rejected');
}));
const moduleUrl=new URL('../src/arch05-journal/sqlite.mjs',import.meta.url).href;
function killRestore(p,rawBackup,anchor,phase){
 const code=`import {openJournal} from ${JSON.stringify(moduleUrl)};const {p,rawBackup,anchor,phase}=JSON.parse(process.env.QA_RESTORE);const stop=()=>{process.stdout.write('QA_BOUNDARY\\n');Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0);};const db=openJournal(p,{afterWrite:phase==='before'?stop:undefined});await db.restoreEmpty(rawBackup,{anchor});if(phase==='after')stop();`;
 return new Promise((resolve,reject)=>{
  const child=spawn(process.execPath,['--input-type=module','-e',code],{env:{...process.env,QA_RESTORE:JSON.stringify({p,rawBackup,anchor,phase})},stdio:['ignore','pipe','pipe'],windowsHide:true});
  let output='',errors='',hit=false;const timer=setTimeout(()=>child.kill('SIGKILL'),15000);
  child.stdout.on('data',chunk=>{output+=chunk;if(!hit&&output.includes('QA_BOUNDARY\n')){hit=true;child.kill('SIGKILL');}});
  child.stderr.on('data',chunk=>errors+=chunk);
  child.on('error',e=>{clearTimeout(timer);reject(e);});
  child.on('close',(code,signal)=>{clearTimeout(timer);if(hit&&signal==='SIGKILL'&&code!==0)resolve();else reject(Error(JSON.stringify({code,signal,output,errors})));});
 });
}
test('QA01 real process kill around backup restore commit preserves all-or-nothing lifecycle and exact anchor',{timeout:60000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'qa-restore-crash-'));let source;
 try{
  source=openJournal(join(dir,'source.db'),{mode:'create',clock:()=>T,checkpointEvery:2});
  const h=harness();h.start();h.prep();h.commit(h.recall());h.end();await source.init();
  for(const x of h.s.commands)await source.execute((await source.receipt()).ordinal,x.command);
  const backup=await source.exportBackup(),anchor=await source.receipt();
  for(const phase of ['before','after']){
   const p=join(dir,phase+'.db'),fresh=openJournal(p,{mode:'create'});fresh.close();const initial=dump(p);
   await killRestore(p,backup,anchor,phase);
   const db=openJournal(p,phase==='after'?{anchor}:{});
   try{
    if(phase==='before'){assert.equal(await db.load(),null);assert.deepEqual(dump(p),initial);await db.restoreEmpty(backup,{anchor});}
    assert.deepEqual(await db.load(),h.s);assert.deepEqual(await db.receipt(),anchor);
    assert.equal(await db.exportBackup(),backup);
    await assert.rejects(db.restoreEmpty(backup,{anchor}),/not-empty/);
   }finally{db.close();}
  }
  console.log('QA_A_RESTORE_KILL before=empty-retry after=exact-committed');
 }finally{source?.close();rmSync(dir,{recursive:true,force:true});}
});
