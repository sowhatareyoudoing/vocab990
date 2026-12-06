import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openRevisionJournal} from '../src/arch05-revision/sqlite.mjs';
import {harness,change,T} from './fixtures/arch05-revision-harness.mjs';
const card='crd_0000000000000001',sibling='crd_0000000000000100';
const material=(h,id,newId)=>change(h.bytes(id),{card:{cardId:newId,senseId:'sen_0000000000000064',contentRevision:1},content:{cue:'QA '+newId,answer:'QA answer',acceptedAnswers:['QA answer']}},'MATERIAL','meaning');
async function scenario(fn){
 const dir=mkdtempSync(join(tmpdir(),'qa-c-'));let now=T;const opened=[];
 const open=(name,options={})=>{const d=openRevisionJournal(join(dir,name),{clock:()=>now,checkpointEvery:3,...options});opened.push(d);return d;};
 try{await fn({open,time:n=>{now=n;}});}finally{for(const d of opened.reverse())d.close();rmSync(dir,{recursive:true,force:true});}
}
test('C independent: retired card historical recall exact retry, distinct ID rejection, and later legitimate learning after restore',async()=>scenario(async({open,time})=>{
 const db=open('source',{mode:'create'}),h=await harness(db);
 await h.doIt('start');await h.prep();const original=h.recall('again');await h.commit(original);
 await h.commit(await h.revision([material(h,card,'crd_0000000000000064'),material(h,sibling,'crd_0000000000000065')]));
 assert.equal(h.s.states[card],undefined);
 const before=h.s,raw=await db.exportBackup(),anchor=await db.receipt(),target=open('restore',{mode:'create'});
 assert.deepEqual(await target.restoreEmpty(raw,{anchor}),before);
 const alias=h.make('recall',{attemptId:original.attemptId,event:original.event});
 time(T-1);
 assert.equal((await target.execute(0,original)).status,'duplicate');assert.equal((await target.readback(original)).status,'duplicate');
 await assert.rejects(target.execute(0,alias),/recall-command-alias/);await assert.rejects(target.readback(alias),/recall-command-alias/);
 assert.equal(await target.exportBackup(),raw);assert.deepEqual(await target.receipt(),anchor);
 time(T);
 const next='crd_0000000000000002';
 const exposed=await target.execute(before.revision,{id:alias.id,kind:'expose',cardId:next});
 assert.equal(exposed.status,'staged');assert.deepEqual(exposed.snapshot.events,before.events);assert.deepEqual(exposed.snapshot.revisions,before.revisions);assert.deepEqual(exposed.snapshot.world,before.world);
 const prep=h.make('prepare',{cardId:next,unaided:true}),p=await target.execute(exposed.snapshot.revision,prep);
 const recall=h.make('recall',{attemptId:prep.id,event:{eventId:h.id('evt'),cardId:next,contentRevision:1,occurredAtMs:T,grade:'good'}});
 const result=await target.execute(p.snapshot.revision,recall);
 assert.equal(result.snapshot.events.length,2);assert.equal(result.snapshot.world.credits,2);
 assert.deepEqual(result.snapshot.revisions,before.revisions);assert.deepEqual(result.snapshot.usedCardIds,before.usedCardIds);assert.deepEqual(result.snapshot.usedSenseIds,before.usedSenseIds);
 const last=await target.receipt();const reopened=open('restore',{anchor:last});assert.deepEqual(await reopened.load(),result.snapshot);assert.equal((await reopened.execute(0,original)).status,'duplicate');
 console.log('QA_C_RETIRED '+JSON.stringify({events:result.snapshot.events.length,credits:result.snapshot.world.credits,registryPreserved:true}));
}));
test('C independent: normal pending attempt survives read-only clock hold, backup restore, exact floor reentry and ordinary recall',async()=>scenario(async({open,time})=>{
 const db=open('source',{mode:'create'}),h=await harness(db);await h.doIt('start');await h.prep();const first=h.recall('good');await h.commit(first);
 const floor=T+60000;time(floor);h.now=floor;await h.prep();
 const unchanged=await h.revision([change(h.bytes(h.s.pending.cardId),{},'UNCHANGED')]);await h.commit(unchanged);
 const saved=h.s,head=await db.receipt(),raw=await db.exportBackup(),target=open('restore',{mode:'create'});await target.restoreEmpty(raw,{anchor:head});
 time(floor-1);const expected={status:'clock-hold',observedAtMs:floor-1,resumeAtMs:floor,head};
 assert.deepEqual(await target.recoveryStatus(),expected);assert.deepEqual(await target.recoveryStatus(),expected);
 assert.equal((await target.execute(0,first)).status,'duplicate');assert.equal((await target.execute(0,unchanged)).status,'duplicate');
 const c=h.recall('good');await assert.rejects(target.execute(saved.revision,c),/clock-rollback/);
 assert.equal(await target.readback(c),null);assert.equal(await target.exportBackup(),raw);assert.deepEqual(await target.load(),saved);
 time(NaN);assert.deepEqual(await target.recoveryStatus(),{status:'invalid-clock',observedAtMs:null,resumeAtMs:floor,head});assert.equal(await target.exportBackup(),raw);
 time(floor);assert.deepEqual(await target.recoveryStatus(),{status:'ready',observedAtMs:floor,resumeAtMs:floor,head});assert.equal(await target.exportBackup(),raw);
 const a=await db.execute(saved.revision,c),b=await target.execute(saved.revision,c);
 assert.deepEqual(a.snapshot,b.snapshot);assert.equal(b.snapshot.events.length,2);assert.equal(b.snapshot.world.credits,2);assert.equal(b.snapshot.pending,null);
 assert.deepEqual(b.snapshot.revisions,saved.revisions);assert.equal(await db.exportBackup(),await target.exportBackup());
 assert.deepEqual(await open('restore',{anchor:await target.receipt()}).load(),b.snapshot);
 console.log('QA_C_CLOCK_PENDING '+JSON.stringify({floor,events:b.snapshot.events.length,credits:b.snapshot.world.credits,holdReadOnly:true,resumedIdentically:true}));
}));
