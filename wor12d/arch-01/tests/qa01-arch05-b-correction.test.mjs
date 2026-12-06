import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openRevisionJournal,assertTransitionDelta} from '../src/arch05-revision/sqlite.mjs';
import {plan} from '../src/arch05-revision/transaction.mjs';
import {harness,change,T} from './fixtures/arch05-revision-harness.mjs';
const old=await import(new URL('../../../.qa-b-baseline/wor12d/arch-01/src/arch05-revision/sqlite.mjs',import.meta.url));
const card='crd_0000000000000001',sibling='crd_0000000000000100';
const meaning=(h,id,newId)=>change(h.bytes(id),{card:{cardId:newId,senseId:'sen_0000000000000064',contentRevision:1},content:{cue:'QA '+newId,answer:'QA answer',acceptedAnswers:['QA answer']}},'MATERIAL','meaning');
async function scenario(fn){
 const dir=mkdtempSync(join(tmpdir(),'qa-b-correct-'));const opened=[];let now=T;
 const open=(name,options={},adapter=openRevisionJournal)=>{const d=adapter(join(dir,name),{clock:()=>now,checkpointEvery:3,...options});opened.push(d);return d;};
 try{await fn({open,time:x=>{now=x;}});}finally{for(const d of opened.reverse())d.close();rmSync(dir,{recursive:true,force:true});}
}
test('prior format502 valid material retirement and live pending history: each acknowledged prefix and normal resumed branch agree',async()=>scenario(async({open,time})=>{
 const source=open('old',{mode:'create'},old.openRevisionJournal),h=await harness(source);
 const prefixes=[structuredClone(h.s)];
 const commit=async c=>{assert.equal((await h.commit(c)).status,'staged');prefixes.push(structuredClone(h.s));};
 await commit(h.make('start'));
 await commit(h.make('expose',{cardId:card}));await commit(h.make('prepare',{cardId:card,unaided:true}));const first=h.recall('again');await commit(first);
 const compatible=await h.revision([change(h.bytes(card),{card:{contentRevision:2},content:{displayNote:'normal note'}})]);await commit(compatible);
 time(T+600000);h.now=T+600000;await commit(h.make('prepare',{cardId:card,unaided:true}));await commit(h.recall('good'));
 const memory=structuredClone(h.s.states[card]),world=structuredClone(h.s.world);
 const material=await h.revision([meaning(h,card,'crd_0000000000000064'),meaning(h,sibling,'crd_0000000000000065')]);await commit(material);
 assert.equal(h.s.states[card],undefined);assert.deepEqual(h.s.world,world);assert.deepEqual(h.s.revisions.at(-1).archive.find(x=>x.state)?.state,memory);
 const next=plan(h.s,h.now).next;assert.ok(next);await commit(h.make('expose',{cardId:next}));await commit(h.make('prepare',{cardId:next,unaided:true}));
 const unchanged=await h.revision([change(h.bytes(next),{},'UNCHANGED')]);await commit(unchanged);
 const saved=h.s,backup=await source.exportBackup(),anchor=await source.receipt(),bundle=JSON.parse(backup);
 assert.equal(prefixes.length,bundle.records.length+1);assert.ok(bundle.checkpoint.ordinal>0);assert.ok(bundle.records.some(r=>JSON.parse(r.payload).statesDelete.includes(card)));
 for(const [i,row] of bundle.records.entries()){
  const delta=JSON.parse(row.payload),accepted=prefixes[i+1].commands.at(-1);
  assert.deepEqual(delta.append.commands,[accepted]);
  assert.deepEqual(assertTransitionDelta(prefixes[i],accepted,row.previous,delta),prefixes[i+1]);
 }
 const strict=open('old',{anchor});assert.deepEqual(await strict.load(),saved);assert.equal(await strict.exportBackup(),backup);
 const target=open('restored',{mode:'create'});assert.deepEqual(await target.restoreEmpty(backup,{anchor}),saved);
 for(const command of [first,compatible,material,unchanged])assert.equal((await target.execute(0,command)).status,'duplicate');
 assert.equal(await target.exportBackup(),backup);
 const resumed=h.recall('good'),a=await strict.execute(saved.revision,resumed),b=await target.execute(saved.revision,resumed);
 assert.equal(a.status,'staged');assert.deepEqual(a.snapshot,b.snapshot);assert.deepEqual(await strict.receipt(),await target.receipt());assert.equal(await strict.exportBackup(),await target.exportBackup());
 const final=await target.receipt();assert.deepEqual(await open('restored',{anchor:final}).load(),b.snapshot);
 console.log('QA_B_CORRECT_PREFIX '+JSON.stringify({prefixes:bundle.records.length,checkpoint:bundle.checkpoint.ordinal,retiredStateArchived:true,oldBackupIdentical:true,resumeIdentical:true,events:b.snapshot.events.length,credits:b.snapshot.world.credits}));
}));
test('corrected replay after ordinary failed material revision commit: no partial archive or registry changes, retry and reopen',async()=>scenario(async({open})=>{
 const db=open('live',{mode:'create'}),h=await harness(db);
 await h.doIt('start');await h.prep();await h.commit(h.recall('good'));
 const material=await h.revision([meaning(h,card,'crd_0000000000000064'),meaning(h,sibling,'crd_0000000000000065')]);
 const before=await db.exportBackup(),anchor=await db.receipt(),snapshot=structuredClone(h.s);
 const fault=open('live',{afterWrite(){throw Error('ordinary simulated write failure');}});
 await assert.rejects(fault.execute(snapshot.revision,material),/ordinary simulated write failure/);
 const reopened=open('live',{anchor});assert.deepEqual(await reopened.load(),snapshot);assert.equal(await reopened.exportBackup(),before);assert.equal(await reopened.readback(material),null);
 const result=await reopened.execute(snapshot.revision,material);
 assert.equal(result.status,'staged');assert.equal(result.snapshot.revisions.length,1);assert.equal(result.snapshot.states[card],undefined);assert.deepEqual(result.snapshot.world,snapshot.world);
 const after=await reopened.exportBackup(),head=await reopened.receipt(),target=open('backup',{mode:'create'});
 assert.deepEqual(await target.restoreEmpty(after,{anchor:head}),result.snapshot);
 assert.equal((await target.execute(0,material)).status,'duplicate');assert.equal(await target.exportBackup(),after);
 console.log('QA_B_CORRECT_ATOMIC '+JSON.stringify({before:snapshot.revision,after:result.snapshot.revision,archives:result.snapshot.revisions[0].archive.length,credits:result.snapshot.world.credits}));
}));
