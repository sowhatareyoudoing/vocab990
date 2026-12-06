import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {openRevisionJournal} from '../src/arch05-revision/sqlite.mjs';
import {harness,change,T} from './fixtures/arch05-revision-harness.mjs';
import {decodeContent,canonical,hash} from '../../learning/revision-manifest.mjs';
const card='crd_0000000000000001',sibling='crd_0000000000000100';
const tables=['jguard','jhead','jcheckpoint','jrows','jpaid'];
const sql=(p,fn)=>{const d=new DatabaseSync(p);try{return fn(d);}finally{d.close();}};
const dump=p=>sql(p,d=>Object.fromEntries(tables.map(t=>[t,d.prepare('SELECT * FROM '+t+' ORDER BY 1').all()])));
const sha=s=>createHash('sha256').update(s,'utf8').digest('hex');
async function setup(fn){
 const dir=mkdtempSync(join(tmpdir(),'qa-arch05-b-')),handles=[];
 const open=(name,options={})=>{const d=openRevisionJournal(join(dir,name),{clock:()=>T,checkpointEvery:128,...options});handles.push(d);return d;};
 try{await fn({dir,open});}finally{for(const d of handles)d.close();rmSync(dir,{recursive:true,force:true});}
}
const comp=(h,n,note)=>change(h.bytes(card),{card:{contentRevision:n},content:{displayNote:note}});
const unchanged=h=>change(h.bytes(card),{},'UNCHANGED');
const meaning=(h,id,newId,newSense)=>change(h.bytes(id),{card:{cardId:newId,senseId:newSense,contentRevision:1},content:{cue:'QA '+newId,answer:'QA answer',acceptedAnswers:['QA answer']}},'MATERIAL','meaning');
async function history(open,name,note='QA note'){
 const db=open(name,{mode:'create'}),h=await harness(db);
 await h.doIt('start');await h.prep();const first=h.recall('good');await h.commit(first);
 const c=await h.revision([comp(h,2,note)]);await h.commit(c);
 return {db,h,c,first};
}
async function noWrite(db,p,op,pattern){
 const before=dump(p);await assert.rejects(op,pattern);assert.deepEqual(dump(p),before);
}
function rehash(b){
 let previous=b.records[0].previous;
 for(const row of b.records){
  row.previous=previous;
  const idx={ordinal:row.ordinal,commandId:row.commandId,eventId:row.eventId,worldId:row.worldId,decisionId:row.decisionId};
  row.digest=sha(JSON.stringify([b.version,previous,idx,row.payload]));previous=row.digest;
 }
 b.head.boundary=previous;b.marker.head=structuredClone(b.head);
 // Tests use genesis checkpoint so no changed checkpoint is needed.
 assert.equal(b.checkpoint.ordinal,0);
 return JSON.stringify(b);
}
test('QA B: different valid signed revision at same ordinal rejected with surviving original marker, warm handle and external anchor',async()=>setup(async({dir,open})=>{
 const a=await history(open,'a','note alpha'),b=await history(open,'b','note beta');
 const A=JSON.parse(await a.db.exportBackup()),B=JSON.parse(await b.db.exportBackup());
 assert.equal(A.head.ordinal,B.head.ordinal);assert.equal(a.h.s.world.credits,b.h.s.world.credits);assert.equal(a.c.id,b.c.id);assert.equal(a.c.manifest.decisionId,b.c.manifest.decisionId);assert.notEqual(A.head.boundary,B.head.boundary);
 const target=open('mixed',{mode:'create'}),p=join(dir,'mixed');await target.restoreEmpty(JSON.stringify(A));
 const row=B.records.at(-1);
 sql(p,d=>d.prepare('UPDATE jrows SET payload=?,digest=? WHERE ordinal=?').run(row.payload,row.digest,row.ordinal));
 for(const op of [()=>target.execute(A.head.ordinal,a.h.make('end')),()=>target.receipt(),()=>target.readback(a.c),()=>target.load(),()=>target.exportBackup()])await noWrite(target,p,op,/head-mismatch/);
 assert.throws(()=>open('mixed'),/head-mismatch/);
 const other=open('anchor',{mode:'create'}),q=join(dir,'anchor');
 await noWrite(other,q,()=>other.restoreEmpty(JSON.stringify(B),{anchor:A.head}),/external-anchor-mismatch/);
 assert.deepEqual(await other.restoreEmpty(JSON.stringify(B),{anchor:B.head}),b.h.s);
 assert.throws(()=>open('anchor',{anchor:A.head}),/external-anchor-mismatch/);
 console.log('QA_B_DIVERGENT',A.head.ordinal,A.head.boundary,B.head.boundary);
}));
test('QA B: stale signed evidence after a no-op decision, retired ID reuse, and durable decision reservation',async()=>setup(async({dir,open})=>{
 const {db,h,c,first}=await history(open,'source');
 const stale=await h.revision([comp(h,3,'stale')]),u=await h.revision([unchanged(h)]);
 await h.commit(u);const p=join(dir,'source');
 await noWrite(db,p,()=>db.execute(h.s.revision,stale),/evidence-binding/);
 const m=await h.revision([meaning(h,card,'crd_0000000000000064','sen_0000000000000064'),meaning(h,sibling,'crd_0000000000000065','sen_0000000000000064')]);
 await h.commit(m);
 const cReuse=await h.revision([meaning(h,'crd_0000000000000064',card,'sen_0000000000000066'),meaning(h,'crd_0000000000000065','crd_0000000000000066','sen_0000000000000066')]);
 await noWrite(db,p,()=>db.execute(h.s.revision,cReuse),/retired-card-reuse/);
 const oldSense=decodeContent(m.manifest.changes[0].beforeBytes).card.senseId;
 const sReuse=await h.revision([meaning(h,'crd_0000000000000064','crd_0000000000000067',oldSense),meaning(h,'crd_0000000000000065','crd_0000000000000068',oldSense)]);
 await noWrite(db,p,()=>db.execute(h.s.revision,sReuse),/retired-sense-reuse/);
 const before=await db.exportBackup(),reopened=open('source',{anchor:await db.receipt()});
 for(const cmd of [first,c,u,m])assert.equal((await reopened.execute(0,cmd)).status,'duplicate');
 await noWrite(reopened,p,()=>reopened.execute(0,{...u,id:h.id('cmd')}),/decision-id-conflict/);
 assert.equal(await reopened.exportBackup(),before);
 console.log('QA_B_RESERVATION stale/reused-card/reused-sense/alias rejected; original retries unchanged');
}));
test('QA B: recomputed hash chain cannot hide false receipt, archive, registry, or decision index',async()=>setup(async({dir,open})=>{
 const {db,h}=await history(open,'source');
 const base=JSON.parse(await db.exportBackup()),cases=[
 ['receipt', (d,row)=>{const r=d.append.revisions[0];r.receipt.acceptedAtMs++;r.boundary=hash(r.receipt);},/snapshot-projection-mismatch/],
 ['archive',d=>{const r=d.append.revisions[0];r.archive[0].state=null;r.receipt.archiveDigest=hash(r.archive);r.boundary=hash(r.receipt);},/snapshot-projection-mismatch/],
 ['registry',d=>{d.fields.usedCardIds=[...h.s.usedCardIds,'crd_000000000000ffff'].sort();},/snapshot-projection-mismatch/],
 ['index',(d,row)=>{row.decisionId='rev_ffffffffffffffff';},/journal-index/]
 ];
 for(const [name,edit,pattern] of cases){
  const bad=structuredClone(base),row=bad.records.at(-1),d=JSON.parse(row.payload);edit(d,row);row.payload=JSON.stringify(d);
  const target=open(name,{mode:'create'}),p=join(dir,name);
  await noWrite(target,p,()=>target.restoreEmpty(rehash(bad)),pattern);assert.equal(await target.load(),null);
 }
 console.log('QA_B_REHASH receipt/archive/registry/decision-index rejected');
}));
test('QA B: intermediate forged learning-state delta must not pass replay merely because later valid revision overwrites it',async()=>setup(async({dir,open})=>{
 const {db,h}=await history(open,'source');
 await h.commit(await h.revision([comp(h,3,'second valid revision')]));
 const before=await db.exportBackup(),b=JSON.parse(before),row=b.records.find(r=>r.decisionId),d=JSON.parse(row.payload);
 assert.ok(d.states[card]);const original=d.states[card].due;d.states[card].due=original+123456;row.payload=JSON.stringify(d);
 // A later legitimate revision replaces this whole state; final projection still equals the oracle.
 assert.ok(JSON.parse(b.records.at(-1).payload).states[card]);
 // Later revision's signed priorJournalBoundary now becomes invalid, so test an unsigned earlier delta instead
 // only if the signed binding survives (it should not). This checks the specific revision-chain protection.
 const target=open('target',{mode:'create'}),p=join(dir,'target');
 await noWrite(target,p,()=>target.restoreEmpty(rehash(b)),/evidence-binding|snapshot-projection-mismatch/);
 console.log('QA_B_INTERMEDIATE signed later boundary rejects earlier altered delta');
}));
const moduleUrl=new URL('../src/arch05-revision/sqlite.mjs',import.meta.url).href;
function killRestore(p,backup,anchor,phase){
 const code=`import {openRevisionJournal} from ${JSON.stringify(moduleUrl)};const {p,backup,anchor,phase}=JSON.parse(process.env.QA_RESTORE);const stop=()=>{process.stdout.write('QA_BOUNDARY\\n');Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0);};const db=openRevisionJournal(p,{afterWrite:phase==='before'?stop:undefined});await db.restoreEmpty(backup,{anchor});if(phase==='after')stop();`;
 return new Promise((resolve,reject)=>{
  const child=spawn(process.execPath,['--input-type=module','-e',code],{env:{...process.env,QA_RESTORE:JSON.stringify({p,backup,anchor,phase})},stdio:['ignore','pipe','pipe'],windowsHide:true});
  let output='',errors='',hit=false;const timer=setTimeout(()=>child.kill('SIGKILL'),15000);
  child.stdout.on('data',chunk=>{output+=chunk;if(!hit&&output.includes('QA_BOUNDARY\n')){hit=true;child.kill('SIGKILL');}});
  child.stderr.on('data',chunk=>errors+=chunk);
  child.on('error',e=>{clearTimeout(timer);reject(e);});
  child.on('close',(code,signal)=>{clearTimeout(timer);if(hit&&signal==='SIGKILL'&&code!==0)resolve();else reject(Error(JSON.stringify({code,signal,output,errors})));});
 });
}
test('QA B: actual process death during mixed revision/retirement backup restore is atomic',{timeout:60000},async()=>setup(async({dir,open})=>{
 const {db,h,c,first}=await history(open,'source');
 const u=await h.revision([unchanged(h)]);await h.commit(u);
 const m=await h.revision([meaning(h,card,'crd_0000000000000064','sen_0000000000000064'),meaning(h,sibling,'crd_0000000000000065','sen_0000000000000064')]);await h.commit(m);
 const backup=await db.exportBackup(),anchor=await db.receipt();
 for(const phase of ['before','after']){
  const p=join(dir,phase);const fresh=openRevisionJournal(p,{mode:'create'});fresh.close();const empty=dump(p);
  await killRestore(p,backup,anchor,phase);
  const restored=open(phase,phase==='after'?{anchor}:{});
  if(phase==='before'){assert.equal(await restored.load(),null);assert.deepEqual(dump(p),empty);await restored.restoreEmpty(backup,{anchor});}
  assert.deepEqual(await restored.load(),h.s);assert.deepEqual(await restored.receipt(),anchor);
  for(const cmd of [first,c,u,m])assert.equal((await restored.execute(0,cmd)).status,'duplicate');
  assert.equal(await restored.exportBackup(),backup);
 }
 console.log('QA_B_RESTORE_KILL both boundaries preserved receipt/archive/registry and paid history');
}));
