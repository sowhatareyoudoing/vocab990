import test from "node:test";import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";import {tmpdir} from "node:os";import {join} from "node:path";
import {openRevisionJournal} from "../src/arch05-revision/sqlite.mjs";
import {clockStatus} from "../src/clock-status.mjs";
import {harness,change,T} from "./fixtures/arch05-revision-harness.mjs";
test("C: historical recall accepts only original command ID; alias rejection and reuse semantics, revision/credit history preserved",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"arch05-c-alias-"));let now=T,db;
 try{const path=join(dir,"db");db=openRevisionJournal(path,{mode:"create",clock:()=>now});const h=await harness(db);await h.doIt("start");await h.prep();const original=h.recall();await h.commit(original);
 const u=await h.revision([change(h.bytes(original.event.cardId),{},"UNCHANGED")]);await h.commit(u);const before=h.s,raw=await db.exportBackup(),head=await db.receipt(),alias=h.make("recall",{attemptId:original.attemptId,event:original.event});
 now=T-1;
 assert.equal((await db.execute(0,original)).status,"duplicate");assert.equal((await db.readback(original)).status,"duplicate");assert.equal((await db.execute(0,u)).status,"duplicate");
 await assert.rejects(db.execute(0,alias),/recall-command-alias/);await assert.rejects(db.readback(alias),/recall-command-alias/);
 assert.equal(await db.exportBackup(),raw);assert.deepEqual(await db.receipt(),head);
 now=T;await h.commit({id:alias.id,kind:"end"});assert.equal(h.s.world.credits,1);assert.deepEqual(h.s.events,before.events);assert.deepEqual(h.s.revisions,before.revisions);await assert.rejects(db.execute(0,alias),/command-id-conflict/);
 db.close();db=null;db=openRevisionJournal(path,{clock:()=>now,anchor:await (async()=>{const d=openRevisionJournal(path,{clock:()=>now});try{return await d.receipt();}finally{d.close();}})()});assert.deepEqual(await db.load(),h.s);assert.equal((await db.execute(0,original)).status,"duplicate");
 }finally{db?.close();rmSync(dir,{recursive:true,force:true});}
});
test("C: future accepted end holds corrected clock, read-only recovery, exact retry, normal resume at durable floor",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"arch05-c-clock-"));let now=T,db;
 try{const path=join(dir,"db");db=openRevisionJournal(path,{mode:"create",clock:()=>now});const h=await harness(db);await h.doIt("start");await h.prep();const original=h.recall();await h.commit(original);const u=await h.revision([change(h.bytes(original.event.cardId),{},"UNCHANGED")]);await h.commit(u);
 const future=T+30*86400000;now=future;h.now=now;await h.doIt("end");const saved=h.s,head=await db.receipt(),raw=await db.exportBackup();
 now=T+600000;h.now=now;assert.deepEqual(await db.recoveryStatus(),{status:"clock-hold",observedAtMs:now,resumeAtMs:future,head});assert.equal((await db.execute(0,original)).status,"duplicate");assert.equal((await db.execute(0,u)).status,"duplicate");
 const start=h.make("start");await assert.rejects(db.execute(saved.revision,start),/clock-rollback/);assert.equal(await db.exportBackup(),raw);
 db.close();db=null;db=openRevisionJournal(path,{clock:()=>now,anchor:head});assert.deepEqual(await db.load(),saved);assert.equal((await db.recoveryStatus()).status,"clock-hold");assert.equal((await db.recoveryStatus()).resumeAtMs,future);
 now=future-1;assert.equal((await db.recoveryStatus()).status,"clock-hold");await assert.rejects(db.execute(saved.revision,start),/clock-rollback/);
 now=future;assert.equal((await db.recoveryStatus()).status,"ready");assert.equal(await db.exportBackup(),raw);
 const resumed=(await db.execute(saved.revision,start)).snapshot;assert.deepEqual(resumed.states,saved.states);assert.deepEqual(resumed.day,saved.day);assert.deepEqual(resumed.revisions,saved.revisions);assert.deepEqual(resumed.world,saved.world);assert.deepEqual(resumed.events,saved.events);
 assert.equal(clockStatus(saved,NaN).status,"invalid-clock");
 // Use explicit fresh command IDs after reopening.
 const card=original.event.cardId;const prep={id:"cmd_000000000000f001",kind:"prepare",cardId:card,unaided:true};const p=(await db.execute(resumed.revision,prep)).snapshot;
 const next={id:"cmd_000000000000f002",kind:"recall",attemptId:prep.id,event:{eventId:"evt_000000000000f003",cardId:card,contentRevision:1,occurredAtMs:now,grade:"good"}};
 const final=(await db.execute(p.revision,next)).snapshot;assert.equal(final.world.credits,2);assert.equal(final.events.length,2);assert.deepEqual(final.revisions,saved.revisions);
 }finally{db?.close();rmSync(dir,{recursive:true,force:true});}
});
